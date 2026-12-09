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
