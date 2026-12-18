/* =========================================================
   BoraLá! — Organizador de Eventos (versão Supabase)
   - Login/cadastro: Supabase Auth (nenhuma senha no código)
   - Dados: PostgreSQL no Supabase (events, rsvps, profiles)
   - Admin: profiles.is_admin no banco
   - Fila de espera FIFO, convite por código, QR Code,
     Google Agenda/Maps, check-in e exportação .TXT/.CSV
   ========================================================= */

// Projeto Supabase do BoraLá. A chave publicável pode ficar no front-end:
// quem protege os dados são as políticas RLS no banco. NUNCA coloque aqui
// a chave secreta (service_role / sb_secret_...).
const SUPABASE_URL = "https://pktgsiewnycdhbailxdu.supabase.co";
const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_geh06in4BaCNp6cTgjXBjw_agI_dPad";

// E-mails automáticos via EmailJS (opcional; desativado por padrão)
const EMAILJS_CONFIG = {
  enabled: true, // false para desativar envio de e-mails
  serviceId: "service_t90nwyj",
  templateId: "template_3bzg1gt",
  waitlistTemplateId: "SEU_TEMPLATE_ID",
  publicKey: "TMtg27Kvi4csyPa8P"
};

const SITE_CONTACTS = {
  phoneRaw: '',
  phoneFormatted: '',
  email: 'boralaeventosnet@gmail.com',
  gmailComposeUrl: 'https://mail.google.com/mail/?view=cm&fs=1&to=boralaeventosnet@gmail.com&su=Suporte%20BoraL%C3%A1!%20Eventos'
};

// localStorage guarda só preferências locais (tema e convite aberto).
// Sessão, usuários, eventos e presenças vivem no Supabase.
const STORAGE_KEYS = {
  THEME: 'borala_theme',
  GUEST_SESSION: 'borala_guest_code',
  GUEST_NAMES: 'borala_guest_confirmed_names'
};

const EVENT_CATEGORIES = [
  'Festa',
  'Show',
  'Churrasco',
  'Acadêmico/Workshop',
  'Esporte',
  'Reunião',
  'Geral',
  'Outros'
];

function normalizeEventCategory(cat) {
  if (!cat || typeof cat !== 'string') return 'Geral';
  return cat.trim() || 'Geral';
}

/* =========================================================
   Gerenciador de Cookies do Navegador
   ========================================================= */
function setBrowserCookie(name, value, days = 30) {
  const date = new Date();
  date.setTime(date.getTime() + days * 24 * 60 * 60 * 1000);
  const expires = "expires=" + date.toUTCString();
  document.cookie = `${name}=${encodeURIComponent(value)}; ${expires}; path=/; SameSite=Lax`;
}

function getBrowserCookie(name) {
  const nameEQ = name + "=";
  const ca = document.cookie.split(';');
  for (let i = 0; i < ca.length; i++) {
    let c = ca[i].trim();
    if (c.indexOf(nameEQ) === 0) {
      return decodeURIComponent(c.substring(nameEQ.length, c.length));
    }
  }
  return null;
}

function deleteBrowserCookie(name) {
  document.cookie = `${name}=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/; SameSite=Lax`;
}

function svgToDataUri(svgString) {
  return 'data:image/svg+xml;utf8,' + encodeURIComponent(svgString.trim());
}

// Biblioteca Completa de Ícones em Linha Única
const UI_ICONS = {
  logo: svgToDataUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="16" fill="#6B9E78"/><rect x="12" y="16" width="40" height="36" rx="8" fill="#FAF7F2" stroke="#2D3436" stroke-width="3"/><path d="M12 24 C12 19.5 15.5 16 20 16 H44 C48.5 16 52 19.5 52 24 V27 H12 Z" fill="#E85C70" stroke="#2D3436" stroke-width="3"/><circle cx="22" cy="15" r="3" fill="#2D3436"/><circle cx="42" cy="15" r="3" fill="#2D3436"/><polygon points="32,31 34.5,36 40,36.8 36,40.6 37,46 32,43.3 27,46 28,40.6 24,36.8 29.5,36" fill="#F4C563" stroke="#2D3436" stroke-width="2" stroke-linejoin="round"/></svg>`),
  calendar: svgToDataUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect x="6" y="12" width="52" height="46" rx="10" fill="#EAE6DF" stroke="#3B4447" stroke-width="3"/><path d="M6 22 C6 16.5 10.5 12 16 12 H48 C53.5 12 58 16.5 58 22 V26 H6 Z" fill="#5B9BD5" stroke="#3B4447" stroke-width="3"/><rect x="17" y="6" width="6" height="12" rx="3" fill="#3B4447"/><rect x="41" y="6" width="6" height="12" rx="3" fill="#3B4447"/><circle cx="20" cy="36" r="3.5" fill="#7F8C8D"/><circle cx="32" cy="36" r="3.5" fill="#7F8C8D"/><circle cx="44" cy="36" r="4.5" fill="#E67E22"/><circle cx="20" cy="47" r="3.5" fill="#7F8C8D"/><circle cx="32" cy="47" r="3.5" fill="#7F8C8D"/><circle cx="44" cy="47" r="3.5" fill="#7F8C8D"/></svg>`),
  clock: svgToDataUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><circle cx="32" cy="32" r="26" fill="#DCEBF2" stroke="#3B4447" stroke-width="3.5"/><polyline points="32,16 32,32 44,38" fill="none" stroke="#E85C70" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/><circle cx="32" cy="32" r="3.5" fill="#3B4447"/></svg>`),
  location: svgToDataUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><ellipse cx="32" cy="57" rx="12" ry="4" fill="rgba(0,0,0,0.18)"/><path d="M32 6 C19.8 6 10 15.8 10 28 C10 43.2 32 57 32 57 C32 57 54 43.2 54 28 C54 15.8 44.2 6 32 6 Z" fill="#E85C70" stroke="#3B4447" stroke-width="3"/><circle cx="32" cy="27" r="9" fill="#FFF8F0" stroke="#3B4447" stroke-width="3"/></svg>`),
  organizer: svgToDataUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><circle cx="32" cy="32" r="28" fill="#DED3F4" stroke="#3B4447" stroke-width="3"/><circle cx="32" cy="23" r="10" fill="#6C5CE7" stroke="#3B4447" stroke-width="3"/><path d="M14 52 C14 41 22 36 32 36 C42 36 50 41 50 52" fill="#6C5CE7" stroke="#3B4447" stroke-width="3" stroke-linecap="round"/></svg>`),
  key: svgToDataUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><circle cx="22" cy="32" r="14" fill="#F4C563" stroke="#3B4447" stroke-width="3.5"/><circle cx="20" cy="32" r="5" fill="#FFF"/><path d="M36 32 H58 V42 M48 32 V40" stroke="#3B4447" stroke-width="4" stroke-linecap="round"/></svg>`),
  globe: svgToDataUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><circle cx="32" cy="32" r="26" fill="#82C09A" stroke="#3B4447" stroke-width="3.5"/><ellipse cx="32" cy="32" rx="12" ry="26" fill="none" stroke="#3B4447" stroke-width="3"/><line x1="6" y1="32" x2="58" y2="32" stroke="#3B4447" stroke-width="3"/></svg>`),
  lock: svgToDataUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><path d="M20 28 V20 C20 13.4 25.4 8 32 8 C38.6 8 44 13.4 44 20 V28" fill="none" stroke="#3B4447" stroke-width="4"/><rect x="14" y="28" width="36" height="28" rx="8" fill="#E89980" stroke="#3B4447" stroke-width="3.5"/><circle cx="32" cy="42" r="4" fill="#3B4447"/></svg>`),
  sun: svgToDataUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><circle cx="32" cy="32" r="14" fill="#F5C453" stroke="#3B4447" stroke-width="3.5"/><g stroke="#F5C453" stroke-width="4" stroke-linecap="round"><line x1="32" y1="6" x2="32" y2="12"/><line x1="32" y1="52" x2="32" y2="58"/><line x1="6" y1="32" x2="12" y2="32"/><line x1="52" y1="32" x2="58" y2="32"/><line x1="14" y1="14" x2="18" y2="18"/><line x1="46" y1="46" x2="50" y2="50"/><line x1="50" y1="14" x2="46" y2="18"/><line x1="18" y1="46" x2="14" y2="50"/></g></svg>`),
  moon: svgToDataUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><path d="M42 46 C28 46 18 36 18 22 C18 16 20 11 24 8 C12 11 6 22 8 36 C10 48 21 56 34 56 C44 56 52 50 55 42 C51 45 47 46 42 46 Z" fill="#9BB8E8" stroke="#3B4447" stroke-width="3.5" stroke-linejoin="round"/></svg>`),
  crown: svgToDataUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><polygon points="8,48 12,20 25,32 32,14 39,32 52,20 56,48" fill="#F4C563" stroke="#3B4447" stroke-width="3.5" stroke-linejoin="round"/><rect x="8" y="48" width="48" height="7" rx="3" fill="#E69A3A" stroke="#3B4447" stroke-width="3"/><circle cx="32" cy="36" r="3.5" fill="#E85C70"/><circle cx="20" cy="39" r="3" fill="#5B9BD5"/><circle cx="44" cy="39" r="3" fill="#5B9BD5"/></svg>`),
  phone: svgToDataUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><path d="M18 10 H26 L31 22 L25 27 C28 34 33 39 40 42 L45 36 L57 41 V49 C57 54 51 57 45 55 C26 49 14 37 8 18 C6 12 10 10 18 10 Z" fill="#7BAE8E" stroke="#3B4447" stroke-width="3.5" stroke-linejoin="round"/></svg>`),
  shield: svgToDataUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><path d="M32 6 L54 14 V30 C54 45 44 54 32 58 C20 54 10 45 10 30 V14 Z" fill="#72A8C4" stroke="#3B4447" stroke-width="3.5" stroke-linejoin="round"/><polyline points="23,32 29,38 42,25" fill="none" stroke="#FFF" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/></svg>`),
  edit: svgToDataUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><polygon points="12,52 16,38 44,10 54,20 26,48" fill="#F4C563" stroke="#3B4447" stroke-width="3.5" stroke-linejoin="round"/><line x1="38" y1="16" x2="48" y2="26" stroke="#3B4447" stroke-width="3"/></svg>`),
  trash: svgToDataUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect x="16" y="18" width="32" height="38" rx="6" fill="#E85C70" stroke="#3B4447" stroke-width="3.5"/><path d="M10 18 H54 M24 18 V12 H40 V18" fill="none" stroke="#3B4447" stroke-width="3.5" stroke-linecap="round"/><line x1="26" y1="27" x2="26" y2="46" stroke="#FFF" stroke-width="3" stroke-linecap="round"/><line x1="38" y1="27" x2="38" y2="46" stroke="#FFF" stroke-width="3" stroke-linecap="round"/></svg>`),
  save: svgToDataUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><path d="M12 10 H46 L54 18 V54 H12 Z" fill="#7BAE8E" stroke="#3B4447" stroke-width="3.5" stroke-linejoin="round"/><rect x="20" y="10" width="22" height="16" fill="#FFF" stroke="#3B4447" stroke-width="3"/><rect x="18" y="34" width="28" height="20" rx="3" fill="#FFF" stroke="#3B4447" stroke-width="3"/></svg>`),
  doc: svgToDataUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect x="14" y="8" width="36" height="48" rx="6" fill="#EAE6DF" stroke="#3B4447" stroke-width="3.5"/><line x1="22" y1="22" x2="42" y2="22" stroke="#3B4447" stroke-width="3.5" stroke-linecap="round"/><line x1="22" y1="32" x2="42" y2="32" stroke="#3B4447" stroke-width="3.5" stroke-linecap="round"/><line x1="22" y1="42" x2="34" y2="42" stroke="#3B4447" stroke-width="3.5" stroke-linecap="round"/></svg>`),
  download: svgToDataUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect x="10" y="42" width="44" height="12" rx="4" fill="#72A8C4" stroke="#3B4447" stroke-width="3.5"/><line x1="32" y1="10" x2="32" y2="38" stroke="#3B4447" stroke-width="4.5" stroke-linecap="round"/><polyline points="20,28 32,40 44,28" fill="none" stroke="#3B4447" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/></svg>`),
  search: svgToDataUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><circle cx="27" cy="27" r="17" fill="#DCEBF2" stroke="#3B4447" stroke-width="4"/><line x1="40" y1="40" x2="54" y2="54" stroke="#3B4447" stroke-width="5.5" stroke-linecap="round"/></svg>`),
  mail: svgToDataUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect x="8" y="14" width="48" height="36" rx="6" fill="#FAF7F2" stroke="#3B4447" stroke-width="3.5"/><polyline points="8,18 32,36 56,18" fill="none" stroke="#E85C70" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></svg>`),
  pointer: svgToDataUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><circle cx="32" cy="24" r="14" fill="#82C09A" stroke="none"/><path d="M28 22 V48 C28 52 36 52 36 48 V22 C36 18 28 18 28 22 Z" fill="#F4C563" stroke="#3B4447" stroke-width="3.5"/></svg>`),
  range: svgToDataUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><line x1="10" y1="32" x2="54" y2="32" stroke="#3B4447" stroke-width="4" stroke-linecap="round"/><polyline points="22,20 10,32 22,44" fill="none" stroke="#5B9BD5" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/><polyline points="42,20 54,32 42,44" fill="none" stroke="#E85C70" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/></svg>`),
  chevLeft: svgToDataUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><polyline points="40,14 22,32 40,50" fill="none" stroke="#3B4447" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/></svg>`),
  chevRight: svgToDataUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><polyline points="24,14 42,32 24,50" fill="none" stroke="#3B4447" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/></svg>`),
  close: svgToDataUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><line x1="16" y1="16" x2="48" y2="48" stroke="#3B4447" stroke-width="6" stroke-linecap="round"/><line x1="48" y1="16" x2="16" y2="48" stroke="#3B4447" stroke-width="6" stroke-linecap="round"/></svg>`),
  userPlus: svgToDataUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><circle cx="26" cy="22" r="10" fill="#82C09A" stroke="#3B4447" stroke-width="3.5"/><path d="M10 50 C10 39 17 34 26 34 C35 34 42 39 42 50" fill="#82C09A" stroke="#3B4447" stroke-width="3.5" stroke-linecap="round"/><line x1="50" y1="24" x2="50" y2="40" stroke="#3B4447" stroke-width="4.5" stroke-linecap="round"/><line x1="42" y1="32" x2="58" y2="32" stroke="#3B4447" stroke-width="4.5" stroke-linecap="round"/></svg>`),
  userMinus: svgToDataUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><circle cx="26" cy="22" r="10" fill="#E89980" stroke="#3B4447" stroke-width="3.5"/><path d="M10 50 C10 39 17 34 26 34 C35 34 42 39 42 50" fill="#E89980" stroke="#3B4447" stroke-width="3.5" stroke-linecap="round"/><line x1="42" y1="32" x2="58" y2="32" stroke="#D9534F" stroke-width="5" stroke-linecap="round"/></svg>`),
  ban: svgToDataUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><circle cx="32" cy="32" r="24" fill="#F7D6DA" stroke="#D9534F" stroke-width="5"/><line x1="15" y1="15" x2="49" y2="49" stroke="#D9534F" stroke-width="5" stroke-linecap="round"/></svg>`),
  switchUser: svgToDataUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><path d="M14 24 H50 L40 14" fill="none" stroke="#5B9BD5" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/><path d="M50 40 H14 L24 50" fill="none" stroke="#7BAE8E" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/></svg>`),
  copy: svgToDataUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect x="12" y="10" width="28" height="34" rx="5" fill="#72A8C4" stroke="#2D3436" stroke-width="3.5"/><rect x="24" y="20" width="28" height="34" rx="5" fill="#FAF7F2" stroke="#2D3436" stroke-width="3.5"/><line x1="30" y1="31" x2="46" y2="31" stroke="#2D3436" stroke-width="3" stroke-linecap="round"/><line x1="30" y1="39" x2="42" y2="39" stroke="#2D3436" stroke-width="3" stroke-linecap="round"/></svg>`),
  qrCode: svgToDataUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect x="8" y="8" width="20" height="20" rx="3" fill="#FAF7F2" stroke="#2D3436" stroke-width="3.5"/><rect x="14" y="14" width="8" height="8" fill="#2D3436"/><rect x="36" y="8" width="20" height="20" rx="3" fill="#FAF7F2" stroke="#2D3436" stroke-width="3.5"/><rect x="42" y="14" width="8" height="8" fill="#2D3436"/><rect x="8" y="36" width="20" height="20" rx="3" fill="#FAF7F2" stroke="#2D3436" stroke-width="3.5"/><rect x="14" y="42" width="8" height="8" fill="#2D3436"/><rect x="36" y="36" width="9" height="9" fill="#2D3436"/><rect x="47" y="47" width="9" height="9" fill="#2D3436"/><rect x="47" y="36" width="9" height="5" fill="#6B9E78"/><rect x="36" y="47" width="5" height="9" fill="#6B9E78"/></svg>`),
  link: svgToDataUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><path d="M26 38 C20 44 14 44 10 40 C6 36 6 30 12 24 L22 14 C28 8 36 8 40 12" fill="none" stroke="#2D3436" stroke-width="4.5" stroke-linecap="round"/><path d="M38 26 C44 20 50 20 54 24 C58 28 58 34 52 40 L42 50 C36 56 28 56 24 52" fill="none" stroke="#5B9BD5" stroke-width="4.5" stroke-linecap="round"/><line x1="22" y1="42" x2="42" y2="22" stroke="#2D3436" stroke-width="4.5" stroke-linecap="round"/></svg>`),
  check: svgToDataUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><circle cx="32" cy="32" r="26" fill="#DCECE0" stroke="#2D3436" stroke-width="3.5"/><polyline points="18,33 28,43 46,21" fill="none" stroke="#4D805B" stroke-width="5.5" stroke-linecap="round" stroke-linejoin="round"/></svg>`),
  waitlist: svgToDataUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><circle cx="32" cy="32" r="26" fill="#F7EAC4" stroke="#2D3436" stroke-width="3.5"/><polyline points="32,16 32,33 44,40" fill="none" stroke="#C88A2B" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/></svg>`),
  tag: svgToDataUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><path d="M10 30 V12 H28 L54 38 L36 56 Z" fill="#E3D6F6" stroke="#2D3436" stroke-width="3.5" stroke-linejoin="round"/><circle cx="20" cy="22" r="4" fill="#2D3436"/></svg>`)
};

// 12 Ícones Ilustrados dos Cartões em Linha Única
const EVENT_STICKERS = {
  coffee: { label: 'Café & Conversa', src: svgToDataUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><path d="M46 26 H52 C56 26 58 29 58 33 C58 37 56 40 52 40 H46" fill="none" stroke="#3B4447" stroke-width="4"/><path d="M12 22 H46 V38 C46 47 39 52 29 52 C19 52 12 47 12 38 Z" fill="#D99B78" stroke="#3B4447" stroke-width="3.5"/><ellipse cx="29" cy="22" rx="17" ry="5" fill="#6F4E37" stroke="#3B4447" stroke-width="3"/><path d="M8 54 H52" stroke="#3B4447" stroke-width="4" stroke-linecap="round"/><path d="M23 12 Q25 7 23 4 M35 12 Q37 7 35 4" stroke="#E07A5F" stroke-width="3" fill="none" stroke-linecap="round"/></svg>`) },
  party: { label: 'Festa & Celebração', src: svgToDataUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><polygon points="14,54 26,16 48,38" fill="#F4C563" stroke="#3B4447" stroke-width="3.5" stroke-linejoin="round"/><line x1="21" y1="31" x2="33" y2="43" stroke="#E85C70" stroke-width="4"/><circle cx="46" cy="16" r="4" fill="#6C5CE7"/><circle cx="54" cy="28" r="3.5" fill="#E85C70"/><circle cx="36" cy="10" r="3" fill="#5B9BD5"/></svg>`) },
  pizza: { label: 'Pizza & Lanche', src: svgToDataUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><path d="M12 16 C26 8 44 12 54 26 L18 56 Z" fill="#F7D070" stroke="#3B4447" stroke-width="3.5" stroke-linejoin="round"/><path d="M12 16 C26 8 44 12 54 26" fill="none" stroke="#D98A4E" stroke-width="7" stroke-linecap="round"/><circle cx="28" cy="28" r="4.5" fill="#D9534F"/><circle cx="38" cy="30" r="4" fill="#D9534F"/><circle cx="26" cy="40" r="4" fill="#D9534F"/></svg>`) },
  gaming: { label: 'Videogames & LAN', src: svgToDataUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect x="8" y="20" width="48" height="28" rx="14" fill="#A29BFE" stroke="#3B4447" stroke-width="3.5"/><path d="M22 29 V39 M17 34 H27" stroke="#FFF" stroke-width="4" stroke-linecap="round"/><circle cx="44" cy="31" r="3.5" fill="#FF7675"/><circle cx="38" cy="37" r="3.5" fill="#FFEAA7"/></svg>`) },
  music: { label: 'Música & Show', src: svgToDataUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><path d="M24 46 V16 L50 10 V40" fill="none" stroke="#3B4447" stroke-width="4" stroke-linejoin="round"/><circle cx="18" cy="46" r="8" fill="#E85C70" stroke="#3B4447" stroke-width="3.5"/><circle cx="44" cy="40" r="8" fill="#5B9BD5" stroke="#3B4447" stroke-width="3.5"/></svg>`) },
  camping: { label: 'Ar Livre & Parque', src: svgToDataUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><polygon points="8,52 32,12 56,52" fill="#7BAE8E" stroke="#3B4447" stroke-width="3.5" stroke-linejoin="round"/><polygon points="24,52 32,34 40,52" fill="#F4C563" stroke="#3B4447" stroke-width="3" stroke-linejoin="round"/><circle cx="48" cy="16" r="6" fill="#F7D070"/></svg>`) },
  cinema: { label: 'Cinema & Filme', src: svgToDataUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect x="10" y="22" width="44" height="32" rx="6" fill="#E85C70" stroke="#3B4447" stroke-width="3.5"/><path d="M10 22 L54 14 L52 8 L8 16 Z" fill="#5B9BD5" stroke="#3B4447" stroke-width="3.5" stroke-linejoin="round"/><polygon points="28,31 28,45 41,38" fill="#FFF"/></svg>`) },
  bbq: { label: 'Churrasco & Amigos', src: svgToDataUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><path d="M12 28 H52 C52 41 43 48 32 48 C21 48 12 41 12 28 Z" fill="#4A5559" stroke="#3B4447" stroke-width="3.5"/><line x1="24" y1="47" x2="18" y2="58" stroke="#3B4447" stroke-width="4" stroke-linecap="round"/><line x1="40" y1="47" x2="46" y2="58" stroke="#3B4447" stroke-width="4" stroke-linecap="round"/><path d="M24 22 C24 14 29 14 29 8 M36 22 C36 14 41 14 41 8" stroke="#E85C70" stroke-width="4" fill="none" stroke-linecap="round"/></svg>`) },
  code: { label: 'Estudos & Tech', src: svgToDataUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect x="10" y="14" width="44" height="30" rx="5" fill="#72A8C4" stroke="#3B4447" stroke-width="3.5"/><path d="M4 48 H60 L54 54 H10 Z" fill="#B2BEC3" stroke="#3B4447" stroke-width="3.5" stroke-linejoin="round"/><path d="M25 24 L19 29 L25 34 M39 24 L45 29 L39 34" fill="none" stroke="#FFF" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/></svg>`) },
  sports: { label: 'Esportes & Treino', src: svgToDataUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><circle cx="32" cy="32" r="24" fill="#F4A261" stroke="#3B4447" stroke-width="3.5"/><path d="M8 32 H56 M32 8 V56 M15 15 C25 25 25 39 15 49 M49 15 C39 25 39 39 49 49" fill="none" stroke="#3B4447" stroke-width="3"/></svg>`) },
  car: { label: 'Encontro & Carros', src: svgToDataUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><path d="M10 36 L18 22 H46 L54 36 H58 V48 H6 V36 Z" fill="#5B9BD5" stroke="#3B4447" stroke-width="3.5" stroke-linejoin="round"/><circle cx="18" cy="48" r="7" fill="#2D3436" stroke="#FFF" stroke-width="2"/><circle cx="46" cy="48" r="7" fill="#2D3436" stroke="#FFF" stroke-width="2"/><rect x="20" y="26" width="24" height="8" rx="2" fill="#DCEBF2"/></svg>`) },
  boardgames: { label: 'Jogos de Tabuleiro', src: svgToDataUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect x="12" y="12" width="40" height="40" rx="9" fill="#FFF" stroke="#3B4447" stroke-width="3.5"/><circle cx="22" cy="22" r="4" fill="#E85C70"/><circle cx="42" cy="22" r="4" fill="#5B9BD5"/><circle cx="32" cy="32" r="4" fill="#6C5CE7"/><circle cx="22" cy="42" r="4" fill="#5B9BD5"/><circle cx="42" cy="42" r="4" fill="#E85C70"/></svg>`) }
};

function getStickerSrc(stickerKey) {
  if (EVENT_STICKERS[stickerKey]) return EVENT_STICKERS[stickerKey].src;
  return EVENT_STICKERS.party.src;
}

/* =========================================================
   Camada de dados Supabase (Auth + PostgreSQL)
   - Login/cadastro pelo Supabase Auth (sem senha no código)
   - Admin = profiles.is_admin
   - Eventos em `events`, presença/fila/check-in em `rsvps`
   - A UI continua usando o objeto de evento "legado" em cache;
     smartUpdateEvent() traduz as mudanças para o banco.
   ========================================================= */
const sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY);

let currentProfile = null; // { id, name, email, isAdmin, receiveEmails }
let profilesCache = [];
let eventsCache = [];
let dataLoadPromise = null;

function mapProfile(row) {
  if (!row) return null;
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    isAdmin: !!row.is_admin,
    receiveEmails: row.receive_emails !== false,
    permissions: row.is_admin
      ? { canViewPrivate: true, canEditEvents: true, canDeleteEvents: true, canManageAttendees: true }
      : { canViewPrivate: false, canEditEvents: false, canDeleteEvents: false, canManageAttendees: false }
  };
}

function profileById(id) {
  return profilesCache.find((p) => p.id === id) || null;
}

function rsvpDisplayName(r) {
  if (r.display_name) return r.display_name;
  if (r.user_id) {
    const p = profileById(r.user_id);
    return p ? p.name : 'Participante';
  }
  return r.guest_name ? `${r.guest_name} (Convidado)` : 'Convidado';
}

// Linha do banco -> objeto que a UI já sabe desenhar
function mapEventRow(row, rsvps) {
  const mine = (rsvps || [])
    .filter((r) => r.event_id === row.id)
    .sort((a, b) => new Date(a.created_at) - new Date(b.created_at));
  const confirmed = mine.filter((r) => r.status === 'confirmed');
  const waitlist = mine.filter((r) => r.status === 'waitlist');
  const owner = profileById(row.owner_id);

  let dates = Array.isArray(row.dates) ? row.dates : [];
  let time = row.event_time || '19:00';
  if (!dates.length && row.starts_at) {
    dates = [String(row.starts_at).slice(0, 10)];
    if (!row.event_time) time = String(row.starts_at).slice(11, 16) || time;
  }

  const attendeeTimestamps = {};
  confirmed.forEach((r) => { attendeeTimestamps[rsvpDisplayName(r)] = r.created_at; });

  return {
    id: row.id,
    ownerId: row.owner_id,
    createdAt: row.created_at ? new Date(row.created_at).getTime() : Date.now(),
    code: row.invite_code || '',
    title: row.title || '',
    category: row.category || 'Geral',
    dates,
    time,
    daySchedules: row.day_schedules || {},
    maxAttendees: Number(row.capacity || 0),
    location: row.location || '',
    description: row.description || '',
    privacy: row.privacy === 'invite' ? 'private' : 'public',
    hostName: row.host_name || (owner ? owner.name : 'Organizador'),
    hostEmail: owner ? owner.email : '',
    theme: row.theme || 'card-theme-sage',
    border: row.border || 'card-border-solid',
    pattern: row.pattern || 'card-pattern-dots',
    sticker: row.sticker || 'party',
    attendees: confirmed.map(rsvpDisplayName),
    attendeeTimestamps,
    checkIns: confirmed.filter((r) => r.checked_in).map(rsvpDisplayName),
    waitlist: waitlist.map((r) => ({
      id: r.id,
      userId: r.user_id || null,
      name: rsvpDisplayName(r),
      email: r.user_id && profileById(r.user_id) ? profileById(r.user_id).email : '',
      timestamp: r.created_at
    })),
    bannedAttendees: Array.isArray(row.banned_attendees) ? row.banned_attendees : [],
    _rsvps: mine
  };
}

// Objeto da UI -> linha do banco
function eventToRow(ev) {
  const dates = ev.dates || [];
  const time = ev.time || '19:00';
  const full = {
    title: ev.title,
    description: ev.description || null,
    category: normalizeEventCategory(ev.category),
    privacy: ev.privacy === 'public' ? 'public' : 'invite',
    invite_code: (ev.code || '').toUpperCase() || null,
    starts_at: dates.length ? `${dates[0]}T${time}:00-03:00` : null,
    location: ev.location || null,
    capacity: Math.max(0, Number(ev.maxAttendees || 0)),
    host_name: ev.hostName || null,
    dates,
    event_time: time,
    day_schedules: ev.daySchedules || {},
    theme: ev.theme || null,
    border: ev.border || null,
    pattern: ev.pattern || null,
    sticker: ev.sticker || null,
    banned_attendees: ev.bannedAttendees || []
  };
  const core = { ...full };
  ['host_name', 'dates', 'event_time', 'day_schedules', 'theme', 'border', 'pattern', 'sticker', 'banned_attendees']
    .forEach((k) => delete core[k]);
  return { full, core };
}

function isMissingColumnError(error) {
  return error && (error.code === 'PGRST204' || error.code === '42703' ||
    /column|schema cache/i.test(error.message || ''));
}

async function insertEventRow(ev, ownerId) {
  const { full, core } = eventToRow(ev);
  let res = await sb.from('events').insert({ ...full, owner_id: ownerId }).select().single();
  if (res.error && isMissingColumnError(res.error)) {
    console.warn('Colunas extras ausentes: execute o schema-extra.sql no Supabase.');
    res = await sb.from('events').insert({ ...core, owner_id: ownerId }).select().single();
  }
  if (res.error) throw res.error;
  return res.data;
}

async function updateEventRow(ev) {
  const { full, core } = eventToRow(ev);
  let res = await sb.from('events').update(full).eq('id', ev.id);
  if (res.error && isMissingColumnError(res.error)) {
    console.warn('Colunas extras ausentes: execute o schema-extra.sql no Supabase.');
    res = await sb.from('events').update(core).eq('id', ev.id);
  }
  if (res.error) throw res.error;
}

async function fetchProfile(userId) {
  for (let attempt = 0; attempt < 3; attempt++) {
    const { data, error } = await sb.from('profiles').select('*').eq('id', userId).maybeSingle();
    if (!error && data) return mapProfile(data);
    await new Promise((r) => setTimeout(r, 600));
  }
  return null;
}

async function loadDataFromSupabase() {
  if (dataLoadPromise) return dataLoadPromise;
  dataLoadPromise = (async () => {
    showSyncIndicator('syncing');
    try {
      const { data: sessionData } = await sb.auth.getSession();
      const authUser = sessionData?.session?.user || null;

      if (authUser) {
        currentProfile = await fetchProfile(authUser.id);
        if (!currentProfile) {
          currentProfile = mapProfile({
            id: authUser.id,
            name: authUser.user_metadata?.name || authUser.email.split('@')[0],
            email: authUser.email,
            is_admin: false
          });
        }
        const { data: profiles } = await sb.from('profiles').select('*').order('name');
        profilesCache = (profiles || []).map(mapProfile);
        if (!profilesCache.some((p) => p.id === currentProfile.id)) profilesCache.push(currentProfile);
      } else {
        currentProfile = null;
        profilesCache = [];
      }

      const [{ data: eventRows, error: evError }, { data: rsvpRows }] = await Promise.all([
        sb.from('events').select('*').order('created_at', { ascending: false }),
        sb.from('rsvps').select('*').order('created_at', { ascending: true })
      ]);
      if (evError) throw evError;

      eventsCache = (eventRows || []).map((row) => mapEventRow(row, rsvpRows || []));

      // Convidado com código salvo: traz o evento privado pela função RPC.
      const guestCode = localStorage.getItem(STORAGE_KEYS.GUEST_SESSION);
      if (guestCode && !eventsCache.some((e) => e.code.toUpperCase() === guestCode.toUpperCase())) {
        const invited = await fetchEventByInviteCode(guestCode);
        if (invited) eventsCache.unshift(invited);
      }

      showSyncIndicator('synced');
    } catch (err) {
      console.warn('Erro ao carregar dados do Supabase:', err);
      showSyncIndicator('offline');
    } finally {
      dataLoadPromise = null;
    }
    return eventsCache;
  })();
  return dataLoadPromise;
}

async function fetchEventByInviteCode(code) {
  const { data, error } = await sb.rpc('get_event_by_invite', { p_code: code });
  if (error || !data || !data.event) return null;
  return mapEventRow(data.event, data.rsvps || []);
}

function getUsersList() {
  return profilesCache;
}

function saveUsersList() {
  // Usuários vivem no Supabase Auth/profiles; nada para salvar localmente.
}

function getCurrentUser() {
  return currentProfile;
}

async function toggleCurrentUserEmailOptIn(wantsEmails) {
  const user = getCurrentUser();
  if (!user) return;
  user.receiveEmails = !!wantsEmails;
  const { error } = await sb.from('profiles')
    .update({ receive_emails: !!wantsEmails }).eq('id', user.id);
  if (error) console.warn('Não foi possível salvar a preferência de e-mail:', error.message);
  showToast(
    wantsEmails
      ? 'Notificações por e-mail ativadas para sua conta!'
      : 'Você optou por não receber e-mails automáticos de alteração.'
  );
}

function isMasterAdmin(user = getCurrentUser()) {
  return !!user && !!user.isAdmin;
}

function isAdminUser(user = getCurrentUser()) {
  return !!user && !!user.isAdmin;
}

function hasAdminPermission(permKey, user = getCurrentUser()) {
  return !!user && !!user.isAdmin;
}

function isEventCreator(ev, user = getCurrentUser()) {
  if (!user || !ev) return false;
  if (ev.ownerId && ev.ownerId === user.id) return true;
  return !!ev.hostEmail && ev.hostEmail.toLowerCase() === user.email.toLowerCase();
}

function canEditSpecificEvent(ev, user = getCurrentUser()) {
  return isEventCreator(ev, user) || isAdminUser(user);
}

function canDeleteSpecificEvent(ev, user = getCurrentUser()) {
  return isEventCreator(ev, user) || isAdminUser(user);
}

function canManageEventAttendees(ev, user = getCurrentUser()) {
  return isEventCreator(ev, user) || isAdminUser(user);
}

function ensureAdminAccountExists() {
  // Admin agora é profiles.is_admin no banco; nenhuma conta é criada no código.
}

/* Contas salvas/troca rápida foram removidas: a sessão é do Supabase Auth. */
function getSavedAccounts() { return []; }
function saveAccountToDevice() {}
async function switchSavedAccount(email) {
  closeAccountSwitcherModal();
  openHeaderModal('login');
  const input = document.getElementById('authEmail');
  if (input && email) input.value = email;
  showToast('Entre com e-mail e senha para trocar de conta.');
}
function removeSavedAccountFromDevice() {}

function showSyncIndicator(state) {
  const badge = document.getElementById('syncStatusBadge');
  if (!badge) return;
  badge.classList.add('visible');
  if (state === 'syncing') {
    badge.textContent = 'Sincronizando...';
  } else if (state === 'synced') {
    badge.textContent = 'Nuvem Atualizada';
    setTimeout(() => {
      if (badge.textContent === 'Nuvem Atualizada') badge.classList.remove('visible');
    }, 2500);
  } else if (state === 'offline') {
    badge.textContent = 'Sem conexão com o Supabase';
  } else {
    badge.classList.remove('visible');
  }
}

async function syncFromCloudJSON() {
  return loadDataFromSupabase();
}

async function pushToCloudJSON() {
  // Escritas vão direto às tabelas; não há mais JSON na nuvem para enviar.
}

function getInitialEvents() {
  return eventsCache;
}

/* saveEvents é chamado ao criar (lista com evento novo) e ao excluir
   (lista sem o evento). Traduzimos a diferença para INSERT/DELETE. */
async function saveEvents(events) {
  const user = getCurrentUser();
  const cachedIds = new Set(eventsCache.map((e) => e.id));
  const nextIds = new Set(events.map((e) => e.id));

  for (const ev of events) {
    if (!cachedIds.has(ev.id)) {
      if (!user) throw new Error('Faça login para criar eventos.');
      const row = await insertEventRow(ev, user.id);
      // O organizador já entra confirmado, como na versão original.
      const { error } = await sb.from('rsvps').insert({
        event_id: row.id, user_id: user.id, display_name: user.name, status: 'confirmed'
      });
      if (error && !isMissingColumnError(error)) console.warn('RSVP do organizador:', error.message);
      if (error && isMissingColumnError(error)) {
        await sb.from('rsvps').insert({ event_id: row.id, user_id: user.id, status: 'confirmed' });
      }
    }
  }

  for (const ev of eventsCache) {
    if (!nextIds.has(ev.id)) {
      const { error } = await sb.from('events').delete().eq('id', ev.id);
      if (error) throw error;
    }
  }

  await loadDataFromSupabase();
  return eventsCache;
}

/* Aplica a mutação da UI num evento e sincroniza a diferença:
   campos do evento, confirmados, fila, check-ins e banidos. */
async function smartUpdateEvent(eventId, mutatorFn) {
  const idx = eventsCache.findIndex((e) => e.id === eventId);
  if (idx === -1) return null;

  const before = JSON.parse(JSON.stringify(eventsCache[idx]));
  const ev = eventsCache[idx];
  await mutatorFn(ev);

  try {
    await persistEventDiff(before, ev);
  } catch (err) {
    console.warn('Erro ao salvar no Supabase:', err);
    showToast('Não foi possível salvar. Verifique sua conexão/permissão e tente de novo.');
    await loadDataFromSupabase();
    refreshAllViews();
    return null;
  }

  await loadDataFromSupabase();
  return eventsCache.find((e) => e.id === eventId) || ev;
}

function rsvpSnapshot(ev) {
  const map = new Map();
  (ev.attendees || []).forEach((name) => map.set(name.toLowerCase(), { name, status: 'confirmed' }));
  (ev.waitlist || []).forEach((w) => map.set(w.name.toLowerCase(), { name: w.name, status: 'waitlist' }));
  return map;
}

async function persistEventDiff(before, ev) {
  const user = getCurrentUser();
  const manager = canManageEventAttendees(before, user);

  // 1) Campos do evento (só dono/admin consegue; RLS garante no banco)
  const fieldKeys = ['title', 'category', 'privacy', 'code', 'dates', 'time', 'daySchedules',
    'maxAttendees', 'location', 'hostName', 'description', 'theme', 'sticker', 'border',
    'pattern', 'bannedAttendees'];
  const fieldsChanged = fieldKeys.some(
    (k) => JSON.stringify(before[k]) !== JSON.stringify(ev[k])
  );
  if (fieldsChanged && manager) await updateEventRow(ev);

  // 2) Diferenças de presença/fila
  const beforeMap = rsvpSnapshot(before);
  const afterMap = rsvpSnapshot(ev);
  const rawByName = new Map();
  (before._rsvps || []).forEach((r) => rawByName.set(rsvpDisplayName(r).toLowerCase(), r));

  let removedConfirmed = false;

  for (const [key, entry] of beforeMap) {
    if (afterMap.has(key)) continue;
    const raw = rawByName.get(key);
    if (entry.status === 'confirmed') removedConfirmed = true;
    if (!raw) continue;
    if (!manager && !raw.user_id && getGuestCode()) {
      const { error } = await sb.rpc('guest_cancel', { p_code: ev.code, p_name: entry.name });
      if (error) throw error;
    } else {
      const { error } = await sb.from('rsvps').delete().eq('id', raw.id);
      if (error) throw error;
    }
  }

  for (const [key, entry] of afterMap) {
    const prev = beforeMap.get(key);
    if (!prev) {
      await insertRsvpFromUI(ev, entry, manager);
    } else if (prev.status !== entry.status) {
      const raw = rawByName.get(key);
      if (raw && manager) {
        const { error } = await sb.from('rsvps').update({ status: entry.status }).eq('id', raw.id);
        if (error) throw error;
      }
      // Sem ser gerente, a promoção é feita pela RPC abaixo (FIFO no banco).
    }
  }

  // 3) Check-ins
  const beforeCheck = new Set((before.checkIns || []).map((c) => c.toLowerCase()));
  const afterCheck = new Set((ev.checkIns || []).map((c) => c.toLowerCase()));
  for (const key of new Set([...beforeCheck, ...afterCheck])) {
    if (beforeCheck.has(key) === afterCheck.has(key)) continue;
    const raw = rawByName.get(key);
    if (!raw) continue;
    const { error } = await sb.from('rsvps')
      .update({ checked_in: afterCheck.has(key) }).eq('id', raw.id);
    if (error) throw error;
  }

  // 4) Abriu vaga (ou limite aumentou): o banco promove a fila em FIFO.
  const capacityGrew = Number(ev.maxAttendees || 0) > Number(before.maxAttendees || 0) ||
    (Number(before.maxAttendees || 0) > 0 && Number(ev.maxAttendees || 0) === 0);
  if (removedConfirmed || capacityGrew) {
    const { error } = await sb.rpc('promote_waitlist', { p_event_id: ev.id });
    if (error) console.warn('promote_waitlist:', error.message);
  }
}

async function insertRsvpFromUI(ev, entry, manager) {
  const user = getCurrentUser();
  const isGuestLabel = /\(Convidado\)\s*$/i.test(entry.name);

  if (user && !manager && entry.name.toLowerCase() === user.name.toLowerCase()) {
    let res = await sb.from('rsvps').insert({
      event_id: ev.id, user_id: user.id, display_name: user.name, status: entry.status
    });
    if (res.error && isMissingColumnError(res.error)) {
      res = await sb.from('rsvps').insert({ event_id: ev.id, user_id: user.id, status: entry.status });
    }
    if (res.error) throw res.error;
    return;
  }

  if (!manager && isGuestLabel) {
    const clean = entry.name.replace(/\s*\(Convidado\)\s*$/i, '').trim();
    const { error } = await sb.rpc('guest_rsvp', { p_code: ev.code, p_name: clean });
    if (error) throw error;
    return;
  }

  if (manager) {
    // Organizador adicionando nomes (inclusive o próprio, se ainda não estava).
    if (user && entry.name.toLowerCase() === user.name.toLowerCase()) {
      let res = await sb.from('rsvps').insert({
        event_id: ev.id, user_id: user.id, display_name: user.name, status: entry.status
      });
      if (res.error && isMissingColumnError(res.error)) {
        res = await sb.from('rsvps').insert({ event_id: ev.id, user_id: user.id, status: entry.status });
      }
      if (!res.error) return;
    }
    const { error } = await sb.rpc('manager_add_rsvp', {
      p_event_id: ev.id, p_name: entry.name, p_status: entry.status
    });
    if (error) throw error;
    return;
  }

  throw new Error('Sem permissão para adicionar esta presença.');
}

/* =========================================================
   Disparo de E-mails Automáticos via EmailJS (Alterações + Fila de Espera)
   ========================================================= */
function detectEventChangesSummary(oldEv, newEv) {
  const changes = [];
  if (oldEv.title !== newEv.title) {
    changes.push(`Nome alterado de "${oldEv.title}" para "${newEv.title}"`);
  }
  if (normalizeEventCategory(oldEv.category) !== normalizeEventCategory(newEv.category)) {
    changes.push(`Categoria alterada para: ${normalizeEventCategory(newEv.category)}`);
  }
  const oldDates = formatMultiDates(oldEv.dates || []);
  const newDates = formatMultiDates(newEv.dates || []);
  if (oldDates !== newDates) {
    changes.push(`Datas alteradas para: ${newDates}`);
  }
  if (
    oldEv.time !== newEv.time ||
    JSON.stringify(oldEv.daySchedules || {}) !== JSON.stringify(newEv.daySchedules || {})
  ) {
    changes.push(`Horários atualizados (Horário base: ${newEv.time})`);
  }
  if (oldEv.location !== newEv.location) {
    changes.push(`Local alterado para: "${newEv.location}"`);
  }
  if (oldEv.description !== newEv.description) {
    changes.push(`Descrição atualizada`);
  }
  if (Number(oldEv.maxAttendees || 0) !== Number(newEv.maxAttendees || 0)) {
    const lim = Number(newEv.maxAttendees || 0);
    changes.push(`Limite de convidados alterado para: ${lim > 0 ? lim + ' vagas' : 'Ilimitado'}`);
  }
  if (oldEv.privacy !== newEv.privacy) {
    changes.push(`Privacidade alterada para: ${newEv.privacy === 'public' ? 'Público' : 'Só Convite'}`);
  }
  return changes;
}

async function notifyAttendeesOfEventChanges(oldEv, newEv) {
  const changesList = detectEventChangesSummary(oldEv, newEv);
  if (changesList.length === 0) return;

  const changesSummaryText = changesList.join(' | ');
  const allUsers = getUsersList();
  const attendees = newEv.attendees || [];

  const recipients = [];
  attendees.forEach((attName) => {
    const cleanName = attName.replace(/\s*\((Organizador|Convidado).*?\)\s*/i, '').trim().toLowerCase();
    const matchedUser = allUsers.find((u) => u.name.trim().toLowerCase() === cleanName);
    if (matchedUser && matchedUser.email && matchedUser.receiveEmails !== false) {
      recipients.push({ name: matchedUser.name, email: matchedUser.email });
    }
  });

  if (recipients.length === 0) {
    showToast('Alterações salvas! (Nenhum inscrito com notificações por e-mail ativas).');
    return;
  }

  if (EMAILJS_CONFIG.enabled && EMAILJS_CONFIG.serviceId !== "SEU_SERVICE_ID") {
    for (const rec of recipients) {
      try {
        await fetch('https://api.emailjs.com/api/v1.0/email/send', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            service_id: EMAILJS_CONFIG.serviceId,
            template_id: EMAILJS_CONFIG.templateId,
            user_id: EMAILJS_CONFIG.publicKey,
            template_params: {
              to_name: rec.name,
              to_email: rec.email,
              event_title: newEv.title,
              event_code: newEv.code,
              organizer_name: newEv.hostName,
              changes_summary: changesSummaryText
            }
          })
        });
      } catch (err) {
        console.warn('Falha ao enviar e-mail via EmailJS:', err);
      }
    }
    showToast(`E-mail automático enviado para ${recipients.length} inscrito(s) com notificações ativas!`);
  } else {
    showToast(`Alterações salvas! (${recipients.length} inscrito(s) apto(s) para receber aviso por e-mail).`);
  }
}

// Tarefa 10: Disparo automático do EmailJS ao promover alguém da Fila de Espera
async function notifyWaitlistPromotion(promotedEntry, ev) {
  if (!promotedEntry) return;
  const allUsers = getUsersList();
  const cleanName = (promotedEntry.name || '').replace(/\s*\(Convidado\)\s*/i, '').trim().toLowerCase();

  let matchedUser = null;
  if (promotedEntry.email) {
    matchedUser = allUsers.find((u) => u.email.toLowerCase() === promotedEntry.email.toLowerCase());
  }
  if (!matchedUser) {
    matchedUser = allUsers.find((u) => u.name.trim().toLowerCase() === cleanName);
  }

  const targetEmail = promotedEntry.email || (matchedUser ? matchedUser.email : '');
  const wantsEmails = matchedUser ? matchedUser.receiveEmails !== false : true;

  if (!targetEmail || !wantsEmails) return;

  const promotionMsg = `Boa notícia! Uma vaga abriu no evento "${ev.title}" (Convite: ${ev.code}) e sua presença foi confirmada automaticamente a partir da Fila de Espera!`;

  if (EMAILJS_CONFIG.enabled && EMAILJS_CONFIG.serviceId !== "SEU_SERVICE_ID") {
    try {
      await fetch('https://api.emailjs.com/api/v1.0/email/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          service_id: EMAILJS_CONFIG.serviceId,
          template_id: EMAILJS_CONFIG.waitlistTemplateId || EMAILJS_CONFIG.templateId,
          user_id: EMAILJS_CONFIG.publicKey,
          template_params: {
            to_name: promotedEntry.name,
            to_email: targetEmail,
            event_title: ev.title,
            event_code: ev.code,
            organizer_name: ev.hostName,
            changes_summary: promotionMsg
          }
        })
      });
    } catch (err) {
      console.warn('Erro ao enviar e-mail de promoção da fila via EmailJS:', err);
    }
  }
}

function getGuestCode() {
  return localStorage.getItem(STORAGE_KEYS.GUEST_SESSION);
}

function generateInviteCode() {
  const letters = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  const randLetters = (len) =>
    Array.from({ length: len }, () => letters[Math.floor(Math.random() * letters.length)]).join('');
  const randDigits = Math.floor(1000 + Math.random() * 9000);
  return `${randLetters(4)}-${randLetters(4)}-${randDigits}`;
}

function applyCodeMask(inputElement) {
  if (!inputElement) return;
  inputElement.addEventListener('input', (e) => {
    let raw = e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '');
    let part1 = raw.slice(0, 4).replace(/[^A-Z]/g, '');
    let part2 = raw.slice(4, 8).replace(/[^A-Z]/g, '');
    let part3 = raw.slice(8, 12).replace(/[^0-9]/g, '');

    let formatted = part1;
    if (raw.length > 4) formatted += '-' + part2;
    if (raw.length > 8) formatted += '-' + part3;
    e.target.value = formatted;
  });
}

function validateInviteCodeFormat(code) {
  return /^[A-Z]{4}-[A-Z]{4}-[0-9]{4}$/.test(code);
}

/* =========================================================
   Links Diretos de Convite, Copiar Código e Atalhos Externos
   ========================================================= */
function buildInviteDirectUrl(code) {
  return window.location.origin + window.location.pathname + '?convite=' + encodeURIComponent(code);
}

function copyTextWithFeedback(text, btnEl, feedbackLabel = 'Copiado!', toastMessage = '') {
  const finishCopy = () => {
    if (btnEl) {
      const originalHTML = btnEl.dataset.originalHtml || btnEl.innerHTML;
      btnEl.dataset.originalHtml = originalHTML;
      btnEl.innerHTML = `<img src="${UI_ICONS.check}" class="inline-icon-sm" alt="OK" /> <span>${feedbackLabel}</span>`;
      setTimeout(() => {
        if (btnEl.dataset.originalHtml) {
          btnEl.innerHTML = btnEl.dataset.originalHtml;
        }
      }, 2000);
    }
    if (toastMessage) showToast(toastMessage);
  };

  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(text).then(finishCopy).catch(() => {
      fallbackCopyText(text);
      finishCopy();
    });
  } else {
    fallbackCopyText(text);
    finishCopy();
  }
}

function fallbackCopyText(text) {
  const ta = document.createElement('textarea');
  ta.value = text;
  ta.style.position = 'fixed';
  ta.style.opacity = '0';
  document.body.appendChild(ta);
  ta.select();
  try {
    document.execCommand('copy');
  } catch (err) {
    console.warn('Fallback copy failed', err);
  }
  document.body.removeChild(ta);
}

function copyInviteCode(code, btnEl = null) {
  copyTextWithFeedback(code, btnEl, 'Copiado!', `Código ${code} copiado!`);
}

function copyInviteLink(code, btnEl = null) {
  const url = buildInviteDirectUrl(code);
  copyTextWithFeedback(url, btnEl, 'Link Copiado!', 'Link direto do convite copiado!');
}

function buildGoogleMapsUrl(location) {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(location || '')}`;
}

function buildGoogleCalendarUrl(ev) {
  const title = encodeURIComponent(ev.title || 'Evento BoraLá!');
  const details = encodeURIComponent(
    `${ev.description || ''}\n\nCódigo do Convite BoraLá!: ${ev.code || ''}`
  );
  const location = encodeURIComponent(ev.location || '');
  const datesArr = ev.dates || (ev.date ? [ev.date] : []);
  if (!datesArr.length) {
    return `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${title}&details=${details}&location=${location}`;
  }
  const sorted = Array.from(new Set(datesArr)).sort();
  const startDay = sorted[0].replace(/-/g, '');
  const endDay = sorted[sorted.length - 1].replace(/-/g, '');
  const baseTime = (ev.time || '19:00').replace(':', '') + '00';
  const endHourNum = Math.min(23, Number((ev.time || '19:00').split(':')[0]) + 2);
  const endTime = String(endHourNum).padStart(2, '0') + (ev.time || '19:00').split(':')[1] + '00';

  const datesParam = `${startDay}T${baseTime}/${endDay}T${endTime}`;
  return `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${title}&details=${details}&location=${location}&dates=${datesParam}`;
}

/* =========================================================
   Tema Claro / Escuro & Formatação Inteligente de Datas e Horários
   ========================================================= */
function initTheme() {
  const cookieTheme = getBrowserCookie('borala_cookie_theme');
  const savedTheme = cookieTheme || localStorage.getItem(STORAGE_KEYS.THEME) || 'light';
  document.documentElement.setAttribute('data-theme', savedTheme);
  updateThemeButtonIcon(savedTheme);
}

function toggleTheme() {
  const current = document.documentElement.getAttribute('data-theme');
  const next = current === 'dark' ? 'light' : 'dark';
  document.documentElement.setAttribute('data-theme', next);
  localStorage.setItem(STORAGE_KEYS.THEME, next);
  setBrowserCookie('borala_cookie_theme', next, 365);
  updateThemeButtonIcon(next);
}

function updateThemeButtonIcon(theme) {
  const btn = document.getElementById('themeToggleBtn');
  if (btn) {
    const iconSrc = theme === 'dark' ? UI_ICONS.sun : UI_ICONS.moon;
    btn.innerHTML = `<img src="${iconSrc}" alt="Tema" />`;
    btn.title = theme === 'dark' ? 'Mudar para Modo Claro' : 'Mudar para Modo Escuro';
  }
}

function showToast(message) {
  let toast = document.getElementById('globalToast');
  if (!toast) {
    toast = document.createElement('div');
    toast.id = 'globalToast';
    toast.className = 'toast-msg';
    document.body.appendChild(toast);
  }
  toast.textContent = message;
  toast.style.display = 'block';
  clearTimeout(window._boralaToastTimer);
  window._boralaToastTimer = setTimeout(() => {
    toast.style.display = 'none';
  }, 3600);
}

function formatDateBR(isoDate) {
  if (!isoDate) return '';
  const [y, m, d] = isoDate.split('-');
  return `${d}/${m}/${y}`;
}

function formatDateTimeBR(timestampOrIso) {
  if (!timestampOrIso) return '-';
  const dt = new Date(timestampOrIso);
  if (isNaN(dt.getTime())) return '-';
  return dt.toLocaleString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
}

function formatShortDayMonth(isoDate) {
  const [, m, d] = isoDate.split('-');
  return `${d}/${m}`;
}

function formatMultiDates(datesArr) {
  if (!datesArr || datesArr.length === 0) return 'Data a definir';
  const sorted = Array.from(new Set(datesArr)).sort();
  if (sorted.length === 1) return formatDateBR(sorted[0]);

  const groups = [];
  let currentGroup = [sorted[0]];

  for (let i = 1; i < sorted.length; i++) {
    const [y1, m1, d1] = sorted[i - 1].split('-').map(Number);
    const [y2, m2, d2] = sorted[i].split('-').map(Number);
    const dt1 = new Date(y1, m1 - 1, d1);
    const dt2 = new Date(y2, m2 - 1, d2);
    const diffDays = Math.round((dt2 - dt1) / 86400000);

    if (diffDays === 1) {
      currentGroup.push(sorted[i]);
    } else {
      groups.push(currentGroup);
      currentGroup = [sorted[i]];
    }
  }
  groups.push(currentGroup);

  const year = sorted[0].split('-')[0];
  const parts = groups.map((grp) => {
    if (grp.length === 1) {
      return `dia ${formatShortDayMonth(grp[0])}`;
    }
    return `do dia ${formatShortDayMonth(grp[0])} ao dia ${formatShortDayMonth(grp[grp.length - 1])}`;
  });

  if (parts.length === 1) {
    return `${parts[0]} (${year})`;
  }
  return parts.join(', ').replace(/, ([^,]*)$/, ' e $1') + ` (${year})`;
}

function renderDaySchedulesSummaryHTML(datesArray, defaultTime, daySchedules) {
  if (!datesArray || datesArray.length === 0) return '';
  const sorted = Array.from(new Set(datesArray)).sort();
  const schedules = daySchedules || {};
  const fallbackStart = defaultTime || '19:00';

  const normalized = sorted.map((iso) => {
    const sc = schedules[iso];
    const start = sc && sc.start ? sc.start : fallbackStart;
    const end = sc && sc.end ? sc.end : '';
    return { iso, start, end, key: `${start}|${end}` };
  });

  const firstKey = normalized[0].key;
  const allSame = normalized.every((item) => item.key === firstKey);

  if (allSame) {
    return normalized[0].end
      ? `<span>das <strong>${normalized[0].start}</strong> às <strong>${normalized[0].end}</strong></span>`
      : `<span>às <strong>${normalized[0].start}</strong></span>`;
  }

  const groups = [];
  let curGroup = [normalized[0]];

  for (let i = 1; i < normalized.length; i++) {
    const prev = normalized[i - 1];
    const curr = normalized[i];
    const [y1, m1, d1] = prev.iso.split('-').map(Number);
    const [y2, m2, d2] = curr.iso.split('-').map(Number);
    const diffDays = Math.round((new Date(y2, m2 - 1, d2) - new Date(y1, m1 - 1, d1)) / 86400000);

    if (diffDays === 1 && prev.key === curr.key) {
      curGroup.push(curr);
    } else {
      groups.push(curGroup);
      curGroup = [curr];
    }
  }
  groups.push(curGroup);

  const lines = groups.map((grp) => {
    const first = grp[0];
    const last = grp[grp.length - 1];
    const timeLabel = first.end ? `das ${first.start} às ${first.end}` : `às ${first.start}`;
    if (grp.length === 1) {
      return `<div>• <strong>Dia ${formatShortDayMonth(first.iso)}:</strong> ${timeLabel}</div>`;
    }
    return `<div>• <strong>Do dia ${formatShortDayMonth(first.iso)} ao dia ${formatShortDayMonth(last.iso)}:</strong> ${timeLabel}</div>`;
  });

  return `<div class="day-schedules-mini">${lines.join('')}</div>`;
}

/* =========================================================
   Barra de Progresso de Vagas (Estética Pastel)
   ========================================================= */
function renderCapacityProgressBarHTML(confirmedCount, maxLimit, waitlistCount = 0) {
  if (!maxLimit || maxLimit <= 0) return '';
  const pct = Math.min(100, Math.round((confirmedCount / maxLimit) * 100));
  let fillClass = 'progress-fill-safe';
  if (pct >= 100) {
    fillClass = 'progress-fill-full';
  } else if (pct >= 80) {
    fillClass = 'progress-fill-warning';
  }

  return `
    <div class="capacity-progress-wrap">
      <div class="capacity-progress-track" title="Ocupação: ${pct}%">
        <div class="capacity-progress-fill ${fillClass}" style="width: ${pct}%;"></div>
      </div>
      <div style="display:flex; justify-content:space-between; font-size:0.75rem; font-weight:700; color:#3B4447; margin-top:0.25rem;">
        <span>Ocupação: ${pct}% (${confirmedCount}/${maxLimit})</span>
        ${waitlistCount > 0 ? `<span>Fila de Espera: ${waitlistCount}</span>` : `<span>Restam: ${Math.max(0, maxLimit - confirmedCount)}</span>`}
      </div>
    </div>
  `;
}

/* =========================================================
   Renderização do Cartão do Evento (Completo c/ Fila, Progresso, Links e Categorias)
   ========================================================= */
function getGuestConfirmedNames() {
  return JSON.parse(localStorage.getItem(STORAGE_KEYS.GUEST_NAMES) || '[]');
}

function addGuestConfirmedName(name) {
  const list = getGuestConfirmedNames();
  if (!list.includes(name)) {
    list.push(name);
    localStorage.setItem(STORAGE_KEYS.GUEST_NAMES, JSON.stringify(list));
  }
}

function renderEventCardHTML(ev) {
  const user = getCurrentUser();
  const isGuestMode = !!getGuestCode() && !user;
  const isCreator = isEventCreator(ev, user);
  const canManage = canManageEventAttendees(ev, user);
  const canEdit = canEditSpecificEvent(ev, user);
  const canDelete = canDeleteSpecificEvent(ev, user);
  const showManagementBar = !isGuestMode && (canEdit || canDelete);

  const stickerImg = getStickerSrc(ev.sticker);
  const privacyIcon = ev.privacy === 'public' ? UI_ICONS.globe : UI_ICONS.lock;
  const privacyLabel = ev.privacy === 'public' ? 'Público' : 'Só Convite';
  const categoryLabel = normalizeEventCategory(ev.category);

  const datesArray = ev.dates || (ev.date ? [ev.date] : []);
  const dateDisplay = formatMultiDates(datesArray);
  const scheduleSummaryHTML = renderDaySchedulesSummaryHTML(datesArray, ev.time, ev.daySchedules);

  const guestNames = getGuestConfirmedNames();
  const attendeesList = ev.attendees || [];
  const checkInsList = ev.checkIns || [];
  const waitlist = ev.waitlist || [];
  const bannedList = ev.bannedAttendees || [];
  const maxLimit = Number(ev.maxAttendees || 0);
  const isFull = maxLimit > 0 && attendeesList.length >= maxLimit;

  const userIsConfirmed = user && attendeesList.some((a) => a.toLowerCase() === user.name.toLowerCase());
  const userWaitlistIndex = user
    ? waitlist.findIndex(
        (w) =>
          (w.email && w.email.toLowerCase() === user.email.toLowerCase()) ||
          (w.name && w.name.toLowerCase() === user.name.toLowerCase())
      )
    : -1;
  const guestWaitlistIndex = isGuestMode
    ? waitlist.findIndex((w) => guestNames.includes(w.name))
    : -1;

  const activeWaitlistPos = userWaitlistIndex >= 0 ? userWaitlistIndex + 1 : guestWaitlistIndex >= 0 ? guestWaitlistIndex + 1 : 0;

  const pillsHTML = attendeesList.length
    ? attendeesList
        .map((attName, idx) => {
          const isSelfUser = user && attName.toLowerCase() === user.name.toLowerCase();
          const isSelfGuest = isGuestMode && guestNames.includes(attName);
          const isCheckedIn = checkInsList.some((c) => c.toLowerCase() === attName.toLowerCase());

          let actionBtn = '';
          if (canManage) {
            actionBtn = `
              <button type="button" class="attendee-pill-btn" onclick="openRemoveAttendeeModal('${ev.id}', ${idx})" title="Opções para remover participante">
                <img src="${UI_ICONS.close}" alt="Remover" />
              </button>
            `;
          } else if (isSelfUser || isSelfGuest) {
            actionBtn = `
              <button type="button" class="attendee-pill-btn" onclick="removeOwnAttendance('${ev.id}', ${idx})" title="Retirar meu nome">
                <img src="${UI_ICONS.close}" alt="Retirar meu nome" />
              </button>
            `;
          }

          return `<span class="attendee-pill ${isCheckedIn ? 'checked-in' : ''}" title="${isCheckedIn ? 'Check-in realizado na portaria' : 'Confirmado'}">${isCheckedIn ? '✓ ' : ''}${attName} ${actionBtn}</span>`;
        })
        .join('')
    : '<span style="font-size:0.84rem; color:#4A5559;">Ninguém confirmado ainda</span>';

  const capacityText = maxLimit > 0
    ? `${attendeesList.length} / ${maxLimit} vagas`
    : `${attendeesList.length} (Sem limite)`;

  const progressBarHTML = renderCapacityProgressBarHTML(attendeesList.length, maxLimit, waitlist.length);
  const googleCalUrl = buildGoogleCalendarUrl(ev);
  const googleMapsUrl = buildGoogleMapsUrl(ev.location);

  return `
    <article class="event-card ${ev.theme} ${ev.border} ${ev.pattern}">
      <div class="event-header">
        <div class="event-sticker">
          <img src="${stickerImg}" alt="Ícone do Evento" />
        </div>
        <div style="display:flex; gap:0.35rem; flex-wrap:wrap; justify-content:flex-end;">
          <span class="badge badge-category">
            <img src="${UI_ICONS.tag}" alt="Categoria" />
            ${categoryLabel}
          </span>
          ${
            isFull
              ? `<span class="badge" style="background:#F7EAC4; color:#7A5210; border:1px solid #D49B35;">
                  <img src="${UI_ICONS.waitlist}" alt="Fila" /> Lotado • Fila Aberta (${waitlist.length})
                </span>`
              : ''
          }
          <span class="badge">
            <img src="${privacyIcon}" alt="Privacidade" />
            ${privacyLabel}
          </span>
        </div>
      </div>

      <h3 class="event-title">${ev.title}</h3>

      <div class="event-meta">
        <div class="meta-row">
          <img src="${UI_ICONS.calendar}" class="meta-icon-img" alt="Calendário" />
          <div style="flex:1;">
            <strong>${dateDisplay}</strong> ${scheduleSummaryHTML}
          </div>
        </div>
        <div class="meta-row">
          <img src="${UI_ICONS.location}" class="meta-icon-img" alt="Localização" />
          <span>${ev.location}</span>
        </div>
        <div class="meta-row">
          <img src="${UI_ICONS.organizer}" class="meta-icon-img" alt="Organizador" />
          <span>Organizado por: <strong>${ev.hostName}</strong></span>
        </div>
      </div>

      <!-- Atalhos Rápidos: Google Agenda, Google Maps e QR Code -->
      <div class="card-quick-links">
        <a href="${googleCalUrl}" target="_blank" rel="noopener" class="btn btn-card-action btn-xs" title="Adicionar evento ao Google Agenda">
          <img src="${UI_ICONS.calendar}" class="inline-icon-sm" alt="Agenda" /> Salvar na Agenda
        </a>
        ${
          ev.location
            ? `<a href="${googleMapsUrl}" target="_blank" rel="noopener" class="btn btn-card-action btn-xs" title="Abrir endereço no Google Maps">
                <img src="${UI_ICONS.location}" class="inline-icon-sm" alt="Mapa" /> Ver no Mapa
              </a>`
            : ''
        }
        <button type="button" onclick="openQrCodeModal('${ev.id}')" class="btn btn-card-action btn-xs" title="Ver QR Code do Convite">
          <img src="${UI_ICONS.qrCode}" class="inline-icon-sm" alt="QR Code" /> QR Code
        </button>
      </div>

      <p class="event-desc">${ev.description}</p>

      <!-- Linha do Código de Convite + Copiar Código + Copiar Link Direto -->
      <div class="event-code-row">
        <div class="event-code-tag">
          <img src="${UI_ICONS.key}" alt="Código" />
          <span>Convite: <strong>${ev.code}</strong></span>
        </div>
        <div class="code-actions-group">
          <button type="button" class="btn btn-card-action btn-xs" onclick="copyInviteCode('${ev.code}', this)" title="Copiar código do convite">
            <img src="${UI_ICONS.copy}" class="inline-icon-sm" alt="Copiar Código" />
            <span>Copiar Código</span>
          </button>
          <button type="button" class="btn btn-card-action btn-xs" onclick="copyInviteLink('${ev.code}', this)" title="Copiar link direto do convite">
            <img src="${UI_ICONS.link}" class="inline-icon-sm" alt="Copiar Link" />
            <span>Copiar Link</span>
          </button>
        </div>
      </div>

      <div class="attendees-box">
        <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:0.4rem;">
          <small style="font-weight:800; color:#2D3436;">
            Confirmados (${capacityText}):
          </small>
          <div style="display:flex; gap:0.35rem; flex-wrap:wrap;">
            <button type="button" class="btn btn-secondary btn-xs" style="background:#fff; color:#2D3436;" onclick="openExportGuestsModal('${ev.id}')" title="Portaria Check-in, Fila de Espera e Exportação (.TXT / .CSV)">
              <img src="${UI_ICONS.download}" class="inline-icon-sm" alt="Portaria e Exportar" />
              ${canManage ? 'Portaria / Fila / Exportar' : 'Lista & Fila (.TXT / .CSV)'}
            </button>
            ${
              canManage && bannedList.length > 0
                ? `<button type="button" class="btn btn-secondary btn-xs" style="background:#fff; color:#2D3436;" onclick="openBannedListModal('${ev.id}')">
                    <img src="${UI_ICONS.ban}" class="inline-icon-sm" alt="Bloqueados" /> Bloqueados (${bannedList.length})
                  </button>`
                : ''
            }
          </div>
        </div>

        ${progressBarHTML}

        <div class="attendees-pills-wrap">
          ${pillsHTML}
        </div>
      </div>

      ${
        activeWaitlistPos > 0
          ? `
          <div class="waitlist-status-banner">
            <span>
              <img src="${UI_ICONS.waitlist}" class="inline-icon-sm" alt="Fila" />
              Você está na <strong>Fila de Espera</strong> — Posição atual: <strong>#${activeWaitlistPos}</strong>
            </span>
            <button type="button" class="btn btn-danger btn-xs" onclick="leaveWaitlistSelf('${ev.id}')">
              Sair da Fila
            </button>
          </div>
        `
          : ''
      }

      ${
        isGuestMode
          ? `
          <form onsubmit="handleGuestRSVP(event, '${ev.id}')" style="display:flex; flex-direction:column; gap:0.5rem;">
            <input type="text" id="guestFullName-${ev.id}" class="form-control" placeholder="${isFull ? 'Vagas imediatas esgotadas — Digite seu Nome Completo para entrar na Fila' : 'Digite seu Nome Completo para confirmar presença'}" required style="background:#fff; color:#2D3436;" />
            <div style="display:flex; gap:0.5rem; flex-wrap:wrap;">
              <button type="submit" class="btn ${isFull ? 'btn-waitlist' : 'btn-primary'}" style="flex:1;">
                <img src="${isFull ? UI_ICONS.waitlist : UI_ICONS.userPlus}" class="inline-icon" alt="Confirmar" />
                ${isFull ? 'Entrar na Fila de Espera (Sem Login)' : 'Confirmar Presença (Sem Login)'}
              </button>
              <button type="button" class="btn btn-card-action" onclick="promptLoginForInviteEvent('${ev.id}', '${ev.code}')">
                Usar Minha Conta
              </button>
            </div>
          </form>
        `
          : `
          <div style="display:flex; gap:0.5rem; flex-wrap:wrap;">
            <button type="button" onclick="handleUserRSVP('${ev.id}')" class="btn ${isFull && !canManage ? 'btn-waitlist' : 'btn-primary'}" style="flex:1;">
              <img src="${isFull && !canManage ? UI_ICONS.waitlist : UI_ICONS.userPlus}" class="inline-icon" alt="Confirmar" />
              ${
                canManage
                  ? 'Confirmar Nomes / Gerenciar'
                  : isFull
                  ? `Entrar na Fila de Espera (${waitlist.length} na fila)`
                  : 'Confirmar Presença'
              }
            </button>
            ${
              userIsConfirmed
                ? `<button type="button" onclick="removeOwnByUser('${ev.id}')" class="btn btn-danger btn-sm" title="Retirar meu nome deste evento">
                    <img src="${UI_ICONS.userMinus}" class="inline-icon" alt="Sair" /> Retirar Meu Nome
                  </button>`
                : ''
            }
          </div>
        `
      }

      ${
        showManagementBar
          ? `
          <div class="admin-card-toolbar">
            <span class="admin-toolbar-title">
              <img src="${isAdminUser(user) && !isCreator ? UI_ICONS.crown : UI_ICONS.edit}" class="inline-icon" alt="Gerenciar" />
              ${isCreator ? 'Painel do Criador do Evento' : `Controle Admin (${user.email})`}
            </span>
            <div class="admin-toolbar-actions">
              ${
                canEdit
                  ? `<button type="button" onclick="openAdminEditModal('${ev.id}')" class="btn btn-warning btn-sm" style="flex:1;">
                      <img src="${UI_ICONS.edit}" class="inline-icon-sm" alt="Editar" /> Alterar Dados do Evento
                    </button>`
                  : ''
              }
              ${
                canDelete
                  ? `<button type="button" onclick="deleteEventWithPermission('${ev.id}')" class="btn btn-danger btn-sm">
                      <img src="${UI_ICONS.trash}" class="inline-icon-sm" alt="Excluir" /> Excluir
                    </button>`
                  : ''
              }
            </div>
          </div>
        `
      : ''
      }
    </article>
  `;
}

/* =========================================================
   Gestão de Presença (RSVP) e Automação da Fila de Espera (FIFO)
   ========================================================= */
function isPersonBannedFromEvent(ev, nameOrEmail) {
  if (!nameOrEmail) return false;
  const banned = ev.bannedAttendees || [];
  const target = nameOrEmail.trim().toLowerCase();
  return banned.some((b) => b.toLowerCase() === target);
}

// Promove automaticamente o(s) primeiro(s) da fila de espera quando abre vaga
function checkAndAutoPromoteWaitlist(ev) {
  if (!ev) return [];
  if (!Array.isArray(ev.attendees)) ev.attendees = [];
  if (!Array.isArray(ev.waitlist)) ev.waitlist = [];
  if (!ev.attendeeTimestamps || typeof ev.attendeeTimestamps !== 'object') {
    ev.attendeeTimestamps = {};
  }

  const maxLimit = Number(ev.maxAttendees || 0);
  const promotedList = [];

  while (ev.waitlist.length > 0 && (maxLimit === 0 || ev.attendees.length < maxLimit)) {
    const nextInLine = ev.waitlist.shift();
    if (!nextInLine || !nextInLine.name) continue;

    if (
      isPersonBannedFromEvent(ev, nextInLine.name) ||
      isPersonBannedFromEvent(ev, nextInLine.email)
    ) {
      continue;
    }

    const alreadyConfirmed = ev.attendees.some(
      (a) => a.toLowerCase() === nextInLine.name.toLowerCase()
    );
    if (!alreadyConfirmed) {
      ev.attendees.push(nextInLine.name);
      ev.attendeeTimestamps[nextInLine.name] = new Date().toISOString();
      promotedList.push(nextInLine);
      notifyWaitlistPromotion(nextInLine, ev);
    }
  }

  return promotedList;
}

function promptLoginForInviteEvent(eventId, inviteCode) {
  if (eventId) sessionStorage.setItem('borala_pending_rsvp_event', eventId);
  if (inviteCode) sessionStorage.setItem('borala_pending_invite_code', inviteCode);
  openHeaderModal('login');
  showToast('Entre ou crie sua conta! Retornaremos automaticamente para este evento.');
}

async function processPendingPostLoginActions() {
  const user = getCurrentUser();
  if (!user) return;

  const pendingCode = sessionStorage.getItem('borala_pending_invite_code');
  const pendingEventId = sessionStorage.getItem('borala_pending_rsvp_event');

  sessionStorage.removeItem('borala_pending_invite_code');
  sessionStorage.removeItem('borala_pending_rsvp_event');

  if (pendingCode) {
    localStorage.setItem(STORAGE_KEYS.GUEST_SESSION, pendingCode);
  }

  if (pendingEventId) {
    await handleUserRSVP(pendingEventId);
  }
}

async function handleUserRSVP(eventId) {
  const user = getCurrentUser();
  const events = getInitialEvents();
  const localEv = events.find((e) => e.id === eventId);

  if (!user) {
    if (localEv) {
      sessionStorage.setItem('borala_pending_rsvp_event', localEv.id);
      sessionStorage.setItem('borala_pending_invite_code', localEv.code);
    }
    openHeaderModal('login');
    showToast('Faça login ou crie sua conta para confirmar presença ou entrar na fila!');
    return;
  }

  if (!localEv) return;

  if (canManageEventAttendees(localEv, user)) {
    openMultiConfirmModal(eventId);
    return;
  }

  let toastMsg = '';
  await smartUpdateEvent(eventId, (ev) => {
    if (!Array.isArray(ev.attendees)) ev.attendees = [];
    if (!Array.isArray(ev.waitlist)) ev.waitlist = [];
    if (!ev.attendeeTimestamps) ev.attendeeTimestamps = {};

    if (isPersonBannedFromEvent(ev, user.name) || isPersonBannedFromEvent(ev, user.email)) {
      toastMsg = 'Você foi removido permanentemente deste evento pelo organizador.';
      return;
    }

    if (ev.attendees.some((a) => a.toLowerCase() === user.name.toLowerCase())) {
      toastMsg = 'Seu nome já está confirmado! Use "Retirar Meu Nome" se quiser sair.';
      return;
    }

    const existingWaitIdx = ev.waitlist.findIndex(
      (w) =>
        (w.email && w.email.toLowerCase() === user.email.toLowerCase()) ||
        (w.name && w.name.toLowerCase() === user.name.toLowerCase())
    );
    if (existingWaitIdx >= 0) {
      toastMsg = `Você já está na Fila de Espera na posição #${existingWaitIdx + 1}!`;
      return;
    }

    const maxLimit = Number(ev.maxAttendees || 0);
    const nowISO = new Date().toISOString();

    if (maxLimit > 0 && ev.attendees.length >= maxLimit) {
      ev.waitlist.push({
        name: user.name,
        email: user.email,
        timestamp: nowISO
      });
      toastMsg = `Vagas imediatas esgotadas! Você entrou na Fila de Espera (Posição #${ev.waitlist.length}).`;
    } else {
      ev.attendees.push(user.name);
      ev.attendeeTimestamps[user.name] = nowISO;
      toastMsg = `Presença confirmada em "${ev.title}"!`;
    }
  });

  if (toastMsg) showToast(toastMsg);
  refreshAllViews();
}

async function handleGuestRSVP(e, eventId) {
  e.preventDefault();
  const input = document.getElementById(`guestFullName-${eventId}`);
  if (!input) return;
  const fullName = input.value.trim();

  if (fullName.split(' ').length < 2) {
    showToast('Por favor, informe seu Nome Completo (nome e sobrenome).');
    return;
  }

  const label = `${fullName} (Convidado)`;
  let toastMsg = '';

  await smartUpdateEvent(eventId, (ev) => {
    if (!Array.isArray(ev.attendees)) ev.attendees = [];
    if (!Array.isArray(ev.waitlist)) ev.waitlist = [];
    if (!ev.attendeeTimestamps) ev.attendeeTimestamps = {};

    if (isPersonBannedFromEvent(ev, fullName) || isPersonBannedFromEvent(ev, label)) {
      toastMsg = 'Este nome foi bloqueado permanentemente neste evento pelo organizador.';
      return;
    }

    if (ev.attendees.some((a) => a.toLowerCase() === label.toLowerCase())) {
      toastMsg = 'Seu nome já consta na lista de confirmados deste evento!';
      return;
    }

    const waitIdx = ev.waitlist.findIndex((w) => w.name.toLowerCase() === label.toLowerCase());
    if (waitIdx >= 0) {
      toastMsg = `Seu nome já está na Fila de Espera (Posição #${waitIdx + 1})!`;
      return;
    }

    const maxLimit = Number(ev.maxAttendees || 0);
    const nowISO = new Date().toISOString();

    if (maxLimit > 0 && ev.attendees.length >= maxLimit) {
      ev.waitlist.push({
        name: label,
        email: '',
        timestamp: nowISO
      });
      addGuestConfirmedName(label);
      toastMsg = `Você entrou na Fila de Espera na posição #${ev.waitlist.length}!`;
    } else {
      ev.attendees.push(label);
      ev.attendeeTimestamps[label] = nowISO;
      addGuestConfirmedName(label);
      toastMsg = 'Sua presença foi confirmada! Você pode retirar seu nome clicando no X ao lado dele.';
    }
  });

  input.value = '';
  if (toastMsg) showToast(toastMsg);
  refreshAllViews();
}

async function removeOwnByUser(eventId) {
  const user = getCurrentUser();
  if (!user) return;

  let promotedNames = [];
  await smartUpdateEvent(eventId, (ev) => {
    ev.attendees = (ev.attendees || []).filter(
      (a) => a.toLowerCase() !== user.name.toLowerCase()
    );
    ev.checkIns = (ev.checkIns || []).filter(
      (c) => c.toLowerCase() !== user.name.toLowerCase()
    );
    const promoted = checkAndAutoPromoteWaitlist(ev);
    promotedNames = promoted.map((p) => p.name);
  });

  if (promotedNames.length > 0) {
    showToast(`Você saiu do evento. ${promotedNames[0]} foi promovido(a) automaticamente da Fila de Espera!`);
  } else {
    showToast('Seu nome foi retirado da lista de confirmados.');
  }
  refreshAllViews();
}

async function removeOwnAttendance(eventId, attendeeIdx) {
  let removedName = '';
  let promotedNames = [];

  await smartUpdateEvent(eventId, (ev) => {
    if (!ev.attendees || !ev.attendees[attendeeIdx]) return;
    removedName = ev.attendees[attendeeIdx];
    ev.attendees.splice(attendeeIdx, 1);
    ev.checkIns = (ev.checkIns || []).filter(
      (c) => c.toLowerCase() !== removedName.toLowerCase()
    );
    const promoted = checkAndAutoPromoteWaitlist(ev);
    promotedNames = promoted.map((p) => p.name);
  });

  if (removedName) {
    if (promotedNames.length > 0) {
      showToast(`"${removedName}" saiu e "${promotedNames[0]}" subiu da Fila de Espera!`);
    } else {
      showToast(`"${removedName}" foi retirado da lista de presença.`);
    }
  }
  refreshAllViews();
}

async function leaveWaitlistSelf(eventId) {
  const user = getCurrentUser();
  const guestNames = getGuestConfirmedNames();

  await smartUpdateEvent(eventId, (ev) => {
    if (!Array.isArray(ev.waitlist)) return;
    ev.waitlist = ev.waitlist.filter((w) => {
      if (user) {
        const matchEmail = w.email && w.email.toLowerCase() === user.email.toLowerCase();
        const matchName = w.name && w.name.toLowerCase() === user.name.toLowerCase();
        return !matchEmail && !matchName;
      }
      return !guestNames.includes(w.name);
    });
  });

  showToast('Você saiu da Fila de Espera.');
  refreshAllViews();
}

function refreshAllViews() {
  if (typeof renderHomeFeed === 'function') renderHomeFeed();
  if (typeof renderMyEventsPage === 'function') renderMyEventsPage();
  if (currentExportEventId && document.getElementById('exportGuestsModal')?.classList.contains('open')) {
    renderExportGuestsModalContent(currentExportEventId);
  }
}

/* =========================================================
   Modais: Portaria Check-in, Fila de Espera, Exportação (.TXT/.CSV), QR Code e Banidos
   ========================================================= */
let currentExportEventId = null;

function injectAttendeeModals() {
  const html = `
    <!-- Modal Completo: Portaria Check-in, Fila de Espera e Exportação (.txt / .csv) -->
    <div id="exportGuestsModal" class="modal-backdrop">
      <div class="modal-window modal-lg">
        <button class="close-modal" onclick="closeExportGuestsModal()">
          <img src="${UI_ICONS.close}" class="inline-icon-sm" alt="Fechar" />
        </button>
        <h3 style="display:flex; align-items:center; gap:0.5rem;">
          <img src="${UI_ICONS.download}" class="inline-icon" alt="Portaria e Lista" />
          Portaria (Check-in), Fila de Espera & Exportação
        </h3>
        <p id="exportGuestsSubtext" style="font-size:0.9rem; color:var(--text-secondary); margin:0.35rem 0 0.9rem;"></p>

        <!-- Contadores em Tempo Real -->
        <div id="checkinStatsBar" class="checkin-stats-bar"></div>

        <!-- Filtro de Busca Rápida por Nome ou E-mail -->
        <div class="search-bar-wrapper" style="margin-top:0; margin-bottom:0.9rem;">
          <img src="${UI_ICONS.search}" class="search-bar-icon" alt="Buscar" />
          <input
            type="search"
            id="guestModalSearchInput"
            class="search-bar-input"
            placeholder="Buscar convidado confirmado ou na fila por nome/e-mail..."
            oninput="renderExportGuestsModalContent(currentExportEventId)"
          />
        </div>

        <!-- Lista Interativa de Confirmados (Com Check-in e Remover/Banir) -->
        <div class="form-group">
          <label>Convidados Confirmados</label>
          <div id="modalConfirmedGuestsList" class="guest-manage-list"></div>
        </div>

        <!-- Lista Interativa da Fila de Espera (Com Promover e Remover) -->
        <div class="form-group">
          <label>Fila de Espera (Ordem de Chegada — FIFO)</label>
          <div id="modalWaitlistGuestsList" class="guest-manage-list"></div>
        </div>

        <!-- Prévia Formatada .TXT -->
        <div class="form-group">
          <label>Prévia Completa da Lista Formatada (.TXT)</label>
          <textarea id="exportGuestsTextarea" class="form-control" rows="7" readonly style="font-family:monospace; font-size:0.84rem;"></textarea>
        </div>

        <!-- Botões de Exportação Dupla (.TXT, .CSV UTF-8 BOM e Copiar) -->
        <div style="display:flex; gap:0.6rem; flex-wrap:wrap;">
          <button type="button" class="btn btn-primary" style="flex:1;" onclick="downloadGuestsAsTxt()">
            <img src="${UI_ICONS.download}" class="inline-icon-sm" alt="Baixar TXT" /> Baixar Lista (.TXT)
          </button>
          <button type="button" class="btn btn-primary" style="flex:1; background:var(--accent-sky);" onclick="downloadGuestsAsCsv()">
            <img src="${UI_ICONS.doc}" class="inline-icon-sm" alt="Baixar CSV" /> Exportar Planilha (.CSV)
          </button>
          <button type="button" class="btn btn-secondary" onclick="copyGuestsListText()">
            <img src="${UI_ICONS.copy}" class="inline-icon-sm" alt="Copiar" /> Copiar Lista
          </button>
        </div>
      </div>
    </div>

    <!-- Modal: QR Code Dinâmico do Convite -->
    <div id="qrCodeModal" class="modal-backdrop">
      <div class="modal-window" style="text-align:center; max-width:420px;">
        <button class="close-modal" onclick="closeQrCodeModal()">
          <img src="${UI_ICONS.close}" class="inline-icon-sm" alt="Fechar" />
        </button>
        <h3 style="display:flex; align-items:center; justify-content:center; gap:0.5rem;">
          <img src="${UI_ICONS.qrCode}" class="inline-icon" alt="QR Code" />
          QR Code do Convite
        </h3>
        <p id="qrModalEventTitle" style="font-size:0.92rem; color:var(--text-secondary); margin:0.4rem 0 1rem;"></p>
        <div style="background:#FFFFFF; padding:1rem; border-radius:16px; border:2px solid var(--border-color); display:inline-block; margin-bottom:1rem;">
          <img id="qrModalImg" src="" alt="QR Code do Evento" style="width:180px; height:180px; display:block;" />
        </div>
        <div style="font-family:monospace; font-weight:800; font-size:0.95rem; margin-bottom:1rem;" id="qrModalCodeLabel"></div>
        <div style="display:flex; gap:0.5rem; flex-wrap:wrap;">
          <button type="button" class="btn btn-primary" style="flex:1;" id="qrModalCopyLinkBtn">
            <img src="${UI_ICONS.link}" class="inline-icon-sm" alt="Copiar Link" /> Copiar Link
          </button>
          <a id="qrModalDownloadBtn" href="#" target="_blank" rel="noopener" class="btn btn-secondary" style="flex:1;">
            <img src="${UI_ICONS.download}" class="inline-icon-sm" alt="Abrir QR" /> Baixar QR Code
          </a>
        </div>
      </div>
    </div>

    <!-- Modal: Confirmar Quantos Nomes Quiser -->
    <div id="multiConfirmModal" class="modal-backdrop">
      <div class="modal-window">
        <button class="close-modal" onclick="closeMultiConfirmModal()">
          <img src="${UI_ICONS.close}" class="inline-icon-sm" alt="Fechar" />
        </button>
        <h3 style="display:flex; align-items:center; gap:0.5rem;">
          <img src="${UI_ICONS.userPlus}" class="inline-icon" alt="Adicionar" />
          Confirmar Nomes no Evento
        </h3>
        <p id="multiConfirmLimitNotice" style="font-size:0.9rem; color:var(--text-secondary); margin:0.4rem 0 1rem;"></p>

        <form onsubmit="handleMultiConfirmSubmit(event)">
          <input type="hidden" id="multiConfirmEventId" />
          <div class="form-group">
            <label>Nome(s) para confirmar presença (separe por vírgula ou linha)</label>
            <textarea id="multiConfirmNamesInput" class="form-control" rows="4" placeholder="Ex: Lucas Almeida, Mariana Costa, Pedro Rocha" required></textarea>
          </div>
          <div style="display:flex; gap:0.5rem; flex-wrap:wrap;">
            <button type="submit" class="btn btn-primary" style="flex:1;">
              <img src="${UI_ICONS.save}" class="inline-icon-sm" alt="Confirmar" /> Confirmar Nome(s)
            </button>
            <button type="button" class="btn btn-secondary" onclick="fillMyOwnNameInMultiConfirm()">
              + Meu Próprio Nome
            </button>
          </div>
        </form>
      </div>
    </div>

    <!-- Modal: 2 Opções para Remover Pessoa Confirmada -->
    <div id="removeAttendeeModal" class="modal-backdrop">
      <div class="modal-window">
        <button class="close-modal" onclick="closeRemoveAttendeeModal()">
          <img src="${UI_ICONS.close}" class="inline-icon-sm" alt="Fechar" />
        </button>
        <h3 style="display:flex; align-items:center; gap:0.5rem;">
          <img src="${UI_ICONS.userMinus}" class="inline-icon" alt="Remover" />
          Remover Participante da Lista
        </h3>
        <p id="removeAttendeeTargetText" style="font-size:0.95rem; margin:0.6rem 0 1.2rem; color:var(--text-secondary);"></p>

        <input type="hidden" id="removeAttEventId" />
        <input type="hidden" id="removeAttIndex" />

        <div style="display:flex; flex-direction:column; gap:0.75rem;">
          <button type="button" class="btn btn-secondary" style="justify-content:flex-start; text-align:left; padding:0.9rem 1rem;" onclick="executeAttendeeRemoval(false)">
            <img src="${UI_ICONS.userMinus}" class="inline-icon" alt="Temporário" />
            <div>
              <div><strong>1. Remoção Simples (Pode confirmar novamente)</strong></div>
              <small style="color:var(--text-secondary); font-weight:600;">Retira o nome da lista agora (e promove o 1º da fila de espera, se houver), permitindo que a pessoa confirme de novo.</small>
            </div>
          </button>

          <button type="button" class="btn btn-danger" style="justify-content:flex-start; text-align:left; padding:0.9rem 1rem;" onclick="executeAttendeeRemoval(true)">
            <img src="${UI_ICONS.ban}" class="inline-icon" alt="Permanente" />
            <div>
              <div><strong>2. Remoção Permanente (Bloquear neste evento)</strong></div>
              <small style="color:#fff; opacity:0.9; font-weight:600;">Retira o nome, promove o próximo da fila e impede que essa pessoa confirme presença novamente neste evento.</small>
            </div>
          </button>
        </div>
      </div>
    </div>

    <!-- Modal: Gerenciar Bloqueados -->
    <div id="bannedListModal" class="modal-backdrop">
      <div class="modal-window">
        <button class="close-modal" onclick="closeBannedListModal()">
          <img src="${UI_ICONS.close}" class="inline-icon-sm" alt="Fechar" />
        </button>
        <h3 style="display:flex; align-items:center; gap:0.5rem;">
          <img src="${UI_ICONS.ban}" class="inline-icon" alt="Bloqueados" />
          Pessoas Removidas Permanentemente
        </h3>
        <p style="font-size:0.88rem; color:var(--text-secondary); margin:0.4rem 0 1rem;">
          Estes nomes estão impedidos de confirmar presença novamente neste evento.
        </p>
        <div id="bannedListContainer"></div>
      </div>
    </div>
  `;
  document.body.insertAdjacentHTML('beforeend', html);
}

// Modal QR Code Dinâmico
function openQrCodeModal(eventId) {
  const ev = getInitialEvents().find((e) => e.id === eventId);
  if (!ev) return;

  const inviteLink = buildInviteDirectUrl(ev.code);
  const qrApiUrl = `https://api.qrserver.com/v1/create-qr-code/?size=180x180&data=${encodeURIComponent(inviteLink)}`;

  document.getElementById('qrModalEventTitle').textContent = `${ev.title} (${formatMultiDates(ev.dates || [])})`;
  document.getElementById('qrModalImg').src = qrApiUrl;
  document.getElementById('qrModalCodeLabel').textContent = `Código: ${ev.code}`;
  document.getElementById('qrModalDownloadBtn').href = qrApiUrl;

  const copyBtn = document.getElementById('qrModalCopyLinkBtn');
  copyBtn.onclick = function () {
    copyInviteLink(ev.code, copyBtn);
  };

  document.getElementById('qrCodeModal').classList.add('open');
}

function closeQrCodeModal() {
  document.getElementById('qrCodeModal')?.classList.remove('open');
}

// Formatação da Lista .TXT (Separando Confirmados c/ Check-in, Fila de Espera e Bloqueados)
function buildFormattedGuestListText(ev) {
  const datesArray = ev.dates || (ev.date ? [ev.date] : []);
  const dateStr = formatMultiDates(datesArray);
  const attendees = ev.attendees || [];
  const checkIns = ev.checkIns || [];
  const waitlist = ev.waitlist || [];
  const banned = ev.bannedAttendees || [];
  const maxLimit = Number(ev.maxAttendees || 0);
  const limitStr = maxLimit > 0 ? `${attendees.length}/${maxLimit}` : `${attendees.length} (Ilimitado)`;

  const header = [
    `=========================================`,
    `EVENTO: ${ev.title}`,
    `CATEGORIA: ${normalizeEventCategory(ev.category)}`,
    `CÓDIGO DO CONVITE: ${ev.code}`,
    `DATA: ${dateStr} | HORÁRIO BASE: ${ev.time || '19:00'}`,
    `LOCAL: ${ev.location}`,
    `ORGANIZADOR: ${ev.hostName}`,
    `CONFIRMADOS: ${limitStr} | CHECK-IN REALIZADO: ${checkIns.length} | FILA DE ESPERA: ${waitlist.length}`,
    `=========================================`,
    ``
  ].join('\n');

  const secConfirmed = [
    `--- 1. CONFIRMADOS (${attendees.length}) ---`,
    attendees.length
      ? attendees
          .map((nm, i) => {
            const isChecked = checkIns.some((c) => c.toLowerCase() === nm.toLowerCase());
            return `${i + 1}. ${nm} [${isChecked ? 'CHECK-IN: PRESENTE' : 'CHECK-IN: PENDENTE'}]`;
          })
          .join('\n')
      : 'Nenhum convidado confirmado até o momento.',
    ``
  ].join('\n');

  const secWaitlist = [
    `--- 2. FILA DE ESPERA - ORDEM DE CHEGADA (${waitlist.length}) ---`,
    waitlist.length
      ? waitlist
          .map(
            (w, i) =>
              `${i + 1}. ${w.name}${w.email ? ` (${w.email})` : ''} - Entrada: ${formatDateTimeBR(w.timestamp)}`
          )
          .join('\n')
      : 'Ninguém na fila de espera.',
    ``
  ].join('\n');

  const secBanned = [
    `--- 3. BLOQUEADOS (${banned.length}) ---`,
    banned.length ? banned.map((b, i) => `${i + 1}. ${b}`).join('\n') : 'Nenhum nome bloqueado.'
  ].join('\n');

  return header + secConfirmed + secWaitlist + secBanned;
}

// Geração da Planilha .CSV com UTF-8 BOM (\uFEFF)
function downloadGuestsAsCsv() {
  const ev = getInitialEvents().find((item) => item.id === currentExportEventId);
  if (!ev) return;

  const allUsers = getUsersList();
  const attendees = ev.attendees || [];
  const checkIns = ev.checkIns || [];
  const waitlist = ev.waitlist || [];
  const timestamps = ev.attendeeTimestamps || {};

  const escapeCsv = (val) => `"${String(val ?? '').replace(/"/g, '""')}"`;

  const rows = [
    ['Nome', 'Email', 'Status (Confirmado/Fila de Espera)', 'Check-in (Sim/Não)', 'Data/Hora de Registro']
  ];

  attendees.forEach((attName) => {
    const cleanName = attName.replace(/\s*\((Convidado|Organizador).*?\)\s*/i, '').trim().toLowerCase();
    const matchedUser = allUsers.find((u) => u.name.trim().toLowerCase() === cleanName);
    const email = matchedUser ? matchedUser.email : '';
    const isChecked = checkIns.some((c) => c.toLowerCase() === attName.toLowerCase());
    const regDate = formatDateTimeBR(timestamps[attName] || ev.createdAt);

    rows.push([attName, email, 'Confirmado', isChecked ? 'Sim' : 'Não', regDate]);
  });

  waitlist.forEach((w, idx) => {
    rows.push([
      w.name,
      w.email || '',
      `Fila de Espera (#${idx + 1})`,
      'Não',
      formatDateTimeBR(w.timestamp)
    ]);
  });

  const csvContent = '\uFEFF' + rows.map((r) => r.map(escapeCsv).join(',')).join('\r\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  const fileName = `planilha-convidados-${ev.code}.csv`;
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
  showToast(`Planilha "${fileName}" exportada com sucesso!`);
}

function openExportGuestsModal(eventId) {
  currentExportEventId = eventId;
  const searchInput = document.getElementById('guestModalSearchInput');
  if (searchInput) searchInput.value = '';
  renderExportGuestsModalContent(eventId);
  document.getElementById('exportGuestsModal').classList.add('open');
}

function renderExportGuestsModalContent(eventId) {
  const events = getInitialEvents();
  const ev = events.find((item) => item.id === eventId);
  if (!ev) return;

  const user = getCurrentUser();
  const canManage = canManageEventAttendees(ev, user);
  const attendees = ev.attendees || [];
  const checkIns = ev.checkIns || [];
  const waitlist = ev.waitlist || [];
  const maxLimit = Number(ev.maxAttendees || 0);
  const allUsers = getUsersList();
  const query = (document.getElementById('guestModalSearchInput')?.value || '').trim().toLowerCase();

  document.getElementById('exportGuestsSubtext').textContent =
    maxLimit > 0
      ? `Evento "${ev.title}" — Capacidade: ${attendees.length} de ${maxLimit} vagas preenchidas.`
      : `Evento "${ev.title}" — ${attendees.length} convidado(s) confirmado(s) (Sem limite de vagas).`;

  document.getElementById('checkinStatsBar').innerHTML = `
    <div class="checkin-stat-card">Confirmados: ${attendees.length}${maxLimit > 0 ? ` / ${maxLimit}` : ''}</div>
    <div class="checkin-stat-card" style="border-color:var(--accent-sage);">Check-in realizado: ${checkIns.length}</div>
    <div class="checkin-stat-card" style="border-color:var(--accent-mustard);">Fila de Espera: ${waitlist.length}</div>
  `;

  // Renderiza Lista de Confirmados filtrada pela busca rápida (Continuação exata)
  const confirmedContainer = document.getElementById('modalConfirmedGuestsList');
  const filteredConfirmed = attendees
    .map((name, originalIdx) => {
      const cleanName = name.replace(/\s*\((Convidado|Organizador).*?\)\s*/i, '').trim().toLowerCase();
      const matchedUser = allUsers.find((u) => u.name.trim().toLowerCase() === cleanName);
      const email = matchedUser ? matchedUser.email : '';
      return { name, email, originalIdx };
    })
    .filter(
      (item) =>
        !query ||
        item.name.toLowerCase().includes(query) ||
        (item.email && item.email.toLowerCase().includes(query))
    );

  if (filteredConfirmed.length === 0) {
    confirmedContainer.innerHTML = `<p style="font-size:0.86rem; color:var(--text-secondary); padding:0.4rem;">Nenhum convidado confirmado encontrado.</p>`;
  } else {
    confirmedContainer.innerHTML = filteredConfirmed
      .map((item) => {
        const isChecked = checkIns.some((c) => c.toLowerCase() === item.name.toLowerCase());
        const safeName = item.name.replace(/'/g, "\\'");
        return `
          <div class="saved-account-row" style="padding:0.55rem 0.75rem; margin-bottom:0.45rem;">
            <div>
              <strong>${item.originalIdx + 1}. ${item.name}</strong>
              ${item.email ? `<div style="font-size:0.78rem; color:var(--text-secondary);">${item.email}</div>` : ''}
            </div>
            <div style="display:flex; gap:0.4rem; align-items:center; flex-wrap:wrap;">
              ${
                canManage
                  ? `<button type="button" class="btn ${isChecked ? 'btn-primary' : 'btn-secondary'} btn-xs" onclick="toggleAttendeeCheckIn('${ev.id}', '${safeName}')">
                      <img src="${UI_ICONS.check}" class="inline-icon-sm" alt="Check-in" />
                      ${isChecked ? 'Presente (Check-in OK)' : 'Fazer Check-in'}
                    </button>
                    <button type="button" class="btn btn-danger btn-xs" onclick="openRemoveAttendeeModal('${ev.id}', ${item.originalIdx})" title="Remover ou Banir">
                      <img src="${UI_ICONS.userMinus}" class="inline-icon-sm" alt="Remover" /> Remover / Banir
                    </button>`
                  : `<span class="badge" style="background:${isChecked ? '#DCECE0' : 'var(--bg-secondary)'};">
                      ${isChecked ? '✓ Check-in Realizado' : 'Check-in Pendente'}
                    </span>`
              }
            </div>
          </div>
        `;
      })
      .join('');
  }

  // Renderiza Lista da Fila de Espera (FIFO) filtrada pela busca rápida
  const waitlistContainer = document.getElementById('modalWaitlistGuestsList');
  const filteredWaitlist = waitlist
    .map((w, originalIdx) => ({ ...w, originalIdx }))
    .filter(
      (w) =>
        !query ||
        (w.name && w.name.toLowerCase().includes(query)) ||
        (w.email && w.email.toLowerCase().includes(query))
    );

  if (filteredWaitlist.length === 0) {
    waitlistContainer.innerHTML = `<p style="font-size:0.86rem; color:var(--text-secondary); padding:0.4rem;">Ninguém na fila de espera no momento.</p>`;
  } else {
    waitlistContainer.innerHTML = filteredWaitlist
      .map(
        (w) => `
          <div class="saved-account-row" style="padding:0.55rem 0.75rem; margin-bottom:0.45rem; background:rgba(247,234,196,0.35);">
            <div>
              <strong>#${w.originalIdx + 1} — ${w.name}</strong>
              <div style="font-size:0.78rem; color:var(--text-secondary);">
                ${w.email ? `${w.email} • ` : ''}Entrada: ${formatDateTimeBR(w.timestamp)}
              </div>
            </div>
            <div style="display:flex; gap:0.4rem; align-items:center; flex-wrap:wrap;">
              ${
                canManage
                  ? `<button type="button" class="btn btn-primary btn-xs" onclick="promoteWaitlistMemberManually('${ev.id}', ${w.originalIdx})" title="Aprovar e mover para confirmados">
                      <img src="${UI_ICONS.userPlus}" class="inline-icon-sm" alt="Promover" /> Promover p/ Confirmados
                    </button>
                    <button type="button" class="btn btn-danger btn-xs" onclick="removeWaitlistMemberManually('${ev.id}', ${w.originalIdx})" title="Retirar da fila">
                      <img src="${UI_ICONS.close}" class="inline-icon-sm" alt="Remover" />
                    </button>`
                  : `<span class="badge">Posição #${w.originalIdx + 1}</span>`
              }
            </div>
          </div>
        `
      )
      .join('');
  }

  document.getElementById('exportGuestsTextarea').value = buildFormattedGuestListText(ev);
}

function closeExportGuestsModal() {
  document.getElementById('exportGuestsModal')?.classList.remove('open');
}

async function toggleAttendeeCheckIn(eventId, attendeeName) {
  await smartUpdateEvent(eventId, (ev) => {
    if (!Array.isArray(ev.checkIns)) ev.checkIns = [];
    const idx = ev.checkIns.findIndex((c) => c.toLowerCase() === attendeeName.toLowerCase());
    if (idx >= 0) {
      ev.checkIns.splice(idx, 1);
    } else {
      ev.checkIns.push(attendeeName);
    }
  });
  renderExportGuestsModalContent(eventId);
  refreshAllViews();
}

async function promoteWaitlistMemberManually(eventId, waitlistIdx) {
  let promotedPerson = null;
  await smartUpdateEvent(eventId, (ev) => {
    if (!Array.isArray(ev.waitlist) || !ev.waitlist[waitlistIdx]) return;
    if (!Array.isArray(ev.attendees)) ev.attendees = [];
    if (!ev.attendeeTimestamps) ev.attendeeTimestamps = {};

    promotedPerson = ev.waitlist.splice(waitlistIdx, 1)[0];
    if (
      promotedPerson &&
      !ev.attendees.some((a) => a.toLowerCase() === promotedPerson.name.toLowerCase())
    ) {
      ev.attendees.push(promotedPerson.name);
      ev.attendeeTimestamps[promotedPerson.name] = new Date().toISOString();
      // Se o limite era menor que o novo total, ajusta para comportar a promoção manual do organizador
      if (Number(ev.maxAttendees || 0) > 0 && ev.attendees.length > Number(ev.maxAttendees)) {
        ev.maxAttendees = ev.attendees.length;
      }
      notifyWaitlistPromotion(promotedPerson, ev);
    }
  });

  if (promotedPerson) {
    showToast(`"${promotedPerson.name}" foi promovido(a) da Fila de Espera para os Confirmados!`);
  }
  renderExportGuestsModalContent(eventId);
  refreshAllViews();
}

async function removeWaitlistMemberManually(eventId, waitlistIdx) {
  let removedPerson = null;
  await smartUpdateEvent(eventId, (ev) => {
    if (!Array.isArray(ev.waitlist) || !ev.waitlist[waitlistIdx]) return;
    removedPerson = ev.waitlist.splice(waitlistIdx, 1)[0];
  });
  if (removedPerson) {
    showToast(`"${removedPerson.name}" foi removido(a) da Fila de Espera.`);
  }
  renderExportGuestsModalContent(eventId);
  refreshAllViews();
}

function copyGuestsListText() {
  const text = document.getElementById('exportGuestsTextarea').value;
  copyTextWithFeedback(text, null, 'Copiado!', 'Lista completa copiada para a área de transferência!');
}

function downloadGuestsAsTxt() {
  const events = getInitialEvents();
  const ev = events.find((item) => item.id === currentExportEventId);
  const text = document.getElementById('exportGuestsTextarea').value;
  const fileName = ev ? `lista-convidados-${ev.code}.txt` : 'lista-convidados.txt';

  const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
  showToast(`Arquivo "${fileName}" baixado com sucesso!`);
}

function openMultiConfirmModal(eventId) {
  const ev = getInitialEvents().find((item) => item.id === eventId);
  if (!ev) return;

  const maxLimit = Number(ev.maxAttendees || 0);
  const currentCount = (ev.attendees || []).length;
  const waitlistCount = (ev.waitlist || []).length;
  const notice = document.getElementById('multiConfirmLimitNotice');

  if (maxLimit > 0) {
    const remaining = Math.max(0, maxLimit - currentCount);
    notice.innerHTML = `Capacidade: <strong>${currentCount} / ${maxLimit}</strong> vagas preenchidas (Restam <strong>${remaining}</strong> vagas imediatas • <strong>${waitlistCount}</strong> na fila). Nomes excedentes irão para a Fila de Espera.`;
  } else {
    notice.textContent = 'Você pode confirmar quantos nomes desejar (evento sem limite máximo de vagas).';
  }

  document.getElementById('multiConfirmEventId').value = eventId;
  document.getElementById('multiConfirmNamesInput').value = '';
  document.getElementById('multiConfirmModal').classList.add('open');
}

function closeMultiConfirmModal() {
  document.getElementById('multiConfirmModal')?.classList.remove('open');
}

function fillMyOwnNameInMultiConfirm() {
  const user = getCurrentUser();
  if (!user) return;
  const area = document.getElementById('multiConfirmNamesInput');
  area.value = area.value.trim() ? `${area.value.trim()}, ${user.name}` : user.name;
}

async function handleMultiConfirmSubmit(e) {
  e.preventDefault();
  const eventId = document.getElementById('multiConfirmEventId').value;
  const rawText = document.getElementById('multiConfirmNamesInput').value;

  const names = rawText
    .split(/[\n,]+/)
    .map((n) => n.trim())
    .filter(Boolean);

  if (names.length === 0) return;

  let addedConfirmed = 0;
  let addedWaitlist = 0;

  await smartUpdateEvent(eventId, (ev) => {
    if (!Array.isArray(ev.attendees)) ev.attendees = [];
    if (!Array.isArray(ev.waitlist)) ev.waitlist = [];
    if (!Array.isArray(ev.bannedAttendees)) ev.bannedAttendees = [];
    if (!ev.attendeeTimestamps) ev.attendeeTimestamps = {};

    const maxLimit = Number(ev.maxAttendees || 0);
    const nowISO = new Date().toISOString();

    for (const nm of names) {
      ev.bannedAttendees = ev.bannedAttendees.filter((b) => b.toLowerCase() !== nm.toLowerCase());
      const alreadyConf = ev.attendees.some((a) => a.toLowerCase() === nm.toLowerCase());
      const alreadyWait = ev.waitlist.some((w) => w.name.toLowerCase() === nm.toLowerCase());
      if (alreadyConf || alreadyWait) continue;

      if (maxLimit > 0 && ev.attendees.length >= maxLimit) {
        ev.waitlist.push({ name: nm, email: '', timestamp: nowISO });
        addedWaitlist++;
      } else {
        ev.attendees.push(nm);
        ev.attendeeTimestamps[nm] = nowISO;
        addedConfirmed++;
      }
    }
  });

  closeMultiConfirmModal();
  if (addedConfirmed > 0 && addedWaitlist > 0) {
    showToast(`${addedConfirmed} confirmado(s) e ${addedWaitlist} adicionado(s) à Fila de Espera!`);
  } else if (addedConfirmed > 0) {
    showToast(`${addedConfirmed} nome(s) confirmado(s) no evento!`);
  } else if (addedWaitlist > 0) {
    showToast(`${addedWaitlist} nome(s) adicionado(s) à Fila de Espera!`);
  }
  refreshAllViews();
}

function openRemoveAttendeeModal(eventId, attendeeIdx) {
  const events = getInitialEvents();
  const ev = events.find((item) => item.id === eventId);
  if (!ev || !ev.attendees[attendeeIdx]) return;

  const targetName = ev.attendees[attendeeIdx];
  document.getElementById('removeAttEventId').value = eventId;
  document.getElementById('removeAttIndex').value = String(attendeeIdx);
  document.getElementById('removeAttendeeTargetText').innerHTML =
    `Escolha como deseja remover <strong>${targetName}</strong> do evento <strong>${ev.title}</strong>:`;

  document.getElementById('removeAttendeeModal').classList.add('open');
}

function closeRemoveAttendeeModal() {
  document.getElementById('removeAttendeeModal')?.classList.remove('open');
}

async function executeAttendeeRemoval(isPermanent) {
  const eventId = document.getElementById('removeAttEventId').value;
  const idx = Number(document.getElementById('removeAttIndex').value);

  let cleanName = '';
  let promotedList = [];

  await smartUpdateEvent(eventId, (ev) => {
    if (!ev.attendees || !ev.attendees[idx]) return;
    const removedName = ev.attendees[idx];
    cleanName = removedName.replace(/\s*\(Convidado\)\s*/i, '').trim();
    ev.attendees.splice(idx, 1);
    ev.checkIns = (ev.checkIns || []).filter(
      (c) => c.toLowerCase() !== removedName.toLowerCase()
    );

    if (isPermanent) {
      if (!Array.isArray(ev.bannedAttendees)) ev.bannedAttendees = [];
      if (!ev.bannedAttendees.includes(removedName)) ev.bannedAttendees.push(removedName);
      if (cleanName && !ev.bannedAttendees.includes(cleanName)) ev.bannedAttendees.push(cleanName);
    }

    promotedList = checkAndAutoPromoteWaitlist(ev);
  });

  closeRemoveAttendeeModal();
  if (cleanName) {
    const promoSuffix = promotedList.length > 0 ? ` "${promotedList[0].name}" subiu da Fila de Espera!` : '';
    if (isPermanent) {
      showToast(`"${cleanName}" foi bloqueado permanentemente neste evento.${promoSuffix}`);
    } else {
      showToast(`"${cleanName}" foi removido da lista.${promoSuffix}`);
    }
  }
  refreshAllViews();
}

function openBannedListModal(eventId) {
  const events = getInitialEvents();
  const ev = events.find((item) => item.id === eventId);
  if (!ev) return;

  const container = document.getElementById('bannedListContainer');
  const banned = ev.bannedAttendees || [];

  if (banned.length === 0) {
    container.innerHTML = `<p style="color:var(--text-secondary);">Nenhum nome bloqueado.</p>`;
  } else {
    container.innerHTML = banned
      .map(
        (nm, i) => `
        <div class="saved-account-row">
          <strong>${nm}</strong>
          <button type="button" class="btn btn-secondary btn-xs" onclick="unbanPersonFromEvent('${ev.id}', ${i})">
            Desbloquear
          </button>
        </div>
      `
      )
      .join('');
  }
  document.getElementById('bannedListModal').classList.add('open');
}

function closeBannedListModal() {
  document.getElementById('bannedListModal')?.classList.remove('open');
}

async function unbanPersonFromEvent(eventId, banIdx) {
  await smartUpdateEvent(eventId, (ev) => {
    if (!ev.bannedAttendees) return;
    ev.bannedAttendees.splice(banIdx, 1);
  });
  openBannedListModal(eventId);
  refreshAllViews();
  showToast('Participante desbloqueado.');
}

/* =========================================================
   Gerenciador de Admins e Permissões (Exclusivo Admin Mestre)
   ========================================================= */
function injectManageAdminsModal() {
  const html = `
    <div id="manageAdminsModal" class="modal-backdrop">
      <div class="modal-window modal-lg">
        <button class="close-modal" onclick="closeManageAdminsModal()">
          <img src="${UI_ICONS.close}" class="inline-icon-sm" alt="Fechar" />
        </button>
        <h3 style="display:flex; align-items:center; gap:0.5rem;">
          <img src="${UI_ICONS.crown}" class="inline-icon" alt="Coroa" />
          Gerenciar Administradores & Permissões
        </h3>
        <p style="font-size:0.9rem; color:var(--text-secondary); margin:0.4rem 0 1rem;">
          Exclusivo para <strong>${ADMIN_CREDENTIALS.email}</strong>: escolha quais usuários são administradores e marque exatamente as permissões de cada um. Outros admins não podem alterar estas configurações.
        </p>

        <form onsubmit="handleQuickAddUserForAdmin(event)" style="display:flex; gap:0.5rem; flex-wrap:wrap; margin-bottom:1.2rem;">
          <input type="text" id="newAdminUserName" class="form-control" style="flex:1; min-width:160px;" placeholder="Nome do usuário" required />
          <input type="email" id="newAdminUserEmail" class="form-control" style="flex:1; min-width:180px;" placeholder="email@usuario.com" required />
          <input type="password" id="newAdminUserPass" class="form-control" style="width:140px;" placeholder="Senha inicial" required />
          <button type="submit" class="btn btn-primary btn-sm">+ Cadastrar & Tornar Admin</button>
        </form>

        <div id="adminsUsersListContainer"></div>
      </div>
    </div>
  `;
  document.body.insertAdjacentHTML('beforeend', html);
}

function openManageAdminsModal() {
  if (!isMasterAdmin()) {
    showToast('Apenas o Admin Mestre (boralaeventosnet@gmail.com) pode gerenciar outros admins.');
    return;
  }
  renderManageAdminsList();
  document.getElementById('manageAdminsModal').classList.add('open');
}

function closeManageAdminsModal() {
  document.getElementById('manageAdminsModal')?.classList.remove('open');
}

function handleQuickAddUserForAdmin(e) {
  e.preventDefault();
  if (!isMasterAdmin()) return;

  const name = document.getElementById('newAdminUserName').value.trim();
  const email = document.getElementById('newAdminUserEmail').value.trim().toLowerCase();
  const pass = document.getElementById('newAdminUserPass').value;

  const users = getUsersList();
  const existing = users.find((u) => u.email.toLowerCase() === email);

  if (existing) {
    existing.isAdmin = true;
    existing.permissions = existing.permissions || {
      canViewPrivate: true,
      canEditEvents: true,
      canDeleteEvents: false,
      canManageAttendees: true
    };
  } else {
    users.push({
      name,
      email,
      pass,
      role: 'admin_delegated',
      isAdmin: true,
      receiveEmails: true,
      permissions: {
        canViewPrivate: true,
        canEditEvents: true,
        canDeleteEvents: false,
        canManageAttendees: true
      }
    });
  }

  saveUsersList(users);
  pushToCloudJSON();
  e.target.reset();
  renderManageAdminsList();
  showToast(`Permissões de Admin ativadas para ${email}!`);
}

function renderManageAdminsList() {
  const container = document.getElementById('adminsUsersListContainer');
  const users = getUsersList().filter(
    (u) => u.email.toLowerCase() !== ADMIN_CREDENTIALS.email.toLowerCase()
  );

  if (users.length === 0) {
    container.innerHTML = `<p style="color:var(--text-secondary);">Nenhum outro usuário cadastrado ainda. Use os campos acima para adicionar alguém.</p>`;
    return;
  }

  container.innerHTML = users
    .map((u) => {
      const perms = u.permissions || {
        canViewPrivate: false,
        canEditEvents: false,
        canDeleteEvents: false,
        canManageAttendees: false
      };

      return `
        <div class="admin-user-row">
          <div style="flex:1; min-width:240px;">
            <div style="display:flex; justify-content:space-between; align-items:center;">
              <strong>${u.name} <small style="color:var(--text-secondary);">(${u.email})</small></strong>
              <label class="perm-label" style="background:${u.isAdmin ? '#DCECE0' : 'var(--bg-secondary)'}; color:#2D3436;">
                <input type="checkbox" ${u.isAdmin ? 'checked' : ''} onchange="toggleUserAdminRole('${u.email}', this.checked)" />
                Ativar como Admin
              </label>
            </div>

            ${
              u.isAdmin
                ? `
                <div class="perm-checkbox-group">
                  <label class="perm-label">
                    <input type="checkbox" ${perms.canViewPrivate ? 'checked' : ''} onchange="updateUserAdminPerm('${u.email}', 'canViewPrivate', this.checked)" />
                    Ver Eventos Privados
                  </label>
                  <label class="perm-label">
                    <input type="checkbox" ${perms.canEditEvents ? 'checked' : ''} onchange="updateUserAdminPerm('${u.email}', 'canEditEvents', this.checked)" />
                    Editar Eventos & Limite de Vagas
                  </label>
                  <label class="perm-label">
                    <input type="checkbox" ${perms.canDeleteEvents ? 'checked' : ''} onchange="updateUserAdminPerm('${u.email}', 'canDeleteEvents', this.checked)" />
                    Excluir Eventos
                  </label>
                  <label class="perm-label">
                    <input type="checkbox" ${perms.canManageAttendees ? 'checked' : ''} onchange="updateUserAdminPerm('${u.email}', 'canManageAttendees', this.checked)" />
                    Confirmar / Remover Pessoas / Portaria
                  </label>
                </div>
              `
                : ''
            }
          </div>
        </div>
      `;
    })
    .join('');
}

function toggleUserAdminRole(email, isChecked) {
  if (!isMasterAdmin()) return;
  const users = getUsersList();
  const u = users.find((item) => item.email.toLowerCase() === email.toLowerCase());
  if (!u) return;

  u.isAdmin = isChecked;
  if (isChecked && !u.permissions) {
    u.permissions = {
      canViewPrivate: true,
      canEditEvents: true,
      canDeleteEvents: false,
      canManageAttendees: true
    };
  }
  saveUsersList(users);
  pushToCloudJSON();
  renderManageAdminsList();
  showToast(`Status de Admin atualizado para ${u.name}.`);
}

function updateUserAdminPerm(email, permKey, isChecked) {
  if (!isMasterAdmin()) return;
  const users = getUsersList();
  const u = users.find((item) => item.email.toLowerCase() === email.toLowerCase());
  if (!u) return;

  u.permissions = u.permissions || {};
  u.permissions[permKey] = isChecked;
  saveUsersList(users);
  pushToCloudJSON();
  showToast('Permissão atualizada!');
}

/* =========================================================
   Edição Completa de Eventos, Categorias, Horários e Limite de Convidados
   ========================================================= */
let adminEditingSchedules = {};
let previousEditingDefaultTime = '19:00';

async function deleteEventWithPermission(eventId) {
  const ev = getInitialEvents().find((e) => e.id === eventId);
  if (!ev || !canDeleteSpecificEvent(ev)) {
    showToast('Você não possui permissão para excluir este evento.');
    return;
  }
  const events = getInitialEvents().filter((e) => e.id !== eventId);
  await saveEvents(events);
  showToast('Evento excluído com sucesso.');
  refreshAllViews();
}

function injectAdminEditModal() {
  const modalHTML = `
    <div id="adminEditModal" class="modal-backdrop">
      <div class="modal-window modal-lg">
        <button class="close-modal" onclick="closeAdminEditModal()">
          <img src="${UI_ICONS.close}" class="inline-icon-sm" alt="Fechar" />
        </button>
        <h3 style="display:flex; align-items:center; gap:0.5rem;">
          <img src="${UI_ICONS.edit}" class="inline-icon" alt="Editar" />
          Alterar Todos os Dados do Evento
        </h3>
        <p style="font-size:0.9rem; color:var(--text-secondary); margin-bottom:1.2rem;">
          Altere informações, categoria, limite máximo de convidados, datas e horários. Se você aumentar o limite de vagas, os primeiros da Fila de Espera serão promovidos automaticamente.
        </p>

        <form onsubmit="handleAdminSaveEvent(event)">
          <input type="hidden" id="adminEditId" />

          <div style="display:grid; grid-template-columns:1.4fr 0.8fr; gap:0.85rem;">
            <div class="form-group">
              <label>Nome do Evento</label>
              <input type="text" id="adminEditTitle" class="form-control" required />
            </div>
            <div class="form-group">
              <label>Categoria</label>
              <select id="adminEditCategory" class="form-control">
                ${EVENT_CATEGORIES.map((c) => `<option value="${c}">${c}</option>`).join('')}
              </select>
            </div>
          </div>

          <div style="display:grid; grid-template-columns:1fr 1fr 1fr; gap:0.85rem;">
            <div class="form-group">
              <label>Privacidade</label>
              <select id="adminEditPrivacy" class="form-control">
                <option value="public">Público</option>
                <option value="private">Só Convite (Privado)</option>
              </select>
            </div>
            <div class="form-group">
              <label>Máx. de Convidados (0 = Sem limite)</label>
              <input type="number" id="adminEditMaxAttendees" class="form-control" min="0" placeholder="0 (Ilimitado)" />
            </div>
            <div class="form-group">
              <label>Código do Convite</label>
              <input type="text" id="adminEditCode" class="form-control" maxlength="14" required />
            </div>
          </div>

          <div style="display:grid; grid-template-columns:1.4fr 1fr; gap:1rem; align-items:end;">
            <div class="form-group">
              <label>Datas Selecionadas (YYYY-MM-DD separadas por vírgula)</label>
              <input type="text" id="adminEditDates" class="form-control" oninput="syncAdminScheduleRowsFromInput()" required />
            </div>
            <div class="form-group">
              <label>Horário Padrão (Atualiza todos os meses)</label>
              <input type="time" id="adminEditTime" class="form-control" oninput="handleEditDefaultTimeChange(this.value)" required />
            </div>
          </div>

          <!-- Editor de Horários de Cada Dia -->
          <div class="form-group" style="background:var(--bg-secondary); padding:1rem; border-radius:var(--radius-md);">
            <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:0.5rem; margin-bottom:0.65rem;">
              <label style="margin:0; display:flex; align-items:center; gap:0.4rem;">
                <img src="${UI_ICONS.clock}" class="inline-icon" alt="Horários" />
                Horários de Cada Dia (Início ou Início e Fim)
              </label>
              <button type="button" class="btn btn-secondary btn-xs" onclick="applyEditDefaultTimeToAllDays()">
                Igualar todos os dias ao Horário Padrão
              </button>
            </div>
            <div id="adminDaySchedulesList" style="max-height:220px; overflow-y:auto;"></div>
          </div>

          <div style="display:grid; grid-template-columns:1fr 1fr; gap:1rem;">
            <div class="form-group">
              <label>Local do Evento</label>
              <input type="text" id="adminEditLocation" class="form-control" required />
            </div>
            <div class="form-group">
              <label>Nome do Organizador</label>
              <input type="text" id="adminEditHostName" class="form-control" required />
            </div>
          </div>

          <div class="form-group">
            <label>Descrição</label>
            <textarea id="adminEditDesc" class="form-control" rows="3" required></textarea>
          </div>

          <div style="display:grid; grid-template-columns:1fr 1fr 1fr 1fr; gap:0.65rem;">
            <div class="form-group">
              <label>Cor do Cartão</label>
              <select id="adminEditTheme" class="form-control">
                <option value="card-theme-crimson">Vermelho Cereja</option>
                <option value="card-theme-cobalt">Azul Safira</option>
                <option value="card-theme-amethyst">Roxo Ametista</option>
                <option value="card-theme-indigo">Índigo Suave</option>
                <option value="card-theme-sage">Verde Sálvia</option>
                <option value="card-theme-mustard">Amarelo Âmbar</option>
                <option value="card-theme-terracotta">Coral Terracota</option>
                <option value="card-theme-mint">Turquesa Menta</option>
                <option value="card-theme-aurora">Degradê Aurora</option>
                <option value="card-theme-sunset">Degradê Pôr do Sol</option>
                <option value="card-theme-breeze">Degradê Brisa</option>
              </select>
            </div>
            <div class="form-group">
              <label>Ícone Ilustrado</label>
              <select id="adminEditSticker" class="form-control">
                ${Object.entries(EVENT_STICKERS)
                  .map(([k, v]) => `<option value="${k}">${v.label}</option>`)
                  .join('')}
              </select>
            </div>
            <div class="form-group">
              <label>Moldura</label>
              <select id="adminEditBorder" class="form-control">
                <option value="card-border-solid">Borda Sólida</option>
                <option value="card-border-dashed">Tracejada</option>
                <option value="card-border-double">Moldura Dupla</option>
                <option value="card-border-thick">Destaque Forte</option>
              </select>
            </div>
            <div class="form-group">
              <label>Textura</label>
              <select id="adminEditPattern" class="form-control">
                <option value="card-pattern-dots">Pontilhado</option>
                <option value="card-pattern-grid">Quadriculado</option>
                <option value="card-pattern-none">Liso</option>
              </select>
            </div>
          </div>

          <div class="form-group">
            <label>Participantes Confirmados (separados por vírgula)</label>
            <textarea id="adminEditAttendees" class="form-control" rows="2"></textarea>
          </div>

          <div style="display:flex; gap:0.75rem; margin-top:1rem;">
            <button type="submit" class="btn btn-primary" style="flex:1;">
              <img src="${UI_ICONS.save}" class="inline-icon-sm" alt="Salvar" /> Salvar Alterações & Notificar Inscritos
            </button>
            <button type="button" class="btn btn-secondary" onclick="closeAdminEditModal()">Cancelar</button>
          </div>
        </form>
      </div>
    </div>
  `;
  document.body.insertAdjacentHTML('beforeend', modalHTML);
}

function handleEditDefaultTimeChange(newTime) {
  if (!newTime) return;
  Object.keys(adminEditingSchedules).forEach((iso) => {
    if (!adminEditingSchedules[iso].start || adminEditingSchedules[iso].start === previousEditingDefaultTime) {
      adminEditingSchedules[iso].start = newTime;
    }
  });
  previousEditingDefaultTime = newTime;
  syncAdminScheduleRowsFromInput();
}

function applyEditDefaultTimeToAllDays() {
  const defTime = document.getElementById('adminEditTime').value || '19:00';
  const rawDates = document.getElementById('adminEditDates').value
    .split(',')
    .map((d) => d.trim())
    .filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d));

  rawDates.forEach((iso) => {
    adminEditingSchedules[iso] = { start: defTime, end: '' };
  });
  previousEditingDefaultTime = defTime;
  syncAdminScheduleRowsFromInput();
  showToast('Todos os dias de todos os meses foram igualados ao Horário Padrão!');
}

function syncAdminScheduleRowsFromInput() {
  const rawDates = document.getElementById('adminEditDates').value
    .split(',')
    .map((d) => d.trim())
    .filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d))
    .sort();

  const defaultTime = document.getElementById('adminEditTime').value || '19:00';
  const container = document.getElementById('adminDaySchedulesList');

  if (rawDates.length === 0) {
    container.innerHTML = `<small style="color:var(--text-secondary);">Informe ao menos uma data válida no formato YYYY-MM-DD.</small>`;
    return;
  }

  container.innerHTML = rawDates
    .map((iso) => {
      const sc = adminEditingSchedules[iso] || { start: defaultTime, end: '' };
      return `
        <div class="schedule-day-row">
          <strong>Dia ${formatDateBR(iso)}</strong>
          <div style="display:flex; align-items:center; gap:0.45rem; flex-wrap:wrap;">
            <label style="margin:0; font-size:0.8rem;">Início:</label>
            <input type="time" class="form-control" style="width:120px; padding:0.35rem 0.5rem;" value="${sc.start || defaultTime}" onchange="updateAdminDaySchedule('${iso}', 'start', this.value)" required />
            <label style="margin:0; font-size:0.8rem;">Fim (opcional):</label>
            <input type="time" class="form-control" style="width:120px; padding:0.35rem 0.5rem;" value="${sc.end || ''}" onchange="updateAdminDaySchedule('${iso}', 'end', this.value)" />
          </div>
        </div>
      `;
    })
    .join('');
}

function updateAdminDaySchedule(iso, field, val) {
  if (!adminEditingSchedules[iso]) {
    adminEditingSchedules[iso] = {
      start: document.getElementById('adminEditTime').value || '19:00',
      end: ''
    };
  }
  adminEditingSchedules[iso][field] = val;
}

function openAdminEditModal(eventId) {
  const events = getInitialEvents();
  const ev = events.find((item) => item.id === eventId);
  if (!ev || !canEditSpecificEvent(ev)) {
    showToast('Você não tem permissão para editar este evento.');
    return;
  }

  const datesArray = ev.dates || (ev.date ? [ev.date] : []);
  adminEditingSchedules = JSON.parse(JSON.stringify(ev.daySchedules || {}));
  previousEditingDefaultTime = ev.time || '19:00';

  document.getElementById('adminEditId').value = ev.id;
  document.getElementById('adminEditTitle').value = ev.title;
  document.getElementById('adminEditCategory').value = normalizeEventCategory(ev.category);
  document.getElementById('adminEditPrivacy').value = ev.privacy;
  document.getElementById('adminEditMaxAttendees').value = ev.maxAttendees || 0;
  document.getElementById('adminEditCode').value = ev.code;
  document.getElementById('adminEditDates').value = datesArray.join(', ');
  document.getElementById('adminEditTime').value = ev.time || '19:00';
  document.getElementById('adminEditLocation').value = ev.location;
  document.getElementById('adminEditHostName').value = ev.hostName;
  document.getElementById('adminEditDesc').value = ev.description;
  document.getElementById('adminEditTheme').value = ev.theme || 'card-theme-sage';
  document.getElementById('adminEditSticker').value = ev.sticker || 'party';
  document.getElementById('adminEditBorder').value = ev.border || 'card-border-solid';
  document.getElementById('adminEditPattern').value = ev.pattern || 'card-pattern-dots';
  document.getElementById('adminEditAttendees').value = (ev.attendees || []).join(', ');

  syncAdminScheduleRowsFromInput();
  document.getElementById('adminEditModal').classList.add('open');
}

function closeAdminEditModal() {
  document.getElementById('adminEditModal')?.classList.remove('open');
}

async function handleAdminSaveEvent(e) {
  e.preventDefault();
  const id = document.getElementById('adminEditId').value;
  const localEv = getInitialEvents().find((item) => item.id === id);
  if (!localEv || !canEditSpecificEvent(localEv)) return;

  const oldEventCopy = JSON.parse(JSON.stringify(localEv));

  const rawDates = document.getElementById('adminEditDates').value
    .split(',')
    .map((d) => d.trim())
    .filter(Boolean)
    .sort();

  const rawAttendees = document.getElementById('adminEditAttendees').value
    .split(',')
    .map((a) => a.trim())
    .filter(Boolean);

  const defaultTime = document.getElementById('adminEditTime').value || '19:00';
  const cleanedSchedules = {};
  rawDates.forEach((iso) => {
    const sc = adminEditingSchedules[iso];
    if (sc && ((sc.start && sc.start !== defaultTime) || sc.end)) {
      cleanedSchedules[iso] = { start: sc.start || defaultTime, end: sc.end || '' };
    }
  });

  const maxGuestsVal = Math.max(0, Number(document.getElementById('adminEditMaxAttendees').value || 0));

  const updatedEvent = await smartUpdateEvent(id, (ev) => {
    ev.title = document.getElementById('adminEditTitle').value.trim();
    ev.category = document.getElementById('adminEditCategory').value || 'Geral';
    ev.privacy = document.getElementById('adminEditPrivacy').value;
    ev.maxAttendees = maxGuestsVal;
    ev.code = document.getElementById('adminEditCode').value.trim().toUpperCase();
    ev.dates = rawDates.length ? rawDates : ev.dates;
    ev.time = defaultTime;
    ev.daySchedules = cleanedSchedules;
    ev.location = document.getElementById('adminEditLocation').value.trim();
    ev.hostName = document.getElementById('adminEditHostName').value.trim();
    ev.description = document.getElementById('adminEditDesc').value.trim();
    ev.theme = document.getElementById('adminEditTheme').value;
    ev.sticker = document.getElementById('adminEditSticker').value;
    ev.border = document.getElementById('adminEditBorder').value;
    ev.pattern = document.getElementById('adminEditPattern').value;
    ev.attendees = rawAttendees;

    // Se o limite aumentou ou vagas abriram, promove automaticamente da Fila de Espera
    checkAndAutoPromoteWaitlist(ev);
  });

  closeAdminEditModal();
  refreshAllViews();

  if (updatedEvent) {
    await notifyAttendeesOfEventChanges(oldEventCopy, updatedEvent);
  }
}

/* =========================================================
   Banner de Cookies, Rodapé com Gmail e Política de Privacidade
   ========================================================= */
function injectCookieConsentBanner() {
  const alreadyAccepted = getBrowserCookie('borala_cookie_consent');
  if (alreadyAccepted === 'accepted') return;

  const bannerHTML = `
    <div id="cookieConsentBanner" class="cookie-banner">
      <div style="flex:1; min-width:240px;">
        <strong style="display:flex; align-items:center; gap:0.45rem; margin-bottom:0.25rem;">
          <img src="${UI_ICONS.shield}" class="inline-icon" alt="Cookies" />
          Aviso de Cookies & Privacidade
        </strong>
        <p style="font-size:0.86rem; color:var(--text-secondary);">
          Utilizamos cookies e armazenamento local no navegador para lembrar sua sessão, preferências de tema (claro/escuro) e facilitar a troca rápida de contas.
        </p>
      </div>
      <div style="display:flex; gap:0.5rem; flex-wrap:wrap;">
        <button type="button" class="btn btn-primary btn-sm" onclick="acceptSiteCookies()">
          Aceitar Cookies
        </button>
        <button type="button" class="btn btn-secondary btn-sm" onclick="openPrivacyModal()">
          Política de Privacidade
        </button>
      </div>
    </div>
  `;
  document.body.insertAdjacentHTML('beforeend', bannerHTML);
}

function acceptSiteCookies() {
  setBrowserCookie('borala_cookie_consent', 'accepted', 365);
  const currentTheme = document.documentElement.getAttribute('data-theme') || 'light';
  setBrowserCookie('borala_cookie_theme', currentTheme, 365);
  const user = getCurrentUser();
  if (user && user.email) {
    setBrowserCookie('borala_cookie_user', user.email, 30);
  }
  document.getElementById('cookieConsentBanner')?.remove();
  showToast('Preferências de cookies salvas com sucesso!');
}

function injectFooterAndPrivacyModal() {
  const footerHTML = `
    <footer class="site-footer">
      <div class="footer-grid">
        <div class="footer-col">
          <h4>
            <img src="${UI_ICONS.logo}" class="inline-icon" alt="BoraLá" />
            <span>BoraLá! Eventos</span>
          </h4>
          <p>
            Plataforma prática e acolhedora para criar eventos personalizados, definir limite de vagas com fila de espera automática, portaria com check-in e compartilhar convites por link ou código.
          </p>
        </div>

        <div class="footer-col">
          <h4>
            <img src="${UI_ICONS.phone}" class="inline-icon" alt="Contatos" />
            <span>Contatos Oficiais</span>
          </h4>
          <ul class="footer-contact-list">
            <li>
              <strong>Telefone / WhatsApp:</strong>
              <a href="https://wa.me/55${SITE_CONTACTS.phoneRaw}" target="_blank" rel="noopener">
                ${SITE_CONTACTS.phoneFormatted}
              </a>
            </li>
            <li>
              <strong>E-mail de Suporte (Gmail):</strong>
              <a href="${SITE_CONTACTS.gmailComposeUrl}" target="_blank" rel="noopener" title="Abrir diretamente no Gmail">
                ${SITE_CONTACTS.email}
              </a>
            </li>
          </ul>
        </div>

        <div class="footer-col">
          <h4>
            <img src="${UI_ICONS.shield}" class="inline-icon" alt="Privacidade" />
            <span>Privacidade, Cookies & Segurança</span>
          </h4>
          <p style="margin-bottom: 0.65rem;">
            Seus dados e eventos são protegidos. Veja como funcionam os cookies, notificações opcionais por e-mail e permissões.
          </p>
          <button type="button" class="btn btn-secondary btn-sm" onclick="openPrivacyModal()">
            <img src="${UI_ICONS.doc}" class="inline-icon-sm" alt="Política" />
            Ler Política de Privacidade
          </button>
        </div>
      </div>

      <div class="footer-bottom">
        <span>© 2026 BoraLá! Eventos — Todos os direitos reservados.</span>
        <span>
          Contato direto: ${SITE_CONTACTS.phoneFormatted} |
          <a href="${SITE_CONTACTS.gmailComposeUrl}" target="_blank" rel="noopener" style="color:inherit; text-decoration:underline;">
            ${SITE_CONTACTS.email}
          </a>
        </span>
      </div>
    </footer>

    <div id="privacyPolicyModal" class="modal-backdrop">
      <div class="modal-window modal-lg">
        <button class="close-modal" onclick="closePrivacyModal()">
          <img src="${UI_ICONS.close}" class="inline-icon-sm" alt="Fechar" />
        </button>
        <h3 style="display:flex; align-items:center; gap:0.5rem;">
          <img src="${UI_ICONS.shield}" class="inline-icon" alt="Privacidade" />
          Política de Privacidade, Cookies e Termos — BoraLá! Eventos
        </h3>
        <div style="font-size:0.92rem; color:var(--text-secondary); display:flex; flex-direction:column; gap:0.8rem; margin-top:1rem;">
          <p>
            <strong>1. Coleta e Finalidade dos Dados:</strong> O BoraLá! coleta apenas os dados essenciais fornecidos pelo usuário (nome completo, endereço de e-mail para autenticação, datas e horários de eventos) com a finalidade exclusiva de organizar eventos, controlar o limite de vagas e fila de espera, exportar listas de presença e enviar avisos importantes sobre eventos confirmados.
          </p>
          <p>
            <strong>2. Escolha sobre Notificações Automáticas por E-mail:</strong> O usuário tem total liberdade para escolher se deseja ou não receber e-mails automáticos quando houver alterações em eventos ou quando for promovido da Fila de Espera. Essa opção pode ser marcada no momento do login/cadastro ou alterada a qualquer instante no painel de conta do usuário.
          </p>
          <p>
            <strong>3. Uso de Cookies e Armazenamento Local:</strong> Utilizamos cookies do navegador com prazo de expiração definido e armazenamento local para manter sua sessão ativa, memorizar sua preferência entre Modo Claro ou Escuro e permitir a troca rápida entre contas salvas no mesmo aparelho.
          </p>
          <p>
            <strong>4. Limite de Convidados, Fila de Espera, Portaria e Exportação:</strong> O criador de um evento e os administradores podem definir e alterar o número máximo de convidados, realizar check-in de portaria e exportar a lista de confirmados e fila de espera em formato <code>.txt</code> ou <code>.csv</code>.
          </p>
          <p>
            <strong>5. Hierarquia Administrativa:</strong> A conta administrativa mestre (<code>${SITE_CONTACTS.email}</code>) possui controle integral sobre a plataforma e pode delegar permissões específicas a administradores auxiliares, os quais não podem alterar permissões de outros administradores.
          </p>
          <p>
            <strong>6. Canais Oficiais de Atendimento:</strong>
            <br />• <strong>WhatsApp / Telefone:</strong> ${SITE_CONTACTS.phoneFormatted} (${SITE_CONTACTS.phoneRaw})
            <br />• <strong>E-mail Oficial (Gmail):</strong> <a href="${SITE_CONTACTS.gmailComposeUrl}" target="_blank" rel="noopener">${SITE_CONTACTS.email}</a>
          </p>
        </div>
        <button type="button" class="btn btn-primary" style="width:100%; margin-top:1.25rem;" onclick="closePrivacyModal()">
          Entendi e Fechar
        </button>
      </div>
    </div>
  `;
  document.body.insertAdjacentHTML('beforeend', footerHTML);
}

function openPrivacyModal() {
  document.getElementById('privacyPolicyModal')?.classList.add('open');
}

function closePrivacyModal() {
  document.getElementById('privacyPolicyModal')?.classList.remove('open');
}

/* =========================================================
   Modal do Cabeçalho (Login, Cadastro, Código de Convite e Troca de Contas)
   ========================================================= */
function injectHeaderModal() {
  const modalHTML = `
    <div id="headerAccessModal" class="modal-backdrop">
      <div class="modal-window">
        <button class="close-modal" onclick="closeHeaderModal()">
          <img src="${UI_ICONS.close}" class="inline-icon-sm" alt="Fechar" />
        </button>
        <h3>Acessar o BoraLá!</h3>
        <p style="font-size:0.9rem; color:var(--text-secondary);">
          Entre na sua conta, escolha suas preferências de e-mail ou acesse um convite por código.
        </p>

        <div class="modal-tabs">
          <button id="tabBtnLogin" class="modal-tab active" onclick="switchModalTab('login')">
            Fazer Login / Conta
          </button>
          <button id="tabBtnInvite" class="modal-tab" onclick="switchModalTab('invite')">
            Usar Código
          </button>
        </div>

        <div id="modalPaneLogin">
          <form onsubmit="handleAuthSubmit(event)">
            <div class="form-group">
              <label>Nome Completo (para novos cadastros)</label>
              <input type="text" id="authName" class="form-control" placeholder="Ex: Gabriel Silveira" />
            </div>
            <div class="form-group">
              <label>E-mail</label>
              <input type="email" id="authEmail" class="form-control" placeholder="seu@email.com" required />
            </div>
            <div class="form-group">
              <label>Senha</label>
              <input type="password" id="authPass" class="form-control" placeholder="••••••••" required />
            </div>

            <div class="form-group" style="display:flex; flex-direction:column; gap:0.5rem; margin-bottom:1rem;">
              <label class="perm-label" style="display:inline-flex;">
                <input type="checkbox" id="authReceiveEmailsChk" checked />
                Quero receber e-mails automáticos quando um evento for alterado ou quando subir da fila de espera
              </label>
              <label class="perm-label" style="display:inline-flex;">
                <input type="checkbox" id="authSaveAccountChk" checked />
                Manter minha sessão conectada neste dispositivo
              </label>
            </div>

            <button type="submit" class="btn btn-primary" style="width:100%;">
              Entrar / Criar Conta
            </button>
          </form>

          <div id="savedAccountsInLoginModal" style="margin-top:1.25rem;"></div>
        </div>

        <div id="modalPaneInvite" style="display:none;">
          <form onsubmit="handleModalCodeSubmit(event)">
            <div class="form-group">
              <label>Código do Convite (Padrão XXXX-XXXX-1234)</label>
              <input type="text" id="modalInviteInput" class="code-input" style="width:100%;" placeholder="XXXX-XXXX-1234" maxlength="14" required />
            </div>
            <p style="font-size:0.85rem; color:var(--text-secondary); margin-bottom:1rem;">
              Entrando apenas com o código (sem login), você poderá confirmar presença ou entrar na fila de espera com seu nome completo.
            </p>
            <button type="submit" class="btn btn-primary" style="width:100%;">
              Abrir Evento do Convite
            </button>
          </form>
        </div>
      </div>
    </div>

    <div id="accountSwitcherModal" class="modal-backdrop">
      <div class="modal-window">
        <button class="close-modal" onclick="closeAccountSwitcherModal()">
          <img src="${UI_ICONS.close}" class="inline-icon-sm" alt="Fechar" />
        </button>
        <h3 style="display:flex; align-items:center; gap:0.5rem;">
          <img src="${UI_ICONS.switchUser}" class="inline-icon" alt="Trocar Conta" />
          Minha Conta
        </h3>
        <p style="font-size:0.9rem; color:var(--text-secondary); margin:0.4rem 0 1rem;">
          Configure o recebimento de e-mails da sua conta.
        </p>

        <div id="currentAccountEmailPrefBox" style="margin-bottom:1rem;"></div>

        <div id="savedAccountsListContainer"></div>

        <div style="display:flex; gap:0.5rem; margin-top:1rem;">
          <button type="button" class="btn btn-primary" style="flex:1;" onclick="closeAccountSwitcherModal(); openHeaderModal('login');">
            + Entrar com Outra Conta
          </button>
          <button type="button" class="btn btn-secondary" onclick="logoutUser(); closeAccountSwitcherModal();">
            Sair da Conta Atual
          </button>
        </div>
      </div>
    </div>
  `;
  document.body.insertAdjacentHTML('beforeend', modalHTML);

  const modalCodeInput = document.getElementById('modalInviteInput');
  if (modalCodeInput) applyCodeMask(modalCodeInput);
}

function renderSavedAccountsList() {
  const saved = getSavedAccounts();
  const current = getCurrentUser();
  const prefBox = document.getElementById('currentAccountEmailPrefBox');
  const container1 = document.getElementById('savedAccountsListContainer');
  const container2 = document.getElementById('savedAccountsInLoginModal');

  if (prefBox) {
    if (current) {
      const wantsEmails = current.receiveEmails !== false;
      prefBox.innerHTML = `
        <div class="saved-account-row" style="background:var(--bg-secondary);">
          <label class="perm-label" style="width:100%; background:transparent; padding:0;">
            <input type="checkbox" ${wantsEmails ? 'checked' : ''} onchange="toggleCurrentUserEmailOptIn(this.checked)" />
            <img src="${UI_ICONS.mail}" class="inline-icon-sm" alt="E-mail" />
            <span>Receber e-mails automáticos de alterações e fila de espera (<strong>${current.email}</strong>)</span>
          </label>
        </div>
      `;
    } else {
      prefBox.innerHTML = '';
    }
  }

const buildHTML = () => '';

  if (container1) container1.innerHTML = buildHTML();
  if (container2) container2.innerHTML = buildHTML();
}

function openAccountSwitcherModal() {
  renderSavedAccountsList();
  document.getElementById('accountSwitcherModal')?.classList.add('open');
}

function closeAccountSwitcherModal() {
  document.getElementById('accountSwitcherModal')?.classList.remove('open');
}

function openHeaderModal(defaultTab = 'login') {
  const modal = document.getElementById('headerAccessModal');
  if (!modal) return;
  renderSavedAccountsList();
  modal.classList.add('open');
  switchModalTab(defaultTab);
}

function closeHeaderModal() {
  document.getElementById('headerAccessModal')?.classList.remove('open');
}

function switchModalTab(tab) {
  const loginPane = document.getElementById('modalPaneLogin');
  const invitePane = document.getElementById('modalPaneInvite');
  const btnLogin = document.getElementById('tabBtnLogin');
  const btnInvite = document.getElementById('tabBtnInvite');

  if (tab === 'login') {
    loginPane.style.display = 'block';
    invitePane.style.display = 'none';
    btnLogin.classList.add('active');
    btnInvite.classList.remove('active');
  } else {
    loginPane.style.display = 'none';
    invitePane.style.display = 'block';
    btnLogin.classList.remove('active');
    btnInvite.classList.add('active');
  }
}

async function handleAuthSubmit(e) {
  e.preventDefault();
  const nameInput = document.getElementById('authName').value.trim();
  const email = document.getElementById('authEmail').value.trim().toLowerCase();
  const pass = document.getElementById('authPass').value;
  const wantsEmails = document.getElementById('authReceiveEmailsChk')?.checked !== false;

  // Primeiro tenta entrar; se a conta não existir e houver nome, cadastra.
  let { data, error } = await sb.auth.signInWithPassword({ email, password: pass });

  if (error) {
    if (!nameInput) {
      showToast('E-mail ou senha incorretos. Para criar conta, preencha também seu nome completo.');
      return;
    }
    const signUp = await sb.auth.signUp({
      email,
      password: pass,
      options: { data: { name: nameInput } }
    });
    if (signUp.error) {
      showToast('Erro ao criar conta: ' + signUp.error.message);
      return;
    }
    data = signUp.data;
    if (!data.session) {
      closeHeaderModal();
      showToast('Conta criada! Confirme seu e-mail para entrar.');
      return;
    }
  }

  await loadDataFromSupabase();
  if (getCurrentUser()) {
    await sb.from('profiles').update({ receive_emails: wantsEmails }).eq('id', getCurrentUser().id);
    if (currentProfile) currentProfile.receiveEmails = wantsEmails;
  }
  closeHeaderModal();
  updateNavbarUserState();
  showToast(`Bem-vindo(a)${getCurrentUser() ? ', ' + getCurrentUser().name : ''}!`);
  await processPendingPostLoginActions();
  refreshAllViews();
  if (typeof updateLivePreview === 'function') updateLivePreview();
}

function handleModalCodeSubmit(e) {
  e.preventDefault();
  const code = document.getElementById('modalInviteInput').value.trim().toUpperCase();
  activateInviteCode(code);
  closeHeaderModal();
}

async function activateInviteCode(code, cleanUrlAfter = false) {
  const cleanCode = (code || '').trim().toUpperCase();
  if (!validateInviteCodeFormat(cleanCode)) {
    showToast('Formato inválido! Use o modelo XXXX-XXXX-1234.');
    return false;
  }

  let found = getInitialEvents().find((ev) => ev.code && ev.code.toUpperCase() === cleanCode);
  if (!found) {
    found = await fetchEventByInviteCode(cleanCode);
    if (found) eventsCache.unshift(found);
  }
  if (!found) {
    showToast('Nenhum evento encontrado com este código!');
    return false;
  }

  localStorage.setItem(STORAGE_KEYS.GUEST_SESSION, found.code.toUpperCase());

  const isIndexPage =
    window.location.pathname.endsWith('index.html') ||
    window.location.pathname.endsWith('/') ||
    window.location.pathname === '';

  if (!isIndexPage) {
    window.location.href = `index.html?convite=${encodeURIComponent(found.code.toUpperCase())}`;
    return true;
  }

  if (typeof renderHomeFeed === 'function') renderHomeFeed();

  if (cleanUrlAfter && window.history && window.history.replaceState) {
    const cleanUrl = window.location.origin + window.location.pathname;
    window.history.replaceState({}, document.title, cleanUrl);
  }

  showToast(`Convite ${found.code} aberto com sucesso!`);
  return true;
}

function exitGuestMode() {
  localStorage.removeItem(STORAGE_KEYS.GUEST_SESSION);
  if (typeof renderHomeFeed === 'function') renderHomeFeed();
  updateNavbarUserState();
}

async function logoutUser() {
  await sb.auth.signOut();
  currentProfile = null;
  profilesCache = [];
  localStorage.removeItem(STORAGE_KEYS.GUEST_SESSION);
  await loadDataFromSupabase();
  updateNavbarUserState();
  showToast('Sessão encerrada.');
  refreshAllViews();
}

function updateNavbarUserState() {
  const container = document.getElementById('navAuthArea');
  if (!container) return;
  const user = getCurrentUser();
  const admin = isAdminUser(user);

  if (user) {
    container.innerHTML = `
      ${admin ? `<span class="admin-badge-pill"><img src="${UI_ICONS.crown}" class="inline-icon-sm" alt="Coroa" /> Admin</span>` : ''}
      ${admin ? `<button type="button" class="btn btn-warning btn-sm" onclick="openManageAdminsModal()"><img src="${UI_ICONS.crown}" class="inline-icon-sm" alt="Permissões" /> Gerenciar Admins</button>` : ''}
      <span style="font-weight:700; font-size:0.93rem; display:inline-flex; align-items:center; gap:0.4rem;">
        <img src="${UI_ICONS.organizer}" class="inline-icon" alt="Usuário" /> ${user.name}
      </span>
      <button type="button" class="btn btn-secondary btn-sm" onclick="openAccountSwitcherModal()" title="Configurar e-mails da conta">
        <img src="${UI_ICONS.switchUser}" class="inline-icon-sm" alt="Conta" /> Minha Conta / E-mails
      </button>
    `;
  } else {
    container.innerHTML = `
      <button type="button" class="btn btn-primary" onclick="openHeaderModal('login')">
        Fazer Login ou Usar Código
      </button>
    `;
  }
}

document.addEventListener('DOMContentLoaded', async () => {
  initTheme();
  injectHeaderModal();
  injectAttendeeModals();
  injectManageAdminsModal();
  injectAdminEditModal();
  injectFooterAndPrivacyModal();
  injectCookieConsentBanner();

  await loadDataFromSupabase();
  updateNavbarUserState();
  refreshAllViews();
  if (typeof updateLivePreview === 'function') updateLivePreview();

  const urlParams = new URLSearchParams(window.location.search);
  const conviteParam = urlParams.get('convite');
  if (conviteParam) await activateInviteCode(conviteParam, true);

  sb.auth.onAuthStateChange(async (event) => {
    if (event === 'SIGNED_IN' || event === 'SIGNED_OUT' || event === 'TOKEN_REFRESHED') {
      await loadDataFromSupabase();
      updateNavbarUserState();
      refreshAllViews();
    }
  });
});