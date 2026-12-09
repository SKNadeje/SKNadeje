/* Společné části pro Chance ligu. Doplň jen ANON_KLIC (Supabase → Project Settings → API → anon public). */
const CL_SB_URL = 'https://vlabocwezmpwnxrwxihs.supabase.co';
const CL_SB_KLIC = 'SEM_VLOZ_ANON_KLIC';
const CL_FN_URL = CL_SB_URL + '/functions/v1/chance-liga';

const sb = window.supabase.createClient(CL_SB_URL, CL_SB_KLIC);

async function cHlavicky() {
  const { data } = await sb.auth.getSession();
  return {
    'Content-Type': 'application/json',
    apikey: CL_SB_KLIC,
    Authorization: 'Bearer ' + (data.session?.access_token || CL_SB_KLIC),
  };
}

async function cGet(akce, extra = {}) {
  const r = await fetch(CL_FN_URL + '?' + new URLSearchParams({ akce, ...extra }), { headers: await cHlavicky() });
  return r.json();
}

async function cPost(body) {
  const r = await fetch(CL_FN_URL, { method: 'POST', headers: await cHlavicky(), body: JSON.stringify(body) });
  return r.json();
}

function cEsc(s) {
  return String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

// Ukáže odkaz „Admin“ v navigaci, pokud je přihlášený uživatel admin.
async function cUkazAdmina() {
  const { data } = await sb.auth.getSession();
  if (!data.session) return;
  const j = await cPost({ akce: 'admin_zapasy' });
  if (j.ok) document.querySelectorAll('#nav-admin').forEach(el => el.style.display = '');
}

function cDatum(iso) {
  return iso ? new Date(iso).toLocaleString('cs-CZ', { day: 'numeric', month: 'numeric', hour: '2-digit', minute: '2-digit' }) : '';
}


// Vánoční téma podle vzoru CL: padající dárky a stromečky, svítící stromeček, boční ozdoby na PC
function cVanocniOzdoby() {
  if (document.querySelector('.sezona-snih')) return;
  const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const levo = document.createElement('div');
  levo.className = 'side-ozdoba left';
  levo.innerHTML = '🎄<div class="side-mini">🎁🎁🎁</div>';
  const pravo = document.createElement('div');
  pravo.className = 'side-ozdoba right';
  pravo.textContent = '🎅';
  document.body.append(levo, pravo);

  if (reduce) return;

  const strom = document.createElement('div');
  strom.className = 'vanocni-stromek';
  strom.textContent = '🎄';
  document.body.appendChild(strom);

  const sada = ['🎁', '🎄', '⭐', '🎅'];
  const pocet = Math.max(18, Math.min(48, Math.round(innerWidth / 44)));
  let h = '';
  for (let i = 0; i < pocet; i++) {
    const e = sada[Math.floor(Math.random() * sada.length)];
    h += `<span class="snih-vlocka" style="left:${(Math.random() * 100).toFixed(1)}%;font-size:${(10 + Math.random() * 14).toFixed(0)}px;animation-duration:${(7 + Math.random() * 8).toFixed(1)}s;animation-delay:${(-Math.random() * 15).toFixed(1)}s">${e}</span>`;
  }
  const box = document.createElement('div');
  box.className = 'sezona-snih';
  box.innerHTML = h;
  document.body.appendChild(box);
}

// Zapne sezónní téma podle nastavení v adminu
async function cTemaEfekty() {
  const j = await cGet('tema');
  if (!j.ok) return;
  document.body.classList.add('tema-' + j.tema);
  if (j.tema === 'vanoce') cVanocniOzdoby();
}
