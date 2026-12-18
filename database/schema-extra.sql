-- BoraLá Eventos — schema complementar (execute DEPOIS do schema.sql)
-- Cole no SQL Editor do Supabase e clique em Run.
-- Adiciona os campos que a interface atual usa (datas múltiplas, tema do
-- cartão, sticker, banidos etc.) e funções seguras (RPC) para convidado
-- sem conta, promoção da fila e gestão de admins.

-- 1) Colunas extras -------------------------------------------------------
alter table public.profiles
  add column if not exists receive_emails boolean not null default true;

alter table public.events
  add column if not exists host_name text,
  add column if not exists dates jsonb not null default '[]'::jsonb,
  add column if not exists event_time text,
  add column if not exists day_schedules jsonb not null default '{}'::jsonb,
  add column if not exists theme text,
  add column if not exists border text,
  add column if not exists pattern text,
  add column if not exists sticker text,
  add column if not exists banned_attendees jsonb not null default '[]'::jsonb;

alter table public.rsvps
  add column if not exists display_name text;

-- Um usuário só confirma uma vez por evento; um nome de convidado idem.
create unique index if not exists rsvps_one_per_user
  on public.rsvps (event_id, user_id) where user_id is not null;
create unique index if not exists rsvps_one_per_guest_name
  on public.rsvps (event_id, lower(display_name)) where display_name is not null;

-- updated_at automático em events
create or replace function public.touch_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists events_touch_updated_at on public.events;
create trigger events_touch_updated_at
  before update on public.events
  for each row execute function public.touch_updated_at();

-- 2) Abrir evento pelo código de convite (inclusive privado, sem login) ---
create or replace function public.get_event_by_invite(p_code text)
returns jsonb
language plpgsql stable security definer set search_path = public
as $$
declare
  ev public.events;
  result jsonb;
begin
  select * into ev from public.events
   where upper(invite_code) = upper(trim(p_code));
  if not found then
    return null;
  end if;

  select jsonb_build_object(
    'event', to_jsonb(ev),
    'rsvps', coalesce((
      select jsonb_agg(to_jsonb(r) order by r.created_at)
        from public.rsvps r where r.event_id = ev.id
    ), '[]'::jsonb)
  ) into result;
  return result;
end;
$$;

-- 3) Promoção FIFO da fila de espera --------------------------------------
create or replace function public.promote_waitlist(p_event_id uuid)
returns int
language plpgsql security definer set search_path = public
as $$
declare
  ev public.events;
  confirmed_count int;
  next_rsvp public.rsvps;
  promoted int := 0;
  banned jsonb;
begin
  select * into ev from public.events where id = p_event_id for update;
  if not found then return 0; end if;
  banned := coalesce(ev.banned_attendees, '[]'::jsonb);

  loop
    select count(*) into confirmed_count
      from public.rsvps where event_id = p_event_id and status = 'confirmed';
    exit when ev.capacity > 0 and confirmed_count >= ev.capacity;

    select * into next_rsvp from public.rsvps
     where event_id = p_event_id and status = 'waitlist'
     order by created_at asc limit 1;
    exit when not found;

    -- Quem foi banido sai da fila em vez de ser promovido.
    if exists (
      select 1 from jsonb_array_elements_text(banned) b
       where lower(b) in (lower(coalesce(next_rsvp.display_name, '')),
                          lower(coalesce(next_rsvp.guest_name, '')))
    ) then
      delete from public.rsvps where id = next_rsvp.id;
      continue;
    end if;

    update public.rsvps set status = 'confirmed' where id = next_rsvp.id;
    promoted := promoted + 1;
  end loop;

  return promoted;
end;
$$;

-- 4) RSVP de convidado sem conta, pelo código de convite ------------------
create or replace function public.guest_rsvp(p_code text, p_name text)
returns text
language plpgsql security definer set search_path = public
as $$
declare
  ev public.events;
  clean_name text := trim(p_name);
  display text;
  confirmed_count int;
  final_status text;
begin
  if clean_name is null or position(' ' in clean_name) = 0 then
    raise exception 'Informe nome e sobrenome.';
  end if;
  display := clean_name || ' (Convidado)';

  select * into ev from public.events
   where upper(invite_code) = upper(trim(p_code)) for update;
  if not found then
    raise exception 'Evento não encontrado para este código.';
  end if;

  if exists (
    select 1 from jsonb_array_elements_text(coalesce(ev.banned_attendees, '[]'::jsonb)) b
     where lower(b) in (lower(clean_name), lower(display))
  ) then
    raise exception 'Este nome foi bloqueado neste evento pelo organizador.';
  end if;

  if exists (
    select 1 from public.rsvps
     where event_id = ev.id and lower(display_name) = lower(display)
  ) then
    raise exception 'Seu nome já consta neste evento.';
  end if;

  select count(*) into confirmed_count
    from public.rsvps where event_id = ev.id and status = 'confirmed';

  final_status := case
    when ev.capacity > 0 and confirmed_count >= ev.capacity then 'waitlist'
    else 'confirmed' end;

  insert into public.rsvps (event_id, guest_name, display_name, status)
  values (ev.id, clean_name, display, final_status);

  return final_status;
end;
$$;

-- 5) Convidado retira o próprio nome (e a fila anda) ----------------------
create or replace function public.guest_cancel(p_code text, p_name text)
returns boolean
language plpgsql security definer set search_path = public
as $$
declare
  ev public.events;
  clean_name text := trim(regexp_replace(p_name, '\s*\(Convidado\)\s*$', '', 'i'));
  deleted_count int;
begin
  select * into ev from public.events
   where upper(invite_code) = upper(trim(p_code));
  if not found then return false; end if;

  delete from public.rsvps
   where event_id = ev.id and user_id is null
     and lower(guest_name) = lower(clean_name);
  get diagnostics deleted_count = row_count;

  if deleted_count > 0 then
    perform public.promote_waitlist(ev.id);
  end if;
  return deleted_count > 0;
end;
$$;

-- 6) Organizador/admin adiciona nome manualmente --------------------------
create or replace function public.manager_add_rsvp(
  p_event_id uuid, p_name text, p_status text default 'confirmed'
)
returns uuid
language plpgsql security definer set search_path = public
as $$
declare
  ev public.events;
  new_id uuid;
begin
  select * into ev from public.events where id = p_event_id;
  if not found then raise exception 'Evento não encontrado.'; end if;
  if not (ev.owner_id = auth.uid() or public.is_admin()) then
    raise exception 'Sem permissão para gerenciar este evento.';
  end if;
  if p_status not in ('confirmed', 'waitlist') then
    raise exception 'Status inválido.';
  end if;

  insert into public.rsvps (event_id, guest_name, display_name, status)
  values (p_event_id, trim(p_name), trim(p_name), p_status)
  returning id into new_id;
  return new_id;
end;
$$;

-- 7) Admin promove/remove outro admin (usuário já cadastrado) -------------
create or replace function public.set_user_admin(p_user_id uuid, p_is_admin boolean)
returns boolean
language plpgsql security definer set search_path = public
as $$
begin
  if not public.is_admin() then
    raise exception 'Apenas administradores podem gerenciar admins.';
  end if;
  if p_user_id = auth.uid() and not p_is_admin then
    raise exception 'Você não pode remover o próprio acesso de admin.';
  end if;
  update public.profiles set is_admin = p_is_admin where id = p_user_id;
  return found;
end;
$$;

-- 8) Permissões de execução ----------------------------------------------
grant execute on function public.get_event_by_invite(text) to anon, authenticated;
grant execute on function public.guest_rsvp(text, text) to anon, authenticated;
grant execute on function public.guest_cancel(text, text) to anon, authenticated;
grant execute on function public.promote_waitlist(uuid) to anon, authenticated;
grant execute on function public.manager_add_rsvp(uuid, text, text) to authenticated;
grant execute on function public.set_user_admin(uuid, boolean) to authenticated;
