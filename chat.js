/* ============================================================
   CHAT.JS – univerzální chat modul pro soutěžní appky
   
   Použití (v HTML za načtením Supabase klienta):
     <script src="../chat.js"></script>
     <script>
       inicializujChat({
         klient: sb,                  // instance Supabase klienta
         tabulka: 'hokej27_chat',     // tabulka se zprávami
         soutez: 'hokej',             // klíč pro notifikace
         barva: '#00f2ff'             // hlavní barva appky
       });
     </script>
   ============================================================ */

let _chat = {
    klient: null, tabulka: null, soutez: null, barva: '#00f2ff',
    otevreno: false, neprectene: 0, zpravy: [], subscription: null,
    mojeId: null, mojeJmeno: null, poslednioOdeslani: 0
};

function inicializujChat(config) {
    Object.assign(_chat, config);
    vlozChatCss();
    vlozChatHTML();
    nastavTazeniChatu();
    zjistiUzivatele();
    nactiZpravy();
    nastavRealtime();
}

async function zjistiUzivatele() {
    const { data: { session } } = await _chat.klient.auth.getSession();
    if (!session?.user) return;
    _chat.mojeId = session.user.id;
    // jmenaTabulka: volitelné (výchozí 'hraci'); Chance posílá 'chance_profily', aby se bral její nick
    const { data: h } = await _chat.klient.from(_chat.jmenaTabulka || 'hraci').select('jmeno').eq('user_id', _chat.mojeId).maybeSingle();
    _chat.mojeJmeno = h?.jmeno || session.user.email.split('@')[0];
}

function vlozChatHTML() {
    const b = _chat.barva;
    const el = document.createElement('div');
    el.innerHTML = `
    <button id="chat-fab" title="Klikni pro chat · přetáhni pro přesun" style="
        position:fixed; bottom:20px; right:20px; z-index:900;
        width:48px; height:48px; border-radius:50%; cursor:grab;
        background:var(--neon, ${b}); color:#05121a;
        border:2px solid rgba(255,255,255,.85);
        font-size:1.2em; box-shadow:0 5px 20px rgba(0,0,0,.45), 0 0 18px ${b}88;
        display:flex; align-items:center; justify-content:center; font-family:inherit;
        touch-action:none; user-select:none;
    ">💬<span id="chat-badge" style="
        position:absolute; top:-4px; right:-4px; background:#e74c3c; color:#fff;
        font-size:.5em; font-weight:900; min-width:19px; height:19px; border-radius:10px;
        display:none; align-items:center; justify-content:center; padding:0 5px; border:2px solid #fff;
    ">0</span></button>

    <div id="chat-panel" style="
        display:none; position:fixed; bottom:88px; right:20px; z-index:901;
        width:340px; max-width:calc(100vw - 40px); height:460px; max-height:70vh;
        background:linear-gradient(160deg, #131c2b, #0a1119); border:1px solid ${b}55; border-radius:18px; color:#eef2f7;
        box-shadow:0 16px 50px rgba(0,0,0,.65); flex-direction:column; overflow:hidden;
    ">
        <div style="padding:14px 16px; border-bottom:1px solid ${b}44; display:flex; justify-content:space-between; align-items:center; background:rgba(255,255,255,.03);">
            <span style="font-weight:900; color:#fff; font-size:.9em; letter-spacing:1.5px;">💬 CHAT</span>
            <span onclick="prepniChat()" style="cursor:pointer; opacity:.55; font-size:1.5em; line-height:1; padding:0 4px;">×</span>
        </div>
        <div id="chat-zpravy" style="flex:1; overflow-y:auto; padding:12px; display:flex; flex-direction:column; gap:8px;"></div>
        <div id="chat-emoji-paleta" style="display:none; padding:8px 10px; border-top:1px solid ${b}33; flex-wrap:wrap; gap:4px; max-height:120px; overflow-y:auto;"></div>
        <div id="chat-vstup" style="padding:10px; border-top:1px solid ${b}33; display:flex; gap:7px; align-items:stretch;">
            <button onclick="prepniEmoji()" style="
                background:rgba(255,255,255,.08); border:1px solid rgba(255,255,255,.15); color:#fff;
                border-radius:10px; width:44px; cursor:pointer; font-size:1.15em; font-family:inherit; flex-shrink:0;
            ">😊</button>
            <input id="chat-text" placeholder="Napiš zprávu…" maxlength="300" onkeydown="if(event.key==='Enter')posliChatZpravu()" style="
                flex:1; min-width:0; background:rgba(255,255,255,.08); color:#fff; border:1px solid rgba(255,255,255,.15);
                border-radius:10px; padding:11px 12px; font-size:.9em; font-family:inherit; outline:none;
            ">
            <button id="chat-send-btn" onclick="posliChatZpravu()" style="
                background:rgba(20,28,42,.95); color:#fff; border:2px solid ${b};
                border-radius:10px; width:48px; font-weight:900; font-size:1.15em; cursor:pointer; font-family:inherit;
                box-shadow:0 2px 8px rgba(0,0,0,.3); flex-shrink:0; display:flex; align-items:center; justify-content:center;
            ">➤</button>
        </div>
    </div>`;
    document.body.appendChild(el);
}

// Paleta nejběžnějších emoji
const CHAT_EMOJI = ['😀','😂','🤣','😊','😍','😎','🤔','😉','😢','😭','😡','👍','👎','👏','🙌','🔥','⚽','🏆','🎯','💪','🤝','🎉','❤️','💔','😴','🤯','🥳','😱','🙏','💯'];

function prepniEmoji() {
    const p = document.getElementById('chat-emoji-paleta');
    if (!p) return;
    const zobrazit = p.style.display === 'none';
    if (zobrazit && !p.dataset.napln) {
        p.innerHTML = CHAT_EMOJI.map(e =>
            `<span onclick="vlozEmoji('${e}')" style="cursor:pointer; font-size:1.3em; padding:3px 5px; border-radius:6px;">${e}</span>`
        ).join('');
        p.dataset.napln = '1';
    }
    p.style.display = zobrazit ? 'flex' : 'none';
}

function vlozEmoji(e) {
    const input = document.getElementById('chat-text');
    if (!input) return;
    input.value += e;
    input.focus();
}

function nastavTazeniChatu() {
    const fab = document.getElementById('chat-fab');
    if (!fab) return;
    try {
        const p = JSON.parse(localStorage.getItem('chat_fab_pos') || 'null');
        if (p && typeof p.left === 'number') {
            fab.style.left = Math.min(p.left, innerWidth - 52) + 'px';
            fab.style.top = Math.min(p.top, innerHeight - 52) + 'px';
            fab.style.right = 'auto'; fab.style.bottom = 'auto';
        }
    } catch (e) {}
    let drag = false, moved = false, sx = 0, sy = 0, ox = 0, oy = 0;
    fab.addEventListener('pointerdown', e => {
        drag = true; moved = false;
        const r = fab.getBoundingClientRect();
        ox = r.left; oy = r.top; sx = e.clientX; sy = e.clientY;
        fab.style.cursor = 'grabbing';
        try { fab.setPointerCapture(e.pointerId); } catch (er) {}
    });
    fab.addEventListener('pointermove', e => {
        if (!drag) return;
        const dx = e.clientX - sx, dy = e.clientY - sy;
        if (Math.abs(dx) > 5 || Math.abs(dy) > 5) moved = true;
        if (moved) {
            let nx = Math.max(4, Math.min(innerWidth - fab.offsetWidth - 4, ox + dx));
            let ny = Math.max(4, Math.min(innerHeight - fab.offsetHeight - 4, oy + dy));
            fab.style.left = nx + 'px'; fab.style.top = ny + 'px'; fab.style.right = 'auto'; fab.style.bottom = 'auto';
        }
    });
    fab.addEventListener('pointerup', () => {
        drag = false; fab.style.cursor = 'grab';
        if (moved) { const r = fab.getBoundingClientRect(); try { localStorage.setItem('chat_fab_pos', JSON.stringify({ left: r.left, top: r.top })); } catch (e) {} }
        else { prepniChat(); }
    });
    // dvojklik = vrátit do rohu
    fab.addEventListener('dblclick', () => {
        try { localStorage.removeItem('chat_fab_pos'); } catch (e) {}
        fab.style.left = 'auto'; fab.style.top = 'auto'; fab.style.right = '20px'; fab.style.bottom = '20px';
    });
}
function umistiPanel() {
    const fab = document.getElementById('chat-fab'), p = document.getElementById('chat-panel');
    if (!fab || !p) return;
    const r = fab.getBoundingClientRect();
    const pw = p.offsetWidth || 340, ph = p.offsetHeight || 460;
    let left = Math.max(8, Math.min(r.right - pw, innerWidth - pw - 8));
    let top = (r.top > innerHeight / 2) ? r.top - ph - 10 : r.bottom + 10;
    top = Math.max(8, Math.min(innerHeight - ph - 8, top));
    p.style.left = left + 'px'; p.style.top = top + 'px'; p.style.right = 'auto'; p.style.bottom = 'auto';
}

function prepniChat() {
    _chat.otevreno = !_chat.otevreno;
    const p = document.getElementById('chat-panel');
    p.style.display = _chat.otevreno ? 'flex' : 'none';
    if (_chat.otevreno) {
        umistiPanel();
        _chat.neprectene = 0;
        obnovBadge();
        vykresliZpravy();
        setTimeout(() => {
            const box = document.getElementById('chat-zpravy');
            if (box) box.scrollTop = box.scrollHeight;
        }, 50);
    }
}

function obnovBadge() {
    const b = document.getElementById('chat-badge');
    if (!b) return;
    b.textContent = _chat.neprectene;
    b.style.display = _chat.neprectene > 0 ? 'flex' : 'none';
}

async function nactiZpravy() {
    try {
        const { data } = await _chat.klient
            .from(_chat.tabulka).select('*')
            .order('created_at', { ascending: false }).limit(50);
        _chat.zpravy = (data || []).reverse();
        await nactiReakce();
        vykresliZpravy();
    } catch (e) { console.warn('Chat: načtení selhalo', e); }
}

function vykresliZpravy() {
    const box = document.getElementById('chat-zpravy');
    if (!box) return;
    if (!_chat.zpravy.length) {
        box.innerHTML = '<div style="text-align:center; opacity:.4; font-size:.8em; padding:20px;">Zatím žádné zprávy.<br>Buď první! 👋</div>';
        return;
    }
    box.innerHTML = _chat.zpravy.map(z => {
        const moje = z.user_id === _chat.mojeId;
        const cas = new Date(z.created_at).toLocaleTimeString('cs-CZ', { hour: '2-digit', minute: '2-digit' });
        const upraveno = z.edited_at ? ` <span style="opacity:.5;">(upraveno)</span>` : '';
        const akce = moje
            ? `<span onclick="upravChatZpravu(${z.id})" style="cursor:pointer; opacity:.35; margin-left:6px;">✏️</span><span onclick="smazChatZpravu(${z.id})" style="cursor:pointer; opacity:.35; margin-left:4px;">🗑</span>`
            : '';
        return `<div style="align-self:${moje ? 'flex-end' : 'flex-start'}; max-width:82%;">
            <div style="font-size:.62em; opacity:.5; margin-bottom:2px; text-align:${moje ? 'right' : 'left'};">
                ${moje ? 'Ty' : escapeHtml(z.name)} · ${cas}${akce}
            </div>
            <div style="background:${moje ? _chat.barva + '22' : 'rgba(255,255,255,.06)'};
                        border:1px solid ${moje ? _chat.barva + '55' : 'rgba(255,255,255,.1)'};
                        border-radius:12px; padding:8px 12px; font-size:.85em; word-break:break-word;">
                ${formatujText(z.message)}${upraveno}
            </div>
            ${reakceChat(z)}
        </div>`;
    }).join('');
    box.scrollTop = box.scrollHeight;
}

// Escapuje HTML a zvýrazní @zmínky hráčů
function formatujText(s) {
    const safe = escapeHtml(s);
    // @Jméno nebo @Jméno Příjmení (písmena, číslice, tečka, podtržítko; i s jednou mezerou uvnitr)
    return safe.replace(/@([\p{L}0-9_.]+(?:\s[\p{L}0-9_.]+)?)/gu,
        `<span style="color:${_chat.barva}; font-weight:700;">@$1</span>`);
}

function escapeHtml(s) {
    const d = document.createElement('div');
    d.textContent = String(s ?? '');
    return d.innerHTML;
}

async function posliChatZpravu() {
    const input = document.getElementById('chat-text');
    const text = input.value.trim();
    if (!text) return;

    if (!_chat.mojeId) { alert('Pro psaní do chatu se musíš přihlásit.'); return; }

    // Režim úpravy existující zprávy
    if (_chat.upravovanaId) {
        const id = _chat.upravovanaId;
        try {
            const { error } = await _chat.klient.from(_chat.tabulka)
                .update({ message: text, edited_at: new Date().toISOString() })
                .eq('id', id).eq('user_id', _chat.mojeId);
            if (error) throw error;
            const z = _chat.zpravy.find(x => x.id === id);
            if (z) { z.message = text; z.edited_at = new Date().toISOString(); }
            zrusUpravu();
            vykresliZpravy();
        } catch (e) {
            alert('Úpravu se nepodařilo uložit: ' + e.message);
        }
        return;
    }

    if (Date.now() - _chat.poslednioOdeslani < 3000) { alert('Počkej chvilku, píšeš moc rychle 😅'); return; }

    input.value = '';
    _chat.poslednioOdeslani = Date.now();

    try {
        const { error } = await _chat.klient.from(_chat.tabulka).insert({
            user_id: _chat.mojeId, name: _chat.mojeJmeno, message: text
        });
        if (error) throw error;
        posliChatNotifikaci(text);
    } catch (e) {
        alert('Zprávu se nepodařilo odeslat: ' + e.message);
        input.value = text;
    }
}

// Zahájí úpravu vlastní zprávy – načte ji do inputu
function upravChatZpravu(id) {
    const z = _chat.zpravy.find(x => x.id === id);
    if (!z || z.user_id !== _chat.mojeId) return;
    _chat.upravovanaId = id;
    const input = document.getElementById('chat-text');
    input.value = z.message;
    input.focus();
    const btn = document.getElementById('chat-send-btn');
    if (btn) btn.textContent = '✓';
    let lista = document.getElementById('chat-edit-info');
    if (!lista) {
        lista = document.createElement('div');
        lista.id = 'chat-edit-info';
        lista.style.cssText = 'font-size:.62em; padding:4px 12px; opacity:.7; display:flex; justify-content:space-between; align-items:center;';
        const vstup = document.getElementById('chat-vstup');
        vstup.parentNode.insertBefore(lista, vstup);
    }
    lista.innerHTML = `<span>✏️ Upravuješ zprávu</span><span onclick="zrusUpravu()" style="cursor:pointer; text-decoration:underline;">zrušit</span>`;
}

// Zruší režim úpravy
function zrusUpravu() {
    _chat.upravovanaId = null;
    const input = document.getElementById('chat-text');
    if (input) input.value = '';
    const btn = document.getElementById('chat-send-btn');
    if (btn) btn.textContent = '➤';
    const lista = document.getElementById('chat-edit-info');
    if (lista) lista.remove();
}

async function smazChatZpravu(id) {
    if (!confirm('Smazat zprávu?')) return;
    await _chat.klient.from(_chat.tabulka).delete().eq('id', id);
    _chat.zpravy = _chat.zpravy.filter(z => z.id !== id);
    vykresliZpravy();
}

// Push ostatním (ne sobě) – přes edge funkci chat-notifikace
async function posliChatNotifikaci(text) {
    try {
        await fetch('https://vlabocwezmpwnxrwxihs.supabase.co/functions/v1/chat-notifikace', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': 'Bearer ' + (window.SB_KEY || '')
            },
            body: JSON.stringify({
                soutez: _chat.soutez,
                jmeno: _chat.mojeJmeno,
                zprava: text.slice(0, 120),
                odesilatel_id: _chat.mojeId
            })
        });
    } catch (e) { console.warn('Chat notifikace selhala:', e); }
}

const CHAT_REAKCE = ['😂','👏','🔥','🤡','😮','💩'];
function vlozChatCss() {
    if (document.getElementById('chat-rk-css')) return;
    const st = document.createElement('style'); st.id = 'chat-rk-css';
    st.textContent = `.ch-rk{display:flex;flex-wrap:wrap;gap:4px;margin-top:4px;align-items:center}
.ch-chip{font-size:.72em;padding:2px 8px;border-radius:999px;background:rgba(255,255,255,.07);border:1px solid rgba(255,255,255,.14);cursor:pointer;user-select:none}
.ch-chip.mine{border-color:${_chat.barva};background:${_chat.barva}22}
.ch-add{font-size:.75em;padding:2px 8px;border-radius:999px;border:1px dashed rgba(255,255,255,.25);cursor:pointer;opacity:.7}
.ch-kdo{font-size:.66em;opacity:.8;margin-top:3px;width:100%}
.ch-paleta{display:flex;gap:4px;flex-wrap:wrap;margin-top:4px}
.ch-paleta span{font-size:1.1em;cursor:pointer;padding:2px 4px;border-radius:6px;background:rgba(255,255,255,.06)}`;
    document.head.appendChild(st);
}
function reakceChat(z) {
    if (!_chat.reakce) return '';
    const list = (_chat.reakceMap || {})[z.id] || [];
    const pocty = {}; list.forEach(r => { pocty[r.emoji] = (pocty[r.emoji] || 0) + 1; });
    const moje = list.find(r => r.user_id === _chat.mojeId);
    const chipy = Object.keys(pocty).map(e =>
        `<span class="ch-chip ${moje && moje.emoji === e ? 'mine' : ''}" onclick="kdoChat(${z.id},'${e}')">${e} ${pocty[e]}</span>`).join('');
    let kdo = '';
    if (_chat.kdo && _chat.kdo.indexOf(z.id + '|') === 0) {
        const e = _chat.kdo.split('|')[1];
        const jm = list.filter(r => r.emoji === e).map(r => escapeHtml(r.jmeno || 'hráč'));
        kdo = `<div class="ch-kdo">${e} reagovali: ${jm.join(', ')}</div>`;
    }
    const paleta = _chat.paleta === z.id
        ? `<div class="ch-paleta">${CHAT_REAKCE.map(e => `<span onclick="reagovatChat(${z.id},'${e}')">${e}</span>`).join('')}</div>` : '';
    return `<div class="ch-rk">${chipy}<span class="ch-add" onclick="rkPaletaChat(${z.id})">＋</span></div>${kdo}${paleta}`;
}
function rkPaletaChat(zid) { _chat.paleta = _chat.paleta === zid ? null : zid; vykresliZpravy(); }
function kdoChat(zid, emoji) {
    const klic = zid + '|' + emoji;
    _chat.kdo = _chat.kdo === klic ? null : klic;
    vykresliZpravy();
}
async function nactiReakce() {
    if (!_chat.reakce || !_chat.zpravy.length) return;
    try {
        const ids = _chat.zpravy.map(z => z.id);
        const { data } = await _chat.klient.from(_chat.reakce).select('*').in('zprava_id', ids);
        const m = {};
        (data || []).forEach(r => { (m[r.zprava_id] = m[r.zprava_id] || []).push(r); });
        _chat.reakceMap = m;
    } catch (e) { console.warn('Chat: reakce selhaly', e); }
}
async function reagovatChat(zid, emoji) {
    if (!_chat.mojeId || !_chat.reakce) { alert('Pro reakce se musíš přihlásit.'); return; }
    const moje = ((_chat.reakceMap || {})[zid] || []).find(r => r.user_id === _chat.mojeId);
    try {
        if (moje && moje.emoji === emoji) {
            const { error } = await _chat.klient.from(_chat.reakce).delete().eq('zprava_id', zid).eq('user_id', _chat.mojeId);
            if (error) throw error;
        } else {
            const { error } = await _chat.klient.from(_chat.reakce).upsert(
                { zprava_id: zid, user_id: _chat.mojeId, jmeno: _chat.mojeJmeno, emoji: emoji, created_at: new Date().toISOString() },
                { onConflict: 'zprava_id,user_id' });
            if (error) throw error;
        }
        _chat.paleta = null;
        await nactiReakce();
        vykresliZpravy();
    } catch (e) { alert('Reakci se nepodařilo uložit: ' + e.message); }
}

function nastavRealtime() {
    if (_chat.subscription) return;
    const ch = _chat.klient
        .channel('chat-' + _chat.tabulka)
        .on('postgres_changes', { event: '*', schema: 'public', table: _chat.tabulka }, (payload) => {
            if (payload.eventType === 'INSERT') {
                _chat.zpravy.push(payload.new);
                if (_chat.zpravy.length > 50) _chat.zpravy.shift();
                if (!_chat.otevreno && payload.new.user_id !== _chat.mojeId) {
                    _chat.neprectene++;
                    obnovBadge();
                }
            } else if (payload.eventType === 'DELETE') {
                _chat.zpravy = _chat.zpravy.filter(z => z.id !== payload.old.id);
            }
            if (_chat.otevreno) vykresliZpravy();
        });
    if (_chat.reakce) {
        ch.on('postgres_changes', { event: '*', schema: 'public', table: _chat.reakce }, () => {
            nactiReakce().then(() => { if (_chat.otevreno) vykresliZpravy(); });
        });
    }
    _chat.subscription = ch.subscribe();
}
