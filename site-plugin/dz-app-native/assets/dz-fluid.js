/* DropZone — « Mon compte » sur téléphone, version fluide (08/12/2026).
   Ajoute deux petits calques que la feuille dz-fluid.css anime par simple déplacement :
   le liseré qui tourne autour de la carte d'XP et le reflet de la jauge d'XP.
   Ils sont remis en place si l'appli redessine la carte (gain d'XP, changement de thème). */
(function () {
	'use strict';
	var doc = document, H = doc.documentElement;

	function each(sel, fn) { var l = doc.querySelectorAll(sel); for (var i = 0; i < l.length; i++) { fn(l[i]); } }
	function add(host, cls, html) {
		for (var c = host.firstElementChild; c; c = c.nextElementSibling) { if (c.classList.contains(cls)) { return; } }
		var e = doc.createElement('i');
		e.className = cls;
		e.setAttribute('aria-hidden', 'true');
		if (html) { e.innerHTML = html; }
		host.appendChild(e);
	}
	function run() {
		if (!H.classList.contains('dzm')) { return; }
		each('.dzm-xp', function (h) { add(h, 'dzf-ring', '<b></b>'); });
		each('.tcg-xp-bar__track', function (t) { add(t, 'dzf-xpshine'); });
	}

	// Une seule vérification par image, et seulement quand des éléments sont ajoutés (pas pour l'horloge qui change chaque seconde)
	var queued = false;
	function later() { if (queued) { return; } queued = true; requestAnimationFrame(function () { queued = false; run(); }); }
	function start() {
		run();
		new MutationObserver(function (ms) {
			for (var i = 0; i < ms.length; i++) {
				var a = ms[i].addedNodes;
				for (var j = 0; j < a.length; j++) { if (a[j].nodeType === 1) { later(); return; } }
			}
		}).observe(doc.body, { childList: true, subtree: true });
	}
	if (doc.readyState === 'loading') { doc.addEventListener('DOMContentLoaded', start); } else { start(); }
})();
