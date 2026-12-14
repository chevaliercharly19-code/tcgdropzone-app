/* DropZone App native — pages « Le concept », « FAQ & aide » et « Contact & pro » dans l'appli des stores (10/12/2026).
   Ne fait rien hors de l'appli (classe html.dzn-p posée dans le <head> seulement dans l'appli).
   Ajoute la barre du haut (retour au hub), la barre d'onglets du hub, masque l'en-tête et le pied de page du site
   et habille le contenu comme le reste de l'appli. Aucun texte de la page n'est modifié. */
(function () {
	'use strict';
	var doc = document, H = doc.documentElement;
	if (!H.classList.contains('dzn-p') || window.dznPages) { return; }
	window.dznPages = 1;

	var HUB = '/mon-compte/';
	var PAGES = {
		concept: { title: 'Le concept', find: '#premium-concept-wrapper' },
		faq: { title: 'FAQ & aide', find: '.dz-faq-viewport' },
		'nous-contacter': { title: 'Contact & pro', find: '.dz-main-viewport' },
		// 14/12/2026 : règlements et pages légales, consultables dans l'appli (exigence Apple/Google pour les jeux)
		'reglement-ticket-dor': { title: "Règlement Ticket d'Or", find: '.dz-legal-viewport' },
		'reglement-tombola': { title: 'Règlement Tombola', find: '.dz-legal-viewport' },
		cgv: { title: 'CGV', find: '.dz-legal-viewport' },
		'mentions-legales': { title: 'Mentions légales', find: '.dz-legal-viewport' },
		'politique-de-confidentialite': { title: 'Confidentialité', find: '.dz-legal-viewport' }
	};
	function svg(d, extra) { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"' + (extra || '') + '>' + d + '</svg>'; }
	var ICO = {
		back: svg('<path d="M15 5l-7 7 7 7"/>', ' stroke-width="2.4"'),
		home: svg('<path d="M3 11l9-7 9 7"/><path d="M5 10v10h14V10"/>'),
		qr: svg('<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><path d="M14 14h3v3h-3zM17 17h4v4h-4"/>', ' stroke-width="2.2"'),
		news: svg('<rect x="4" y="4" width="16" height="16" rx="2"/><path d="M8 9h8M8 13h8M8 17h5"/>'),
		bag: svg('<path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"/><path d="M3 6h18M16 10a4 4 0 0 1-8 0"/>')
	};
	function el(tag, cls, html) { var e = doc.createElement(tag); if (cls) { e.className = cls; } if (html != null) { e.innerHTML = html; } return e; }
	function all(sel, root) { return Array.prototype.slice.call((root || doc).querySelectorAll(sel)); }
	function ready() { H.classList.add('dzn-ready'); }

	function slug() {
		var m = location.pathname.replace(/\/+$/, '').split('/').pop().toLowerCase();
		return PAGES[m] ? m : null;
	}

	// Retour au hub : on revient en arrière si on vient du hub (il retrouve son état), sinon on l'ouvre
	function goHub() {
		var ref = doc.referrer || '';
		if (ref.indexOf(location.origin + HUB) === 0 && history.length > 1) { history.back(); return; }
		location.href = HUB;
	}

	function bars(title) {
		var top = el('header', 'dzn-pbar', '<button type="button" aria-label="Retour au compte">' + ICO.back + '</button><div class="dzn-pbar-txt"><span>TCG DROPZONE</span><b></b></div>');
		top.querySelector('b').textContent = title;
		top.querySelector('button').addEventListener('click', goHub);
		doc.body.appendChild(top);
		var tabs = el('nav', 'dzn-ptabs',
			'<a href="' + HUB + '">' + ICO.home + '<span>Accueil</span></a>' +
			'<a href="' + HUB + '#boosters"><img src="/wp-content/plugins/dz-app/assets/icons/booster-up.png" alt="" width="17" height="24"><span>Boosters</span></a>' +
			'<a class="dzn-ptab-qr" href="' + HUB + '#pass" aria-label="Mon pass QR">' + ICO.qr + '</a>' +
			'<a href="' + HUB + '#actus">' + ICO.news + '<span>Actus</span></a>' +
			'<a href="' + HUB + '#shop">' + ICO.bag + '<span>Boutique</span></a>');
		tabs.setAttribute('aria-label', 'Navigation de l\'appli');
		doc.body.appendChild(tabs);
	}

	// Seul le contenu de la page reste : en-tête, menu et pied de page du site sont masqués
	function isolate(widget) {
		var root = widget.closest('.elementor') || doc.body, e = widget;
		while (e && e !== root && e.parentElement) {
			if (e !== widget) { e.classList.add('dzn-chain'); }
			all(':scope > *', e.parentElement).forEach(function (c) {
				if (c !== e && !/^(SCRIPT|STYLE|LINK|TEMPLATE|NOSCRIPT)$/.test(c.tagName)) { c.classList.add('dzn-off'); }
			});
			e = e.parentElement;
		}
	}

	function legal(after) {
		var p = el('p', 'dzn-plegal', '<a href="/mentions-legales/">Mentions légales</a> · <a href="/politique-de-confidentialite/">Confidentialité</a> · <a href="/CGV/">CGV</a><span class="dzn-ck"> · <a href="#dz-cookies" data-dz-cookies>Cookies</a></span>');
		after.parentNode.insertBefore(p, after.nextSibling);
		// Le réglage des cookies n'existe que pour les visiteurs non connectés : sans lui, le lien ne servirait à rien
		var check = function () {
			var ok = false;
			try { ok = EMBED ? !!window.parent.dzCookies : !!window.dzCookies; } catch (e) { ok = false; }
			var ck = p.querySelector('.dzn-ck');
			if (!ok && ck) { ck.parentNode.removeChild(ck); }
		};
		if (doc.readyState === 'loading') { doc.addEventListener('DOMContentLoaded', check); } else { setTimeout(check, 0); }
	}

	// Liens vers des pages qui existent dans le hub : on ouvre l'écran du hub
	function links(root) {
		all('a[href]', root).forEach(function (a) {
			var u;
			try { u = new URL(a.getAttribute('href'), location.href); } catch (e) { return; }
			if (u.origin !== location.origin) { return; }
			var path = u.pathname.replace(/\/+$/, '/');
			if (path === '/bornes/') { a.setAttribute('href', HUB + '#bornes'); a.removeAttribute('target'); }
			else if (path === HUB) { a.removeAttribute('target'); }
		});
	}

	var EMBED = H.classList.contains('dzn-embed');
	var HUB_PAGES = { '/bornes/': 'bornes', '/concept/': 'concept', '/faq/': 'faq', '/nous-contacter/': 'contact',
		'/reglement-ticket-dor/': 'rg_ticket', '/reglement-tombola/': 'rg_tombola', '/cgv/': 'cgv', '/mentions-legales/': 'mentions', '/politique-de-confidentialite/': 'confid' };

	// Page affichée dans un écran du hub : les liens ouvrent les écrans du hub au lieu de changer de page
	function embedLinks() {
		var hub = null;
		try { hub = window.parent; } catch (e) { hub = null; }
		doc.addEventListener('click', function (e) {
			var a = e.target.closest && e.target.closest('a[href]');
			if (!a || e.defaultPrevented) { return; }
			if (a.hasAttribute('data-dz-cookies')) {
				e.preventDefault();
				try { if (hub && hub.dzCookies && hub.dzCookies.open) { hub.dzCookies.open(); } } catch (x) { /* rien */ }
				return;
			}
			var u;
			try { u = new URL(a.getAttribute('href'), location.href); } catch (x) { return; }
			if (!/^https?:$/.test(u.protocol)) { return; } // mailto:, tel: : comportement normal
			if (u.origin === location.origin && u.pathname === location.pathname && u.hash) { return; } // ancre dans la page
			var path = (u.pathname.replace(/\/+$/, '') + '/').toLowerCase();
			var screen = u.origin === location.origin ? (path === HUB ? (u.hash.slice(1) || '') : HUB_PAGES[path]) : undefined;
			if (screen !== undefined && hub && hub.dzmOpen) {
				e.preventDefault();
				try { hub.dzmOpen(screen || null); } catch (x) { hub.location.href = u.href; }
				return;
			}
			a.setAttribute('target', '_top'); // autre page : elle s'ouvre à la place du hub, comme avant
		});
	}

	function init() {
		var s = slug();
		if (!s) { return; }
		var conf = PAGES[s];
		var target = doc.querySelector(conf.find);
		var widget = target && target.closest('.elementor-widget');
		if (EMBED) { embedLinks(); } else { bars(conf.title); }
		if (!widget) { return; }
		var box = widget.querySelector('.elementor-widget-container') || widget;
		box.classList.add('dzn-content');
		isolate(widget);
		links(box);

		if (s === 'concept') {
			all('.text-side, .newsletter-block, .concept-cta-section', box).forEach(function (c) { c.classList.add('dzn-card'); });
			all('.premium-btn, .ns-btn', box).forEach(function (b) { b.classList.add('dzn-btn'); });
		} else if (s === 'nous-contacter') {
			all('.dz-console-box', box).forEach(function (c) { c.classList.add('dzn-card'); });
			all('.dz-action-btn', box).forEach(function (b) { b.classList.add('dzn-btn'); });
		}
		legal(box);
		if (EMBED) { return; }

		// Clavier ouvert : la barre d'onglets se range pour laisser la place au formulaire
		doc.addEventListener('focusin', function (e) { if (e.target.matches && e.target.matches('input, textarea, select')) { H.classList.add('dzn-typing'); } });
		doc.addEventListener('focusout', function () {
			setTimeout(function () {
				var a = doc.activeElement;
				if (!a || !a.matches || !a.matches('input, textarea, select')) { H.classList.remove('dzn-typing'); }
			}, 80);
		});
	}

	try { init(); } finally { ready(); }
})();
