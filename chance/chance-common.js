/* Společné části pro Chance ligu. Doplň jen ANON_KLIC (Supabase → Project Settings → API → anon public). */
const CL_SB_URL = 'https://vlabocwezmpwnxrwxihs.supabase.co';
const CL_SB_KLIC = 'sb_publishable_H9egZ3Rrq5LYi02NxpvjCQ_xDXOQP4X';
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
  // Posíláme přihlašovací token, aby server poznal přihlášeného hráče (mujTip, prihlasen).
  // Když token neprojde (401, např. prošlý), zkusíme znovu jen s anon klíčem.
  const url = CL_FN_URL + '?' + new URLSearchParams({ akce, ...extra });
  let r = await fetch(url, { headers: await cHlavicky() });
  if (r.status === 401) {
    r = await fetch(url, { headers: { apikey: CL_SB_KLIC, Authorization: 'Bearer ' + CL_SB_KLIC } });
  }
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

// Loga týmů: soubory dej do složky chance/logo/ a název doplň sem (klíč = přesný název týmu v tabulce).
// Dokud soubor chybí, zobrazí se barevný kroužek s iniciálami.
const CHANCE_LOGA = {
  'SK Slavia Praha': 'logo/slavia.png',
  'FC Slovan Liberec': 'logo/liberec.png',
  'FK Mladá Boleslav': 'logo/boleslav.png',
  'AC Sparta Praha': 'logo/sparta.png',
  'FC Viktoria Plzeň': 'logo/plzen.png',
  'SK Sigma Olomouc': 'logo/olomouc.png',
  'FK Jablonec': 'logo/jablonec.png',
  'Bohemians Praha 1905': 'logo/bohemians.png',
  'FK Teplice': 'logo/teplice.png',
  'FC Zbrojovka Brno': 'logo/zbrojovka.png',
  'FC Hradec Králové': 'logo/hradec.png',
  'FK Pardubice': 'logo/pardubice.png',
  'SK Artis Brno': 'logo/artis.png',
  'FC Baník Ostrava': 'logo/ostrava.png',
  '1.FC Slovácko': 'logo/slovacko.png',
  'FC Zlín': 'logo/zlin.png',
};

function klubLogo(tym) {
  const iniciala = String(tym ?? '').replace(/^(FC|FK|SK|AC|1\.FC)\s+/, '').charAt(0).toUpperCase();
  const src = CHANCE_LOGA[tym];
  const img = src ? `<img src="${cEsc(src)}" alt="" onerror="this.remove()">` : '';
  return `<span class="klub-znak">${iniciala}${img}</span>`;
}

// Zapne sezónní téma podle nastavení v adminu
async function cTemaEfekty() {
  const j = await cGet('tema');
  if (!j.ok) return;
  document.body.classList.add('tema-' + j.tema);
  if (j.tema === 'vanoce') cVanocniOzdoby();
}
