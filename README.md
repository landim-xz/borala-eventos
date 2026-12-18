# BoraLá! — Organizador de Eventos

Site de organização de eventos criado como projeto pessoal, para facilitar a criação, divulgação e controle de participantes de eventos no dia a dia.

🔗 **Site no ar:** https://boralaeventos.netlify.app/

## Funcionalidades

- Feed de eventos públicos, com categorias, filtros combinados e ordenação
- Criação e gerenciamento de eventos (públicos ou só por convite)
- Acesso a evento por código ou link de convite, mesmo sem login
- Confirmação de presença com fila de espera (waitlist) FIFO automática e manual
- QR Code dinâmico do evento
- Integração com Google Agenda e Google Maps
- Modo portaria / check-in, com busca rápida de participantes
- Exportação da lista de participantes em `.txt` e `.csv`
- Tema claro/escuro
- Cadastro e login com e-mail/senha (Supabase Auth)
- E-mails automáticos opcionais via EmailJS

## Tecnologias

- HTML5, CSS3 e JavaScript vanilla (sem frameworks)
- [Supabase](https://supabase.com): Auth + PostgreSQL com Row Level Security
- Netlify (hospedagem do site estático)
- EmailJS (e-mails automáticos, opcional)

## Arquitetura

O front-end continua estático. Quem guarda usuários, eventos e presenças é o Supabase:

- `profiles` — um registro por usuário (`is_admin` marca administradores)
- `events` — eventos, com dono, privacidade, código de convite e capacidade
- `rsvps` — confirmados e fila de espera, com check-in
- Funções RPC (`get_event_by_invite`, `guest_rsvp`, `guest_cancel`, `promote_waitlist`, `manager_add_rsvp`, `set_user_admin`) cuidam do convidado sem conta, da promoção da fila e da gestão de admins.
- Nenhuma senha fica no código. A chave publicável do Supabase pode ficar no front-end; quem protege os dados são as políticas RLS. A chave secreta nunca vai para o site nem para o GitHub.

## Estrutura

```
borala-eventos/
├── index.html          # Página inicial e feed de eventos
├── criar-evento.html   # Criação de evento
├── meus-eventos.html   # Eventos do usuário
├── script.js           # UI + camada de dados Supabase
├── style.css           # Estilos
├── schema-extra.sql    # Colunas extras + RPCs (rodar no Supabase)
└── GUIA-DE-TROCAS.md   # Passo a passo das trocas vs. versão antiga
```

## Configuração do Supabase

1. Crie um projeto em [supabase.com](https://supabase.com).
2. No SQL Editor, execute o schema base (tabelas `profiles`, `events`, `rsvps`, trigger de perfil e políticas RLS).
3. Em seguida, execute o **`schema-extra.sql`** deste repositório (colunas da interface + funções RPC). Sem ele, convite privado, RSVP de convidado e campos visuais do cartão não funcionam.
4. Em Project Settings > API, copie a **Project URL** e a **chave publicável** para `SUPABASE_URL` e `SUPABASE_PUBLISHABLE_KEY` no início do `script.js`.
5. Cadastre-se no site e promova sua conta a admin no SQL Editor: `update public.profiles set is_admin = true where email = 'seu@email.com';`

## Como executar localmente

```bash
npx serve .
# ou
python3 -m http.server 8000
```

Depois abra `http://localhost:8000` (ou a porta indicada).

## Autor

Gabriel Landim Silveira — [GitHub](https://github.com/landim-xz) · [LinkedIn](https://www.linkedin.com/in/gabriel-landim-silveira)
