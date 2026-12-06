/* DropZone App native — carte « Notifications de l'appli » dans DropZone Analysis › Fidélité.
   Se greffe sur l'écran sans modifier le cockpit. */
(function () {
'use strict';
const C = window.DZA || {};
if (!C.rest || !C.nonce) return;
const R = C.rest.replace(/dz-cockpit\/v1\/?$/, 'dz-app/v1/');
const $ = (s, r = document) => r.querySelector(s);
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const plural = (n, w) => n + ' ' + w + (n > 1 ? 's' : '');

async function api(path, body) {
  const res = await fetch(R + path, {
    method: body ? 'POST' : 'GET', credentials: 'same-origin', cache: 'no-store',
    headers: Object.assign({ 'X-WP-Nonce': C.nonce, 'Accept': 'application/json' }, body ? { 'Content-Type': 'application/json' } : {}),
    body: body ? JSON.stringify(body) : undefined,
  });
  const j = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(j && j.message ? j.message : 'Erreur ' + res.status);
  return j;
}
function toast(msg) {
  const t = document.createElement('div');
  t.className = 'dzna-toast'; t.textContent = msg; document.body.appendChild(t);
  setTimeout(() => t.classList.add('in'), 10); setTimeout(() => { t.classList.remove('in'); setTimeout(() => t.remove(), 300); }, 3500);
}

const css = `
.dzna-card .card-b{display:flex;flex-direction:column;gap:14px}
.dzna-kpis{display:flex;gap:10px;flex-wrap:wrap}
.dzna-kpi{flex:1;min-width:120px;border:1px solid var(--line,#262626);border-radius:var(--r-sm,10px);padding:10px 12px}
.dzna-kpi b{display:block;font-size:22px;font-weight:800;color:var(--ink,#f5f5f5)}
.dzna-kpi span{font-size:12px;color:var(--muted,#8f8f8f)}
.dzna-form{display:flex;flex-direction:column;gap:10px}
.dzna-form label{display:flex;flex-direction:column;gap:5px;font-size:12.5px;font-weight:700;color:var(--muted,#8f8f8f)}
.dzna-form input,.dzna-form textarea{font:inherit;font-size:14px;color:var(--ink,#f5f5f5);background:var(--bg-2,#111);border:1px solid var(--line,#262626);border-radius:var(--r-sm,10px);padding:10px 12px}
.dzna-form textarea{min-height:74px;resize:vertical}
.dzna-seg{display:flex;gap:6px}
.dzna-seg button{flex:1}
.dzna-seg button.on{border-color:var(--brand,#be0000);color:var(--ink,#fff);background:var(--brand-soft,#be000029)}
.dzna-who{font-size:13px;color:var(--ink-2,#d4d4d4)}
.dzna-prev{border:1px solid var(--line,#262626);border-radius:14px;padding:10px 12px;display:flex;gap:10px;align-items:flex-start;background:var(--bg-2,#111)}
.dzna-prev i{width:34px;height:34px;border-radius:9px;flex:none;background:#be0000 url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='white'%3E%3Cpath d='M13.5 2 4 13.5h6.5L9.5 22 20 9.5h-6.6z'/%3E%3C/svg%3E") center/18px no-repeat}
.dzna-prev b{display:block;font-size:13.5px;color:var(--ink,#f5f5f5)}
.dzna-prev span{font-size:13px;color:var(--ink-2,#d4d4d4);line-height:1.4}
.dzna-log{width:100%;border-collapse:collapse;font-size:12.5px}
.dzna-log td{padding:7px 6px;border-top:1px solid var(--line,#262626);vertical-align:top;color:var(--ink-2,#d4d4d4)}
.dzna-log td.m{color:var(--muted,#8f8f8f);white-space:nowrap}
.dzna-ok{color:#3ecf8e}.dzna-ko{color:#ff6b6b}
.dzna-toast{position:fixed;left:50%;bottom:90px;transform:translate(-50%,20px);opacity:0;z-index:99999;background:#111;border:1px solid #be0000;color:#fff;padding:12px 16px;border-radius:12px;font-size:14px;transition:.25s}
.dzna-toast.in{opacity:1;transform:translate(-50%,0)}
`;
const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

let S = null, target = 'all', client = null, busy = false;

function srcLabel(l) {
  if (l.src === 'booster') return 'Auto · booster';
  if (l.src === 'account') return 'Compte supprimé';
  if (String(l.src || '').indexOf('manual:') === 0) return 'Envoyé par ' + l.src.slice(7);
  return l.src || '';
}

function render(card) {
  const d = S.devices || {};
  const kpis = '<div class="dzna-kpis">' +
    '<div class="dzna-kpi"><b>' + (d.total || 0) + '</b><span>' + 'téléphones (' + (d.ios || 0) + ' iPhone · ' + (d.android || 0) + ' Android)</span></div>' +
    '<div class="dzna-kpi"><b>' + (d.users || 0) + '</b><span>clients avec les notifications</span></div></div>';
  const setup = '<details' + (S.ready ? '' : ' open') + '><summary class="fine" style="cursor:pointer">' + (S.ready ? 'Firebase configuré (projet ' + esc(S.project) + ') · modifier' : 'Firebase n\'est pas encore configuré : colle le fichier du compte de service') + '</summary>' +
    '<div class="dzna-form" style="margin-top:10px"><label>Fichier JSON du compte de service Firebase (Paramètres du projet › Comptes de service › Générer une nouvelle clé privée)<textarea data-dzna="sa" placeholder="{ &quot;type&quot;: &quot;service_account&quot;, … }" spellcheck="false" autocomplete="off"></textarea></label>' +
    '<div><button class="btn sm" type="button" data-dzna-act="save">Enregistrer</button> <span class="fine">La clé reste chiffrée sur le serveur, elle n\'est jamais renvoyée au navigateur.</span></div></div></details>';
  const form = S.ready ? '<div class="dzna-form">' +
    '<div class="dzna-seg"><button type="button" class="btn sm' + (target === 'all' ? ' on' : '') + '" data-dzna-act="all">Tout le monde</button><button type="button" class="btn sm' + (target === 'client' ? ' on' : '') + '" data-dzna-act="one">Un client</button></div>' +
    (target === 'client' ? '<label>Client (ID, e-mail ou pseudo)<input data-dzna="q" placeholder="ex. 51 ou loulou_34" autocomplete="off"></label><div class="dzna-who" data-dzna="who">' + (client ? esc(client.label) + ' · ' + plural(client.phones, 'téléphone') : '') + '</div>' : '') +
    '<label>Titre<input data-dzna="title" maxlength="65" placeholder="Nouveau Ticket d\'Or au Cap Ciné de Blois 🎟️"></label>' +
    '<label>Message<textarea data-dzna="body" maxlength="240" placeholder="Une carte gradée est cachée au dos d\'un booster. Fonce à la borne !"></textarea></label>' +
    '<label>Page ouverte au toucher (facultatif)<input data-dzna="url" placeholder="/ticket-dor/ — par défaut : Mon compte"></label>' +
    '<div class="dzna-prev" data-dzna="prev"><i></i><div><b>Titre</b><span>Message</span></div></div>' +
    '<div><button class="btn primary" type="button" data-dzna-act="send">Envoyer</button></div></div>' : '';
  const log = (S.log || []).length ? '<table class="dzna-log"><tbody>' + S.log.map(l =>
    '<tr><td class="m">' + esc(l.at) + '</td><td>' + esc(srcLabel(l)) + (l.to === 'all' ? ' · tout le monde' : (l.who ? ' · ' + esc(l.who) : '')) + '<br><b>' + esc(l.title) + '</b>' + (l.body ? ' — ' + esc(l.body) : '') + '</td><td class="m">' +
    (l.src === 'account' ? '' : (l.sent ? '<span class="dzna-ok">envoyé</span>' : '<span class="dzna-ko" title="' + esc(l.err) + '">échec</span>')) + '</td></tr>').join('') + '</tbody></table>' : '<p class="fine" style="margin:0">Aucun envoi pour l\'instant. Les boosters digitaux crédités préviennent automatiquement le client.</p>';
  card.innerHTML = '<div class="card-h"><h2>Notifications de l\'appli</h2><span class="hint">appli TCG DropZone des stores</span></div>' +
    '<div class="card-b">' + kpis + form + setup + '<div><b class="fine" style="text-transform:uppercase;letter-spacing:.04em">Derniers envois</b>' + log + '</div></div>';
  preview(card);
}

function preview(card) {
  const p = $('[data-dzna="prev"]', card); if (!p) return;
  const t = ($('[data-dzna="title"]', card) || {}).value || 'Titre';
  const b = ($('[data-dzna="body"]', card) || {}).value || 'Message';
  p.querySelector('b').textContent = t; p.querySelector('span').textContent = b;
}

async function load(card) {
  try { S = await api('admin/state'); render(card); } catch (e) { card.innerHTML = '<div class="card-h"><h2>Notifications de l\'appli</h2></div><div class="card-b"><p class="fine">' + esc(e.message) + '</p></div>'; }
}

let qTimer = 0;
function bind(card) {
  card.addEventListener('input', e => {
    if (e.target.matches('[data-dzna="title"], [data-dzna="body"]')) preview(card);
    if (e.target.matches('[data-dzna="q"]')) {
      clearTimeout(qTimer); client = null;
      const who = $('[data-dzna="who"]', card); who.textContent = '';
      const q = e.target.value.trim(); if (!q) return;
      qTimer = setTimeout(async () => {
        try { const r = await api('admin/client?q=' + encodeURIComponent(q)); client = r.found ? r : null; who.textContent = r.found ? r.label + ' · ' + plural(r.phones, 'téléphone') + (r.phones ? '' : ' (notifications non activées)') : 'Aucun client trouvé'; } catch (er) { who.textContent = er.message; }
      }, 350);
    }
  });
  card.addEventListener('click', async e => {
    const b = e.target.closest('[data-dzna-act]'); if (!b || busy) return;
    const act = b.dataset.dznaAct;
    if (act === 'all' || act === 'one') { target = act === 'all' ? 'all' : 'client'; client = null; keep(card, () => render(card)); return; }
    if (act === 'save') {
      const v = $('[data-dzna="sa"]', card).value.trim();
      if (!v) { toast('Colle d\'abord le fichier JSON'); return; }
      busy = true; b.disabled = true;
      try { await api('admin/config', { json: v }); toast('Firebase configuré ✓'); await load(card); } catch (er) { toast(er.message); } finally { busy = false; b.disabled = false; }
      return;
    }
    if (act === 'send') {
      const title = $('[data-dzna="title"]', card).value.trim(), body = $('[data-dzna="body"]', card).value.trim(), url = $('[data-dzna="url"]', card).value.trim();
      if (!title || !body) { toast('Il faut un titre et un message'); return; }
      if (target === 'client' && !client) { toast('Choisis d\'abord le client'); return; }
      const who = target === 'all' ? 'tous les téléphones qui ont l\'appli (' + ((S.devices || {}).total || 0) + ')' : client.label;
      if (!window.confirm('Envoyer cette notification à ' + who + ' ?')) return;
      busy = true; b.disabled = true; b.textContent = 'Envoi…';
      try {
        await api('admin/send', { target, user_id: client ? client.id : 0, title, body, url });
        toast('Notification envoyée ✓');
        await load(card);
      } catch (er) { toast(er.message); b.disabled = false; b.textContent = 'Envoyer'; } finally { busy = false; }
    }
  });
}
// Garde ce qui est déjà tapé quand on change de cible.
function keep(card, fn) {
  const v = {}; ['title', 'body', 'url'].forEach(k => { const el = $('[data-dzna="' + k + '"]', card); if (el) v[k] = el.value; });
  fn();
  Object.keys(v).forEach(k => { const el = $('[data-dzna="' + k + '"]', card); if (el) el.value = v[k]; });
  preview(card);
}

function mount() {
  const view = document.getElementById('v-fidelite');
  if (!view || view.hidden || !view.firstElementChild || view.querySelector('.dzna-card')) return;
  if (view.querySelector('.sk, .skel, [class*="skel"]') && !view.querySelector('.kpi b')) return; // écran encore en chargement
  const card = document.createElement('div');
  card.className = 'card dzna-card';
  card.innerHTML = '<div class="card-h"><h2>Notifications de l\'appli</h2></div><div class="card-b"><p class="fine">Chargement…</p></div>';
  view.insertBefore(card, view.firstElementChild);
  bind(card);
  if (S) render(card); else load(card);
}
const mo = new MutationObserver(() => mount());
function start() { const v = document.getElementById('views'); if (v) { mo.observe(v, { childList: true, subtree: true, attributes: true, attributeFilter: ['hidden'] }); mount(); } else setTimeout(start, 500); }
start();
})();
