/* DropZone App 1.5.1 — page « Mon compte » en appli mobile (≤ 768 px).
 * On ne réécrit rien du tableau de bord existant : ses éléments, ses fenêtres
 * (réglages, boutique d'origine) et l'ouverture de booster v2 restent les originaux.
 * Cette couche ajoute la mise en page appli, la navigation et des écrans dédiés
 * (Actus + lecteur, Boutique, Bornes, Ticket d'Or, Profil). */
(function () {
	'use strict';
	var C = window.DZApp || {};
	var S = window.DZAppState || {};
	var MQ = window.matchMedia('(max-width: 768px)');
	var built = false;

	function $(s, r) { return (r || document).querySelector(s); }
	function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
	function el(tag, cls, html) { var e = document.createElement(tag); if (cls) { e.className = cls; } if (html != null) { e.innerHTML = html; } return e; }
	function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
	function decode(s) { var t = document.createElement('textarea'); t.innerHTML = String(s || ''); return t.value; }
	function strip(s) { var d = document.createElement('div'); d.innerHTML = String(s || ''); return (d.textContent || '').replace(/\s+/g, ' ').trim(); }
	function buzz(ms) { try { if (navigator.vibrate) { navigator.vibrate(ms || 10); } } catch (e) {} }
	function user() { return window.DZ_CURRENT_USER || null; }
	function isGuest() { var u = user(); return !u || u.userId === 'INVITÉ'; }
	function num(n) { return (parseInt(n, 10) || 0).toLocaleString('fr-FR'); }
	function api(path) { return (C.rest || '/wp-json/') + path.replace(/^\//, ''); }
	function getJSON(url) { return fetch(url, { credentials: 'same-origin' }).then(function (r) { if (!r.ok) { throw new Error('HTTP ' + r.status); } return r.json(); }); }
	function postJSON(url, body) {
		return fetch(url, { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
			.then(function (r) { return r.json(); });
	}
	function toast(msg) {
		var t = el('div', 'dzi-toast'); t.textContent = msg; document.body.appendChild(t);
		requestAnimationFrame(function () { t.classList.add('in'); });
		setTimeout(function () { t.classList.remove('in'); setTimeout(function () { t.remove(); }, 300); }, 3200);
	}

	/* ------------------------------------------------------------------ */
	/*  Verrou de défilement (iOS compris)                                 */
	/* ------------------------------------------------------------------ */
	var locks = 0, savedY = 0;
	function lockScroll() {
		if (locks++ > 0) { return; }
		savedY = window.scrollY || window.pageYOffset || 0;
		document.documentElement.classList.add('dzm-lock');
		document.body.style.top = (-savedY) + 'px';
		document.body.classList.add('dzm-frozen');
	}
	function unlockScroll() {
		if (locks === 0 || --locks > 0) { return; }
		document.documentElement.classList.remove('dzm-lock');
		document.body.classList.remove('dzm-frozen');
		document.body.style.top = '';
		window.scrollTo(0, savedY);
	}
	/* 1.5 — Les fenêtres d'origine (réglages, boutique) sont dans un bloc Elementor en z-index:10 :
	   elles passaient SOUS la barre du haut et la barre d'onglets. Le temps qu'une fenêtre est
	   ouverte, on remonte ses parents au premier plan (et on rend la main à la fermeture). */
	function lift(m, on) {
		var n = m.parentElement;
		while (n && n !== document.body) {
			if (on) {
				var z = getComputedStyle(n).zIndex;
				if (z !== 'auto' && n.getAttribute('data-dzm-z') === null) { n.setAttribute('data-dzm-z', n.style.zIndex || ''); n.style.setProperty('z-index', '2147482500', 'important'); }
			} else if (n.getAttribute('data-dzm-z') !== null) { var oz = n.getAttribute('data-dzm-z'); n.style.removeProperty('z-index'); if (oz) { n.style.zIndex = oz; } n.removeAttribute('data-dzm-z'); }
			n = n.parentElement;
		}
		document.documentElement.classList.toggle('dzm-modal', on);
	}
	function watchModals() {
		$$('.dz-modal-overlay:not(.dz-pocket-overlay)').forEach(function (m) {
			var open = m.classList.contains('active');
			if (open) { lockScroll(); lift(m, true); }
			new MutationObserver(function () {
				var now = m.classList.contains('active');
				if (now === open) { return; }
				open = now;
				if (now) { lockScroll(); lift(m, true); var b = $('.dz-modal-box', m); if (b) { b.scrollTop = 0; } } else { unlockScroll(); lift(m, false); }
			}).observe(m, { attributes: true, attributeFilter: ['class'] });
		});
	}

	/* Les vidéos des thèmes (lampes à lave, plasma) : jamais chargées sur téléphone. */
	function stopVideos() {
		$$('.dz-lava-video-full, .dz-plasma-video-bg').forEach(function (v) {
			try { v.pause(); $$('source', v).forEach(function (s) { s.removeAttribute('src'); }); v.removeAttribute('src'); v.load(); } catch (e) {}
		});
	}

	function I(d, extra) { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"' + (extra || '') + '>' + d + '</svg>'; }
	var ICO = {
		home: I('<path d="M3 11l9-7 9 7"/><path d="M5 10v10h14V10"/>'),
		qr: I('<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><path d="M14 14h3v3h-3zM17 17h4v4h-4"/>', ' stroke-width="2.2"'),
		news: I('<rect x="4" y="4" width="16" height="16" rx="2"/><path d="M8 9h8M8 13h8M8 17h5"/>'),
		bag: I('<path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"/><path d="M3 6h18M16 10a4 4 0 0 1-8 0"/>'),
		back: I('<path d="M15 5l-7 7 7 7"/>', ' stroke-width="2.4"'),
		chev: I('<path d="M9 5l7 7-7 7"/>', ' stroke-width="2.2"'),
		pin: I('<path d="M12 21s-7-6.2-7-12a7 7 0 0 1 14 0c0 5.8-7 12-7 12z"/><circle cx="12" cy="9" r="2.5"/>'),
		ticket: I('<path d="M3 8a2 2 0 0 0 0 4v4h18v-4a2 2 0 0 0 0-4V4H3z"/><path d="M14 4v12" stroke-dasharray="2 2"/>'),
		clock: I('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>'),
		bulb: I('<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9V16h7v-2.1A6 6 0 0 0 12 3z"/>'),
		target: I('<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3"/><circle cx="12" cy="12" r="7"/>'),
		nav: I('<path d="M3 11l18-8-8 18-2-8z"/>'),
		check: I('<circle cx="12" cy="12" r="9"/><path d="M8 12l3 3 5-6"/>', ' stroke-width="2.4"'),
		lock: I('<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>', ' stroke-width="2.4"'),
		pack: I('<path d="M7 3h10l1 4-1 14H7L6 7z"/><path d="M6 7h12"/>'),
		user: I('<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4.4 3.6-8 8-8s8 3.6 8 8"/>'),
		out: I('<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/>'),
		gear: I('<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>'),
		phone: I('<rect x="7" y="2" width="10" height="20" rx="2"/><path d="M11 18h2"/>'),
		expand: I('<path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7"/>')
	};
	var IMG = C.icons || '';

	/* ------------------------------------------------------------------ */
	/*  Pass QR                                                            */
	/* ------------------------------------------------------------------ */
	function qrSvg() { var s = $('.cne-nayax-qr-modal svg.cne-nayax-qr') || $('svg.cne-nayax-qr'); return s ? s.outerHTML : ''; }
	function savePass(svg) {
		var u = user(); if (!svg || !u) { return; }
		try { localStorage.setItem('dz_pass', JSON.stringify({ svg: svg, id: u.userId, pseudo: u.pseudo, ts: Date.now() })); } catch (e) {}
	}
	var wl = null;
	function wake(on) {
		try {
			if (on && 'wakeLock' in navigator) { navigator.wakeLock.request('screen').then(function (l) { wl = l; }).catch(function () {}); }
			else if (!on && wl) { wl.release(); wl = null; }
		} catch (e) {}
	}
	function openPass() {
		if (isGuest()) { location.href = C.register; return; }
		var svg = qrSvg(); if (!svg) { return; }
		buzz(18);
		var u = user() || {};
		var o = el('div', 'dzm-passfull', '<div class="dzm-passfull-card" role="dialog" aria-modal="true" aria-label="Mon pass QR">' +
			'<p class="dzm-passfull-kicker">PASS BORNE · ' + esc(u.pseudo || '') + '</p>' +
			'<div class="dzm-passfull-qr">' + svg + '</div>' +
			'<p class="dzm-passfull-id">ID CLIENT #' + esc(u.userId || '') + '</p>' +
			'<p class="dzm-passfull-hint">Luminosité au maximum, puis présente l\'écran au lecteur de la borne. Fonctionne même sans réseau.</p>' +
			'<button type="button" class="dzm-passfull-close">Fermer</button></div>');
		document.body.appendChild(o);
		lockScroll();
		requestAnimationFrame(function () { o.classList.add('in'); });
		wake(true);
		function shut() {
			wake(false); o.classList.remove('in'); unlockScroll();
			setTimeout(function () { o.remove(); }, 250);
			document.removeEventListener('keydown', key);
			if (location.hash === '#pass') { history.replaceState(null, '', location.pathname + location.search); }
		}
		function key(e) { if (e.key === 'Escape') { shut(); } }
		o.addEventListener('click', function (e) { if (e.target === o || e.target.closest('.dzm-passfull-close')) { shut(); } });
		document.addEventListener('keydown', key);
		o.querySelector('.dzm-passfull-close').focus({ preventScroll: true });
	}

	/* ------------------------------------------------------------------ */
	/*  Thèmes                                                             */
	/* ------------------------------------------------------------------ */
	var THEMES = [
		['theme-red', 'Rouge Cyber', '#be0000', '#ff3b3b', 0, null],
		['theme-blue', 'Bleu Glace', '#00ccff', '#0066ff', 0, null],
		['theme-green', 'Vert Radar', '#00ff66', '#00b347', 0, null],
		['theme-yellow', 'Or Solaire', '#ffcc00', '#ff8800', 0, null],
		['theme-violet', 'Néon Plasma', '#9900ff', '#ff00d4', 100, 'ownedViolet'],
		['theme-gold-elite', 'Gold Elite', '#ffaa00', '#fff1a8', 250, 'ownedGold'],
		['theme-lava-lamp', 'Lava Lamp', '#ff007f', '#00e5ff', 500, 'ownedLava']
	];
	function currentTheme() {
		var sel = $('#dz-theme-select-native');
		if (sel && sel.value) { return sel.value; }
		var w = $('#dz-dashboard-wrapper'), m = w && w.className.match(/\btheme-[a-z-]+\b/);
		return m ? m[0] : 'theme-red';
	}
	function useTheme(v) {
		var sel = $('#dz-theme-select-native');
		if (!sel) { return; }
		sel.value = v;
		sel.dispatchEvent(new Event('change', { bubbles: true }));
	}
	function buildSwatches() {
		var pane = $('#tab-themes'), sel = $('#dz-theme-select-native');
		if (!pane || !sel || $('.dzm-swatches', pane)) { return; }
		var grid = el('div', 'dzm-swatches');
		pane.insertBefore(grid, pane.querySelector('.dz-theme-selector-box'));
		function render() {
			var cur = sel.value || 'theme-red';
			grid.innerHTML = $$('option', sel).map(function (o) {
				var t = THEMES.filter(function (x) { return x[0] === o.value; })[0] || [o.value, o.textContent, '#888', '#444'];
				return '<button type="button" class="dzm-sw' + (o.value === cur ? ' is-on' : '') + (o.disabled ? ' is-locked' : '') + '" data-v="' + esc(o.value) + '" style="--a:' + t[2] + ';--b:' + t[3] + '">' +
					'<span class="dzm-sw-orb ' + esc(o.value) + '"><i></i><i></i></span><span class="dzm-sw-name">' + esc(t[1]) + '</span>' +
					'<span class="dzm-sw-sub">' + (o.disabled ? 'À débloquer' : (o.value === cur ? 'Actif' : 'Disponible')) + '</span></button>';
			}).join('');
		}
		render();
		grid.addEventListener('click', function (e) {
			var b = e.target.closest('.dzm-sw'); if (!b) { return; }
			buzz(14);
			if (b.classList.contains('is-locked')) { var c = $('#dz-close-settings'); if (c) { c.click(); } setTimeout(function () { openPanel('shop'); }, 220); return; }
			useTheme(b.getAttribute('data-v')); render();
		});
		sel.addEventListener('change', render);
		new MutationObserver(render).observe(sel, { childList: true, subtree: true, attributes: true });
	}

	/* ------------------------------------------------------------------ */
	/*  Écrans plein écran (panneaux) + barre du haut + bouton retour      */
	/* ------------------------------------------------------------------ */
	var top, tabs, backdrop, side = null, panels = {}, stack = [], ignorePop = 0, panelLock = false;
	var MAIN_PANELS = { actus: 1, shop: 1, bornes: 1, ticket: 1, profile: 1, concept: 1, faq: 1, contact: 1, legal: 1 };
	var TITLES = { concept: 'Le concept', faq: 'FAQ & aide', contact: 'Contact & pro', legal: 'Règlements', rg_ticket: 'Règlement', rg_tombola: 'Règlement', cgv: 'CGV', mentions: 'Mentions légales', confid: 'Confidentialité', actus: 'Actus TCG', article: 'Article', shop: 'Boutique DC', bornes: 'Bornes', ticket: "Ticket d'Or", profile: 'Profil', edit: 'Mes infos', themes: 'Mes thèmes', settings: 'Réglages' };
	var RENDER = {};

	function setTop() {
		if (!top) { return; }
		var cur = stack[stack.length - 1];
		top.classList.toggle('has-back', !!cur);
		if (cur && panels[cur].head) { $('strong', panels[cur].head).textContent = panels[cur].title || TITLES[cur]; }
		if (backdrop) { backdrop.classList.toggle('in', !!cur); }
		document.documentElement.classList.toggle('dzm-editing', cur === 'edit');
		$('.dzm-top-title', top).textContent = cur ? (panels[cur].title || TITLES[cur]) : 'Mon compte';
		$('.dzm-top-title', top).classList.toggle('is-long', $('.dzm-top-title', top).textContent.length > 15); // titres longs (règlements) : un cran plus petit pour tenir sur la ligne
		var tabFor = { actus: 'actus', article: 'actus', shop: 'shop' };
		var on = cur ? (tabFor[cur] || '') : 'home';
		$$('button[data-tab]', tabs).forEach(function (b) { b.classList.toggle('is-on', b.getAttribute('data-tab') === on); });
		if (side) {
			var sideFor = { actus: 'actus', article: 'actus', shop: 'shop', bornes: 'bornes', ticket: 'ticket', profile: 'profile', edit: 'profile', themes: 'profile', settings: 'profile' };
			var son = cur ? (sideFor[cur] || '') : 'home';
			$$('[data-side]', side).forEach(function (b) { var is = b.getAttribute('data-side') === son; b.classList.toggle('is-on', is); if (is) { b.setAttribute('aria-current', 'page'); } else { b.removeAttribute('aria-current'); } });
		}
	}

	function hidePanel(name) { var p = panels[name]; if (p) { p.node.classList.remove('in'); } }

	/* Historique : une seule entrée « appli » tant qu'un écran est ouvert ; le bouton
	   retour du téléphone ferme l'écran du dessus au lieu de quitter la page. */
	var armed = false;
	function arm() { if (!armed) { armed = true; try { history.pushState({ dzm: 1 }, ''); } catch (e) {} } }
	function disarm() { if (armed) { armed = false; ignorePop++; try { history.back(); } catch (e) { ignorePop--; } } }

	function openPanel(name, opts) {
		opts = opts || {};
		buzz();
		var p = panels[name];
		if (!p) {
			p = panels[name] = { node: el('section', 'dzm-panel dzm-p-' + name), title: '' };
			p.node.setAttribute('aria-label', TITLES[name] || name);
			p.head = el('div', 'dzm-panel-head', '<strong></strong><button type="button" class="dzm-panel-x" aria-label="Fermer">×</button>');
			p.body = el('div', 'dzm-panel-body');
			p.node.appendChild(p.head);
			p.node.appendChild(p.body);
			document.body.appendChild(p.node);
		}
		// 14/12/2026 — les écrans principaux (Boutique, Actus, Bornes, Ticket d'Or, Profil) ne s'empilent plus :
		// ouverts depuis n'importe où, ils repartent du hub, et « retour » ramène toujours au hub.
		// Seuls les écrans de détail (article, mes infos, mes thèmes, réglages) s'ouvrent par-dessus leur écran parent.
		if (opts.root || (MAIN_PANELS[name] && !opts.keep)) {
			while (stack.length) { var old = stack.pop(); if (old !== name) { hidePanel(old); } }
		}
		if (stack[stack.length - 1] !== name) {
			var idx = stack.indexOf(name);
			if (idx > -1) { stack.splice(idx, 1); }
			stack.push(name);
		}
		if (!panelLock) { panelLock = true; lockScroll(); }
		arm();
		p.title = '';
		p.node.style.zIndex = String(99960 + stack.length);
		p.body.scrollTop = 0;
		if (RENDER[name]) { RENDER[name](p, opts); }
		requestAnimationFrame(function () { if (stack.indexOf(name) > -1) { p.node.classList.add('in'); } }); // pas d'écran fantôme si on a changé d'écran entre-temps
		setTop();
	}
	function emptied() { if (panelLock) { panelLock = false; unlockScroll(); } }
	function closePanel() {
		var name = stack.pop(); if (!name) { return; }
		hidePanel(name);
		if (!stack.length) { emptied(); disarm(); }
		setTop();
	}
	function closeAll() {
		if (!stack.length) { return; }
		while (stack.length) { hidePanel(stack.pop()); }
		emptied(); disarm(); setTop();
	}
	window.addEventListener('popstate', function () {
		if (ignorePop > 0) { ignorePop--; return; }
		if (!armed) { return; }
		armed = false;
		var name = stack.pop();
		if (name) { hidePanel(name); }
		if (stack.length) { arm(); } else { emptied(); }
		setTop();
	});
	function setTitle(p, t) { p.title = t; setTop(); }

	/* ------------------------------------------------------------------ */
	/*  Actus : fil + lecteur (articles du plugin Actu IA, API WordPress)  */
	/* ------------------------------------------------------------------ */
	var GAME_COLORS = { pokemon: '#c8102e', 'one-piece': '#1f6fd1', lorcana: '#6b3fd1', magic: '#b5651d', 'yu-gi-oh': '#8a6d00', 'multi-tcg': '#4b5563' };
	var terms = null, posts = null;
	function loadTerms() {
		if (!terms) {
			terms = Promise.all([
				getJSON(api('wp/v2/dz_jeu?per_page=50&_fields=id,slug,name')).catch(function () { return []; }),
				getJSON(api('wp/v2/dz_rubrique?per_page=50&_fields=id,slug,name')).catch(function () { return []; })
			]).then(function (r) {
				var g = {}, rb = {};
				r[0].forEach(function (t) { g[t.id] = { slug: t.slug, name: decode(t.name) }; });
				r[1].forEach(function (t) { rb[t.id] = { slug: t.slug, name: decode(t.name) }; });
				return { games: g, rubs: rb };
			});
		}
		return terms;
	}
	function loadPosts() {
		if (!posts) {
			posts = Promise.all([loadTerms(), getJSON(api('wp/v2/posts?per_page=30&_fields=id,title,excerpt,link,date,dz_jeu,dz_rubrique'))]).then(function (r) {
				var T = r[0];
				return r[1].map(function (p) {
					var g = T.games[(p.dz_jeu || [])[0]] || { slug: 'multi-tcg', name: 'TCG' };
					var rb = T.rubs[(p.dz_rubrique || [])[0]] || { slug: '', name: '' };
					return { id: p.id, link: p.link, title: decode(p.title && p.title.rendered), ex: strip(p.excerpt && p.excerpt.rendered),
						game: g.slug, gameName: g.name, rub: rb.name.split(' & ')[0], color: GAME_COLORS[g.slug] || '#4b5563',
						date: new Date(p.date).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' }) };
				});
			});
			posts.catch(function () { posts = null; });
		}
		return posts;
	}
	function newsRow(n) {
		return '<button type="button" class="dzm-news-row" data-post="' + n.id + '"><span class="dzm-news-line" aria-hidden="true"></span>' +
			'<span class="dzm-news-txt"><small>' + esc(n.gameName.toUpperCase()) + (n.rub ? ' <i>//</i> ' + esc(n.rub.toUpperCase()) : '') + ' <i>· ' + esc(n.date.toUpperCase()) + '</i></small><b>' + esc(n.title) + '</b></span>' + ICO.chev + '</button>';
	}
	function newsCard(n) {
		return '<button type="button" class="dzm-news-card" data-post="' + n.id + '">' +
			'<span class="dzm-news-band" style="--g:' + n.color + '"><span>' + esc(n.gameName.toUpperCase()) + (n.rub ? ' · ' + esc(n.rub.toUpperCase()) : '') + '</span></span>' +
			'<span class="dzm-news-in"><b>' + esc(n.title) + '</b><span>' + esc(n.ex) + '</span><em>' + esc(n.date) + ' · Lire l\'article</em></span></button>';
	}
	var actusFilter = 'all';
	RENDER.actus = function (p) {
		function draw() {
			loadPosts().then(function (list) {
				var used = {}; list.forEach(function (n) { used[n.game] = n.gameName; });
				var chips = [['all', 'Tout']].concat(Object.keys(used).map(function (k) { return [k, used[k]]; }));
				$('.dzm-chips', p.body).innerHTML = chips.map(function (c) {
					return '<button type="button" data-game="' + esc(c[0]) + '" aria-pressed="' + (actusFilter === c[0]) + '">' + esc(c[1]) + '</button>';
				}).join('');
				var shown = list.filter(function (n) { return actusFilter === 'all' || n.game === actusFilter; });
				$('.dzm-news-list', p.body).innerHTML = shown.length ? shown.map(newsCard).join('') : '<p class="dzm-muted">Aucun article pour ce jeu pour le moment.</p>';
			}).catch(function () {
				$('.dzm-news-list', p.body).innerHTML = '<p class="dzm-muted">Impossible de charger les actus. <a href="/nouveautes-actu/">Ouvrir la page Actu</a></p>';
			});
		}
		if (!p.built) {
			p.built = true;
			p.body.innerHTML = '<div class="dzm-chips" role="toolbar" aria-label="Filtrer par jeu"></div><div class="dzm-news-list"><p class="dzm-muted">Chargement des actus…</p></div>';
			p.body.addEventListener('click', function (e) {
				var c = e.target.closest('[data-game]');
				if (c) { actusFilter = c.getAttribute('data-game'); buzz(); draw(); }
			});
		}
		draw();
	};
	function ensureDzaCss() {
		if (!C.dzaCss || $('link[href*="dropzone-actu-ia/assets/dza.css"]')) { return; }
		var l = document.createElement('link'); l.rel = 'stylesheet'; l.href = C.dzaCss; document.head.appendChild(l);
	}
	RENDER.article = function (p, o) {
		ensureDzaCss();
		p.body.innerHTML = '<div class="dzm-reader"><p class="dzm-muted">Chargement…</p></div>';
		Promise.all([loadTerms(), getJSON(api('wp/v2/posts/' + encodeURIComponent(o.id) + '?_fields=id,title,content,link,date,dz_jeu,dz_rubrique'))]).then(function (r) {
			var T = r[0], a = r[1];
			var g = T.games[(a.dz_jeu || [])[0]] || { slug: '', name: 'TCG' };
			var rb = T.rubs[(a.dz_rubrique || [])[0]] || { name: '' };
			var words = strip(a.content && a.content.rendered).split(' ').length;
			setTitle(p, g.name);
			$('.dzm-reader', p.body).innerHTML =
				'<div class="dzm-reader-head"><span style="--g:' + (GAME_COLORS[g.slug] || '#be0000') + '">' + esc(g.name.toUpperCase()) + (rb.name ? ' · ' + esc(rb.name.split(' & ')[0].toUpperCase()) : '') + '</span>' +
				'<small>' + new Date(a.date).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' }) + ' · ' + Math.max(1, Math.round(words / 220)) + ' min de lecture</small></div>' +
				'<h1 class="dzm-reader-title">' + esc(decode(a.title && a.title.rendered)) + '</h1>' +
				'<div class="dza-sheet dzm-reader-sheet">' + ((a.content && a.content.rendered) || '') + '</div>' +
				'<button type="button" class="dzm-btn dzm-btn-main" data-open="bornes">Trouver une borne près de chez moi</button>';
		}).catch(function () {
			$('.dzm-reader', p.body).innerHTML = '<p class="dzm-muted">Impossible de charger l\'article.</p>';
		});
	};

	/* ------------------------------------------------------------------ */
	/*  Boutique DC : boosters (prix en DC via le prix du DC du plugin     */
	/*  Nayax / Hub fidélisation, arrondi à 5) + thèmes de l'appli          */
	/* ------------------------------------------------------------------ */
	function owned(t) { var u = user() || {}; return !t[5] || u[t[5]] === true; }
	var seriesP = null, shopTab = 'boosters';
	function eur(str) { var m = String(str || '').replace(/\s/g, '').replace(',', '.').match(/\d+(\.\d+)?/); return m ? parseFloat(m[0]) : 0; }
	function dcOf(price) { var r = +C.dcPrice || 0, e = eur(price); return (r > 0 && e > 0) ? Math.max(5, Math.round(e / r / 5) * 5) : 0; }
	function loadSeries() {
		if (!seriesP) {
			var base = C.series || api('dza/v1/series');
			seriesP = Promise.all([getJSON(base), loadBornes().catch(function () { return []; })]).then(function (r) {
				var all = (r[0] && r[0].series) || [], bornes = r[1] || [];
				return Promise.all(bornes.map(function (b) {
					return getJSON(base + (base.indexOf('?') > -1 ? '&' : '?') + 'borne=' + encodeURIComponent(b.slug)).then(function (d) { return { b: b, ids: ((d && d.series) || []).map(function (x) { return x.id; }) }; }).catch(function () { return { b: b, ids: [] }; });
				})).then(function (map) {
					return all.map(function (x) {
						x.dc = dcOf(x.price);
						x.where = map.filter(function (m) { return m.ids.indexOf(x.id) > -1; }).map(function (m) { return m.b; });
						return x;
					});
				});
			});
			seriesP.catch(function () { seriesP = null; });
		}
		return seriesP;
	}
	function boosterCard(x, dc, i) {
		var can = x.dc > 0 && dc >= x.dc, n = x.dc > 0 ? Math.floor(dc / x.dc) : 0, pct = x.dc > 0 ? Math.min(100, Math.round(dc / x.dc * 100)) : 0;
		return '<button type="button" class="dzm-bst' + (i === 0 ? ' is-hero' : '') + (can ? ' is-can' : '') + '" data-series="' + esc(x.id) + '" style="--c:' + esc(x.color || '#be0000') + '">' +
			'<span class="dzm-bst-vis">' + (x.image ? '<img src="' + esc(x.image) + '" alt="" loading="lazy">' : '<b>' + esc(x.code) + '</b>') +
				(x.where && x.where.length ? '<em>' + ICO.pin + esc(x.where[0].num || 'En borne') + '</em>' : '') + '</span>' +
			'<span class="dzm-bst-txt"><small>' + esc((x.game || '').toUpperCase()) + ' · ' + esc(x.code || '') + '</small><b>' + esc(x.name) + '</b>' +
				'<span class="dzm-bst-tag">PRIX EN BORNE</span><span class="dzm-bst-price"><i class="dzm-coin-ico">DC</i>' + (x.dc ? num(x.dc) : '—') + '</span>' +
				'<span class="dzm-bst-bar"><i style="width:' + pct + '%"></i></span>' +
				'<span class="dzm-bst-state">' + (x.dc ? (can ? (n > 1 ? 'Solde suffisant pour ' + n + ' en borne' : 'Solde suffisant en borne') : 'Encore ' + num(x.dc - dc) + ' DC') : 'Prix bientôt disponible') + '</span>' +
			'</span></button>';
	}
	/* Fenêtre booster version PC : grande fenêtre en 2 colonnes (booster à gauche, cartes phares + taux à droite). */
	function openSeriesDesk(x) {
		var dc = +(user() || {}).dropCoins || 0, can = x.dc > 0 && dc >= x.dc, pct = x.dc > 0 ? Math.min(100, Math.round(dc / x.dc * 100)) : 0;
		var list = x.chase || [], date = String(x.price_note || '').match(/\d{2}\/\d{2}\/\d{4}/);
		var cards = list.map(function (c, i) {
			var na = /non établie/i.test(c[3] || '');
			return '<button type="button" class="dzbx-card" data-card="' + i + '" aria-label="Agrandir ' + esc(c[0]) + '"><span class="dzbx-card-im"><span class="dzbx-rank">#' + (i + 1) + '</span>' + (c[2] ? '<img src="' + esc(c[2]) + '" alt="" loading="lazy">' : '') + '</span>' +
				'<span class="dzbx-card-nm">' + esc(c[0]) + '</span><span class="dzbx-card-dt">' + esc(c[1] || '') + '</span>' +
				(c[3] ? '<span class="dzbx-cote' + (na ? ' is-na' : '') + '">' + esc(c[3]) + '</span>' : '') + '</button>';
		}).join('');
		var odds = (x.odds || []).map(function (o) { return '<li><b>' + esc(o[0]) + '</b><span>' + esc(o[1]) + '</span></li>'; }).join('');
		var where = x.where && x.where.length ? x.where.map(function (b) { return b.name; }).join(', ') : '';
		var sh = el('div', 'dzbx', '<div class="dzbx-dlg" role="dialog" aria-modal="true" aria-label="' + esc(x.name) + '" tabindex="-1">' +
			'<button type="button" class="dzbx-x" data-x aria-label="Fermer">×</button>' +
			'<aside class="dzbx-as">' +
				'<div class="dzbx-logo">' + (x.image ? '<img src="' + esc(x.image) + '" alt="">' : '<b>' + esc(x.code || '') + '</b>') + '</div>' +
				'<span class="dzbx-kick">' + esc(x.game || '') + ' · ' + esc(x.code || '') + '</span>' +
				'<h2 class="dzbx-ttl">' + esc(x.name) + '</h2>' +
				'<div class="dzbx-price"><span class="dzbx-lab">PRIX INDICATIF EN BORNE</span><div class="dzbx-big"><i class="dzm-coin-ico">DC</i>' + (x.dc ? num(x.dc) : '—') + '</div>' +
					(x.dc ? '<div class="dzbx-bar"><i style="width:' + pct + '%"></i></div><div class="dzbx-st' + (can ? ' is-ok' : '') + '">' + (can ? 'Ton solde suffit à la borne' : 'Il te manque ' + num(x.dc - dc) + ' DC · solde ' + num(dc) + ' DC') + '</div>' : '<div class="dzbx-st">Prix bientôt disponible</div>') +
				'</div>' +
				(x.booster ? '<p class="dzbx-desc">' + esc(x.booster) + '</p>' : '') +
				'<div class="dzbx-how"><b>Uniquement à la borne</b>Choisis ce booster sur l\'écran de la borne : scanne ton pass QR, sélectionne-le et valide. Tes DC sont déduits à ce moment-là.</div>' +
				'<span class="dzbx-sp"></span>' +
				'<button type="button" class="dzbx-btn dzbx-btn-main" data-x data-pass>Afficher mon pass</button>' +
				(where ? '<button type="button" class="dzbx-btn dzbx-btn-ghost" data-x data-open="bornes">' + ICO.pin + '<span>Où le trouver : ' + esc(where) + '</span></button>' : '') +
			'</aside>' +
			'<div class="dzbx-co">' +
				(list.length ? '<div class="dzbx-sec"><h3>Cartes phares</h3><span>Top ' + list.length + ' de l\'extension' + (date ? ' · cotes du ' + date[0] : '') + '</span></div><div class="dzbx-cards">' + cards + '</div>' + (x.price_note ? '<p class="dzbx-note">' + esc(x.price_note) + '</p>' : '') : '') +
				(odds ? (list.length ? '<hr class="dzbx-hr">' : '') + '<div class="dzbx-sec"><h3>Taux de drop</h3><span>par booster</span></div><ul class="dzbx-odds">' + odds + '</ul>' + (x.odds_note ? '<p class="dzbx-note">' + esc(x.odds_note) + '</p>' : '') : '') +
			'</div></div>' +
			'<div class="dzbx-lb" hidden></div>');
		sh.style.setProperty('--c', x.color || '#be0000');
		document.body.appendChild(sh);
		lockScroll();
		var lb = sh.querySelector('.dzbx-lb'), cur = 0;
		requestAnimationFrame(function () { sh.classList.add('in'); var d = sh.querySelector('.dzbx-dlg'); if (d) { d.focus(); } });
		function shut() { document.removeEventListener('keydown', key); sh.classList.remove('in'); unlockScroll(); setTimeout(function () { sh.remove(); }, 260); }
		function zoom(i) {
			if (!list.length) { return; }
			cur = (i + list.length) % list.length;
			var c = list[cur];
			lb.innerHTML = (list.length > 1 ? '<button type="button" class="dzbx-nav" data-go="-1" aria-label="Carte précédente">‹</button>' : '') +
				'<figure>' + (c[2] ? '<img src="' + esc(c[2]) + '" alt="' + esc(c[0]) + '">' : '') + '<figcaption><b>' + esc(c[0]) + '</b><span>' + esc(c[1] || '') + '</span>' + (c[3] ? '<em class="dzbx-cote">' + esc(c[3]) + '</em>' : '') + '</figcaption></figure>' +
				(list.length > 1 ? '<button type="button" class="dzbx-nav" data-go="1" aria-label="Carte suivante">›</button>' : '');
			lb.hidden = false;
		}
		function key(e) {
			if (!lb.hidden) {
				if (e.key === 'Escape') { lb.hidden = true; } else if (e.key === 'ArrowRight') { zoom(cur + 1); } else if (e.key === 'ArrowLeft') { zoom(cur - 1); }
				return;
			}
			if (e.key === 'Escape') { shut(); }
		}
		document.addEventListener('keydown', key);
		sh.addEventListener('click', function (e) {
			if (!lb.hidden) {
				var g = e.target.closest('[data-go]');
				if (g) { zoom(cur + (+g.getAttribute('data-go'))); } else { lb.hidden = true; }
				return;
			}
			var cd = e.target.closest('[data-card]');
			if (cd) { zoom(+cd.getAttribute('data-card')); return; }
			var t = e.target.closest('[data-x]');
			if (!t && e.target !== sh) { return; }
			shut();
			if (t && t.hasAttribute('data-pass')) { setTimeout(openPass, 200); }
			if (t && t.getAttribute('data-open') === 'bornes') { setTimeout(function () { openPanel('bornes'); }, 200); }
		});
	}
	function openSeries(x) {
		if (document.documentElement.classList.contains('dzm-desk')) { openSeriesDesk(x); return; }
		var dc = +(user() || {}).dropCoins || 0, can = x.dc > 0 && dc >= x.dc;
		var sh = el('div', 'dzm-bsheet', '<div class="dzm-bsheet-bg" data-x></div><div class="dzm-bsheet-panel" role="dialog" aria-modal="true" aria-label="' + esc(x.name) + '" style="--c:' + esc(x.color || '#be0000') + '">' +
			'<span class="dzm-grab" aria-hidden="true"></span>' +
			'<div class="dzm-bs-head">' + (x.image ? '<img src="' + esc(x.image) + '" alt="">' : '') + '<small>' + esc((x.game || '').toUpperCase()) + ' · ' + esc(x.code || '') + '</small><b>' + esc(x.name) + '</b></div>' +
			'<div class="dzm-bs-price"><span><i class="dzm-coin-ico">DC</i>' + (x.dc ? num(x.dc) : '—') + '</span><small class="' + (can ? 'is-ok' : '') + '">' + (can ? 'Prix indicatif · ton solde suffit à la borne' : (x.dc ? 'Prix indicatif · il te manque ' + num(x.dc - dc) + ' DC' : '')) + '</small></div>' +
			(x.booster ? '<p class="dzm-bs-desc">' + esc(x.booster) + '</p>' : '') +
			(x.chase && x.chase.length ? '<h3>Cartes phares</h3><div class="dzm-bs-chase">' + x.chase.map(function (c) {
				return '<figure>' + (c[2] ? '<img src="' + esc(c[2]) + '" alt="" loading="lazy">' : '') + '<figcaption><b>' + esc(c[0]) + '</b><span>' + esc(c[1] || '') + '</span>' + (c[3] ? '<em class="dzm-bs-cote">' + esc(c[3]) + '</em>' : '') + '</figcaption></figure>';
			}).join('') + '</div>' + (x.price_note ? '<p class="dzm-bs-note">' + esc(x.price_note) + '</p>' : '') : '') +
			(x.odds && x.odds.length ? '<h3>Taux de drop</h3><ul class="dzm-bs-odds">' + x.odds.map(function (o) { return '<li><b>' + esc(o[0]) + '</b><span>' + esc(o[1]) + '</span></li>'; }).join('') + '</ul>' + (x.odds_note ? '<p class="dzm-bs-note">' + esc(x.odds_note) + '</p>' : '') : '') +
			'<div class="dzm-bs-how"><b>Uniquement à la borne</b><span>Ce booster se choisit directement sur l\'écran de la borne : scanne ton pass QR, sélectionne-le et valide avec tes DC : ils sont déduits de ton compte à ce moment-là, sur la borne.</span></div>' +
			'<button type="button" class="dzm-btn dzm-btn-main" data-x data-pass>Afficher mon pass</button>' +
			(x.where && x.where.length ? '<button type="button" class="dzm-btn dzm-btn-ghost" data-x data-open="bornes">Où le trouver : ' + esc(x.where.map(function (b) { return b.name; }).join(', ')) + '</button>' : '') +
			'</div>');
		document.body.appendChild(sh);
		lockScroll();
		requestAnimationFrame(function () { sh.classList.add('in'); });
		function shut() { sh.classList.remove('in'); unlockScroll(); setTimeout(function () { sh.remove(); }, 280); }
		sh.addEventListener('click', function (e) {
			var t = e.target.closest('[data-x]'); if (!t) { return; }
			shut();
			if (t.hasAttribute('data-pass')) { setTimeout(openPass, 200); }
			if (t.getAttribute('data-open') === 'bornes') { setTimeout(function () { openPanel('bornes'); }, 200); }
		});
	}
	RENDER.shop = function (p) {
		if (isGuest()) { p.body.innerHTML = '<div class="dzm-guest"><b>Boutique réservée aux membres</b><a class="dzm-btn dzm-btn-main" href="' + esc(C.register) + '">Créer mon compte</a></div>'; return; }
		var series = [];
		function themesHtml() {
			var u = user() || {}, cur = currentTheme(), dc = +u.dropCoins || 0;
			return '<p class="dzm-muted dzm-sub">Touche un visuel pour essayer le thème 5 secondes.</p><div class="dzm-shop">' + THEMES.map(function (t) {
				var own = owned(t), active = cur === t[0];
				var btn = active ? '<button type="button" class="dzm-shop-btn is-active" disabled>Actif</button>'
					: own ? '<button type="button" class="dzm-shop-btn" data-use="' + t[0] + '">Utiliser</button>'
					: dc >= t[4] ? '<button type="button" class="dzm-shop-btn is-buy" data-buy="' + t[0] + '">Acquérir · ' + t[4] + ' DC</button>'
					: '<button type="button" class="dzm-shop-btn is-short" disabled>Il manque ' + num(t[4] - dc) + ' DC</button>';
				return '<div class="dzm-shop-item' + (active ? ' is-active' : '') + '" style="--a:' + t[2] + ';--b:' + t[3] + '">' +
					'<button type="button" class="dzm-shop-vis dzm-sw-orb ' + t[0] + '" data-try="' + t[0] + '" aria-label="Essayer le thème ' + esc(t[1]) + '"><i></i><i></i>' + (own ? '' : '<span class="dzm-shop-lock">' + ICO.lock + '</span>') + '</button>' +
					'<b>' + esc(t[1]) + '</b><small>' + (own ? (t[4] ? 'Débloqué' : 'Gratuit') : t[4] + ' DC') + '</small>' + btn + '</div>';
			}).join('') + '</div>';
		}
		function boostersHtml() {
			var dc = +(user() || {}).dropCoins || 0;
			if (!series.length) { return '<p class="dzm-muted">Chargement des boosters…</p>'; }
			var list = series.slice().sort(function (a, b) { return (b.where.length - a.where.length) || (a.dc - b.dc); });
			return '<div class="dzm-bst-grid">' + list.map(function (x, i) { return boosterCard(x, dc, i); }).join('') + '</div>' +
				'<p class="dzm-muted dzm-shop-note">Prix indicatifs en DC, arrondis à 5 près. Les boosters se choisissent uniquement à la borne : tes DC sont déduits de ton compte quand tu valides ton choix sur l\'écran.</p>';
		}
		function draw() {
			var u = user() || {}, dc = +u.dropCoins || 0;
			var cheapest = series.filter(function (x) { return x.dc > 0; }).sort(function (a, b) { return a.dc - b.dc; })[0];
			p.body.innerHTML =
				'<section class="dzm-wallet3"><span class="dzm-wallet3-glow" aria-hidden="true"></span><small>TON SOLDE</small><b><i class="dzm-coin-ico">DC</i>' + num(dc) + '</b>' +
				'<span>' + (cheapest ? (dc >= cheapest.dc ? 'De quoi prendre ' + (Math.floor(dc / cheapest.dc) > 1 ? Math.floor(dc / cheapest.dc) + ' boosters' : 'un booster') + ' à la borne' : 'Plus que ' + num(cheapest.dc - dc) + ' DC avant ton premier booster en borne') : 'Gagne des DC à chaque achat en borne') + '</span></section>' +
				'<div class="dzm-seg" role="tablist"><button type="button" role="tab" data-tabshop="boosters" aria-selected="' + (shopTab === 'boosters') + '">Boosters</button><button type="button" role="tab" data-tabshop="themes" aria-selected="' + (shopTab === 'themes') + '">Thèmes</button></div>' +
				(shopTab === 'boosters' ? boostersHtml() : themesHtml());
		}
		if (!p.built) {
			p.built = true;
			p.body.addEventListener('click', function (e) {
				var b;
				if ((b = e.target.closest('[data-tabshop]'))) { shopTab = b.getAttribute('data-tabshop'); buzz(); draw(); return; }
				if ((b = e.target.closest('[data-series]'))) { var id = b.getAttribute('data-series'), x = series.filter(function (s) { return s.id === id; })[0]; if (x) { buzz(); openSeries(x); } return; }
				if ((b = e.target.closest('[data-use]'))) { buzz(14); useTheme(b.getAttribute('data-use')); toast('Thème appliqué'); draw(); return; }
				if ((b = e.target.closest('[data-buy]'))) {
					var orig = $('.dz-shop-item[data-item="' + b.getAttribute('data-buy') + '"] .dz-buy-btn');
					if (orig) { buzz(18); b.disabled = true; b.textContent = 'Achat…'; orig.click(); setTimeout(draw, 4000); }
					return;
				}
				if ((b = e.target.closest('[data-try]'))) {
					var v = b.getAttribute('data-try'), pv = $('.dz-preview-btn[data-theme="' + v + '"]');
					buzz();
					if (pv) { pv.click(); toast('Essai du thème pendant 5 secondes'); }
					else { useTheme(v); toast('Thème appliqué'); draw(); }
				}
			});
			$$('.dz-shop-item .dz-buy-btn').forEach(function (bb) {
				new MutationObserver(function () { if (stack[stack.length - 1] === 'shop') { draw(); } }).observe(bb, { attributes: true, attributeFilter: ['class'] });
			});
		}
		p.draw = draw;
		draw();
		loadSeries().then(function (l) { series = l; if (stack[stack.length - 1] === 'shop') { draw(); } }).catch(function () {
			series = []; if (shopTab === 'boosters') { var g = $('.dzm-muted', p.body); if (g) { g.textContent = 'Impossible de charger les boosters pour le moment.'; } }
		});
	};

	/* ------------------------------------------------------------------ */
	/*  Bornes : liste par proximité, GPS, stocks (source : page Radar)    */
	/* ------------------------------------------------------------------ */
	var bornesP = null, here = null, pickedBorne = null;
	function title(s) { return String(s || '').toLowerCase().replace(/(^|[\s\-'])([a-zà-ÿ])/g, function (m, a, b) { return a + b.toUpperCase(); }); }
	function loadBornes() {
		if (!bornesP) {
			bornesP = fetch(C.bornes || '/bornes/', { credentials: 'same-origin' }).then(function (r) { return r.text(); }).then(function (html) {
				var doc = new DOMParser().parseFromString(html, 'text/html');
				var geo = {}, re = /var\s+geo([A-Z][A-Za-z]+)\s*=\s*\[\s*(-?[\d.]+)\s*,\s*(-?[\d.]+)\s*\]/g, m;
				while ((m = re.exec(html))) { geo[m[1].toLowerCase()] = [parseFloat(m[2]), parseFloat(m[3])]; }
				return $$('.terminal-card', doc).map(function (c) {
					var slug = (c.id || '').replace(/^card-/, '');
					var vals = $$('.info-value', c).map(function (v) { return v.textContent.trim(); });
					var gps = $('a.gps-btn-primary', c) || $('a[href*="google.com/maps"]', c);
					var hit = $('.local-hit-name', c);
					var n = (($('.terminal-id', c) || {}).textContent || '').match(/\d+/);
					return { slug: slug, num: n ? '#' + n[0] : '', name: title((($('.terminal-name', c) || {}).textContent || slug).trim()),
						status: title((($('.terminal-status', c) || {}).textContent || 'En ligne').replace(/[^A-Za-zÀ-ÿ ]/g, '').trim()),
						address: vals[0] || '', hours: vals[1] || '', gps: gps ? gps.getAttribute('href') : '',
						hit: hit ? hit.textContent.replace(/^[^A-Za-zÀ-ÿ0-9]+/, '').trim() : '', geo: geo[slug] || null };
				}).filter(function (b) { return b.slug; });
			});
			bornesP.catch(function () { bornesP = null; });
		}
		return bornesP;
	}
	function km(a, b) {
		var R = 6371, r = Math.PI / 180, dLa = (b[0] - a[0]) * r, dLo = (b[1] - a[1]) * r;
		var x = Math.sin(dLa / 2) * Math.sin(dLa / 2) + Math.cos(a[0] * r) * Math.cos(b[0] * r) * Math.sin(dLo / 2) * Math.sin(dLo / 2);
		return 2 * R * Math.asin(Math.sqrt(x));
	}
	function fmtKm(d) { return d < 1 ? Math.round(d * 1000) + ' m' : (d < 10 ? d.toFixed(1).replace('.', ',') : String(Math.round(d))) + ' km'; }
	RENDER.bornes = function (p) {
		function locate() {
			if (!navigator.geolocation) { toast('Position indisponible sur cet appareil'); return; }
			var g = $('[data-gps]', p.body); if (g) { $('b', g).textContent = 'Recherche de ta position…'; }
			navigator.geolocation.getCurrentPosition(function (pos) {
				here = [pos.coords.latitude, pos.coords.longitude]; pickedBorne = null; draw();
			}, function () { toast('Position refusée : active la localisation pour trier par distance'); draw(); },
			{ enableHighAccuracy: false, timeout: 10000, maximumAge: 300000 });
		}
		function draw() {
			loadBornes().then(function (list) {
				if (!list.length) { p.body.innerHTML = '<p class="dzm-muted">Aucune borne en ligne pour le moment.</p>'; return; }
				list = list.map(function (b) { b.d = (here && b.geo) ? km(here, b.geo) : null; return b; });
				if (here) { list.sort(function (a, b) { return (a.d == null ? 1e9 : a.d) - (b.d == null ? 1e9 : b.d); }); }
				var sel = list.filter(function (b) { return b.slug === pickedBorne; })[0] || list[0];
				pickedBorne = sel.slug;
				p.body.innerHTML =
					'<button type="button" class="dzm-gps' + (here ? ' is-on' : '') + '" data-gps><span>' + ICO.target + '</span><span><b>' + (here ? 'Position activée' : 'Activer ma position') + '</b><small>' + (here ? 'Bornes triées de la plus proche à la plus loin' : 'Pour trier les bornes par distance') + '</small></span></button>' +
					'<h2 class="dzm-h">' + (here ? 'Bornes par proximité' : 'Bornes en service') + '</h2>' +
					'<div class="dzm-bornes">' + list.map(function (b) {
						return '<button type="button" class="dzm-borne' + (b.slug === sel.slug ? ' is-on' : '') + '" data-borne="' + esc(b.slug) + '">' +
							'<span class="dzm-borne-num">' + esc(b.num || '•') + '</span>' +
							'<span class="dzm-borne-txt"><b>' + esc(b.name) + '</b><small><i></i>' + esc(b.status) + '</small></span>' +
							'<span class="dzm-borne-d">' + (b.d != null ? fmtKm(b.d) : '') + '</span></button>';
					}).join('') + '</div>' +
					'<section class="dzm-card dzm-borne-card"><b class="dzm-borne-name">' + esc(sel.name) + '</b>' +
						(sel.address ? '<p>' + ICO.pin + '<span>' + esc(sel.address) + '</span></p>' : '') +
						(sel.hours ? '<p>' + ICO.clock + '<span>' + esc(sel.hours) + '</span></p>' : '') +
						(sel.gps ? '<a class="dzm-btn dzm-btn-main" href="' + esc(sel.gps) + '" target="_blank" rel="noopener">' + ICO.nav + '<span>Lancer le GPS</span></a>' : '') +
					'</section>' +
					'<h2 class="dzm-h">Stocks dans cette borne</h2>' +
					'<div class="dzm-stocks" data-dz-series data-borne="' + esc(sel.slug) + '"></div>' +
					'<div class="dzm-hit">' + ICO.ticket + '<span><b>Cible ultime</b><small>' + esc(sel.hit || "Aucun Ticket d'Or en jeu pour le moment") + '</small></span></div>';
				if (window.DZSeriesBoot) { window.DZSeriesBoot(); }
				else { $('.dzm-stocks', p.body).innerHTML = '<a class="dzm-btn dzm-btn-ghost" href="' + esc(C.bornes || '/bornes/') + '">Voir les stocks sur le Radar</a>'; }
			}).catch(function () {
				p.body.innerHTML = '<p class="dzm-muted">Impossible de charger les bornes. <a href="' + esc(C.bornes || '/bornes/') + '">Ouvrir le Radar</a></p>';
			});
		}
		if (!p.built) {
			p.built = true;
			p.body.addEventListener('click', function (e) {
				var b;
				if (e.target.closest('[data-gps]')) { locate(); return; }
				if ((b = e.target.closest('[data-borne]'))) { pickedBorne = b.getAttribute('data-borne'); buzz(); draw(); }
			});
		}
		draw();
	};

	/* ------------------------------------------------------------------ */
	/*  Ticket d'Or : code → fiche → envoi (API du plugin Ticket d'Or)      */
	/* ------------------------------------------------------------------ */
	var GT = api('dz-golden-ticket/v1');
	function gtPhase(c) { return c.phase === 'live' ? 'En jeu maintenant' : (c.phase === 'ended' ? 'Événement terminé' : 'Prochain Ticket d\'Or'); }
	function gtWhen(c) { return c.starts_label ? (c.phase === 'upcoming' ? 'Début le ' + c.starts_label : 'Du ' + c.starts_label + ' au ' + c.ends_label) : 'Dates annoncées très bientôt'; }
	function gtShort(c) { return String(c.title || '').split(/\s[·—–-]\s/)[0]; }
	function gtParts(t) { var p = String(t || '').split(/\s[·—–-]\s/); return { main: p[0], rest: p.slice(1).join(' · ') }; }
	function gtLotHTML(c) {
		var t = gtParts(c.title), live = c.phase === 'live';
		return (c.image_url ? '<button type="button" class="dzdt-lot-img" data-gt-zoom aria-label="Voir la carte en grand"><img src="' + esc(c.image_url) + '" alt=""><span class="dzdt-zoom" aria-hidden="true">' + ICO.expand + '</span></button>' : '') +
			'<div class="dzdt-lot-txt"><span class="dzdt-badge' + (live ? ' is-live' : '') + '">' + (live ? 'EN JEU' : (c.phase === 'ended' ? 'TERMINÉ' : 'BIENTÔT EN JEU')) + '</span>' +
			'<b>' + esc(t.main) + '</b><small>' + esc([t.rest, c.event_label].filter(Boolean).join(' · ')) + '</small>' +
			(c.value ? '<span class="dzdt-val">Valeur indicative : ' + esc(c.value) + '</span>' : '') +
			(c.total ? '<span class="dzdt-prog"><i style="width:' + Math.round((c.claimed / c.total) * 100) + '%"></i></span><small>' + esc(c.claimed) + ' / ' + esc(c.total) + ' Ticket' + (c.total > 1 ? 's' : '') + ' d\'Or trouvé' + (c.claimed > 1 ? 's' : '') + ' · ' + esc(gtWhen(c)) + '</small>' : '<small>' + esc(gtWhen(c)) + '</small>') +
			'</div>';
	}
	/* Lot du Ticket d'Or en plein écran (ordinateur + téléphone). */
	function gtZoom(c) {
		if (!c || !c.image_url) { return; }
		var t = gtParts(c.title), sub = [t.rest, c.event_label].filter(Boolean).join(' · '), o = el('div', 'dzgz');
		o.setAttribute('role', 'dialog'); o.setAttribute('aria-modal', 'true'); o.setAttribute('aria-label', t.main || 'Lot du Ticket d\'Or');
		o.innerHTML = '<button type="button" class="dzgz-x" aria-label="Fermer">×</button><img class="dzgz-img" src="' + esc(c.image_url) + '" alt="' + esc(c.title || '') + '">' +
			'<div class="dzgz-cap"><small>' + esc(c.kicker || 'LOT DU TICKET D\'OR') + '</small><b>' + esc(t.main) + '</b>' + (sub ? '<span>' + esc(sub) + '</span>' : '') + (c.value ? '<em>Valeur indicative : ' + esc(c.value) + '</em>' : '') + '</div>';
		document.body.appendChild(o);
		lockScroll();
		requestAnimationFrame(function () { o.classList.add('in'); });
		function shut() { document.removeEventListener('keydown', key, true); o.classList.remove('in'); unlockScroll(); setTimeout(function () { o.remove(); }, 220); }
		function key(e) { if (e.key === 'Escape') { e.stopPropagation(); shut(); } }
		document.addEventListener('keydown', key, true);
		o.addEventListener('click', function (e) { if (!e.target.closest('.dzgz-cap') || e.target.closest('.dzgz-x')) { shut(); } });
	}
	// Un ticket = un joueur : le jeton secret recu a la validation reste dans ce navigateur
	// (memes cles que la page /ticket-dor/) pour reprendre la fiche apres un rechargement ou une fermeture.
	var GT_TOKENS = 'dz_gt_tokens', GT_PENDING = 'dz_gt_pending', GT_DRAFT = 'dz_gt_draft', gtAutoDone = false;
	var GT_FIELDS = { fn: 'dzm-gt-fn', ln: 'dzm-gt-ln', email: 'dzm-gt-email', phone: 'dzm-gt-phone', address: 'dzm-gt-address', postal: 'dzm-gt-postal', city: 'dzm-gt-city' };
	function gtRead(st, k) { try { return JSON.parse(st.getItem(k) || 'null'); } catch (e) { return null; } }
	function gtWrite(st, k, v) { try { if (v == null) { st.removeItem(k); } else { st.setItem(k, JSON.stringify(v)); } } catch (e) {} }
	function gtNorm(v) { v = String(v || '').toUpperCase().replace(/[^A-Z0-9]/g, ''); return v.length === 8 ? v.slice(0, 4) + '-' + v.slice(4) : v; }
	function gtTokenFor(code) { var t = gtRead(localStorage, GT_TOKENS) || {}; return t[gtNorm(code)] || ''; }
	function gtRemember(d, code) {
		code = gtNorm(d.code || code);
		if (d.token) { var t = gtRead(localStorage, GT_TOKENS) || {}; t[code] = d.token; gtWrite(localStorage, GT_TOKENS, t); }
		gtWrite(localStorage, GT_PENDING, { ticket_id: d.ticket_id, code: code, card: d.card ? { title: d.card.title || '', value: d.card.value || '' } : {}, at: Date.now() });
	}
	function gtForget(code, keepToken) {
		code = gtNorm(code);
		var t = gtRead(localStorage, GT_TOKENS) || {};
		if (!keepToken) { delete t[code]; }
		var keys = Object.keys(t); if (keys.length > 10) { keys.slice(0, keys.length - 10).forEach(function (k) { delete t[k]; }); }
		gtWrite(localStorage, GT_TOKENS, Object.keys(t).length ? t : null);
		var pd = gtRead(localStorage, GT_PENDING); if (pd && gtNorm(pd.code) === code) { gtWrite(localStorage, GT_PENDING, null); }
		var dr = gtRead(sessionStorage, GT_DRAFT); if (dr && gtNorm(dr.code) === code) { gtWrite(sessionStorage, GT_DRAFT, null); }
	}
	function gtReq(method, path, body) {
		var nonce = window.wpApiSettings && window.wpApiSettings.nonce;
		function go(useNonce) {
			var h = {}; if (body) { h['Content-Type'] = 'application/json'; } if (useNonce) { h['X-WP-Nonce'] = nonce; }
			return fetch(GT + path, { method: method, credentials: 'same-origin', headers: h, body: body ? JSON.stringify(body) : undefined })
				.then(function (r) { if (useNonce && r.status === 403) { return go(false); } return r.json().then(function (j) { if (j && typeof j === 'object') { j._status = r.status; } return j; }); });
		}
		return go(!!nonce);
	}
	// Fiche en attente : d'abord le ticket garde par ce navigateur, sinon celui du compte (autre appareil).
	function gtResume(cb) {
		var pd = gtRead(localStorage, GT_PENDING);
		var first = (pd && pd.code) ? gtReq('POST', '/validate', { code: pd.code, token: gtTokenFor(pd.code) }).then(function (d) {
			if (d && d.success) { gtRemember(d, pd.code); return d; }
			if (d && !d.success && d._status !== 429) { gtForget(pd.code, !!d.already_sent); }
			return null;
		}) : Promise.resolve(null);
		first.then(function (d) {
			return d || gtReq('GET', '/pending').then(function (r) { if (r && r.found) { gtRemember(r, r.code); return r; } return null; });
		}).then(function (d) { if (d) { cb(d); } }).catch(function () {});
	}
	// Au chargement du compte : un gagnant interrompu retombe directement sur sa fiche.
	function gtAutoResume(chip) {
		if (gtAutoDone) { return; }
		gtAutoDone = true;
		gtResume(function (d) {
			if (chip) { chip.textContent = 'Fiche à terminer'; }
			if (!stack.length) { openPanel('ticket', { claim: { id: d.ticket_id, code: d.code, card: d.card || {}, resumed: true } }); }
		});
	}
	function gtDraftSave(f, code) {
		var d = { code: code };
		Object.keys(GT_FIELDS).forEach(function (k) { var i = $('#' + GT_FIELDS[k], f); if (i) { d[k] = i.value; } });
		var h = $('#dzm-gt-hof', f); d.hof = !!(h && h.checked);
		gtWrite(sessionStorage, GT_DRAFT, d);
	}
	function gtDraftRestore(f, code) {
		var d = gtRead(sessionStorage, GT_DRAFT);
		if (!d || gtNorm(d.code) !== gtNorm(code)) { return; }
		Object.keys(GT_FIELDS).forEach(function (k) { var i = $('#' + GT_FIELDS[k], f); if (i && d[k]) { i.value = d[k]; } });
		var h = $('#dzm-gt-hof', f); if (h && d.hof) { h.checked = true; }
	}
	function gtCss() {
		if (document.getElementById('dzm-gt-x')) { return; }
		var s = document.createElement('style'); s.id = 'dzm-gt-x';
		s.textContent = '.dzm-check{display:flex;gap:10px;align-items:flex-start;margin:12px 0 0;font-size:13px;line-height:1.4;text-align:left;cursor:pointer}.dzm-check input{margin:1px 0 0;width:18px;height:18px;flex:0 0 18px;accent-color:#ffc233}.dzm-check a,.dzm-gt-legal a{color:#ffc233;text-decoration:underline}.dzm-gt-legal{font-size:11.5px;opacity:.72;margin:10px 0 0;line-height:1.4}.dzm-done p+p{margin-top:6px}' +
			".dzm-panel.dzm-gt-gold{color:#2a1a02;background:linear-gradient(110deg,transparent 44%,rgba(255,255,255,.4) 50%,transparent 56%),radial-gradient(140% 45% at 50% -8%,rgba(255,255,255,.6),rgba(255,255,255,0) 60%),repeating-linear-gradient(135deg,rgba(90,60,0,.05) 0 1px,transparent 1px 6px),linear-gradient(180deg,rgba(90,60,0,0) 55%,rgba(90,60,0,.22) 100%),linear-gradient(140deg,#a77c22 0%,#d4a645 16%,#f3d688 34%,#fff2c6 47%,#ecc970 60%,#c99a35 80%,#9a7020 100%);background-size:330% 100%,100% 100%,auto,100% 100%,100% 100%;background-position:100% 0,0 0,0 0,0 0,0 0;background-repeat:no-repeat,no-repeat,repeat,no-repeat,no-repeat;animation:dzmGoldLacq 7s ease-in-out .8s infinite;box-shadow:inset 0 1px 0 rgba(255,255,255,.75)}\n@keyframes dzmGoldLacq{0%,58%{background-position:100% 0,0 0,0 0,0 0,0 0}88%,100%{background-position:0 0,0 0,0 0,0 0,0 0}}\nhtml.dzm-desk .dzm-panel.dzm-gt-gold{border-left:1px solid rgba(255,240,190,.8);box-shadow:-30px 0 80px rgba(0,0,0,.6),0 0 70px rgba(255,194,51,.25),inset 0 1px 0 rgba(255,255,255,.75)}\nhtml.dzm-desk .dzm-panel.dzm-gt-gold .dzm-panel-head{background:rgba(255,250,232,.22);border-bottom:1px solid rgba(58,36,4,.25)}\nhtml.dzm-desk .dzm-panel.dzm-gt-gold .dzm-panel-head strong{color:#2a1a02;text-shadow:0 1px 0 rgba(255,250,225,.8)}\nhtml.dzm-desk .dzm-panel.dzm-gt-gold .dzm-panel-x{color:#2a1a02;background:rgba(255,255,255,.3)}\nhtml.dzm-desk .dzm-panel.dzm-gt-gold .dzm-panel-x:hover{background:rgba(255,255,255,.5)}\n.dzm-gt-gold .dzm-ok{background:rgba(255,250,232,.3);border:1px solid rgba(58,36,4,.3);box-shadow:inset 0 1px 0 rgba(255,255,255,.6),0 10px 24px -14px rgba(58,36,4,.6)}\n.dzm-gt-gold .dzm-ok>svg{width:46px;height:46px;padding:11px;box-sizing:border-box;border-radius:50%;color:#ffd36b;background:radial-gradient(circle at 35% 28%,#5a4514,#221905 55%,#080601);box-shadow:0 0 0 2px rgba(255,246,216,.9),0 6px 16px rgba(58,36,4,.45)}\n.dzm-gt-gold .dzm-ok b{color:#2a1a02;font-size:15px;text-shadow:0 1px 0 rgba(255,250,225,.7)}\n.dzm-gt-gold .dzm-ok small{color:#4a3206}\n.dzm-gt-gold .dzm-muted{color:#5a3e0a !important}\n.dzm-gt-gold .dzm-field{color:#3a2606;font-weight:800}\n.dzm-gt-gold .dzm-field input{border:1px solid rgba(58,36,4,.75) !important;background:linear-gradient(180deg,#221a07,#0b0803) !important;color:#fff3c9 !important;caret-color:#ffd36b;box-shadow:inset 0 1px 0 rgba(255,246,216,.1),0 1px 0 rgba(255,255,255,.5)}\n.dzm-gt-gold .dzm-field input::placeholder{color:rgba(255,243,201,.38) !important}\n.dzm-gt-gold .dzm-field input:focus{outline:2px solid #2a1a02;outline-offset:1px}\n.dzm-gt-gold .dzm-field input:-webkit-autofill{-webkit-box-shadow:0 0 0 60px #160f04 inset !important;-webkit-text-fill-color:#fff3c9 !important}\n.dzm-gt-gold .dzm-check{color:#2a1a02;font-weight:500}\n.dzm-gt-gold .dzm-check input{-webkit-appearance:none;appearance:none;width:22px;height:22px;flex:0 0 22px;margin:0;border-radius:7px;cursor:pointer;border:1.5px solid rgba(58,36,4,.8);background:linear-gradient(180deg,#221a07,#0b0803);box-shadow:inset 0 1px 0 rgba(255,246,216,.12),0 1px 0 rgba(255,255,255,.5)}\n.dzm-gt-gold .dzm-check input:checked{background:url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%23ffd36b' stroke-width='3.4' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M5 12.5l4.5 4.5L19 7.5'/%3E%3C/svg%3E\") center/16px no-repeat,linear-gradient(180deg,#221a07,#0b0803)}\n.dzm-gt-gold .dzm-check input:focus-visible{outline:2px solid #2a1a02;outline-offset:2px}\n.dzm-gt-gold .dzm-check a,.dzm-gt-gold .dzm-gt-legal a{color:#2a1a02;font-weight:700}\n.dzm-gt-gold .dzm-gt-legal{color:#4a3206;opacity:.9}\n.dzm-gt-gold .dzm-gt-msg{color:#2a1a02}\n.dzm-gt-gold .dzm-gt-msg.is-err{color:#6e0b0b !important}\n.dzm-gt-gold .dzm-gt-msg.is-err:not(:empty){background:rgba(255,250,232,.6);border:1px solid rgba(110,11,11,.35);border-radius:10px;padding:8px 12px}\n.dzm-gt-gold .dzm-btn-lacquer{color:#ffd36b !important;text-shadow:0 1px 0 rgba(0,0,0,.65);background:linear-gradient(180deg,#3d2e0d 0%,#1e1606 50%,#0c0803 51%,#1a1306 100%);box-shadow:0 0 0 1px #2a1a02,inset 0 1px 0 rgba(255,236,170,.35),inset 0 -2px 0 rgba(0,0,0,.5),0 14px 28px -10px rgba(58,36,4,.85)}\n.dzm-gt-gold .dzm-btn-lacquer::before{background:linear-gradient(180deg,rgba(255,240,200,.24),rgba(255,240,200,.02))}\n.dzm-gt-gold .dzm-btn-lacquer::after{background:linear-gradient(100deg,transparent,rgba(255,226,140,.38),transparent)}\n.dzm-gt-gold .dzm-btn-lacquer:active{box-shadow:0 0 0 1px #2a1a02,inset 0 2px 6px rgba(0,0,0,.6),0 6px 14px -8px rgba(58,36,4,.8)}\n.dzm-gt-gold .dzm-done>span{color:#ffd36b;background:radial-gradient(circle at 35% 28%,#5a4514,#221905 55%,#080601);box-shadow:0 0 0 3px rgba(255,246,216,.9),0 0 0 8px rgba(58,36,4,.15),0 16px 34px rgba(58,36,4,.5)}\n.dzm-gt-gold .dzm-done b{color:#2a1a02;text-shadow:0 1px 0 rgba(255,250,225,.8)}\n.dzm-gt-gold .dzm-done p{color:#3a2606 !important}\n.dzm-gt-gold .dzm-btn-ghost{border:1px solid rgba(58,36,4,.6);color:#2a1a02 !important;background:rgba(255,250,232,.3)}\nhtml.dzm-calm .dzm-panel.dzm-gt-gold{animation:none}\n@media (prefers-reduced-motion:reduce){.dzm-panel.dzm-gt-gold{animation:none}}";
		document.head.appendChild(s);
	}
	RENDER.ticket = function (p, o) {
		var u = user() || {};
		o = o || {};
		var ticketId = null;
		var bars = [3, 1, 2, 1, 3, 2, 1, 1, 3, 1, 2, 2, 1, 3, 1, 1, 2, 1, 3, 2, 1, 2, 1, 1, 3, 1, 2, 1, 2, 3, 1, 1, 2, 3];
		function stepCode() {
			p.node.classList.remove('dzm-gt-gold');
			p.body.innerHTML =
				'<header class="dzm-gt-intro"><small>BOOSTER GAGNANT ?</small><p>Un Ticket d\'Or au dos de ton booster te donne la carte rare en jeu. Touche le code-barres pour entrer ton code.</p></header>' +
				'<form class="dzm-gt" novalidate>' +
					'<span class="dzm-gt-foil" aria-hidden="true"></span><span class="dzm-gt-sheen" aria-hidden="true"></span>' +
					'<div class="dzm-gt-stub"><span class="dzm-gt-seal">DZ</span><i>N° 000-GOLD</i></div>' +
					'<div class="dzm-gt-main"><small>TCG DROPZONE PRÉSENTE</small><strong>Le Ticket d\'Or</strong><span class="dzm-gt-rule" aria-hidden="true"></span>' +
						'<button type="button" class="dzm-gt-bar" aria-expanded="false" aria-label="Insérer mon code"><span>' + bars.map(function (w) { return '<i style="width:' + w + 'px"></i>'; }).join('') + '</span><em>Touche pour insérer ton code</em></button>' +
						'<div class="dzm-gt-code" hidden><label for="dzm-gt-input">CODE DU TICKET</label><input id="dzm-gt-input" type="text" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="XXXX-XXXX" maxlength="40"><p class="dzm-gt-msg" role="status"></p></div>' +
						'<small class="dzm-gt-foot">VALABLE 1 FOIS · NON TRANSFÉRABLE</small></div>' +
					'<button type="submit" hidden></button>' +
				'</form>' +
				'<button type="button" class="dzm-btn dzm-btn-lacquer" data-validate hidden><span>Valider mon code</span></button>' +
				'<ol class="dzm-gt-steps"><li><b>01</b><span>Regarde au dos de ton booster</span></li><li><b>02</b><span>Entre le code imprimé</span></li><li><b>03</b><span>Reçois ta carte chez toi</span></li></ol>' +
				'<p class="dzm-gt-legal dzm-gt-rules-link"><a href="/reglement-ticket-dor/" data-open="rg_ticket">Règlement du Ticket d\'Or</a> · Opération organisée par CNE Distrib : ' + notSponsor() + '.</p>' +
				'<section class="dzm-gt-target"><span class="dzm-gt-crest" aria-hidden="true">' + ICO.ticket + '</span><div><small>CIBLE EN COURS</small><b>Prochain lot en préparation</b><p>Dès qu\'un nouveau Ticket d\'Or est glissé dans un booster, la carte à gagner s\'affiche ici.</p></div></section>' +
				'<section class="dzm-gt-hof" hidden><h3>HALL OF FAME</h3><div class="dzm-gt-hof-list"></div></section>';
			var bar = $('.dzm-gt-bar', p.body), code = $('.dzm-gt-code', p.body), input = $('#dzm-gt-input', p.body), go = $('[data-validate]', p.body), msg = $('.dzm-gt-msg', p.body);
			bar.addEventListener('click', function () { buzz(); bar.hidden = true; code.hidden = false; go.hidden = false; bar.setAttribute('aria-expanded', 'true'); setTimeout(function () { input.focus(); }, 60); });
			function submit() {
				var v = (input.value || '').trim();
				if (v.length < 4) { msg.textContent = 'Entre le code complet imprimé au dos du ticket.'; msg.className = 'dzm-gt-msg is-err'; return; }
				go.disabled = true; msg.textContent = 'Vérification…'; msg.className = 'dzm-gt-msg';
				gtReq('POST', '/validate', { code: v, token: gtTokenFor(v) }).then(function (d) {
					go.disabled = false;
					if (!d || !d.success) { if (d && (d.already_sent || d.locked)) { gtForget(v, !!d.already_sent); } msg.textContent = (d && d.message) || 'Code invalide, réessaie.'; msg.className = 'dzm-gt-msg' + (d && d.already_sent ? '' : ' is-err'); buzz(40); return; }
					ticketId = d.ticket_id; gtRemember(d, v); buzz([20, 40, 20]); stepForm(d.code || v, d.card || {}, !!d.resumed);
				}).catch(function () { go.disabled = false; msg.textContent = 'Connexion impossible, réessaie.'; msg.className = 'dzm-gt-msg is-err'; });
			}
			go.addEventListener('click', submit);
			$('form', p.body).addEventListener('submit', function (e) { e.preventDefault(); submit(); });
			getJSON(GT + '/current').then(function (d) {
				if (!d || !d.found || !d.cards || !d.cards.length) { return; }
				var c = d.cards[0], t = $('.dzm-gt-target', p.body); if (!t) { return; }
				t.classList.add('is-live');
				t.innerHTML = (c.image_url ? '<button type="button" class="dzm-gt-zoom" data-gt-zoom aria-label="Voir la carte en grand"><img class="dzm-gt-card" src="' + esc(c.image_url) + '" alt=""><span class="dzdt-zoom" aria-hidden="true">' + ICO.expand + '</span></button>' : '<span class="dzm-gt-crest" aria-hidden="true">' + ICO.ticket + '</span>') +
					'<div><small>' + esc(gtPhase(c).toUpperCase()) + '</small><b>' + esc(c.title || '') + '</b>' +
					(c.event_label ? '<p>' + esc(c.event_label) + '</p>' : '') +
					(c.value ? '<p>Valeur indicative : ' + esc(c.value) + '</p>' : '') +
					'<p>' + esc(gtWhen(c)) + ([c.eligible, c.machines].filter(Boolean).length ? ' · ' + esc([c.eligible, c.machines].filter(Boolean).join(' · ')) : '') + '</p>' +
					(c.total ? '<span class="dzm-gt-prog"><i style="width:' + Math.round((c.claimed / c.total) * 100) + '%"></i></span><p>' + esc(c.claimed) + ' / ' + esc(c.total) + ' Tickets d\'Or trouvés</p>' : '') + '</div>';
				var zb = $('[data-gt-zoom]', t); if (zb) { zb.addEventListener('click', function () { buzz(); gtZoom(c); }); }
			}).catch(function () {});
			getJSON(GT + '/hall-of-fame').then(function (list) {
				if (!list || !list.length) { return; }
				var h = $('.dzm-gt-hof', p.body); if (!h) { return; }
				$('.dzm-gt-hof-list', h).innerHTML = list.slice(0, 3).map(function (w) {
					return '<div class="dzm-gt-win">' + (w.image_url ? '<img src="' + esc(w.image_url) + '" alt="">' : '<span></span>') +
						'<span><b>' + esc(w.winner_name || '') + '</b><small>' + esc(w.title || '') + (w.event_label ? ' · ' + esc(w.event_label) : '') + '</small></span></div>';
				}).join('');
				h.hidden = false;
			}).catch(function () {});
		}
		function field(id, label, type, val, ph, extra, attrs) {
			return '<label class="dzm-field' + (extra || '') + '" for="' + id + '"><span>' + label + '</span><input id="' + id + '" type="' + type + '" value="' + esc(val || '') + '" placeholder="' + esc(ph || '') + '"' + (attrs || '') + '></label>';
		}
		function stepForm(codeVal, card, resumed) {
			gtCss();
			p.node.classList.add('dzm-gt-gold');
			var codeUp = String(codeVal || '').toUpperCase().replace(/\s+/g, '');
			p.body.innerHTML =
				'<div class="dzm-ok">' + ICO.check + '<span><b>' + esc(resumed ? 'Ton Ticket d\'Or t\'attend toujours' : (card.title ? 'Tu as débloqué : ' + card.title : 'Ticket ' + codeUp + ' validé')) + '</b><small>' + (resumed ? 'Le code ' + esc(codeUp) + ' est réservé pour toi' + (card.title ? ' (' + esc(card.title) + ')' : '') + ' : termine ta fiche pour recevoir ta carte en envoi suivi offert.' : (card.value ? 'Valeur indicative : ' + esc(card.value) + '. ' : '') + 'Complète ta fiche pour recevoir ta carte en envoi suivi offert.') + '</small></span></div>' +
				'<p class="dzm-muted dzm-sub">Infos reprises de ton compte, modifiables.</p>' +
				'<form class="dzm-form" novalidate><div class="dzm-row2">' + field('dzm-gt-fn', 'Prénom', 'text', u.firstName, '', '', ' autocomplete="given-name"') + field('dzm-gt-ln', 'Nom', 'text', u.lastName, '', '', ' autocomplete="family-name"') + '</div>' +
				field('dzm-gt-email', 'E-mail', 'email', u.email, 'ton@email.fr', '', ' autocomplete="email" inputmode="email"') + field('dzm-gt-phone', 'Téléphone', 'tel', u.phone, '06 00 00 00 00', '', ' autocomplete="tel" inputmode="tel"') +
				field('dzm-gt-address', 'Adresse (numéro et rue)', 'text', '', 'Ex : 12 rue des Dresseurs', '', ' autocomplete="street-address"') +
				'<div class="dzm-row3">' + field('dzm-gt-postal', 'Code postal', 'text', '', '34110', '', ' autocomplete="postal-code" inputmode="numeric" maxlength="5"') + field('dzm-gt-city', 'Ville', 'text', '', 'Frontignan', ' dzm-span2', ' autocomplete="address-level2"') + '</div>' +
				'<label class="dzm-check"><input type="checkbox" id="dzm-gt-rules"><span>J\'accepte le <a href="/reglement-ticket-dor/" data-open="rg_ticket">règlement du Ticket d\'Or</a>. Si je suis mineur, j\'ai l\'accord de mon représentant légal.</span></label>' +
				'<label class="dzm-check"><input type="checkbox" id="dzm-gt-hof"><span>J\'accepte d\'apparaître au Hall of Fame (prénom + initiale du nom, lot gagné). Facultatif.</span></label>' +
				'<p class="dzm-gt-legal">Tes données servent uniquement à vérifier ton ticket et à t\'envoyer ta carte (art. 10 du règlement) · <a href="/politique-de-confidentialite/" data-open="confid">Confidentialité</a></p>' +
				'<p class="dzm-gt-msg" role="status"></p><button type="submit" class="dzm-btn dzm-btn-lacquer"><span>Envoyer ma fiche</span></button></form>';
			var f = $('.dzm-form', p.body), msg = $('.dzm-gt-msg', f);
			gtDraftRestore(f, codeUp);
			f.addEventListener('input', function () { gtDraftSave(f, codeUp); });
			f.addEventListener('change', function () { gtDraftSave(f, codeUp); });
			function err(t, id) { msg.textContent = t; msg.className = 'dzm-gt-msg is-err'; buzz(40); if (id) { $('#' + id, f).focus(); } }
			f.addEventListener('submit', function (e) {
				e.preventDefault();
				var v = function (id) { return ($('#' + id, f).value || '').trim(); };
				var ids = ['dzm-gt-fn', 'dzm-gt-ln', 'dzm-gt-email', 'dzm-gt-phone', 'dzm-gt-address', 'dzm-gt-postal', 'dzm-gt-city'];
				var miss = ids.filter(function (id) { return !v(id); });
				if (miss.length) { return err('Remplis tous les champs pour recevoir ta carte.', miss[0]); }
				if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v('dzm-gt-email'))) { return err('Ton adresse e-mail ne semble pas valide.', 'dzm-gt-email'); }
				if (!/^\d{5}$/.test(v('dzm-gt-postal').replace(/\s+/g, ''))) { return err('Le code postal doit comporter 5 chiffres.', 'dzm-gt-postal'); }
				if (!$('#dzm-gt-rules', f).checked) { return err('Coche la case d\'acceptation du règlement pour envoyer ta fiche.', 'dzm-gt-rules'); }
				var btn = $('button[type=submit]', f); btn.disabled = true; msg.textContent = 'Envoi…'; msg.className = 'dzm-gt-msg';
				gtReq('POST', '/claim', { ticket_id: ticketId, code: codeUp, token: gtTokenFor(codeUp), accept_rules: true, hof_consent: $('#dzm-gt-hof', f).checked, first_name: v('dzm-gt-fn'), last_name: v('dzm-gt-ln'), email: v('dzm-gt-email'), phone: v('dzm-gt-phone'), address: v('dzm-gt-address'), postal_code: v('dzm-gt-postal'), city: v('dzm-gt-city') })
					.then(function (d) {
						btn.disabled = false;
						if (d && d.already_sent) { gtForget(codeUp, true); p.body.innerHTML = '<div class="dzm-done"><span>' + ICO.check + '</span><b>Fiche déjà envoyée</b><p>' + esc(d.message) + '</p><button type="button" class="dzm-btn dzm-btn-ghost" data-home>Retour à mon compte</button></div>'; return; }
						if (!d || !d.success) { if (d && d.locked) { gtForget(codeUp); } return err((d && d.message) || 'Une erreur est survenue, réessaie.'); }
						gtForget(codeUp, true);
						buzz([20, 40, 20]);
						p.body.innerHTML = '<div class="dzm-done"><span>' + ICO.check + '</span><b>Fiche envoyée !</b><p>Un e-mail de confirmation vient de t\'être envoyé. Notre équipe te contacte sous 48 h ouvrées pour vérifier ton ticket, puis ta carte part en envoi suivi offert.</p><p>Garde ton ticket physique jusqu\'à la réception : une photo pourra t\'être demandée.</p><button type="button" class="dzm-btn dzm-btn-ghost" data-home>Retour à mon compte</button></div>';
					}).catch(function () { btn.disabled = false; err('Connexion impossible, réessaie.'); });
			});
		}
		// Code déjà validé depuis la carte Ticket d'Or du tableau de bord (ordinateur) : on passe direct à la fiche.
		if (o.claim) { ticketId = o.claim.id; stepForm(o.claim.code, o.claim.card || {}, !!o.claim.resumed); } else {
			stepCode();
			gtResume(function (d) { if (!$('.dzm-gt-bar', p.body) || !p.node.classList.contains('in')) { return; } ticketId = d.ticket_id; stepForm(d.code, d.card || {}, true); });
		}
	};

	/* ------------------------------------------------------------------ */
	/*  Profil & menu                                                      */
	/* ------------------------------------------------------------------ */
	/* 14/12/2026 — Le concept, FAQ & aide et Contact & pro s'ouvrent comme les autres écrans du hub :
	   la page du site est affichée dans l'écran (version « intégrée » : sans en-tête, menu ni pied de page,
	   habillée par dz-app-native/dz-pages.css). Ses textes, formulaires et accordéons restent ceux du site. */
	// Mention « ni organisateur ni sponsor » : dans l'appli, on ne nomme que le store du téléphone (règle Apple 2.3.10)
	function notSponsor() {
		var ua = navigator.userAgent, who = 'Apple et Google';
		if (/TCGDropZoneApp/.test(ua)) { who = /iPhone|iPad|iPod/.test(ua) ? 'Apple' : (/Android/.test(ua) ? 'Google' : who); }
		return who.indexOf(' et ') > -1 ? who + ' n\'en sont ni organisateurs ni sponsors' : who + ' n\'en est ni organisateur ni sponsor';
	}
	var FRAMES = { concept: '/concept/', faq: '/faq/', contact: '/nous-contacter/',
		rg_ticket: '/reglement-ticket-dor/', rg_tombola: '/reglement-tombola/', cgv: '/cgv/', mentions: '/mentions-legales/', confid: '/politique-de-confidentialite/' };
	function framePanel(p, name) {
		var url = FRAMES[name] + '?dzembed=1';
		p.node.classList.add('dzm-framed');
		if (p.frame && p.frame.isConnected) { return; } // déjà chargée : on garde l'état (accordéons, formulaire)
		p.body.innerHTML = '<p class="dzm-muted dzm-frame-wait">Chargement…</p><iframe class="dzm-frame" title="' + esc(TITLES[name]) + '" src="' + esc(url) + '"></iframe>';
		var f = $('iframe', p.body);
		p.frame = f;
		f.addEventListener('load', function () {
			var w = f.contentWindow, d;
			try { d = w.document; } catch (e) { return; }
			var wait = $('.dzm-frame-wait', p.body); if (wait) { wait.remove(); }
			// La page prend toute sa hauteur dans l'écran : on fait défiler l'écran, pas la page intégrée
			// Hauteur = fin du contenu (ligne légale ajoutée en bas de page), pas la hauteur du body :
			// certains blocs Elementor font « 100vh », ce qui ferait grandir la page sans fin.
			var fit = function () {
				var end = d.querySelector('.dzn-plegal'), h;
				h = end ? end.getBoundingClientRect().bottom + (w.scrollY || 0) + 18 : d.body.getBoundingClientRect().height;
				h = Math.ceil(h);
				if (h > 40 && Math.abs(h - (parseFloat(f.style.height) || 0)) > 1) { f.style.height = h + 'px'; }
			};
			fit();
			try { new w.ResizeObserver(fit).observe(d.body); } catch (e) { /* pas de ResizeObserver : les événements ci-dessous suffisent */ }
			// Filet de sécurité (accordéons, onglets du formulaire, polices chargées après coup)
			var later = function () { setTimeout(fit, 60); setTimeout(fit, 450); setTimeout(fit, 1000); };
			['click', 'change', 'input', 'transitionend'].forEach(function (ev) { d.addEventListener(ev, later, true); });
			w.addEventListener('load', later);
			if (d.fonts && d.fonts.ready) { d.fonts.ready.then(fit); }
			f.classList.add('is-ready');
		});
	}
	RENDER.concept = function (p) { framePanel(p, 'concept'); };
	RENDER.faq = function (p) { framePanel(p, 'faq'); };
	RENDER.contact = function (p) { framePanel(p, 'contact'); };
	['rg_ticket', 'rg_tombola', 'cgv', 'mentions', 'confid'].forEach(function (n) { RENDER[n] = function (p) { framePanel(p, n); }; });
	// 14/12/2026 — Règlements & infos légales : consultables à tout moment dans l'appli (règles Apple 5.3 / Google Play)
	RENDER.legal = function (p) {
		function row(name, label) { return '<a href="' + FRAMES[name] + '" data-open="' + name + '"><span>' + label + '</span>' + ICO.chev + '</a>'; }
		p.body.innerHTML =
			'<p class="dzm-muted dzm-legal-intro">Les règlements de nos opérations et nos conditions. Les jeux TCG DropZone sont organisés par CNE Distrib : ' + notSponsor() + '.</p>' +
			'<nav class="dzm-list">' + row('rg_ticket', "Règlement du Ticket d'Or") + row('rg_tombola', 'Règlement de la Tombola') + '</nav>' +
			'<nav class="dzm-list">' + row('cgv', 'Conditions générales de vente') + row('confid', 'Politique de confidentialité') + row('mentions', 'Mentions légales') + '</nav>';
	};
	// Liens des pages intégrées vers un écran du hub (« Accéder au radar » → Bornes, etc.)
	window.dzmOpen = function (name) {
		if (!name) { closeAll(); return; }
		if (name === 'shop' && isGuest()) { location.href = C.register; return; }
		openPanel(name);
	};

	RENDER.profile = function (p) {
		var u = user() || {};
		var badge = $('.dz-user-badges');
		var rank = badge ? badge.textContent.replace(/ID CLIENT\s*:\s*#?\d+/i, '').replace(/\s+/g, ' ').trim() : '';
		function row(attrs, label) { return '<a ' + attrs + '><span>' + label + '</span>' + ICO.chev + '</a>'; }
		p.body.innerHTML =
			'<div class="dzm-me">' + (u.avatarUrl ? '<img src="' + esc(u.avatarUrl) + '" alt="">' : '<span class="dzm-me-ph"></span>') +
				'<span><b>' + esc(isGuest() ? 'Invité' : u.pseudo) + '</b><small>' + (isGuest() ? 'Crée ton compte pour obtenir ton pass' : 'ID client #' + esc(u.userId) + (rank ? ' · ' + esc(rank) : '')) + '</small></span></div>' +
			(isGuest() ? '<a class="dzm-btn dzm-btn-main" href="' + esc(C.register) + '">Créer mon compte</a><a class="dzm-btn dzm-btn-ghost" href="' + esc(C.login) + '">J\'ai déjà un compte</a>' :
			'<nav class="dzm-list">' + row('href="#" data-settings="tab-profil"', 'Modifier mon profil') + row('href="#" data-open="themes"', 'Mes thèmes') + row('href="#" data-open="settings"', 'Réglages de l\'appli') + '</nav>') +
			'<nav class="dzm-list">' + row('href="#" data-open="bornes"', 'Où trouver une borne ?') + row('href="#" data-open="ticket"', "Ticket d'Or") + row('href="#" data-open="actus"', 'Actus TCG') +
				row('href="/concept/" data-open="concept"', 'Le concept') + row('href="/faq/" data-open="faq"', 'FAQ & aide') + row('href="/nous-contacter/" data-open="contact"', 'Contact & pro') + row('href="#" data-open="legal"', 'Règlements & infos légales') + '</nav>' +
			(S.standalone ? '' : '<button type="button" class="dzm-btn dzm-btn-ghost" data-dz-install>Installer l\'appli DropZone</button>') +
			(+C.isAdmin ? '<a class="dzm-btn dzm-btn-ghost" href="' + esc(location.pathname + (+C.clientView ? '?vue=admin' : '?vue=client')) + '">' + (+C.clientView ? 'Revenir à la vue administrateur' : 'Voir l\'appli comme un client') + '</a>' : '') +
			(C.logout ? '<a class="dzm-logout" href="' + esc(C.logout) + '">Se déconnecter</a>' : '') +
			'<p class="dzm-legal"><a href="/mentions-legales/" data-open="mentions">Mentions légales</a> · <a href="/politique-de-confidentialite/" data-open="confid">Confidentialité</a> · <a href="/cgv/" data-open="cgv">CGV</a></p>';
	};


	/* ------------------------------------------------------------------ */
	/*  1.5 — Modifier mon profil : écran natif de l'appli                 */
	/*  (remplace l'ancienne fenêtre « configuration du terminal » qui     */
	/*  passait sous la barre du bas). Même action AJAX qu'avant :         */
	/*  dz_update_profile (plugin dz-profile-fix).                         */
	/* ------------------------------------------------------------------ */
	var TCGS = [['pokemon', 'Pokémon'], ['one_piece', 'One Piece'], ['lorcana', 'Lorcana'], ['yu_gi_oh', 'Yu-Gi-Oh!'], ['magic', 'Magic: The Gathering'], ['autre', 'Autre']];
	var CAM = I('<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>');
	var EYE = I('<path d="M1 12s4-7 11-7 11 7 11 7-4 7-11 7S1 12 1 12z"/><circle cx="12" cy="12" r="3"/>');
	function dmy(ms) { var d = new Date(+ms); return ('0' + d.getDate()).slice(-2) + '/' + ('0' + (d.getMonth() + 1)).slice(-2) + '/' + d.getFullYear(); }
	function locked(ms) { return +ms > Date.now(); }
	function noQuery(u) { return String(u || '').split('?')[0]; }

	RENDER.edit = function (p) {
		var u = user() || {};
		p.title = 'Mes infos';
		var init = {
			pseudo: u.pseudo && u.pseudo !== 'INVITÉ' ? String(u.pseudo) : '',
			first: u.firstName || '', last: u.lastName || '', phone: u.phone || '', chr: u.favChar || '', tcg: u.favTcg || '',
			mail: u.newsEmail === 'yes', sms: u.newsSms === 'yes'
		};
		function input(id, label, val, attrs, lockMs, hint) {
			var isLocked = locked(lockMs);
			return '<label class="dzm-ed-field' + (isLocked ? ' is-locked' : '') + '" for="' + id + '"><span class="dzm-ed-lab">' + label +
				(isLocked ? '<em>' + ICO.lock + ' Dispo le ' + dmy(lockMs) + '</em>' : '') + '</span>' +
				'<input id="' + id + '" value="' + esc(val) + '" ' + attrs + (isLocked ? ' disabled' : '') + '>' +
				(hint ? '<small>' + hint + '</small>' : '') + '</label>';
		}
		function toggle(id, label, sub, on) {
			return '<label class="dzm-ed-switch" for="' + id + '"><span><b>' + label + '</b><small>' + sub + '</small></span>' +
				'<input type="checkbox" id="' + id + '"' + (on ? ' checked' : '') + '><i aria-hidden="true"></i></label>';
		}
		function pass(id, label, ph) {
			return '<label class="dzm-ed-field" for="' + id + '"><span class="dzm-ed-lab">' + label + '</span><span class="dzm-ed-pw">' +
				'<input id="' + id + '" type="password" autocomplete="new-password" placeholder="' + ph + '">' +
				'<button type="button" class="dzm-ed-eye" data-eye="' + id + '" aria-label="Afficher le mot de passe">' + EYE + '</button></span></label>';
		}
		var anyLock = locked(u.lockPseudo) || locked(u.lockFname) || locked(u.lockLname);
		p.body.innerHTML =
			'<form class="dzm-ed" novalidate autocomplete="on">' +
				'<div class="dzm-ed-head">' +
					'<button type="button" class="dzm-ed-ava" data-ed-pick aria-label="Changer ma photo de profil">' +
						(u.avatarUrl ? '<img src="' + esc(u.avatarUrl) + '" alt="">' : '<span class="dzm-ed-ava-ph">' + ICO.user + '</span>') +
						'<span class="dzm-ed-cam">' + CAM + '</span></button>' +
					'<div class="dzm-ed-head-txt"><b>' + esc(init.pseudo || 'Mon profil') + '</b><small>ID client #' + esc(u.userId || '') + '</small>' +
						'<button type="button" class="dzm-ed-link" data-ed-pick>Changer ma photo</button></div>' +
					'<input type="file" accept="image/png,image/jpeg,image/webp" hidden data-ed-file>' +
				'</div>' +

				'<p class="dzm-ed-h">Identité</p>' +
				'<div class="dzm-ed-card">' +
					input('dzm-ed-pseudo', 'Pseudo', init.pseudo, 'type="text" maxlength="12" autocomplete="nickname" autocapitalize="characters" spellcheck="false" placeholder="Ton pseudo"', u.lockPseudo, '12 caractères max · visible par les autres joueurs') +
					'<div class="dzm-ed-row">' +
						input('dzm-ed-first', 'Prénom', init.first, 'type="text" autocomplete="given-name" placeholder="Prénom"', u.lockFname) +
						input('dzm-ed-last', 'Nom', init.last, 'type="text" autocomplete="family-name" placeholder="Nom"', u.lockLname) +
					'</div>' +
					'<p class="dzm-ed-note">' + ICO.clock + '<span>' + (anyLock ? 'Pseudo, prénom et nom se modifient 1 fois par mois : les champs grisés seront à nouveau modifiables à la date indiquée.' : 'Pseudo, prénom et nom : 1 modification par mois.') + '</span></p>' +
				'</div>' +

				'<p class="dzm-ed-h">Contact</p>' +
				'<div class="dzm-ed-card">' +
					input('dzm-ed-phone', 'Téléphone', init.phone, 'type="tel" inputmode="tel" autocomplete="tel" placeholder="06 12 34 56 78"', 0, 'Pour recevoir tes alertes de Drops par SMS : vérifie bien ton numéro.') +
				'</div>' +

				'<p class="dzm-ed-h">Mes goûts</p>' +
				'<div class="dzm-ed-card">' +
					'<label class="dzm-ed-field" for="dzm-ed-tcg"><span class="dzm-ed-lab">TCG préféré</span><span class="dzm-ed-select"><select id="dzm-ed-tcg">' +
						'<option value=""' + (init.tcg ? '' : ' selected') + ' disabled>Choisir une licence…</option>' +
						TCGS.map(function (t) { return '<option value="' + t[0] + '"' + (t[0] === init.tcg ? ' selected' : '') + '>' + t[1] + '</option>'; }).join('') +
					'</select></span></label>' +
					input('dzm-ed-char', 'Personnage préféré', init.chr, 'type="text" autocomplete="off" placeholder="Ex : Dracaufeu"', 0) +
				'</div>' +

				'<p class="dzm-ed-h">Notifications</p>' +
				'<div class="dzm-ed-card dzm-ed-card-tight">' +
					toggle('dzm-ed-mail', 'Actus & jeux concours', 'Par e-mail', init.mail) +
					toggle('dzm-ed-sms', 'Recharges & Drops immédiats', 'Par SMS', init.sms) +
				'</div>' +

				'<p class="dzm-ed-h">Sécurité</p>' +
				'<details class="dzm-ed-card dzm-ed-sec"><summary><span>' + ICO.lock + 'Changer mon mot de passe</span>' + ICO.chev + '</summary>' +
					'<div class="dzm-ed-sec-in">' +
						pass('dzm-ed-pass', 'Nouveau mot de passe', '8 caractères minimum') +
						'<ul class="dzm-ed-rules" aria-live="polite"><li data-r="len">8 caractères</li><li data-r="up">1 majuscule</li><li data-r="num">1 chiffre</li></ul>' +
						pass('dzm-ed-pass2', 'Confirmer le mot de passe', 'Retape le mot de passe') +
						'<small class="dzm-ed-match" aria-live="polite"></small>' +
					'</div></details>' +

				'<div class="dzm-ed-bar"><p class="dzm-ed-msg" role="alert" hidden></p>' +
					'<button type="submit" class="dzm-btn dzm-btn-main dzm-ed-save" disabled>Aucune modification</button></div>' +
			'</form>';

		var f = $('form', p.body), file = $('[data-ed-file]', f), save = $('.dzm-ed-save', f), msg = $('.dzm-ed-msg', f);
		var picked = null, busy = false;
		function v(id) { var n = $('#' + id, f); return n ? String(n.value).trim() : ''; }
		function ck(id) { var n = $('#' + id, f); return !!(n && n.checked); }
		function dis(id) { var n = $('#' + id, f); return !n || n.disabled; }
		function changes() {
			var c = {};
			if (!dis('dzm-ed-pseudo') && v('dzm-ed-pseudo') !== init.pseudo) { c.pseudo = v('dzm-ed-pseudo'); }
			if (!dis('dzm-ed-first') && v('dzm-ed-first') !== init.first) { c.first_name = v('dzm-ed-first'); }
			if (!dis('dzm-ed-last') && v('dzm-ed-last') !== init.last) { c.last_name = v('dzm-ed-last'); }
			if (v('dzm-ed-phone') !== init.phone) { c.phone = v('dzm-ed-phone'); }
			if (v('dzm-ed-char') !== init.chr) { c['char'] = v('dzm-ed-char'); }
			if (v('dzm-ed-tcg') && v('dzm-ed-tcg') !== init.tcg) { c.tcg = v('dzm-ed-tcg'); }
			if (ck('dzm-ed-mail') !== init.mail) { c.news_email = ck('dzm-ed-mail') ? 'yes' : 'no'; }
			if (ck('dzm-ed-sms') !== init.sms) { c.news_sms = ck('dzm-ed-sms') ? 'yes' : 'no'; }
			var pw = $('#dzm-ed-pass', f).value;
			if (pw) { c.new_password = pw; }
			return c;
		}
		function rules() {
			var pw = $('#dzm-ed-pass', f).value, pw2 = $('#dzm-ed-pass2', f).value;
			var r = { len: pw.length >= 8, up: /[A-Z]/.test(pw), num: /[0-9]/.test(pw) };
			$$('.dzm-ed-rules li', f).forEach(function (li) { li.classList.toggle('is-ok', !!r[li.getAttribute('data-r')]); });
			var m = $('.dzm-ed-match', f);
			if (!pw2) { m.textContent = ''; m.className = 'dzm-ed-match'; }
			else if (pw === pw2) { m.textContent = 'Les deux mots de passe sont identiques'; m.className = 'dzm-ed-match is-ok'; }
			else { m.textContent = 'Les deux mots de passe ne correspondent pas'; m.className = 'dzm-ed-match is-err'; }
			return { ok: !pw || (r.len && r.up && r.num && pw === pw2), empty: !pw };
		}
		function refresh() {
			if (busy) { return; }
			var n = Object.keys(changes()).length + (picked ? 1 : 0);
			save.disabled = n === 0;
			save.textContent = n === 0 ? 'Aucune modification' : 'Enregistrer' + (n > 1 ? ' (' + n + ' changements)' : '');
		}
		function say(t, ok) { msg.hidden = !t; msg.textContent = t || ''; msg.classList.toggle('is-ok', !!ok); }
		f.addEventListener('input', function () { say(''); rules(); refresh(); });
		f.addEventListener('change', function () { refresh(); });
		f.addEventListener('click', function (e) {
			if (e.target.closest('[data-ed-pick]')) { e.preventDefault(); file.click(); return; }
			var eye = e.target.closest('[data-eye]');
			if (eye) { var inp = $('#' + eye.getAttribute('data-eye'), f); inp.type = inp.type === 'password' ? 'text' : 'password'; eye.classList.toggle('is-on', inp.type === 'text'); }
		});
		file.addEventListener('change', function () {
			var fl = file.files && file.files[0];
			if (!fl) { return; }
			if (!/^image\/(png|jpe?g|webp)$/i.test(fl.type)) { say('Choisis une image JPG, PNG ou WebP.'); return; }
			if (fl.size > 8 * 1024 * 1024) { say('Image trop lourde (8 Mo maximum).'); return; }
			picked = fl;
			var rd = new FileReader();
			rd.onload = function (ev) {
				var ava = $('.dzm-ed-ava', f), img = $('img', ava);
				if (!img) { var ph = $('.dzm-ed-ava-ph', ava); if (ph) { ph.remove(); } img = el('img'); img.alt = ''; ava.insertBefore(img, ava.firstChild); }
				img.src = ev.target.result;
			};
			rd.readAsDataURL(fl);
			refresh();
		});
		f.addEventListener('submit', function (e) {
			e.preventDefault();
			if (busy || save.disabled) { return; }
			var c = changes();
			if ('pseudo' in c && !c.pseudo) { say('Le pseudo ne peut pas être vide.'); $('#dzm-ed-pseudo', f).focus(); return; }
			if ('pseudo' in c && c.pseudo.length > 12) { say('Le pseudo ne doit pas dépasser 12 caractères.'); return; }
			var r = rules();
			if (!r.ok) { say('Mot de passe : 8 caractères, 1 majuscule, 1 chiffre, et les deux champs identiques.'); var sec = $('.dzm-ed-sec', f); if (sec) { sec.open = true; } return; }
			var fd = new FormData();
			fd.append('action', 'dz_update_profile');
			Object.keys(c).forEach(function (k) { fd.append(k, c[k]); });
			if (picked) { fd.append('avatar_file', picked); }
			busy = true; save.disabled = true; save.textContent = 'Enregistrement…'; say('');
			fetch(u.ajaxUrl || '/wp-admin/admin-ajax.php', { method: 'POST', body: fd, credentials: 'same-origin' })
				.then(function (res) { return res.json(); })
				.then(function (res) {
					busy = false;
					if (!res || !res.success) { say((res && res.data && res.data.message) || 'La mise à jour a échoué, réessaie.'); refresh(); return; }
					var now = Date.now(), month = 30 * 24 * 3600 * 1000, U = user() || {};
					if ('pseudo' in c) { U.pseudo = c.pseudo.toUpperCase(); U.lockPseudo = now + month; }
					if ('first_name' in c) { U.firstName = c.first_name; U.lockFname = now + month; }
					if ('last_name' in c) { U.lastName = c.last_name; U.lockLname = now + month; }
					if ('phone' in c) { U.phone = c.phone; }
					if ('char' in c) { U.favChar = c['char']; }
					if ('tcg' in c) { U.favTcg = c.tcg; }
					if ('news_email' in c) { U.newsEmail = c.news_email; }
					if ('news_sms' in c) { U.newsSms = c.news_sms; }
					if (picked && res.data && res.data.avatar_url) {
						var old = noQuery(U.avatarUrl), fresh = noQuery(res.data.avatar_url) + '?v=' + now;
						$$('img').forEach(function (im) { if (old && noQuery(im.getAttribute('src')) === old) { im.src = fresh; } });
						var ta = $('.dzm-avatar');
						if (ta && !$('img', ta)) { ta.innerHTML = '<img src="' + esc(fresh) + '" alt="">'; }
						U.avatarUrl = fresh;
					}
					if ('pseudo' in c) { $$('.dzm-hero-name, #dz-pseudo-display, .dzm-me b').forEach(function (n) { n.textContent = U.pseudo; }); }
					buzz([12, 30, 12]);
					toast('Profil mis à jour ✓');
					closePanel();
					if (panels.profile && stack.indexOf('profile') > -1) { RENDER.profile(panels.profile); }
				})
				.catch(function () { busy = false; say('Connexion impossible, vérifie ton réseau et réessaie.'); refresh(); });
		});
		rules();
		refresh();
	};


	/* ------------------------------------------------------------------ */
	/*  1.5.1 — Mes thèmes : uniquement les thèmes (les boosters restent   */
	/*  dans la Boutique DC).                                              */
	/* ------------------------------------------------------------------ */
	RENDER.themes = function (p) {
		p.title = 'Mes thèmes';
		if (isGuest()) { p.body.innerHTML = '<div class="dzm-guest"><b>Thèmes réservés aux membres</b><a class="dzm-btn dzm-btn-main" href="' + esc(C.register) + '">Créer mon compte</a></div>'; return; }
		function draw() {
			var u = user() || {}, cur = currentTheme(), dc = +u.dropCoins || 0;
			var curT = THEMES.filter(function (t) { return t[0] === cur; })[0] || THEMES[0];
			var mine = THEMES.filter(owned).length;
			p.body.innerHTML =
				'<section class="dzm-thm-head" style="--a:' + curT[2] + ';--b:' + curT[3] + '"><span class="dzm-thm-dot" aria-hidden="true"></span>' +
					'<span><small>THÈME ACTIF</small><b>' + esc(curT[1]) + '</b><em>' + mine + ' / ' + THEMES.length + ' débloqués · <i class="dzm-coin-ico">DC</i> ' + num(dc) + '</em></span></section>' +
				'<p class="dzm-muted dzm-sub">Touche un visuel pour essayer le thème 5 secondes.</p><div class="dzm-shop">' + THEMES.map(function (t) {
					var own = owned(t), active = cur === t[0];
					var btn = active ? '<button type="button" class="dzm-shop-btn is-active" disabled>Actif</button>'
						: own ? '<button type="button" class="dzm-shop-btn" data-use="' + t[0] + '">Utiliser</button>'
						: dc >= t[4] ? '<button type="button" class="dzm-shop-btn is-buy" data-buy="' + t[0] + '">Acquérir · ' + t[4] + ' DC</button>'
						: '<button type="button" class="dzm-shop-btn is-short" disabled>Il manque ' + num(t[4] - dc) + ' DC</button>';
					return '<div class="dzm-shop-item' + (active ? ' is-active' : '') + '" style="--a:' + t[2] + ';--b:' + t[3] + '">' +
						'<button type="button" class="dzm-shop-vis dzm-sw-orb ' + t[0] + '" data-try="' + t[0] + '" aria-label="Essayer le thème ' + esc(t[1]) + '"><i></i><i></i>' + (own ? '' : '<span class="dzm-shop-lock">' + ICO.lock + '</span>') + '</button>' +
						'<b>' + esc(t[1]) + '</b><small>' + (own ? (t[4] ? 'Débloqué' : 'Gratuit') : t[4] + ' DC') + '</small>' + btn + '</div>';
				}).join('') + '</div>';
		}
		if (!p.built) {
			p.built = true;
			p.body.addEventListener('click', function (e) {
				var b;
				if ((b = e.target.closest('[data-use]'))) { buzz(14); useTheme(b.getAttribute('data-use')); toast('Thème appliqué'); draw(); return; }
				if ((b = e.target.closest('[data-buy]'))) {
					var orig = $('.dz-shop-item[data-item="' + b.getAttribute('data-buy') + '"] .dz-buy-btn');
					if (orig) { buzz(18); b.disabled = true; b.textContent = 'Achat…'; orig.click(); setTimeout(draw, 4000); }
					return;
				}
				if ((b = e.target.closest('[data-try]'))) {
					var v = b.getAttribute('data-try'), pv = $('.dz-preview-btn[data-theme="' + v + '"]');
					buzz();
					if (pv) { pv.click(); toast('Essai du thème pendant 5 secondes'); }
					else { useTheme(v); toast('Thème appliqué'); draw(); }
				}
			});
			$$('.dz-shop-item .dz-buy-btn').forEach(function (bb) {
				new MutationObserver(function () { if (stack[stack.length - 1] === 'themes') { draw(); } }).observe(bb, { attributes: true, attributeFilter: ['class'] });
			});
		}
		p.draw = draw;
		draw();
	};

	/* ------------------------------------------------------------------ */
	/*  1.5.1 — Réglages de l'appli : réglages propres à l'appareil        */
	/*  (aucun doublon avec « Modifier mon profil » ni « Mes thèmes »).    */
	/* ------------------------------------------------------------------ */
	function pref(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
	function setPref(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
	RENDER.settings = function (p) {
		p.title = 'Réglages';
		function sw(id, label, sub, on) {
			return '<label class="dzm-ed-switch" for="' + id + '"><span><b>' + label + '</b><small>' + sub + '</small></span>' +
				'<input type="checkbox" id="' + id + '"' + (on ? ' checked' : '') + '><i aria-hidden="true"></i></label>';
		}
		function line(attrs, label, sub) { return '<a ' + attrs + ' class="dzm-set-row"><span><b>' + label + '</b>' + (sub ? '<small>' + sub + '</small>' : '') + '</span>' + ICO.chev + '</a>'; }
		function draw() {
			var ps = null; try { ps = JSON.parse(pref('dz_pass') || 'null'); } catch (e) {}
			p.body.innerHTML =
				'<p class="dzm-ed-h">Expérience</p>' +
				'<div class="dzm-ed-card dzm-ed-card-tight">' +
					sw('dzm-set-haptics', 'Vibrations', 'Petit retour tactile quand tu touches un bouton', pref('dzm_haptics') !== '0') +
					sw('dzm-set-calm', 'Animations réduites', 'Coupe les effets d\'arrière-plan : plus fluide et moins de batterie', pref('dzm_calm') === '1') +
				'</div>' +
				'<p class="dzm-ed-h">Appli</p>' +
				'<nav class="dzm-list">' +
					(S.standalone ? '<span class="dzm-set-row is-static"><span><b>Appli installée</b><small>Tu utilises déjà l\'appli DropZone</small></span>' + ICO.check + '</span>'
						: line('href="#" data-dz-install', 'Installer l\'appli DropZone', 'Ton pass en 1 tap depuis l\'écran d\'accueil')) +
					line('href="#" data-set-pass', 'Mettre à jour mon pass hors connexion', ps && ps.ts ? 'Enregistré sur cet appareil le ' + dmy(ps.ts) : 'Pas encore enregistré sur cet appareil') +
					line('href="#" data-set-cache', 'Vider le cache de l\'appli', 'Si l\'affichage semble bloqué ou pas à jour') +
				'</nav>' +
				'<p class="dzm-legal">TCG DropZone · appli v' + esc(C.version || '') + '</p>';
		}
		if (!p.built) {
			p.built = true;
			p.body.addEventListener('change', function (e) {
				var t = e.target;
				if (t.id === 'dzm-set-haptics') {
					setPref('dzm_haptics', t.checked ? '1' : '0');
					try { if (t.checked) { delete navigator.vibrate; buzz(14); } else { navigator.vibrate = function () { return true; }; } } catch (er) {}
					toast(t.checked ? 'Vibrations activées' : 'Vibrations coupées');
				}
				if (t.id === 'dzm-set-calm') {
					setPref('dzm_calm', t.checked ? '1' : '0');
					document.documentElement.classList.toggle('dzm-calm', t.checked);
					toast(t.checked ? 'Animations réduites' : 'Animations activées');
				}
			});
			p.body.addEventListener('click', function (e) {
				if (e.target.closest('[data-set-pass]')) {
					e.preventDefault();
					var svg = qrSvg();
					if (svg) { savePass(svg); buzz(14); toast('Pass enregistré sur cet appareil ✓'); draw(); } else { toast('Pass indisponible pour le moment'); }
					return;
				}
				if (e.target.closest('[data-set-cache]')) {
					e.preventDefault();
					toast('Cache vidé, rechargement…');
					var jobs = [];
					try { if (window.caches) { jobs.push(caches.keys().then(function (ks) { return Promise.all(ks.filter(function (k) { return k.indexOf('dz-') === 0; }).map(function (k) { return caches.delete(k); })); })); } } catch (er) {}
					try { if (navigator.serviceWorker) { jobs.push(navigator.serviceWorker.getRegistrations().then(function (rs) { return Promise.all(rs.map(function (r) { return r.update(); })); })); } } catch (er) {}
					Promise.all(jobs).catch(function () {}).then(function () { setTimeout(function () { location.reload(); }, 600); });
				}
			});
		}
		draw();
	};

	/* ------------------------------------------------------------------ */
	/*  Construction de l'écran d'accueil                                  */
	/* ------------------------------------------------------------------ */
	function countUp(node, to) {
		var t0 = null, dur = 900;
		function step(t) { if (!t0) { t0 = t; } var k = Math.min(1, (t - t0) / dur); node.textContent = Math.round(to * (1 - Math.pow(1 - k, 3))).toLocaleString('fr-FR'); if (k < 1) { requestAnimationFrame(step); } }
		requestAnimationFrame(step);
	}

	function build() {
		var wrap = $('#dz-dashboard-wrapper'), cont = $('.dz-dash-container', wrap);
		if (!wrap || !cont || built) { return; }
		built = true;
		document.documentElement.classList.add('dzm');
		if (MQ.matches) { stopVideos(); }

		var u = user(), guest = isGuest();
		var h = new Date().getHours();
		var hello = h < 5 ? 'Bonne nuit' : h < 18 ? 'Salut' : 'Bonsoir';

		var fx = el('div', 'dzm-fx', '<i></i><i></i><i></i><i></i><i></i><b></b>'); fx.setAttribute('aria-hidden', 'true');
		wrap.insertBefore(fx, wrap.firstChild);

		// --- Barre du haut (fixe) ---
		top = el('header', 'dzm-top', '' +
			'<button type="button" class="dzm-top-back" aria-label="Retour">' + ICO.back + '</button>' +
			'<a class="dzm-top-logo" href="/" aria-label="Accueil du site"><img src="' + esc(C.icon) + '" alt="" width="34" height="34"></a>' +
			'<div class="dzm-top-txt"><span>TCG DROPZONE</span><strong class="dzm-top-title">Mon compte</strong></div>' +
			(guest ? '' : '<button type="button" class="dzm-coins" data-open="shop" aria-label="Mes Drop Coins, ouvrir la boutique"><span class="dzm-coin-ico">DC</span><b data-dzm-coins>0</b></button>') +
			'<button type="button" class="dzm-avatar" data-open="profile" aria-label="Mon profil">' + (u && u.avatarUrl ? '<img src="' + esc(u.avatarUrl) + '" alt="">' : ICO.home) + '</button>');
		document.body.appendChild(top);

		var app = el('div', 'dzm-app');
		cont.insertBefore(app, cont.firstChild);

		// --- 1. Profil + rang + barre d'XP d'origine ---
		var hero = el('section', 'dzm-hero');
		var avatar = $('.dz-user-profile .tcg-avatar, .dz-user-profile .dz-avatar-frame', wrap);
		var badges = $('.dz-user-badges', wrap);
		if (avatar) { hero.appendChild(avatar); }
		var info = el('div', 'dzm-hero-info');
		info.appendChild(el('span', 'dzm-hero-hello', guest ? 'Bienvenue' : hello + ','));
		info.appendChild(el('h1', 'dzm-hero-name', esc(guest ? 'Dans la zone' : u.pseudo)));
		if (badges) { info.appendChild(badges); }
		hero.appendChild(info);
		app.appendChild(hero);
		var xp = $('.dz-gamification-xp-container', wrap);
		if (xp && !guest) { xp.classList.add('dzm-xp'); app.appendChild(xp); }

		// --- 2. Pass borne (action n°1 devant la borne) ---
		var svg = qrSvg();
		if (svg && !guest) {
			savePass(svg);
			var pass = el('button', 'dzm-passcard', '<span class="dzm-passcard-qr">' + svg + '</span>' +
				'<span class="dzm-passcard-txt"><small><i></i>PASS BORNE ACTIF</small><b>Afficher mon pass</b><span>À scanner sur la borne avant l\'achat · ID #' + esc(u.userId) + '</span></span>' + ICO.chev);
			pass.type = 'button'; pass.id = 'pass'; pass.setAttribute('data-pass', '');
			app.appendChild(pass);
			if (!S.standalone) {
				var ins = el('button', 'dzm-install', '<span><strong>Installe l\'appli</strong><small>Ton pass en 1 tap, même sans réseau</small></span>' + ICO.chev);
				ins.type = 'button'; ins.setAttribute('data-dz-install', '');
				app.appendChild(ins);
			}
		} else if (guest) {
			app.appendChild(el('section', 'dzm-guest', '<b>Ton pass borne t\'attend</b><p>Crée ton compte gratuit pour obtenir ton pass QR, gagner des Drop Coins et ouvrir des boosters.</p>' +
				'<a class="dzm-btn dzm-btn-main" href="' + esc(C.register) + '">Créer mon compte</a><a class="dzm-btn dzm-btn-ghost" href="' + esc(C.login) + '">J\'ai déjà un compte</a>'));
		}

		// --- 3. Portefeuille + bouton d'ouverture (animation v2 d'origine) ---
		if (!guest) {
			app.appendChild(el('section', 'dzm-wallet2', '' +
				'<button type="button" class="dzm-tile dzm-tile-dc" data-open="shop"><small>DROP COINS</small><b data-dzm-coins2>0</b><span data-dzm-wmsg>dans ton portefeuille</span><i class="dzm-tile-bar" data-dzm-wbarw hidden><i data-dzm-wbar></i></i></button>' +
				'<button type="button" class="dzm-tile" data-booster><small>BOOSTERS</small><b data-dzm-boosters>0</b><span>à ouvrir</span></button>'));
			var openBtn = el('button', 'dzm-open', '<img src="' + esc(IMG + 'booster-tilt.png') + '" alt="" width="44" height="48"><span>OUVRIR MES BOOSTERS</span>');
			openBtn.type = 'button'; openBtn.setAttribute('data-booster', '');
			app.appendChild(openBtn);
		}

		// --- 4. Raccourcis ---
		var lab = $('#dz-lab-btn'), labTag = $('#dz-lab-status');
		app.appendChild(el('h2', 'dzm-h', 'Raccourcis'));
		app.appendChild(el('div', 'dzm-rail2', '' +
			'<button type="button" class="dzm-sc" data-open="bornes" style="--c:#36d67a">' + ICO.pin + '<b>Borne proche</b><span data-dzm-near>Trouver une borne</span></button>' +
			'<button type="button" class="dzm-sc" data-open="ticket" style="--c:#ffc233">' + ICO.ticket + '<b>Ticket d\'Or</b><span data-dzm-gt>Valider un code</span></button>' +
			'<a class="dzm-sc" href="/tombola/" style="--c:#c79bff">' + ICO.clock + '<b>Tombola</b><span>Tirages en cours</span></a>' +
			(lab ? '<a class="dzm-sc" href="' + esc(lab.getAttribute('href')) + '" style="--c:#8db8ff">' + ICO.bulb + '<b>Labo d\'idées</b><span class="dzm-gold">' + esc(labTag ? labTag.textContent.replace(/DROPCOINS?/i, 'DC').replace(/DISPONIBLES?/i, '').trim() : 'Proposer une idée') + '</span></a>' : '')));
		loadBornes().then(function (l) { var n = $('[data-dzm-near]', app); if (n && l[0]) { n.textContent = (l[0].num ? l[0].num + ' · ' : '') + l[0].name.replace(/^Intermarché\s+/i, ''); } }).catch(function () {});
		getJSON(GT + '/current').then(function (r) { var s = $('[data-dzm-gt]', app), c = r && r.found && r.cards && r.cards[0]; if (s && c && c.phase !== 'ended' && s.textContent !== 'Fiche à terminer') { s.textContent = gtShort(c); } }).catch(function () {});
		gtAutoResume($('[data-dzm-gt]', app));

		// --- 5. Actus (jeu favori en priorité) ---
		var fav = u && u.favTcg;
		var newsSec = el('section', 'dzm-newsbox', '<div class="dzm-h-row"><h2 class="dzm-h">Actus TCG</h2><button type="button" data-open="actus" data-root>Tout voir</button></div><div class="dzm-news-rows"><p class="dzm-muted">Chargement…</p></div>');
		app.appendChild(newsSec);
		loadPosts().then(function (list) {
			var mine = fav ? list.filter(function (n) { return n.game === fav; }) : [];
			var pick = (mine.length ? mine : list).slice(0, 3);
			if (mine.length) { $('.dzm-h', newsSec).textContent = 'Actus ' + mine[0].gameName + ' pour toi'; }
			$('.dzm-news-rows', newsSec).innerHTML = pick.length ? pick.map(newsRow).join('') : '<p class="dzm-muted">Pas encore d\'article.</p>';
		}).catch(function () { newsSec.remove(); });

		// --- 6. Journal d'origine ---
		var log = $('.dz-log-card', wrap);
		if (log) { app.appendChild(el('h2', 'dzm-h', 'Activité récente')); app.appendChild(log); }

		// --- Barre d'onglets ---
		var boosters = u ? (parseInt(u.boostersAvailable, 10) || 0) : 0;
		tabs = el('nav', 'dzm-tabs', '' +
			'<button type="button" class="is-on" data-tab="home">' + ICO.home + '<span>Accueil</span></button>' +
			'<button type="button" data-tab="boosters" data-booster><img src="' + esc(IMG + 'booster-up.png') + '" alt="" width="17" height="24"><span>Boosters</span><em data-dzm-badge' + (boosters > 0 ? '' : ' hidden') + '>' + boosters + '</em></button>' +
			'<button type="button" class="dzm-tab-qr" data-pass aria-label="Mon pass QR">' + ICO.qr + '</button>' +
			'<button type="button" data-tab="actus" data-open="actus" data-root>' + ICO.news + '<span>Actus</span></button>' +
			'<button type="button" data-tab="shop" data-open="shop" data-root>' + ICO.bag + '<span>Boutique</span></button>');
		tabs.setAttribute('aria-label', 'Navigation de l\'appli');
		document.body.appendChild(tabs);
		backdrop = el('div', 'dzm-backdrop'); backdrop.setAttribute('aria-hidden', 'true');
		document.body.appendChild(backdrop);

		/* ---------------------------------------------------------------- */
		/*  Ordinateur : un vrai tableau de bord (menu à gauche, contenu en  */
		/*  grille). Les éléments d'origine (avatar, rang, barre d'XP,       */
		/*  journal) y sont déplacés, puis remis en place côté téléphone.    */
		/* ---------------------------------------------------------------- */
		var desk = null, parked = [];
		var IMG2 = IMG.replace(/icons\/?$/, 'img/');
		function park(node, slot) {
			if (!node || !slot || !node.parentNode) { return; }
			var mark = document.createComment('dzm-slot');
			node.parentNode.insertBefore(mark, node);
			parked.push([node, mark]);
			slot.appendChild(node);
		}
		function unpark() {
			parked.forEach(function (m) { if (m[1].parentNode) { m[1].parentNode.insertBefore(m[0], m[1]); m[1].remove(); } });
			parked = [];
		}
		function dcNow() { var s = $('#dz-coin-count'), v = s ? parseInt(String(s.textContent).replace(/\D/g, ''), 10) : NaN; return isNaN(v) ? (+(user() || {}).dropCoins || 0) : v; }

		function buildDesk() {
			var uu = user() || {};
			function grp(t) { return '<span class="dzd-grp">' + t + '</span>'; }
			function item(key, attrs, ico, label, extra) {
				return '<button type="button" class="dzd-nav"' + (key ? ' data-side="' + key + '"' : '') + ' ' + attrs + '><span class="dzd-nav-ico">' + ico + '</span><span class="dzd-nav-t">' + label + '</span>' + (extra || '') + '</button>';
			}
			function link(href, ico, label, extra, cls) {
				return '<a class="dzd-nav' + (cls ? ' ' + cls : '') + '" href="' + esc(href) + '"><span class="dzd-nav-ico">' + ico + '</span><span class="dzd-nav-t">' + label + '</span>' + (extra || '') + '</a>';
			}
			var lab = $('#dz-lab-btn'), labTag = $('#dz-lab-status');
			var labTxt = labTag ? labTag.textContent.replace(/DROPCOINS?/i, 'DC').replace(/DISPONIBLES?/i, '').trim() : '';
			var qr = qrSvg();

			var sideHtml = '<aside class="dzd-side" aria-label="Mon espace">' +
				grp('MON ESPACE') +
				item('home', 'data-home', ICO.home, 'Tableau de bord') +
				item('', 'data-booster', ICO.pack, 'Mes boosters', '<em class="dzd-count" data-dzd-badge hidden>0</em>') +
				item('', 'data-pass', ICO.qr, 'Mon pass borne') +
				grp('RÉCOMPENSES') +
				item('shop', 'data-open="shop" data-root', ICO.bag, 'Boutique DC') +
				item('ticket', 'data-open="ticket" data-root', ICO.ticket, 'Ticket d\'Or') +
				link('/tombola/', ICO.clock, 'Tombola') +
				(lab ? link(lab.getAttribute('href'), ICO.bulb, 'Labo d\'idées', labTxt ? '<em class="dzd-tag">' + esc(labTxt) + '</em>' : '') : '') +
				grp('EXPLORER') +
				item('bornes', 'data-open="bornes" data-root', ICO.pin, 'Bornes & stocks') +
				item('actus', 'data-open="actus" data-root', ICO.news, 'Actus TCG') +
				grp('COMPTE') +
				item('profile', 'data-open="profile" data-root', ICO.user, 'Profil & thèmes') +
				(C.logout && !guest ? link(C.logout, ICO.out, 'Se déconnecter', '', 'dzd-out') : '') +
				'</aside>';

			var r1 = guest ?
				'<section class="dzd-r1 is-guest"><div class="dzd-card dzd-player dzd-welcome"><small class="dzd-kicker">BIENVENUE DANS LA ZONE</small><h1 class="dzd-name">Ton pass borne t\'attend</h1>' +
					'<p class="dzd-muted">Crée ton compte gratuit pour obtenir ton pass QR, gagner des DropCoins à chaque achat et ouvrir des boosters digitaux.</p>' +
					'<div class="dzd-actions"><a class="dzd-btn dzd-btn-main" href="' + esc(C.register) + '">Créer mon compte</a><a class="dzd-btn dzd-btn-ghost" href="' + esc(C.login) + '">J\'ai déjà un compte</a></div></div>' +
				'<div class="dzd-card dzd-boost"><img class="dzd-boost-card" src="' + esc(IMG2 + 'Tresor-du-dropbot.webp') + '" alt=""><img class="dzd-boost-pack" src="' + esc(IMG2 + 'Booster.webp') + '" alt="">' +
					'<div class="dzd-boost-txt"><small class="dzd-kicker">BOOSTERS DIGITAUX</small><b>DropBot</b><span>Des cartes à collectionner à chaque passage en borne</span></div></div></section>'
				:
				'<section class="dzd-r1"><div class="dzd-card dzd-player">' +
					'<div class="dzd-player-top"><span class="dzd-ava" data-slot="avatar"></span>' +
						'<div class="dzd-id"><span class="dzd-hello">' + esc(hello) + ',</span><h1 class="dzd-name">' + esc(uu.pseudo || '') + '</h1><div class="dzd-badges" data-slot="badges"></div></div>' +
						'<button type="button" class="dzd-icon-btn" data-open="settings" aria-label="Réglages de l\'appli" title="Réglages de l\'appli">' + ICO.gear + '</button></div>' +
					'<div class="dzd-xp" data-slot="xp"></div></div>' +
				'<div class="dzd-card dzd-boost"><img class="dzd-boost-card" src="' + esc(IMG2 + 'Tresor-du-dropbot.webp') + '" alt=""><img class="dzd-boost-pack" src="' + esc(IMG2 + 'Booster.webp') + '" alt="">' +
					'<div class="dzd-boost-txt"><small class="dzd-kicker">BOOSTERS DIGITAUX</small><b data-dzm-boosters>0</b><span data-dzd-blabel>boosters t\'attendent</span></div>' +
					'<button type="button" class="dzd-btn dzd-btn-main dzd-btn-xl" data-booster data-dzd-open>' + '<img src="' + esc(IMG + 'booster-tilt.png') + '" alt="" width="26" height="29">' + '<span>OUVRIR MES BOOSTERS</span></button></div></section>';

			var r2 = '<section class="dzd-r2' + (guest ? ' is-guest' : '') + '">' +
				(guest ? '' :
				'<div class="dzd-card dzd-wallet"><small class="dzd-kicker">TON SOLDE</small><b class="dzd-dc"><i class="dzm-coin-ico">DC</i><span data-dzm-coins2>0</span></b>' +
					'<span class="dzd-bar"><i data-dzd-wbar></i></span><span class="dzd-wallet-msg" data-dzd-wmsg>&nbsp;</span>' +
					'<button type="button" class="dzd-link" data-open="shop" data-root>Ouvrir la boutique DC ' + ICO.chev + '</button></div>' +
				(qr ? '<div class="dzd-card dzd-pass"><button type="button" class="dzd-pass-qr" data-pass aria-label="Afficher mon pass en grand">' + qr + '</button>' +
					'<div class="dzd-pass-txt"><small class="dzd-kicker dzd-live"><i></i>PASS ACTIF</small><b class="dzd-h3">Ton pass borne</b>' +
					'<span class="dzd-muted">ID #' + esc(uu.userId || '') + ' · à scanner sur la borne avant l\'achat.</span>' +
					'<button type="button" class="dzd-link" data-pass>' + ICO.expand + 'Afficher en grand</button>' +
					(S.standalone ? '' : '<button type="button" class="dzd-link" data-dz-install>' + ICO.phone + 'Installer l\'appli sur mon téléphone</button>') + '</div></div>' : '')) +
				'<div class="dzd-card dzd-borne" data-dzd-borne><small class="dzd-kicker">BORNE DROPZONE</small><p class="dzd-muted">Chargement des bornes…</p></div>' +
				'</section>';

			var r3 = '<section class="dzd-card dzd-bsts"><div class="dzd-head"><div><h2>Boosters à la borne</h2><span class="dzd-muted">Prix indicatifs en DC · à choisir directement sur l\'écran de la borne</span></div>' +
				'<div class="dzd-filters" role="toolbar" aria-label="Filtrer par jeu"></div></div><div class="dzd-bst-grid"><p class="dzd-muted">Chargement des boosters…</p></div></section>';

			var r4 = '<section class="dzd-r4"><div class="dzd-card dzd-news"><div class="dzd-head"><h2 data-dzd-newsh>Actus TCG</h2><button type="button" class="dzd-link" data-open="actus" data-root>Toutes les actus ' + ICO.chev + '</button></div>' +
					'<div class="dzd-news-list"><p class="dzd-muted">Chargement…</p></div></div>' +
				'<section class="dzd-card dzdt"><div class="dzdt-head"><small>TICKET D\'OR</small><button type="button" class="dzdt-link" data-open="ticket" data-root>Règlement &amp; Hall of Fame ' + ICO.chev + '</button></div>' +
					'<form class="dzdt-ticket" novalidate>' +
						'<div class="dzdt-stub"><span class="dzdt-seal">DZ</span><span class="dzdt-stub-l">STUB · TCG DROPZONE</span><span class="dzdt-serial">N° 000-GOLD</span></div>' +
						'<span class="dzdt-perf" aria-hidden="true"></span>' +
						'<div class="dzdt-body"><small class="dzdt-kicker">TCG DropZone présente</small><b class="dzdt-title">Le Ticket d\'Or</b>' +
							'<button type="button" class="dzdt-bar" aria-expanded="false"><span class="dzdt-barcode" aria-hidden="true"></span><em>Touche le code-barres pour insérer ton code</em></button>' +
							'<div class="dzdt-code" hidden><div class="dzdt-code-row"><label class="dzd-sr" for="dzd-gt">Code du ticket</label><input id="dzd-gt" type="text" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="XXXX-XXXX" maxlength="40"><button type="submit" class="dzdt-go">Valider</button></div><p class="dzdt-msg" role="status"></p></div>' +
							'<small class="dzdt-foot">Valable 1 fois · Non transférable</small></div>' +
						'<span class="dzdt-sheen" aria-hidden="true"></span>' +
					'</form>' +
					'<div class="dzdt-lot" data-dzd-gfoot hidden></div></section></section>';

			var r5 = guest ? '' : '<section class="dzd-card dzd-log"><div class="dzd-head"><h2>Activité récente</h2></div><div data-slot="log"></div></section>';

			var d = el('div', 'dzd', sideHtml + '<main class="dzd-main">' + r1 + r2 + r3 + r4 + r5 + '</main>');
			side = $('.dzd-side', d);

			/* --- Interactions propres au tableau de bord --- */
			var game = 'all', series = [];
			d.addEventListener('click', function (e) {
				var b;
				if ((b = e.target.closest('[data-pick]'))) { pickedBorne = b.getAttribute('data-pick'); return; } // le panneau Bornes s'ouvre ensuite sur cette borne
				if ((b = e.target.closest('[data-dzd-game]'))) { game = b.getAttribute('data-dzd-game'); drawBoosters(); return; }
				if ((b = e.target.closest('[data-series]'))) { var id = b.getAttribute('data-series'), x = series.filter(function (s) { return s.id === id; })[0]; if (x) { openSeries(x); } return; }
				if ((b = e.target.closest('[data-locate]'))) {
					if (!navigator.geolocation) { return; }
					b.textContent = 'Localisation…';
					navigator.geolocation.getCurrentPosition(function (pos) { here = [pos.coords.latitude, pos.coords.longitude]; drawBorne(); }, function () { toast('Position refusée : active la localisation dans ton navigateur'); drawBorne(); }, { timeout: 10000, maximumAge: 300000 });
				}
			});

			function drawWallet() {
				var msg = $('[data-dzd-wmsg]', d), bar = $('[data-dzd-wbar]', d);
				if (!msg) { return; }
				var dc = dcNow(), priced = series.filter(function (x) { return x.dc > 0; }).sort(function (a, b) { return a.dc - b.dc; });
				if (!priced.length) { msg.textContent = 'Gagne des DC à chaque achat en borne'; bar.style.width = '0%'; return; }
				var ok = priced.filter(function (x) { return x.dc <= dc; });
				if (ok.length) {
					var best = ok[ok.length - 1];
					msg.textContent = 'Assez pour un ' + best.name + ' à la borne'; msg.className = 'dzd-wallet-msg is-ok'; bar.style.width = '100%'; bar.parentNode.classList.add('is-ok');
				} else {
					msg.textContent = 'Plus que ' + num(priced[0].dc - dc) + ' DC pour un ' + priced[0].name; msg.className = 'dzd-wallet-msg'; bar.style.width = Math.round(dc / priced[0].dc * 100) + '%'; bar.parentNode.classList.remove('is-ok');
				}
			}
			function drawBoosters() {
				var grid = $('.dzd-bst-grid', d), fl = $('.dzd-filters', d);
				if (!series.length) { grid.innerHTML = '<p class="dzd-muted">Aucun booster à afficher pour le moment.</p>'; return; }
				var games = {}; series.forEach(function (x) { if (x.game) { games[x.game] = 1; } });
				var keys = Object.keys(games);
				fl.innerHTML = keys.length > 1 ? [['all', 'Tout']].concat(keys.map(function (k) { return [k, k]; })).map(function (c) {
					return '<button type="button" data-dzd-game="' + esc(c[0]) + '" aria-pressed="' + (game === c[0]) + '">' + esc(c[1]) + '</button>';
				}).join('') : '';
				var dc = dcNow();
				var list = series.filter(function (x) { return game === 'all' || x.game === game; })
					.sort(function (a, b) { return (b.where.length > 0) - (a.where.length > 0) || (a.dc || 1e9) - (b.dc || 1e9); });
				var more = list.length > 8;
				grid.innerHTML = list.slice(0, 8).map(function (x) { return boosterCard(x, dc, -1); }).join('') +
					(more ? '<button type="button" class="dzd-more" data-open="shop" data-root>Voir les ' + list.length + ' boosters ' + ICO.chev + '</button>' : '');
			}
			function drawBorne() {
				var box = $('[data-dzd-borne]', d);
				loadBornes().then(function (list) {
					if (!list.length) { box.innerHTML = '<small class="dzd-kicker">BORNES</small><p class="dzd-muted">Aucune borne en ligne pour le moment.</p>'; return; }
					list = list.map(function (b) { b.d = (here && b.geo) ? km(here, b.geo) : null; return b; });
					if (here) { list.sort(function (a, b) { return (a.d == null ? 1e9 : a.d) - (b.d == null ? 1e9 : b.d); }); }
					var b = list[0];
					var stock = series.filter(function (x) { return x.where.some(function (w) { return w.slug === b.slug; }); }).length;
					box.innerHTML = '<div class="dzd-borne-top"><small class="dzd-kicker">' + (here ? 'BORNE LA PLUS PROCHE' : (list.length > 1 ? 'TES BORNES DROPZONE' : 'TA BORNE DROPZONE')) + '</small>' +
						'<span class="dzd-pill"><i></i>' + esc(b.status || 'En ligne') + '</span></div>' +
						'<b class="dzd-h3">' + esc((b.num ? b.num + ' · ' : '') + b.name) + (b.d != null ? ' <em>' + fmtKm(b.d) + '</em>' : '') + '</b>' +
						(b.address ? '<span class="dzd-muted">' + esc(b.address) + '</span>' : '') +
						(b.hours ? '<span class="dzd-muted dzd-hours">' + ICO.clock + esc(b.hours) + '</span>' : '') +
						'<div class="dzd-actions">' + (b.gps ? '<a class="dzd-btn dzd-btn-main" href="' + esc(b.gps) + '" target="_blank" rel="noopener">' + ICO.nav + 'Itinéraire</a>' : '') +
						'<button type="button" class="dzd-btn dzd-btn-ghost" data-open="bornes" data-root data-pick="' + esc(b.slug) + '">' + (stock ? 'Voir les ' + stock + ' stocks' : 'Voir les stocks') + '</button></div>' +
						(!here && navigator.geolocation && list.length > 1 ? '<button type="button" class="dzd-link" data-locate>' + ICO.target + 'Trouver la plus proche de moi</button>' : '');
				}).catch(function () {
					box.innerHTML = '<small class="dzd-kicker">BORNES</small><p class="dzd-muted">Impossible de charger les bornes.</p><a class="dzd-btn dzd-btn-ghost" href="' + esc(C.bornes || '/bornes/') + '">Ouvrir le Radar</a>';
				});
			}
			// Position déjà autorisée : on trie sans rien demander.
			try {
				if (navigator.permissions && navigator.geolocation) {
					navigator.permissions.query({ name: 'geolocation' }).then(function (st) {
						if (st.state === 'granted') { navigator.geolocation.getCurrentPosition(function (pos) { here = [pos.coords.latitude, pos.coords.longitude]; drawBorne(); }, function () {}, { maximumAge: 600000, timeout: 8000 }); }
					}).catch(function () {});
				}
			} catch (err) {}
			drawBorne();
			loadSeries().then(function (l) { series = l || []; drawBoosters(); drawWallet(); drawBorne(); }).catch(function () { series = []; drawBoosters(); drawWallet(); });
			document.addEventListener('dz:booster-collected', function () { setTimeout(drawWallet, 400); });
			if ($('#dz-coin-count')) { new MutationObserver(function () { drawWallet(); }).observe($('#dz-coin-count'), { childList: true, characterData: true, subtree: true }); }

			// Actus : jeu favori en priorité
			var fav = uu.favTcg;
			loadPosts().then(function (list) {
				var mine = fav ? list.filter(function (n) { return n.game === fav; }) : [];
				var pick = (mine.length >= 3 ? mine : list).slice(0, 4);
				if (mine.length >= 3) { $('[data-dzd-newsh]', d).textContent = 'Actus ' + mine[0].gameName + ' pour toi'; }
				$('.dzd-news-list', d).innerHTML = pick.length ? pick.map(newsRow).join('') : '<p class="dzd-muted">Pas encore d\'article.</p>';
			}).catch(function () { $('.dzd-news-list', d).innerHTML = '<p class="dzd-muted">Impossible de charger les actus.</p>'; });

			// Ticket d'Or : le code-barres ouvre le champ, validation directe, puis la fiche s'ouvre dans le panneau
			if (!document.getElementById('dz-cinzel')) { var lk = document.createElement('link'); lk.id = 'dz-cinzel'; lk.rel = 'stylesheet'; lk.href = 'https://fonts.googleapis.com/css2?family=Cinzel:wght@700;800&display=swap'; document.head.appendChild(lk); }
			var gf = $('.dzdt-ticket', d), gin = $('#dzd-gt', d), gmsg = $('.dzdt-msg', d), ggo = $('.dzdt-go', d), gbar = $('.dzdt-bar', d), gcode = $('.dzdt-code', d);
			gbar.addEventListener('click', function () {
				if (guest) { location.href = C.register; return; }
				gbar.hidden = true; gcode.hidden = false; gbar.setAttribute('aria-expanded', 'true');
				setTimeout(function () { gin.focus(); }, 40);
			});
			gf.addEventListener('submit', function (e) {
				e.preventDefault();
				if (guest) { location.href = C.register; return; }
				var v = (gin.value || '').trim();
				if (v.length < 4) { gmsg.textContent = 'Entre le code complet imprimé au dos du ticket.'; gmsg.className = 'dzdt-msg is-err'; gin.focus(); return; }
				ggo.disabled = true; gmsg.textContent = 'Vérification…'; gmsg.className = 'dzdt-msg';
				gtReq('POST', '/validate', { code: v, token: gtTokenFor(v) }).then(function (r) {
					ggo.disabled = false;
					if (!r || !r.success) { if (r && (r.already_sent || r.locked)) { gtForget(v, !!r.already_sent); } gmsg.textContent = (r && r.message) || 'Code invalide, réessaie.'; gmsg.className = 'dzdt-msg' + (r && r.already_sent ? '' : ' is-err'); return; }
					gtRemember(r, v); gmsg.textContent = ''; gin.value = '';
					openPanel('ticket', { root: true, claim: { id: r.ticket_id, code: r.code || v, card: r.card || {}, resumed: !!r.resumed } });
				}).catch(function () { ggo.disabled = false; gmsg.textContent = 'Connexion impossible, réessaie.'; gmsg.className = 'dzdt-msg is-err'; });
			});
			var foot = $('[data-dzd-gfoot]', d);
			function lotZoom(c) { var z = $('[data-gt-zoom]', foot); if (z) { z.addEventListener('click', function () { gtZoom(c); }); } }
			getJSON(GT + '/current').then(function (r) {
				if (!r || !r.found || !r.cards || !r.cards.length) { throw new Error('none'); }
				var c = r.cards[0];
				foot.innerHTML = gtLotHTML(c);
				foot.hidden = false;
				lotZoom(c);
			}).catch(function () {
				return getJSON(GT + '/hall-of-fame').then(function (list) {
					if (!list || !list.length) { return; }
					var w = list[0], c = { title: w.title, image_url: w.image_url, event_label: w.event_label, kicker: 'HALL OF FAME · ' + String(w.winner_name || '').toUpperCase() };
					foot.innerHTML = (w.image_url ? '<button type="button" class="dzdt-lot-img" data-gt-zoom aria-label="Voir la carte en grand"><img src="' + esc(w.image_url) + '" alt=""><span class="dzdt-zoom" aria-hidden="true">' + ICO.expand + '</span></button>' : '') +
						'<div class="dzdt-lot-txt"><span class="dzdt-badge is-live">HALL OF FAME</span><b>' + esc(w.winner_name || '') + '</b><small>' + esc(w.title || '') + (w.event_label ? ' · ' + esc(w.event_label) : '') + '</small></div>';
					foot.hidden = false;
					lotZoom(c);
				});
			}).catch(function () {});

			return d;
		}

		function placeChrome() {
			var isDesk = !MQ.matches;
			document.documentElement.classList.toggle('dzm-desk', isDesk);
			if (isDesk) {
				if (!desk) { desk = buildDesk(); }
				if (!desk.parentNode) { cont.insertBefore(desk, cont.firstChild); }
				if (!parked.length) {
					park(avatar, $('[data-slot="avatar"]', desk));
					park(badges, $('[data-slot="badges"]', desk));
					park(xp && !guest ? xp : null, $('[data-slot="xp"]', desk));
					park(log, $('[data-slot="log"]', desk));
				}
				document.body.appendChild(top); document.body.appendChild(tabs);
			} else {
				unpark();
				if (desk && desk.parentNode) { desk.remove(); }
				if (stack.length) { closeAll(); }
			}
			setTop();
		}

		// Couleur du thème choisi → barre du haut, onglets, écrans.
		function accent() {
			var cs = getComputedStyle(wrap);
			document.documentElement.style.setProperty('--dzm-accent', cs.getPropertyValue('--dz-main').trim() || '#be0000');
			document.documentElement.style.setProperty('--dzm-glow', cs.getPropertyValue('--dz-glow-strong').trim() || 'rgba(190,0,0,.55)');
			document.documentElement.classList.toggle('dzm-gold', wrap.classList.contains('theme-gold-elite'));
		}
		accent();
		new MutationObserver(accent).observe(wrap, { attributes: true, attributeFilter: ['class'] });

		// --- Actions ---
		function openBoosters() {
			if (isGuest()) { location.href = C.register; return; }
			var ob = $('#dz-open-booster-btn');
			if (ob) { buzz(14); ob.click(); } // l'animation d'ouverture v2 d'origine prend la main
		}
		document.addEventListener('click', function (e) {
			var t = e.target, b;
			if (!t || !t.closest) { return; }
			if (t.closest('.dzm-top-back') || t.closest('.dzm-panel-x')) { closePanel(); return; }
			if (t === backdrop) { closeAll(); return; }
			if (t.closest('.dzm-tabs [data-tab="home"]')) { closeAll(); window.scrollTo({ top: 0, behavior: 'smooth' }); return; }
			if (t.closest('.dzm-app [data-booster], .dzm-tabs [data-booster], .dzd [data-booster]')) { closeAll(); openBoosters(); return; }
			if (t.closest('[data-pass]')) { openPass(); return; }
			if (t.closest('.dzm-panel [data-home], .dzd [data-home]')) { e.preventDefault(); closeAll(); window.scrollTo({ top: 0, behavior: 'smooth' }); return; }
			if ((b = t.closest('[data-post]'))) { e.preventDefault(); openPanel('article', { id: b.getAttribute('data-post') }); return; }
			if ((b = t.closest('.dzm-panel [data-settings], .dzd [data-settings]'))) {
				e.preventDefault();
				if (b.getAttribute('data-settings') === 'tab-profil') { openPanel('edit'); return; }
				if (b.getAttribute('data-settings') === 'tab-themes') { openPanel('themes'); return; }
				var sb = $('#dz-settings-btn'), tabBtn = $('.dz-tab-btn[data-tab="' + b.getAttribute('data-settings') + '"]');
				if (sb) { sb.click(); if (tabBtn) { setTimeout(function () { tabBtn.click(); }, 30); } }
				return;
			}
			if ((b = t.closest('[data-open]')) && b.closest('.dzm-app, .dzm-top, .dzm-tabs, .dzm-panel, .dzd')) {
				e.preventDefault();
				var name = b.getAttribute('data-open');
				if (name === 'shop' && isGuest()) { location.href = C.register; return; }
				openPanel(name, { root: b.hasAttribute('data-root') });
			}
		});

		// --- Miroirs DC / boosters (suivent le tableau de bord d'origine) ---
		var coinSrc = $('#dz-coin-count'), amt = $('#dz-booster-amount-display');
		function coinVal() { var uu = user(); return coinSrc ? (parseInt(String(coinSrc.textContent).replace(/\D/g, ''), 10) || 0) : (uu ? +uu.dropCoins || 0 : 0); }
		function boostVal() { var uu = user(); return uu ? (parseInt(uu.boostersAvailable, 10) || 0) : (amt ? parseInt(amt.textContent, 10) || 0 : 0); }
		function syncCounts(animate) {
			var c = coinVal(), bv = boostVal();
			$$('[data-dzm-coins],[data-dzm-coins2]').forEach(function (n) { if (animate) { countUp(n, c); } else { n.textContent = c.toLocaleString('fr-FR'); } });
			$$('[data-dzm-boosters]').forEach(function (n) { n.textContent = bv; });
			var badge = $('[data-dzm-badge]', tabs); if (badge) { badge.textContent = bv; badge.hidden = bv <= 0; }
			$$('[data-dzd-badge]').forEach(function (n) { n.textContent = bv; n.hidden = bv <= 0; });
			$$('[data-dzd-blabel]').forEach(function (n) { n.textContent = bv > 1 ? 'boosters t\'attendent' : bv === 1 ? 'booster t\'attend' : 'Aucun booster à ouvrir pour l\'instant'; });
			$$('[data-dzd-open]').forEach(function (n) { n.disabled = bv <= 0; });
			walletHint(c);
		}
		// 10/12/2026 — tuile Drop Coins (téléphone) : ce qu'il manque pour le prochain booster en borne, comme sur ordinateur
		function walletHint(c) {
			var msg = $('[data-dzm-wmsg]'), wrap = $('[data-dzm-wbarw]'), bar = $('[data-dzm-wbar]');
			if (!msg) { return; }
			loadSeries().then(function (l) {
				var priced = (l || []).filter(function (x) { return x.dc > 0; }).sort(function (a, b) { return a.dc - b.dc; });
				if (!priced.length) { msg.textContent = 'dans ton portefeuille'; msg.className = ''; wrap.hidden = true; return; }
				var low = priced[0], n = Math.floor(c / low.dc);
				wrap.hidden = false;
				if (n >= 1) {
					msg.textContent = n > 1 ? 'De quoi prendre ' + n + ' boosters en borne' : 'De quoi prendre un booster en borne';
					msg.className = 'is-ok'; wrap.classList.add('is-ok'); bar.style.width = '100%';
				} else {
					msg.textContent = 'Encore ' + num(low.dc - c) + ' DC pour ton prochain booster';
					msg.className = ''; wrap.classList.remove('is-ok'); bar.style.width = Math.max(4, Math.round(c / low.dc * 100)) + '%';
				}
			}).catch(function () {});
		}
		var mo = new MutationObserver(function () { syncCounts(false); });
		if (coinSrc) { mo.observe(coinSrc, { childList: true, characterData: true, subtree: true }); }
		if (amt) { mo.observe(amt, { childList: true, characterData: true, subtree: true }); }
		document.addEventListener('dz:booster-collected', function () { setTimeout(function () { syncCounts(false); }, 100); });

		// Barre du haut opaque au défilement
		// 08/12/2026 — plus de pause des animations pendant le défilement : elles sont désormais calculées
		// par la puce graphique (dz-app-native/dz-fluid.css) ; la pause les figeait puis les relançait à chaque geste.
		var ticking = false;
		window.addEventListener('scroll', function () {
			if (ticking) { return; } ticking = true;
			requestAnimationFrame(function () { top.classList.toggle('is-stuck', window.scrollY > 8); ticking = false; });
		}, { passive: true });

		buildSwatches();
		watchModals();

		// 1.5 — Onglet « Mon compte » de l'ancienne fenêtre de réglages : on ouvre le nouvel écran à la place.
		document.addEventListener('click', function (e) {
			var tb = e.target && e.target.closest ? e.target.closest('.dz-tab-btn[data-tab="tab-profil"]') : null;
			if (!tb) { return; }
			e.preventDefault();
			e.stopPropagation();
			var cs = $('#dz-close-settings'); if (cs) { cs.click(); }
			setTimeout(function () { openPanel('edit'); }, 220);
		}, true);

		// Ouverture de booster (v2 ou ancienne) : la navigation de l'appli s'efface pendant l'animation.
		function syncAnim() { document.documentElement.classList.toggle('dzm-anim', !!document.querySelector('.dzbo-root.is-open, .dz-pocket-overlay.active')); }
		new MutationObserver(syncAnim).observe(document.body, { subtree: true, attributes: true, attributeFilter: ['class'], childList: true });

		placeChrome();
		if (MQ.addEventListener) { MQ.addEventListener('change', placeChrome); } else { MQ.addListener(placeChrome); }
		syncCounts(false);
		if (location.hash === '#pass' && !guest) { setTimeout(openPass, 400); }
		// 10/12/2026 — liens directs vers un écran du hub (pages Concept, FAQ et Contact de l'appli) :
		// /mon-compte/#boosters, #shop, #actus, #bornes, #profile, #ticket, #settings, #themes
		var hp = location.hash.slice(1);
		if (/^(boosters|shop|actus|bornes|profile|ticket|settings|themes|concept|faq|contact|legal|rg_ticket|rg_tombola|cgv|mentions|confid)$/.test(hp)) {
			history.replaceState(null, '', location.pathname + location.search);
			if (hp === 'boosters') { if (!guest) { setTimeout(openBoosters, 500); } }
			else { setTimeout(function () { openPanel(hp, { root: true }); }, 300); }
		}
	}

	document.addEventListener('focusin', function (e) {
		var t = e.target;
		if (t && t.matches && t.matches('input:not([type=checkbox]):not([type=radio]):not([type=file]), textarea, select')) { document.documentElement.classList.add('dzm-typing'); }
	});
	document.addEventListener('focusout', function () {
		setTimeout(function () {
			var a = document.activeElement;
			if (!a || !a.matches || !a.matches('input:not([type=checkbox]):not([type=radio]):not([type=file]), textarea, select')) { document.documentElement.classList.remove('dzm-typing'); }
		}, 80);
	});
	document.addEventListener('visibilitychange', function () { document.documentElement.classList.toggle('dzm-paused', document.hidden); });

	/* 1.5 — Écran de chargement : retiré dès que l'appli est construite (polices prêtes, 700 ms max). */
	function ready() {
		var done = false;
		function go() { if (done) { return; } done = true; requestAnimationFrame(function () { document.documentElement.classList.add('dzm-ready'); }); }
		try { if (document.fonts && document.fonts.ready) { document.fonts.ready.then(go); } } catch (e) {}
		setTimeout(go, 700);
	}
	function maybeBuild() { try { build(); } finally { ready(); } }
	if (document.readyState === 'loading') { document.addEventListener('DOMContentLoaded', maybeBuild); } else { maybeBuild(); }
})();
