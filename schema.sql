-- BoraLá Eventos — esquema inicial no Supabase
-- Cole no SQL Editor do projeto e execute.

create extension if not exists pgcrypto;

-- Perfis (um por usuário do Supabase Auth)
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  name text not null,
  email text not null unique,
  is_admin boolean not null default false,
  created_at timestamptz not null default now()
);

-- Eventos
create table public.events (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles (id) on delete cascade,
  title text not null,
  description text,
  category text not null default 'Geral',
  privacy text not null default 'public' check (privacy in ('public', 'invite')),
  invite_code text unique,
  starts_at timestamptz,
  location text,
  capacity int not null default 0, -- 0 = sem limite
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Confirmações e fila de espera
create table public.rsvps (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events (id) on delete cascade,
  user_id uuid references public.profiles (id) on delete cascade,
  guest_name text, -- para convidado sem conta (acesso por código)
  status text not null default 'confirmed' check (status in ('confirmed', 'waitlist')),
  checked_in boolean not null default false,
  created_at timestamptz not null default now(),
  check (user_id is not null or guest_name is not null)
);

create index events_privacy_idx on public.events (privacy);
create index rsvps_event_idx on public.rsvps (event_id, status, created_at);

-- Cria o perfil automaticamente no cadastro
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, name, email)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'name', split_part(new.email, '@', 1)), new.email);
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Helper: usuário atual é admin?
create or replace function public.is_admin()
returns boolean
language sql stable security definer set search_path = public
as $$
  select coalesce((select p.is_admin from public.profiles p where p.id = auth.uid()), false);
$$;

-- Row Level Security
alter table public.profiles enable row level security;
alter table public.events enable row level security;
alter table public.rsvps enable row level security;

create policy "perfis visíveis para logados"
  on public.profiles for select to authenticated using (true);

create policy "usuário edita o próprio perfil"
  on public.profiles for update to authenticated
  using (id = auth.uid()) with check (id = auth.uid() and is_admin = (select is_admin from public.profiles where id = auth.uid()));

create policy "eventos públicos são legíveis por todos"
  on public.events for select using (privacy = 'public' or owner_id = auth.uid() or public.is_admin());

create policy "logado cria evento próprio"
  on public.events for insert to authenticated with check (owner_id = auth.uid());

create policy "dono ou admin edita evento"
  on public.events for update to authenticated
  using (owner_id = auth.uid() or public.is_admin())
  with check (owner_id = auth.uid() or public.is_admin());

create policy "dono ou admin apaga evento"
  on public.events for delete to authenticated
  using (owner_id = auth.uid() or public.is_admin());

create policy "rsvps de evento público são legíveis"
  on public.rsvps for select using (
    exists (select 1 from public.events e where e.id = event_id and (e.privacy = 'public' or e.owner_id = auth.uid()))
    or user_id = auth.uid() or public.is_admin()
  );

create policy "logado confirma a própria presença"
  on public.rsvps for insert to authenticated with check (user_id = auth.uid());

create policy "usuário ou dono do evento altera rsvp"
  on public.rsvps for update to authenticated
  using (user_id = auth.uid() or public.is_admin()
         or exists (select 1 from public.events e where e.id = event_id and e.owner_id = auth.uid()));

create policy "usuário ou dono do evento apaga rsvp"
  on public.rsvps for delete to authenticated
  using (user_id = auth.uid() or public.is_admin()
         or exists (select 1 from public.events e where e.id = event_id and e.owner_id = auth.uid()));

-- Depois de se cadastrar no site, promova sua conta a admin rodando:
-- update public.profiles set is_admin = true where email = 'boralaeventosnet@gmail.com';
