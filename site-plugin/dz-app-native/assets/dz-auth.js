/* DropZone App native — pages Connexion et Inscription : ordre logique des champs, saisie
   adaptée au téléphone (remplissage automatique, clavier e-mail/téléphone, pas de majuscule forcée). */
(function () {
	'use strict';
	function set(el, attrs) { if (!el) { return; } Object.keys(attrs).forEach(function (k) { if (!el.hasAttribute(k) || k === 'autocomplete') { el.setAttribute(k, attrs[k]); } }); }
	function q(name, root) { return (root || document).querySelector('[name="' + name + '"]'); }

	/* --- Inscription --- */
	var reg = document.getElementById('dz-custom-register-form');
	if (reg) {
		var grid = reg.querySelector('.dz-form-grid');
		var ORDER = ['dz_firstname', 'dz_lastname', 'dz_username', 'dz_email', 'dz_password', 'dz_password_confirm', 'dz_birthdate', 'dz_phone', 'dz_favorite_tcg', 'dz_fav_character', 'dz_how_known', 'dz_avatar'];
		if (grid) {
			var seen = [];
			ORDER.forEach(function (n) {
				var inp = q(n, grid), f = inp && inp.closest('.dz-field');
				if (f && f.parentNode === grid) { grid.appendChild(f); seen.push(f); }
			});
			// Champs ajoutés par d'autres modules : gardés après, dans leur ordre d'origine.
			Array.prototype.slice.call(grid.children).forEach(function (c) { if (seen.indexOf(c) < 0) { grid.appendChild(c); } });
		}
		set(q('dz_firstname'), { autocomplete: 'given-name', autocapitalize: 'words', enterkeyhint: 'next' });
		set(q('dz_lastname'), { autocomplete: 'family-name', autocapitalize: 'words', enterkeyhint: 'next' });
		set(q('dz_username'), { autocomplete: 'username', autocapitalize: 'none', autocorrect: 'off', spellcheck: 'false', enterkeyhint: 'next' });
		set(q('dz_email'), { autocomplete: 'email', inputmode: 'email', autocapitalize: 'none', autocorrect: 'off', spellcheck: 'false', enterkeyhint: 'next' });
		set(q('dz_password'), { autocomplete: 'new-password', enterkeyhint: 'next' });
		set(q('dz_password_confirm'), { autocomplete: 'new-password', enterkeyhint: 'next' });
		set(q('dz_birthdate'), { autocomplete: 'bday' });
		set(q('dz_phone'), { autocomplete: 'tel', inputmode: 'tel', enterkeyhint: 'next' });
		set(q('dz_fav_character'), { autocapitalize: 'words', enterkeyhint: 'done' });
	}

	/* --- Connexion --- */
	var login = document.getElementById('dz-cyber-form');
	if (login) {
		var u = login.querySelector('input[name="log"], input[type="text"], input[type="email"]');
		var p = login.querySelector('input[type="password"]');
		set(u, { autocomplete: 'username', autocapitalize: 'none', autocorrect: 'off', spellcheck: 'false', enterkeyhint: 'next' });
		set(p, { autocomplete: 'current-password', enterkeyhint: 'go' });
	}

	/* --- En-tête compact : le bloc qui contient le logo et le menu, au-dessus du formulaire --- */
	var form = reg || login;
	if (form) {
		var menu = document.querySelector('.elementor-widget-ekit-nav-menu');
		var top = menu ? menu.closest('.e-con, .elementor-section, .elementor-container') : null;
		if (top && !top.contains(form)) {
			top.classList.add('dzn-auth-top');
			Array.prototype.forEach.call(top.children, function (c) {
				if (!c.matches('button, a, input, img, svg, [role="button"], [class*="menu"]') && !c.querySelector('img, svg, button, a, input, [class*="menu"]') && !c.textContent.trim()) { c.classList.add('dzn-auth-void'); }
			});
			var logo = top.querySelector('img');
			if (logo) { logo.classList.add('dzn-auth-logo'); }
		}
		// Ligne légale (visible seulement dans l'appli, où le pied de page du site est masqué)
		var box = form.closest('#agent-registration-wrapper, .dz-cyber-auth-viewport') || form.parentNode; // après le bloc centré, jamais dedans
		if (box && !document.querySelector('.dzn-legal-line')) {
			var l = document.createElement('p');
			l.className = 'dzn-legal-line';
			l.innerHTML = '<a href="/mentions-legales/">Mentions légales</a> · <a href="/politique-de-confidentialite/">Confidentialité</a> · <a href="/CGV/">CGV</a>';
			box.parentNode.insertBefore(l, box.nextSibling);
		}
	}

	/* --- Textes au tutoiement (règle de la marque), y compris ceux ajoutés après le chargement --- */
	var COPY = [
		[/Identifiez-vous pour accéder au réseau/i, 'Identifie-toi pour accéder au réseau'],
		[/Inscrivez-vous et créez votre compte dès maintenant afin de profiter de bonus exclusifs\.?/i, 'Crée ton compte gratuit : ton pass borne, tes DropCoins et un booster digital offert dès l\'inscription.']
	];
	function tu(root) {
		var w = document.createTreeWalker(root || document.body, NodeFilter.SHOW_TEXT, null), n;
		while ((n = w.nextNode())) {
			for (var i = 0; i < COPY.length; i++) { if (COPY[i][0].test(n.nodeValue)) { n.nodeValue = n.nodeValue.replace(COPY[i][0], COPY[i][1]); } }
		}
	}
	if (form) {
		tu();
		var mo = new MutationObserver(function () { tu(); });
		mo.observe(document.body, { childList: true, subtree: true, characterData: true });
		setTimeout(function () { mo.disconnect(); }, 8000);
	}
})();
