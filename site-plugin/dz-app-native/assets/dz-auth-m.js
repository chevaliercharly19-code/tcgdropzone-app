/* DropZone App native — Connexion et Inscription dans l'appli des stores (maquette validée le 08/12/2026).
   Ne fait rien hors de l'appli : la classe html.dzn-m n'est posée que si la page est ouverte dans l'appli.
   Le formulaire d'origine reste le même (mêmes champs, même envoi) : on le réorganise en 4 étapes. */
(function () {
	'use strict';
	var H = document.documentElement;
	if (!H.classList.contains('dzn-m') || window.dznAuthM) { return; }
	window.dznAuthM = 1;

	var BOOSTER = '/wp-content/uploads/2026/10/booster-tcg-dropzone-5-cartes.webp';
	var LOGO = '/wp-content/uploads/elementor/thumbs/TCG-Drop-Zone-logo2-scaled-ru49btrvmq7dgw7sm6zet0lav3ysnbltmjht878rqg.png';
	var KEY = 'dzn_reg';
	var ARROW = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';
	var BACK = '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>';
	var GIFT = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="8" width="18" height="4" rx="1"/><path d="M12 8v13M19 12v9H5v-9M7.5 8a2.5 2.5 0 010-5C11 3 12 8 12 8s1-5 4.5-5a2.5 2.5 0 010 5"/></svg>';

	function el(tag, cls, html) { var e = document.createElement(tag); if (cls) { e.className = cls; } if (html != null) { e.innerHTML = html; } return e; }
	function all(list) { return Array.prototype.slice.call(list || []); }
	function q(name, root) { return (root || document).querySelector('[name="' + name + '"]'); }
	function field(name) { var i = q(name); return i ? i.closest('.dz-field') : null; }
	function ready() { H.classList.add('dzn-ready'); }
	function replay(node) { if (!node) { return; } node.style.animation = 'none'; void node.offsetWidth; node.style.animation = ''; }

	// Tout doit tenir dans l'écran : on resserre (dzn-c1 puis dzn-c2) tant que le contenu dépasse.
	// Mesure sans tenir compte des animations ; jamais pendant que le clavier est ouvert.
	var maxH = 0, lastH = 0;
	function overflows(box) {
		var bottom = 0;
		all(box.children).forEach(function (c) { if (c.offsetParent !== null) { bottom = Math.max(bottom, c.offsetTop + c.offsetHeight); } });
		return bottom + parseFloat(getComputedStyle(box).paddingBottom || 0) > box.clientHeight + 1;
	}
	function fitter(box, tooBig) {
		return function () {
			var h = window.innerHeight;
			if (h < maxH - 80 || (lastH && Math.abs(h - lastH) < 80)) { return; } // clavier ouvert / refermé : on ne touche à rien
			maxH = Math.max(maxH, h); lastH = h;
			H.classList.remove('dzn-c1', 'dzn-c2', 'dzn-c3');
			for (var lv = 1; lv <= 3 && tooBig(box); lv++) { H.classList.add('dzn-c' + lv); }
		};
	}

	// Seul l'écran de l'appli reste : les autres blocs de la page (en-tête, pied de page, marges) sont masqués
	function isolate(box) {
		var root = box.closest('.elementor') || document.body, e = box;
		while (e && e !== root && e.parentElement) {
			all(e.parentElement.children).forEach(function (c) { if (c !== e && !/^(SCRIPT|STYLE|LINK|TEMPLATE|NOSCRIPT)$/.test(c.tagName)) { c.classList.add('dzn-off'); } });
			e = e.parentElement;
		}
	}

	function background(boosters) {
		if (document.querySelector('body > .dzn-bg')) { return; }
		var b = el('div', 'dzn-bg', '<div class="dzn-ceil-w"><div class="dzn-ceil"></div></div><div class="dzn-halo"></div><div class="dzn-floor-w"><div class="dzn-floor"></div><div class="dzn-horizon"></div></div>');
		b.setAttribute('aria-hidden', 'true');
		if (boosters) {
			// Boosters qui tombent, comme sur la version ordinateur, en plus petit (x, durée, départ, taille, rotation, flou)
			[['6%', 30, 0, 0.7, 15, 2], ['84%', 26, -7, 0.75, -20, 2], ['26%', 20, -3, 0.9, -10, 1], ['60%', 24, -15, 0.8, 8, 1],
				['12%', 15, -5, 1.1, -5, 0], ['72%', 17, -11, 1.15, 22, 0], ['44%', 28, -20, 0.65, -14, 2.5]].forEach(function (f) {
				var i = el('img', 'dzn-fall'); i.alt = ''; i.src = BOOSTER;
				i.style.cssText = '--x:' + f[0] + ';--d:' + f[1] + 's;--dl:' + f[2] + 's;--s:' + f[3] + ';--r:' + f[4] + 'deg' + (f[5] ? ';filter:blur(' + f[5] + 'px)' : '');
				b.appendChild(i);
			});
		}
		document.body.insertBefore(b, document.body.firstChild);
	}
	function logo() {
		var img = document.querySelector('.dzn-auth-logo');
		var d = el('div', 'dzn-logo', '<img alt="TCG DropZone" src="' + (img && img.currentSrc ? img.currentSrc : LOGO) + '">');
		return d;
	}
	function legal(box) {
		var l = document.querySelector('.dzn-legal-line');
		if (!l) { l = el('p', 'dzn-legal-line', '<a href="/mentions-legales/">Mentions légales</a> · <a href="/politique-de-confidentialite/">Confidentialité</a> · <a href="/CGV/">CGV</a>'); }
		l.classList.add('dzn-legal');
		box.appendChild(l);
	}
	function setLabel(input, text, placeholder) {
		if (!input) { return; }
		var l = input.id ? document.querySelector('label[for="' + input.id + '"]') : null;
		if (!l) { var w = input.closest('.dz-input-field, .dz-field'); l = w ? w.querySelector('label') : null; }
		if (l && text) { l.innerHTML = text; }
		if (placeholder != null) { input.setAttribute('placeholder', placeholder); }
	}

	/* =============== Connexion =============== */
	function initLogin(form) {
		var vp = form.closest('.dz-cyber-auth-viewport'), card = form.closest('.dz-secure-cockpit');
		if (!vp || !card) { return; }
		background(true);
		var head = el('div', 'dzn-head');
		head.appendChild(logo());
		head.appendChild(el('h1', 'dzn-h1', 'Content de<span>te revoir</span>'));
		head.appendChild(el('p', 'dzn-sub', 'Ton pass borne, tes DropCoins et tes boosters t’attendent.'));
		vp.insertBefore(head, card);

		setLabel(document.getElementById('user_login'), 'E-mail ou identifiant', 'ton e-mail ou ton pseudo');
		setLabel(document.getElementById('user_pass'), 'Mot de passe', '••••••••');
		var rem = form.querySelector('.dz-remember-me');
		if (rem) {
			var done = false;
			all(rem.childNodes).forEach(function (n) { if (n.nodeType === 3 && n.nodeValue.trim()) { n.nodeValue = done ? '' : ' Rester connecté'; done = true; } });
		}

		var create = vp.querySelector('.dz-login-footer a');
		var gold = el('a', 'dzn-gold', GIFT + '<span>Créer mon compte · 1 booster offert</span>');
		gold.href = create ? create.href : '/rejoindre-la-zone/';
		card.parentNode.insertBefore(gold, card.nextSibling);
		legal(vp);

		// Juste après une inscription : écran Bienvenue (le compte s'active avec le lien reçu par e-mail).
		var t = 0;
		try { t = parseInt(sessionStorage.getItem(KEY) || '0', 10); } catch (e) { t = 0; }
		if (t && Date.now() - t < 15 * 60 * 1000 && !/[?&]login_error=/.test(location.search)) { welcome(); }
		isolate(vp);
		return fitter(vp, overflows);
	}

	function welcome() {
		try { sessionStorage.removeItem(KEY); } catch (e) { /* rien */ }
		var w = el('div', 'dzn-welcome');
		w.setAttribute('role', 'dialog'); w.setAttribute('aria-modal', 'true'); w.setAttribute('aria-labelledby', 'dzn-w-t');
		w.innerHTML = '<div class="dzn-bg" aria-hidden="true"><div class="dzn-ceil-w"><div class="dzn-ceil"></div></div><div class="dzn-floor-w"><div class="dzn-floor"></div><div class="dzn-horizon"></div></div></div>' +
			'<div class="dzn-wb"><img alt="" src="' + BOOSTER + '"></div>' +
			'<p class="dzn-wgain">+1 booster digital</p>' +
			'<h1 class="dzn-h1" id="dzn-w-t">Bienvenue<span>dans la zone</span></h1>' +
			'<p class="dzn-wtext">Ton compte est créé. Ouvre le lien qu’on vient de t’envoyer par e-mail pour l’activer, puis connecte-toi : ton booster digital t’attend.</p>' +
			'<p class="dzn-wtext dzn-wtag">Chez TCG DropZone, un booster s’ouvre deux fois.</p>' +
			'<p class="dzn-wsmall">Pas d’e-mail ? Regarde dans tes spams.</p>' +
			'<button type="button" class="dzn-next">Me connecter ' + ARROW + '</button>';
		var bg = w.querySelector('.dzn-bg');
		for (var i = 0; i < 14; i++) {
			var p = el('i', 'dzn-p'), s = 3 + Math.round(Math.random() * 3);
			p.style.cssText = 'left:' + Math.round(Math.random() * 100) + '%;width:' + s + 'px;height:' + s + 'px;background:#ffc233;box-shadow:0 0 8px #ffb000;animation-duration:' + (5 + Math.random() * 3).toFixed(1) + 's;animation-delay:-' + (Math.random() * 6).toFixed(1) + 's';
			bg.appendChild(p);
		}
		document.body.appendChild(w);
		w.querySelector('.dzn-next').addEventListener('click', function () {
			w.classList.add('dzn-out');
			setTimeout(function () { w.remove(); var u = document.getElementById('user_login'); if (u) { u.focus(); } }, 350);
		});
	}

	/* =============== Inscription en 4 étapes =============== */
	var STEPS = [
		['Crée ton compte', '1 booster offert'],
		['Ton profil', 'Présente-toi'],
		['Tes goûts', 'Ton jeu, tes bonus'],
		['Dernière étape', 'Tes bonus']
	];
	var TCG = { pokemon: 'Pokémon', one_piece: 'One Piece', lorcana: 'Lorcana', yu_gi_oh: 'Yu-Gi-Oh!', magic: 'Magic', autre: 'Autre' };
	var KNOWN = { borne: 'Une borne en magasin', reseaux: 'Réseaux sociaux', proches: 'Bouche-à-oreille', pub: 'Pub en ligne' };

	function initRegister(form) {
		var box = form.closest('.glass-terminal-container') || form.parentNode;
		var wrap = form.closest('#agent-registration-wrapper') || box;
		background(false);
		var cur = 1, steps = [];

		// En-tête : retour, « Étape n sur 4 », barre de progression, titre
		var top = el('div', 'dzn-regtop', '<div class="dzn-top"><button type="button" class="dzn-back" aria-label="Retour">' + BACK + '</button><span class="dzn-stepno"></span><span style="width:34px" aria-hidden="true"></span></div><div class="dzn-prog" aria-hidden="true"><i></i><i></i><i></i><i></i></div>');
		var h1 = el('h1', 'dzn-h1');
		box.insertBefore(top, form);
		box.insertBefore(h1, form);
		var stepno = top.querySelector('.dzn-stepno'), bars = all(top.querySelectorAll('.dzn-prog i')), back = top.querySelector('.dzn-back');

		// Les 4 étapes
		var grid = form.querySelector('.dz-form-grid');
		for (var i = 1; i <= 4; i++) {
			var s = el('div', 'dzn-step ' + (i < 4 ? 'dzn-step-card' : 'dzn-step-4'));
			s.setAttribute('data-step', String(i));
			form.insertBefore(s, grid || form.firstChild);
			steps.push(s);
		}
		function put(n, node) { if (node) { steps[n - 1].appendChild(node); } }
		put(1, field('dz_email')); put(1, field('dz_username')); put(1, field('dz_password')); put(1, field('dz_password_confirm'));
		put(2, field('dz_avatar'));
		var fn = field('dz_firstname'), ln = field('dz_lastname');
		if (fn && ln) { var pair = el('div', 'dzn-pair'); pair.appendChild(fn); pair.appendChild(ln); put(2, pair); } else { put(2, fn); put(2, ln); }
		put(2, field('dz_birthdate')); put(2, field('dz_phone'));
		put(3, field('dz_favorite_tcg')); put(3, field('dz_fav_character')); put(3, field('dz_how_known'));
		if (grid) { all(grid.children).forEach(function (c) { steps[3].appendChild(c); }); } // champ inconnu : dernière étape
		put(4, form.querySelector('.dzrf-su'));
		put(4, form.querySelector('.dzcl-su'));
		var checks = form.querySelector('.dz-checkbox-group');
		all(form.children).forEach(function (c) {
			if (steps.indexOf(c) < 0 && c !== grid && c !== checks && !c.matches('input[type="hidden"], .dz-submit-container')) { steps[3].appendChild(c); }
		});
		put(4, checks);
		if (grid) { grid.style.display = 'none'; }
		// Blocs ajoutés au formulaire après coup par d'autres modules (parrainage, carte liée…) : dernière étape, avant les cases à cocher
		function adopt(c) {
			if (c.nodeType !== 1 || steps.indexOf(c) >= 0 || c === grid || c === nav || c.matches('input[type="hidden"], .dz-submit-container')) { return; }
			if (checks && checks.parentNode === steps[3]) { steps[3].insertBefore(c, checks); } else { steps[3].appendChild(c); }
		}
		function order() { var r = steps[3].querySelector('.dzrf-su'), c = steps[3].querySelector('.dzcl-su'); if (r && c && (r.compareDocumentPosition(c) & 2)) { steps[3].insertBefore(r, c); } } // parrainage d'abord
		new MutationObserver(function (ms) { ms.forEach(function (m) { all(m.addedNodes).forEach(adopt); }); order(); }).observe(form, { childList: true });
		order();

		// Bas d'écran : message d'erreur du serveur, Continuer / Créer mon compte, déjà un compte
		var nav = el('div', 'dzn-nav');
		var alertBox = document.getElementById('dz-registration-alert-container');
		if (alertBox) { nav.appendChild(alertBox); }
		var next = el('button', 'dzn-next', 'Continuer ' + ARROW); next.type = 'button';
		nav.appendChild(next);
		var subWrap = form.querySelector('.dz-submit-container'), sub = document.getElementById('dz-submit-button');
		if (subWrap) { nav.appendChild(subWrap); }
		var ll = form.querySelector('.dz-login-link'), loginHref = ll ? ll.href : '/login/';
		var already = el('p', 'dzn-login', 'Déjà un compte ? <a href="' + loginHref + '">Me connecter</a>');
		nav.appendChild(already);
		form.appendChild(nav);

		// Textes et aides
		function label(name, text, opt) { var f = field(name), l = f && f.querySelector(':scope > label'); if (l) { l.innerHTML = text + (opt ? ' <em class="dzn-opt">facultatif</em>' : ''); } }
		function help(name, text) { var f = field(name); if (!f) { return; } var h = f.querySelector('.dz-field-explain') || f.appendChild(el('span', 'dz-field-explain')); h.textContent = text; }
		function ph(name, text) { var i = q(name); if (i) { i.setAttribute('placeholder', text); } }
		label('dz_email', 'E-mail'); ph('dz_email', 'ton@email.fr');
		label('dz_username', 'Identifiant'); ph('dz_username', 'Ex : Loulou_34'); help('dz_username', 'Ton pseudo dans les classements et sur ton pass.');
		label('dz_password', 'Mot de passe'); ph('dz_password', '••••••••');
		label('dz_avatar', 'Photo de profil', true);
		var fb = form.querySelector('.dz-file-btn'); if (fb) { fb.textContent = '+ Ajouter une photo'; }
		label('dz_firstname', 'Prénom'); ph('dz_firstname', 'Ex : Jean'); label('dz_lastname', 'Nom'); ph('dz_lastname', 'Ex : Gliet');
		label('dz_birthdate', 'Date de naissance');
		label('dz_phone', 'Téléphone', true); ph('dz_phone', '06 12 34 56 78'); help('dz_phone', 'Pour tes alertes de drops par SMS avant la rupture.');
		label('dz_favorite_tcg', 'Ton TCG préféré'); help('dz_favorite_tcg', 'Pour personnaliser tes bonus de paliers.');
		label('dz_fav_character', 'Ton personnage favori'); ph('dz_fav_character', 'Ex : Pikachu');
		label('dz_how_known', 'Comment tu nous as connus ?');
		function relabel(name, text) {
			var i = q(name), l = i && i.closest('label');
			if (!l) { return; }
			all(l.childNodes).forEach(function (n) { if (n.nodeType === 3) { l.removeChild(n); } });
			l.appendChild(el('span', 'dzn-cbt', text));
		}
		relabel('dz_accept_cgv', 'J’accepte les conditions générales de vente et d’utilisation');
		relabel('dz_subscribe_newsletter_email', 'Je veux recevoir les actus du réseau et les jeux concours par e-mail');
		relabel('dz_subscribe_newsletter_sms', 'Je veux recevoir les alertes de recharge et de drops par SMS');

		// Mot de passe + confirmation (comme sur le site), règles et correspondance en direct
		var pw = document.getElementById('dz_pass_input') || q('dz_password'), cf = document.getElementById('dz_confirm_input') || q('dz_password_confirm');
		label('dz_password_confirm', 'Confirme ton mot de passe'); ph('dz_password_confirm', '••••••••');
		if (cf) { cf.setAttribute('autocomplete', 'new-password'); }
		var rules = el('div', 'dzn-rules', '<span class="dzn-rule" data-r="len">8 caractères</span><span class="dzn-rule" data-r="up">1 majuscule</span><span class="dzn-rule" data-r="num">1 chiffre</span>');
		var same = el('div', 'dzn-rules', '<span class="dzn-rule" data-r="same">Identiques</span>');
		if (pw) { pw.closest('.dz-field').appendChild(rules); }
		if (cf) { cf.closest('.dz-field').appendChild(same); }
		function pwOk(v) { return v.length >= 8 && /[A-Z]/.test(v) && /[0-9]/.test(v); }
		function syncPw() {
			if (!pw) { return; }
			var v = pw.value;
			rules.querySelector('[data-r="len"]').classList.toggle('ok', v.length >= 8);
			rules.querySelector('[data-r="up"]').classList.toggle('ok', /[A-Z]/.test(v));
			rules.querySelector('[data-r="num"]').classList.toggle('ok', /[0-9]/.test(v));
			if (cf) { same.querySelector('[data-r="same"]').classList.toggle('ok', !!v && cf.value === v); }
		}
		[pw, cf].forEach(function (i) { if (i) { i.addEventListener('input', syncPw); i.addEventListener('change', syncPw); } });
		setTimeout(syncPw, 300);
		// Œil des mots de passe : icône dessinée (au lieu de l'emoji), même comportement
		var EYE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>';
		var EYE_OFF = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 3l18 18M10.6 5.1A10.6 10.6 0 0112 5c6.4 0 10 7 10 7a17 17 0 01-3.2 4.2M6.6 6.6C3.9 8.4 2 12 2 12s3.6 7 10 7c1.7 0 3.2-.5 4.5-1.2M9.9 9.9a3 3 0 004.2 4.2"/></svg>';
		[pw, cf].forEach(function (inp) {
			var eye = inp && inp.closest('.dz-field').querySelector('.dz-toggle-password');
			if (!eye) { return; }
			eye.removeAttribute('onclick');
			eye.classList.add('dzn-toggle-svg');
			eye.setAttribute('role', 'button'); eye.setAttribute('tabindex', '0'); eye.setAttribute('aria-label', 'Afficher le mot de passe');
			eye.innerHTML = EYE;
			var flip = function () { var show = inp.type === 'password'; inp.type = show ? 'text' : 'password'; eye.innerHTML = show ? EYE_OFF : EYE; eye.setAttribute('aria-label', show ? 'Masquer le mot de passe' : 'Afficher le mot de passe'); };
			eye.addEventListener('click', flip);
			eye.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); flip(); } });
		});

		// Listes de choix en pastilles (la liste d'origine reste dans le formulaire, cachée)
		function chips(name, names) {
			var sel = q(name);
			if (!sel) { return; }
			var box2 = el('div', 'dzn-chips');
			box2.setAttribute('role', 'group');
			all(sel.options).forEach(function (o) {
				if (!o.value) { return; }
				var b = el('button', 'dzn-chip'); b.type = 'button'; b.textContent = names[o.value] || o.textContent; b.setAttribute('data-v', o.value);
				b.setAttribute('aria-pressed', sel.value === o.value ? 'true' : 'false');
				b.addEventListener('click', function () {
					sel.value = o.value;
					sel.dispatchEvent(new Event('change', { bubbles: true }));
					all(box2.children).forEach(function (c) { c.setAttribute('aria-pressed', c === b ? 'true' : 'false'); });
					clearErr(sel.closest('.dz-field'));
				});
				box2.appendChild(b);
			});
			sel.classList.add('dzn-hide-native'); sel.tabIndex = -1; sel.setAttribute('aria-hidden', 'true');
			sel.parentNode.insertBefore(box2, sel.nextSibling);
		}
		chips('dz_favorite_tcg', TCG);
		chips('dz_how_known', KNOWN);

		// Vérification de chaque étape avant de passer à la suivante
		function err(f, msg) {
			if (!f) { return; }
			f.classList.add('dzn-bad');
			var i = f.querySelector('input:not([type="hidden"]), select');
			if (i) { i.classList.add('dzn-invalid'); }
			var m = f.querySelector('.dzn-err-msg') || f.appendChild(el('span', 'dzn-err-msg'));
			m.textContent = msg;
		}
		function clearErr(f) {
			if (!f || !f.classList.contains('dzn-bad')) { return; }
			f.classList.remove('dzn-bad');
			all(f.querySelectorAll('.dzn-invalid')).forEach(function (i) { i.classList.remove('dzn-invalid'); });
			var m = f.querySelector('.dzn-err-msg'); if (m) { m.remove(); }
		}
		var CHECK = {
			1: [['dz_email', function (i) { return !i.value.trim() ? 'Ton e-mail est requis.' : (i.checkValidity() ? '' : 'Cet e-mail n’a pas l’air valide.'); }],
				['dz_username', 'Choisis un identifiant.'],
				['dz_password', function (i) { return pwOk(i.value) ? '' : 'Il faut au moins 8 caractères, 1 majuscule et 1 chiffre.'; }],
				['dz_password_confirm', function (i) { return !i.value ? 'Confirme ton mot de passe.' : (pw && i.value !== pw.value ? 'Les deux mots de passe ne sont pas identiques.' : ''); }]],
			2: [['dz_firstname', 'Ton prénom est requis.'], ['dz_lastname', 'Ton nom est requis.'], ['dz_birthdate', 'Ta date de naissance est requise.']],
			3: [['dz_favorite_tcg', 'Choisis ton TCG préféré.'], ['dz_fav_character', 'Dis-nous ton personnage favori.'], ['dz_how_known', 'Dis-nous comment tu nous as connus.']]
		};
		function valid(n) {
			var first = null;
			(CHECK[n] || []).forEach(function (c) {
				var i = q(c[0]);
				if (!i) { return; }
				var msg = typeof c[1] === 'function' ? c[1](i) : (String(i.value || '').trim() ? '' : c[1]);
				if (msg) { err(i.closest('.dz-field'), msg); first = first || i; } else { clearErr(i.closest('.dz-field')); }
			});
			if (first) {
				var target = first.classList.contains('dzn-hide-native') ? first.parentNode.querySelector('.dzn-chip') : first;
				if (target) { target.focus(); }
				return false;
			}
			// Champ ajouté par un autre module et obligatoire : message du navigateur
			var other = all(steps[n - 1].querySelectorAll('input, select, textarea')).filter(function (i) { return !i.disabled && i.type !== 'hidden' && !i.checkValidity(); })[0];
			if (other) { if (other.reportValidity) { other.reportValidity(); } return false; }
			return true;
		}
		form.addEventListener('input', function (e) { var f = e.target.closest && e.target.closest('.dz-field'); if (f) { clearErr(f); } });
		form.addEventListener('change', function (e) { var f = e.target.closest && e.target.closest('.dz-field, .dz-checkbox-group'); if (f) { clearErr(f); } });

		function show(n) {
			cur = n;
			steps.forEach(function (s, k) { s.classList.toggle('on', k === n - 1); });
			steps[n - 1].classList.add('dzn-step-anim'); replay(steps[n - 1]);
			stepno.textContent = 'ÉTAPE ' + n + ' SUR 4';
			bars.forEach(function (b, k) { b.classList.toggle('on', k < n); });
			h1.innerHTML = STEPS[n - 1][0] + '<span>' + STEPS[n - 1][1] + '</span>';
			replay(h1);
			next.hidden = n === 4;
			if (subWrap) { subWrap.hidden = n !== 4; }
			already.hidden = n !== 1;
			window.scrollTo(0, 0);
		}
		function go(n) { history.pushState({ dzn: n }, '', '#etape-' + n); show(n); }
		next.addEventListener('click', function () { if (valid(cur)) { go(cur + 1); } });
		back.addEventListener('click', function () {
			if (cur === 1) { location.href = loginHref; return; }
			if (history.state && history.state.dzn) { history.back(); } else { show(cur - 1); }
		});
		window.addEventListener('popstate', function (e) {
			var n = (e.state && e.state.dzn) || 1;
			if (n > cur && !valid(cur)) { history.replaceState({ dzn: cur }, '', cur > 1 ? '#etape-' + cur : location.pathname + location.search); return; }
			show(n);
		});
		if (/^#etape-/.test(location.hash)) { history.replaceState(null, '', location.pathname + location.search); }

		// Touche Entrée : champ suivant, puis étape suivante (jamais d'envoi avant la dernière étape)
		form.addEventListener('keydown', function (e) {
			if (e.key !== 'Enter' || cur === 4 || !e.target.matches('input')) { return; }
			e.preventDefault();
			var ins = all(steps[cur - 1].querySelectorAll('input:not([type="hidden"]):not([type="file"]):not([type="checkbox"])')).filter(function (i) { return i.tabIndex !== -1 && i.offsetParent; });
			var k = ins.indexOf(e.target);
			if (k >= 0 && k < ins.length - 1) { ins[k + 1].focus(); } else { next.click(); }
		});
		document.addEventListener('submit', function (e) {
			if (e.target !== form) { return; }
			if (cur < 4) { e.preventDefault(); e.stopImmediatePropagation(); next.click(); return; }
			try { sessionStorage.setItem(KEY, String(Date.now())); } catch (x) { /* rien */ }
		}, true);

		// Conditions générales : message clair au lieu de la bulle du navigateur
		var cgv = q('dz_accept_cgv');
		if (sub && cgv) {
			sub.addEventListener('click', function (e) {
				if (!cgv.checked) {
					e.preventDefault();
					var g = cgv.closest('.dz-checkbox-group');
					g.classList.add('dzn-bad');
					var m = g.querySelector('.dzn-err-msg') || g.appendChild(el('span', 'dzn-err-msg'));
					m.textContent = 'Accepte les conditions générales pour créer ton compte.';
				}
			});
			cgv.addEventListener('change', function () { clearErr(cgv.closest('.dz-checkbox-group')); });
		}

		// Bouton final : même bouton d'envoi qu'avant, textes de l'appli
		if (sub) {
			sub.textContent = 'Créer mon compte';
			new MutationObserver(function () {
				var t = sub.textContent;
				if (/inscrire/i.test(t)) { sub.textContent = 'Créer mon compte'; } else if (/Traitement/i.test(t)) { sub.textContent = 'Création en cours…'; }
			}).observe(sub, { childList: true, characterData: true, subtree: true });
		}

		// Refus du serveur (e-mail ou identifiant déjà pris…) : on revient à l'étape concernée
		if (alertBox) {
			new MutationObserver(function () {
				if (!alertBox.querySelector('.dz-reg-alert-danger')) { return; }
				try { sessionStorage.removeItem(KEY); } catch (x) { /* rien */ }
				if (cur > 1 && /e-?mail|identifiant|pseudo|utilisateur|mot de passe/i.test(alertBox.textContent)) { history.go(-(cur - 1)); }
			}).observe(alertBox, { childList: true });
		}

		show(1);
		isolate(wrap);
		// Le resserrage est choisi pour l'étape la plus haute : la taille ne change pas d'une étape à l'autre
		return fitter(wrap, function (box) {
			var big = false;
			steps.forEach(function (st, k) {
				steps.forEach(function (o, j) { o.classList.toggle('on', j === k); });
				next.hidden = k === 3; if (subWrap) { subWrap.hidden = k !== 3; } already.hidden = k !== 0;
				if (overflows(box)) { big = true; }
			});
			steps.forEach(function (o, j) { o.classList.toggle('on', j === cur - 1); });
			next.hidden = cur === 4; if (subWrap) { subWrap.hidden = cur !== 4; } already.hidden = cur !== 1;
			return big;
		});
	}

	var login = document.getElementById('dz-cyber-form');
	var reg = document.getElementById('dz-custom-register-form');
	var fit = null;
	try {
		if (reg) { fit = initRegister(reg); } else if (login) { fit = initLogin(login); }
	} catch (e) { ready(); throw e; }
	function settle() { try { if (fit) { fit(); } } finally { ready(); } }
	var dom = document.readyState === 'loading' ? new Promise(function (r) { document.addEventListener('DOMContentLoaded', r); }) : Promise.resolve();
	var fonts = document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve();
	Promise.all([dom, fonts]).then(function () { setTimeout(settle, 0); }, settle);
	window.addEventListener('resize', function () { if (fit) { fit(); } });
	window.addEventListener('orientationchange', function () { maxH = 0; lastH = 0; });
})();
