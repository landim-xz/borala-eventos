# BoraLá! — Organizador de Eventos

Site de organização de eventos criado como projeto pessoal, para facilitar a criação, divulgação e controle de participantes de eventos no dia a dia.

🔗 **Site no ar:** https://boralaeventos.netlify.app/

## Funcionalidades

- Feed de eventos públicos, com categorias, filtros combinados e ordenação
- Criação e gerenciamento de eventos (públicos ou privados)
- Acesso a evento por código ou link de convite, mesmo sem login
- Confirmação de presença com fila de espera (waitlist) automática e manual
- QR Code dinâmico do evento
- Integração com Google Agenda e Google Maps
- Modo portaria / check-in, com busca rápida de participantes
- Exportação da lista de participantes em `.txt` e `.csv`
- Tema claro/escuro
- Sincronização de dados via npoint.io e persistência local (`localStorage` e cookies)
- E-mails automáticos opcionais via EmailJS

## Tecnologias

- HTML5
- CSS3
- JavaScript (vanilla, sem frameworks)
- Netlify (hospedagem)
- npoint.io (sincronização de dados em JSON)
- EmailJS (e-mails automáticos, opcional)

## Estrutura

```
borala-eventos/
├── index.html          # Página inicial e feed de eventos
├── criar-evento.html   # Criação de evento
├── meus-eventos.html   # Eventos do usuário
├── script.js           # Lógica completa da aplicação
└── style.css           # Estilos
```

## Como executar

Basta abrir o `index.html` no navegador, ou servir a pasta com qualquer servidor estático:

```bash
npx serve .
```

## Configuração

Antes de publicar sua própria versão, ajuste no início do `script.js`:

1. `CLOUD_JSON_URL` — link do seu JSON no [npoint.io](https://www.npoint.io/) para sincronizar os eventos.
2. `EMAILJS_CONFIG` — suas chaves do [EmailJS](https://www.emailjs.com/), se quiser e-mails automáticos.
3. `ADMIN_CREDENTIALS` — e-mail e senha do administrador. **Nunca publique a senha real em repositório público.**

## Autor

Gabriel Landim Silveira — [GitHub](https://github.com/landim-xz) · [LinkedIn](https://www.linkedin.com/in/gabriel-landim-silveira)
