/* Společné části pro kvíz, profil a admin EURO 2028.
   Doplň jen ANON_KLIC: Supabase → Project Settings → API → "anon public" (je veřejný, ale do kódu patří jen tento klíč). */
const EURO_SB_URL = 'https://vlabocwezmpwnxrwxihs.supabase.co';
const EURO_SB_KLIC = 'sb_publishable_H9egZ3Rrq5LYi02NxpvjCQ_xDXOQP4X';
const EURO_KVIZ_URL = EURO_SB_URL + '/functions/v1/euro-kviz';

const sb = window.supabase.createClient(EURO_SB_URL, EURO_SB_KLIC);

async function eHlavicky() {
  const { data } = await sb.auth.getSession();
  return {
    'Content-Type': 'application/json',
    apikey: EURO_SB_KLIC,
    Authorization: 'Bearer ' + (data.session?.access_token || EURO_SB_KLIC),
  };
}

async function eGet(akce, extra = {}) {
  const q = new URLSearchParams({ akce, ...extra });
  const r = await fetch(EURO_KVIZ_URL + '?' + q, { headers: await eHlavicky() });
  return r.json();
}

async function ePost(body) {
  const r = await fetch(EURO_KVIZ_URL, { method: 'POST', headers: await eHlavicky(), body: JSON.stringify(body) });
  return r.json();
}

function eEsc(s) {
  return String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
