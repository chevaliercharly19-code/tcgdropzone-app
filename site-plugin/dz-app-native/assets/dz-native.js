/* DropZone App native 1.0.0
 * 1) Partout : « Supprimer mon compte » sous « Se déconnecter » (Profil de l'appli et menu du site).
 * 2) Dans l'appli des stores uniquement (pont Capacitor présent) : notifications, pass gardé
 *    sur le téléphone, luminosité maximale sur le pass, vibrations natives, liens GPS. */
(function () {
	'use strict';
	// Page affichée dans un écran du hub (Le concept, FAQ, Contact) : le hub gère déjà tout
	try { if (window.self !== window.top) { return; } } catch (e) { return; }
	var C = window.DZNative || {};
	var cap = window.Capacitor || null;
	var NATIVE = !!(cap && typeof cap.isNativePlatform === 'function' && cap.isNativePlatform() && typeof cap.nativePromise === 'function');
	var PLATFORM = NATIVE && cap.getPlatform ? cap.getPlatform() : 'web';
	var LOGGED = String(C.logged) === '1';

	function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
	function call(plugin, method, opts) {
		if (!NATIVE) { return Promise.reject(new Error('web')); }
		try { return cap.nativePromise(plugin, method, opts || {}); } catch (e) { return Promise.reject(e); }
	}
	function rest(path, body) {
		return fetch((C.rest || '/wp-json/dz-app/v1/') + path, {
			method: 'POST',
			credentials: 'same-origin',
			headers: Object.assign({ 'Content-Type': 'application/json', 'Accept': 'application/json' }, C.nonce ? { 'X-WP-Nonce': C.nonce } : {}),
			body: JSON.stringify(body || {})
		}).then(function (r) {
			return r.json().catch(function () { return {}; }).then(function (j) {
				if (!r.ok) { var e = new Error(j && j.message ? j.message : 'Erreur ' + r.status); e.status = r.status; throw e; }
				return j;
			});
		});
	}
	function store(k, v) { try { if (v === null) { localStorage.removeItem(k); } else { localStorage.setItem(k, v); } } catch (e) {} }
	function read(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }

	/* ================================================================== */
	/*  Suppression du compte (site et appli)                              */
	/* ================================================================== */

	var sheet = null;
	function closeSheet() {
		if (!sheet) { return; }
		var s = sheet; sheet = null;
		s.classList.remove('in');
		document.documentElement.classList.remove('dzn-lock');
		setTimeout(function () { s.remove(); }, 240);
	}
	function openDelete() {
		closeSheet();
		sheet = document.createElement('div');
		sheet.className = 'dzn-sheet';
		sheet.innerHTML = '<div class="dzn-scrim" data-dzn-close></div>' +
			'<form class="dzn-panel" role="dialog" aria-modal="true" aria-labelledby="dzn-del-t" novalidate>' +
				'<button type="button" class="dzn-x" data-dzn-close aria-label="Fermer">×</button>' +
				'<h2 id="dzn-del-t">Supprimer mon compte</h2>' +
				'<p>C\'est définitif. Tout ce qui est lié à ton compte est effacé :</p>' +
				'<ul><li>tes <b>DropCoins</b>, tes <b>boosters digitaux</b> non ouverts, ton XP et tes thèmes ;</li>' +
				'<li>ton <b>pass borne</b> et ta <b>carte bancaire liée</b> (les achats en borne ne te rapporteront plus rien) ;</li>' +
				'<li>tes tickets de tombola et ton parrainage en cours.</li></ul>' +
				'<p class="dzn-fine">Les ventes déjà faites en borne restent dans notre comptabilité, sans lien avec toi.</p>' +
				'<label>Ton mot de passe<input type="password" name="password" autocomplete="current-password" required></label>' +
				'<label>Écris <b>SUPPRIMER</b> pour confirmer<input type="text" name="confirm" autocomplete="off" autocapitalize="characters" spellcheck="false" required></label>' +
				'<p class="dzn-err" role="alert" hidden></p>' +
				'<button type="submit" class="dzn-danger">Supprimer définitivement</button>' +
				'<button type="button" class="dzn-ghost" data-dzn-close>Annuler</button>' +
			'</form>';
		document.body.appendChild(sheet);
		document.documentElement.classList.add('dzn-lock');
		requestAnimationFrame(function () { sheet && sheet.classList.add('in'); });
		var form = sheet.querySelector('form'), err = sheet.querySelector('.dzn-err'), btn = sheet.querySelector('.dzn-danger');
		sheet.addEventListener('click', function (e) { if (e.target.closest('[data-dzn-close]')) { e.preventDefault(); closeSheet(); } });
		form.addEventListener('submit', function (e) {
			e.preventDefault();
			var pwd = form.password.value, conf = form.confirm.value.trim().toUpperCase();
			err.hidden = true;
			if (!pwd) { err.textContent = 'Entre ton mot de passe.'; err.hidden = false; return; }
			if (conf !== 'SUPPRIMER') { err.textContent = 'Écris SUPPRIMER pour confirmer.'; err.hidden = false; return; }
			btn.disabled = true; btn.textContent = 'Suppression…';
			rest('account/delete', { password: pwd, confirm: conf }).then(function (r) {
				store('dz_pass', null);
				forgetPhone().then(function () {
					call('Preferences', 'remove', { key: 'dz_pass' }).catch(function () {});
					location.replace(r.home || C.home || '/');
				});
			}).catch(function (er) {
				btn.disabled = false; btn.textContent = 'Supprimer définitivement';
				err.textContent = er.message || 'La suppression a échoué.'; err.hidden = false;
			});
		});
		setTimeout(function () { try { form.password.focus({ preventScroll: true }); } catch (e) {} }, 300);
	}
	function addDeleteLinks(root) {
		if (!LOGGED || String(C.canDel) !== '1') { return; }
		var outs = (root || document).querySelectorAll('.dzm-logout, .dzx-logout');
		for (var i = 0; i < outs.length; i++) {
			var o = outs[i];
			if (o.nextElementSibling && o.nextElementSibling.classList.contains('dzn-del-link')) { continue; }
			var b = document.createElement('button');
			b.type = 'button';
			b.className = 'dzn-del-link';
			b.textContent = 'Supprimer mon compte';
			o.parentNode.insertBefore(b, o.nextSibling);
		}
	}
	document.addEventListener('click', function (e) {
		if (e.target.closest('.dzn-del-link')) { e.preventDefault(); if (window.DZMenu && window.DZMenu.close) { try { window.DZMenu.close(); } catch (er) {} } setTimeout(openDelete, 60); }
	});
	document.addEventListener('keydown', function (e) { if (e.key === 'Escape') { closeSheet(); } });
	if (/[?&]compte_supprime=1/.test(location.search)) {
		window.addEventListener('load', function () {
			var t = document.createElement('div');
			t.className = 'dzn-toast in';
			t.textContent = 'Ton compte a bien été supprimé. À bientôt sur la zone !';
			document.body.appendChild(t);
			setTimeout(function () { t.classList.remove('in'); setTimeout(function () { t.remove(); }, 300); }, 5000);
		});
	}

	/* ================================================================== */
	/*  Appli des stores                                                   */
	/* ================================================================== */

	var phoneToken = read('dzn_token') || '';
	var checkPass = function () {};
	function forgetPhone() {
		if (!NATIVE || !phoneToken) { return Promise.resolve(); }
		var t = phoneToken; phoneToken = ''; store('dzn_token', null);
		call('FirebaseMessaging', 'unsubscribeFromTopic', { topic: 'tous' }).catch(function () {});
		return rest('device/forget', { token: t }).catch(function () {});
	}

	if (NATIVE) {
		var html = document.documentElement;
		html.classList.add('dz-native', 'dz-native-' + PLATFORM, 'dz-standalone');
		// Mode appli côté serveur (redirections connexion -> compte, pas de barre WordPress).
		document.cookie = 'dz_app=1; path=/; max-age=31536000; SameSite=Lax; Secure';
		// L'interface de l'espace client se comporte comme l'appli installée (pas de « Installer l'appli »).
		if (window.DZAppState) { window.DZAppState.standalone = true; }

		/* --- Vibrations natives (iPhone compris), en respectant le réglage « vibrations » de l'appli --- */
		var nativeVibrate = function (p) {
			if (read('dzm_haptics') === '0') { return true; }
			var ms = Array.isArray(p) ? (p[0] || 0) : (+p || 0);
			if (ms <= 0) { return true; }
			call('Haptics', 'impact', { style: ms >= 30 ? 'HEAVY' : (ms >= 16 ? 'MEDIUM' : 'LIGHT') }).catch(function () {});
			return true;
		};
		try { navigator.vibrate = nativeVibrate; } catch (e) {}
		try { Object.defineProperty(navigator, 'vibrate', { value: nativeVibrate, configurable: true }); } catch (e) {}

		/* --- Pass borne gardé sur le téléphone (écran « Pas de réseau » de l'appli) --- */
		var lastPass; // undefined : le premier passage synchronise toujours
		function syncPass() {
			var v = read('dz_pass');
			if (v === lastPass) { return; }
			lastPass = v;
			if (v) { call('Preferences', 'set', { key: 'dz_pass', value: v }).catch(function () {}); }
			else if (!LOGGED) { call('Preferences', 'remove', { key: 'dz_pass' }).catch(function () {}); }
		}
		syncPass();
		var passTimer = setInterval(syncPass, 2000);
		setTimeout(function () { clearInterval(passTimer); }, 30000);
		document.addEventListener('visibilitychange', function () { if (!document.hidden) { syncPass(); } });

		/* --- Pass affiché : luminosité au maximum et écran allumé, puis retour à la normale --- */
		var bright = null, passShown = false;
		function passOpen() {
			return !!document.querySelector('.dzm-passfull, .cne-nayax-qr-modal.is-open');
		}
		checkPass = function () {
			var open = passOpen();
			if (open === passShown) { return; }
			passShown = open;
			if (open) {
				call('ScreenBrightness', 'getBrightness').then(function (r) { bright = r && typeof r.brightness === 'number' ? r.brightness : null; }).catch(function () {}).then(function () {
					call('ScreenBrightness', 'setBrightness', { brightness: 1 }).catch(function () {});
				});
				call('KeepAwake', 'keepAwake').catch(function () {});
			} else {
				call('ScreenBrightness', 'setBrightness', { brightness: bright == null ? -1 : bright }).catch(function () {});
				call('KeepAwake', 'allowSleep').catch(function () {});
			}
		};

		/* --- Liens d'itinéraire : Plans sur iPhone, Google Maps sur Android --- */
		document.addEventListener('click', function (e) {
			var a = e.target.closest('a[href*="google.com/maps"], a[href*="maps.google."]');
			if (!a || PLATFORM !== 'ios') { return; }
			var m = /destination=([-0-9.]+),([-0-9.]+)/.exec(a.href) || /[?&]q=([-0-9.]+),([-0-9.]+)/.exec(a.href);
			if (!m) { return; }
			e.preventDefault();
			location.href = 'https://maps.apple.com/?daddr=' + m[1] + ',' + m[2] + '&dirflg=d';
		}, true);

		/* --- Déconnexion : on oublie ce téléphone pour les notifications du compte --- */
		document.addEventListener('click', function (e) {
			var a = e.target.closest('a[href*="action=logout"], .dzm-logout, .dzx-logout');
			if (!a || !a.href || !phoneToken) { return; }
			e.preventDefault();
			var href = a.href;
			forgetPhone().then(function () { location.href = href; });
		}, true);

		/* --- Notifications --- */
		function registerPhone() {
			var p = PLATFORM === 'android'
				? call('FirebaseMessaging', 'createChannel', { id: 'dropzone', name: 'TCG DropZone', description: 'Boosters, Ticket d\'Or, tombola et nouveautés', importance: 4, visibility: 1, lights: true, lightColor: '#BE0000', vibration: true }).catch(function () {})
				: Promise.resolve();
			return p.then(function () { return call('FirebaseMessaging', 'getToken'); }).then(function (r) {
				var t = r && r.token;
				if (!t) { return; }
				phoneToken = t; store('dzn_token', t);
				call('FirebaseMessaging', 'subscribeToTopic', { topic: 'tous' }).catch(function () {});
				return rest('device', { token: t, platform: PLATFORM, version: (C.appVersion || '') });
			}).catch(function () {});
		}
		function askCard() {
			if (document.querySelector('.dzn-ask')) { return; }
			var card = document.createElement('div');
			card.className = 'dzn-ask';
			card.setAttribute('role', 'dialog');
			card.innerHTML = '<b>Active les notifications 🔔</b><p>Sois prévenu dès qu\'un booster digital t\'attend, d\'un nouveau Ticket d\'Or ou d\'un tirage de tombola.</p>' +
				'<div><button type="button" class="dzn-ask-yes">Activer</button><button type="button" class="dzn-ask-no">Plus tard</button></div>';
			document.body.appendChild(card);
			requestAnimationFrame(function () { card.classList.add('in'); });
			function done() { card.classList.remove('in'); setTimeout(function () { card.remove(); }, 260); }
			card.querySelector('.dzn-ask-no').addEventListener('click', function () { store('dzn_ask_at', String(Date.now())); done(); });
			card.querySelector('.dzn-ask-yes').addEventListener('click', function () {
				done();
				call('FirebaseMessaging', 'requestPermissions').then(function (r) {
					if (r && r.receive === 'granted') { registerPhone(); } else { store('dzn_ask_at', String(Date.now())); }
				}).catch(function () {});
			});
		}
		function setupPush() {
			if (!LOGGED) { return; }
			call('FirebaseMessaging', 'checkPermissions').then(function (r) {
				var st = r && r.receive;
				if (st === 'granted') { registerPhone(); return; }
				if (st === 'denied') { return; }
				var last = parseInt(read('dzn_ask_at') || '0', 10);
				if (Date.now() - last > 7 * 864e5 && /\/mon-compte\//.test(location.pathname)) { setTimeout(askCard, 2500); }
			}).catch(function () {});
		}
		function openFromNotification(data) {
			var url = data && (data.url || (data.data && data.data.url));
			if (!url) { return; }
			try {
				var u = new URL(url, location.href);
				if (u.hostname === location.hostname || u.hostname === 'www.' + location.hostname || 'www.' + u.hostname === location.hostname) { location.href = u.href; }
			} catch (e) {}
		}
		try {
			cap.addListener('FirebaseMessaging', 'notificationActionPerformed', function (e) {
				openFromNotification(e && e.notification ? e.notification.data : null);
			});
			cap.addListener('FirebaseMessaging', 'tokenReceived', function (e) {
				if (e && e.token && LOGGED && e.token !== phoneToken) { phoneToken = e.token; store('dzn_token', e.token); rest('device', { token: e.token, platform: PLATFORM }).catch(function () {}); }
			});
			cap.addListener('FirebaseMessaging', 'notificationReceived', function (e) {
				// Appli ouverte : petit bandeau dans l'appli (Android n'affiche rien de lui-même dans ce cas).
				var n = e && e.notification;
				if (!n || PLATFORM !== 'android') { return; }
				var t = document.createElement('button');
				t.type = 'button';
				t.className = 'dzn-toast dzn-toast-push';
				t.innerHTML = '<b>' + esc(n.title || 'TCG DropZone') + '</b>' + (n.body ? '<span>' + esc(n.body) + '</span>' : '');
				t.addEventListener('click', function () { openFromNotification(n.data); });
				document.body.appendChild(t);
				requestAnimationFrame(function () { t.classList.add('in'); });
				setTimeout(function () { t.classList.remove('in'); setTimeout(function () { t.remove(); }, 300); }, 6000);
			});
		} catch (e) {}

		window.addEventListener('load', function () { setTimeout(setupPush, 800); });
	}


	/* ================================================================== */
	/*  Carte des bornes (écran « Bornes » de l'espace client)             */
	/*  MapLibre + fond de carte OpenFreeMap (gratuit, sans clé).          */
	/* ================================================================== */

	var ML_VER = '5.24.1';
	var mapBox = null, mapObj = null, mapMarkers = {}, mapLib = null, mapLib0 = null, mapData = null, mapSel = '', mapList = null;
	function loadLib() {
		if (mapLib) { return mapLib; }
		mapLib = new Promise(function (ok, ko) {
			if (window.maplibregl) { ok(window.maplibregl); return; }
			var l = document.createElement('link');
			l.rel = 'stylesheet'; l.href = 'https://cdn.jsdelivr.net/npm/maplibre-gl@' + ML_VER + '/dist/maplibre-gl.css';
			document.head.appendChild(l);
			var sc = document.createElement('script');
			sc.src = 'https://cdn.jsdelivr.net/npm/maplibre-gl@' + ML_VER + '/dist/maplibre-gl.js';
			sc.onload = function () { window.maplibregl ? ok(window.maplibregl) : ko(new Error('maplibre')); };
			sc.onerror = ko;
			document.head.appendChild(sc);
		});
		mapLib.catch(function () { mapLib = null; });
		return mapLib;
	}
	function loadGeo() {
		if (mapData) { return mapData; }
		mapData = fetch('/bornes/', { credentials: 'same-origin' }).then(function (r) { return r.text(); }).then(function (html) {
			var geo = {}, re = /var\s+geo([A-Z][A-Za-z]+)\s*=\s*\[\s*(-?[\d.]+)\s*,\s*(-?[\d.]+)\s*\]/g, m;
			while ((m = re.exec(html))) { geo[m[1].toLowerCase()] = [parseFloat(m[2]), parseFloat(m[3])]; }
			var doc = new DOMParser().parseFromString(html, 'text/html');
			return Array.prototype.slice.call(doc.querySelectorAll('.terminal-card')).map(function (c) {
				var slug = (c.id || '').replace(/^card-/, '');
				var nm = c.querySelector('.terminal-name');
				return { slug: slug, name: nm ? nm.textContent.trim() : slug, geo: geo[slug] || null };
			}).filter(function (b) { return b.slug && b.geo; });
		});
		mapData.catch(function () { mapData = null; });
		return mapData;
	}
	function pickBorne(slug) {
		var btn = document.querySelector('.dzm-borne[data-borne="' + slug.replace(/"/g, '') + '"]');
		if (btn) { btn.click(); }
	}
	function focusMap(list) {
		if (!mapObj) { return; }
		var sel = list.filter(function (b) { return b.slug === mapSel; })[0];
		Object.keys(mapMarkers).forEach(function (k) { mapMarkers[k].getElement().classList.toggle('is-on', k === mapSel); });
		if (sel) { mapObj.flyTo({ center: [sel.geo[1], sel.geo[0]], zoom: 12.5, speed: 1.4 }); return; }
		// Aucune borne choisie : on montre toutes les bornes
		var b = new mapLib0.LngLatBounds();
		list.forEach(function (x) { b.extend([x.geo[1], x.geo[0]]); });
		if (!b.isEmpty()) { mapObj.fitBounds(b, { padding: 40, maxZoom: 11, duration: 0 }); }
	}
	function mountMap() {
		var list = document.querySelector('.dzm-bornes');
		if (!list || list === mapList) { return; } // rien de nouveau : l'écran Bornes n'a pas été redessiné
		mapList = list;
		var on = list.querySelector('.dzm-borne.is-on');
		var slug = on ? on.getAttribute('data-borne') : '';
		var host = list.parentNode;
		if (!mapBox) {
			mapBox = document.createElement('div');
			mapBox.className = 'dzn-map';
			mapBox.innerHTML = '<div class="dzn-map-in"></div><span class="dzn-map-wait">Chargement de la carte…</span>';
		}
		var first = host.querySelector('.dzm-h') || list;
		if (mapBox.parentNode !== host || mapBox.nextSibling !== first) { host.insertBefore(mapBox, first); }
		var changed = slug !== mapSel;
		mapSel = slug;
		Promise.all([loadLib(), loadGeo()]).then(function (r) {
			var ml = r[0], bornes = r[1];
			mapLib0 = ml;
			if (!bornes.length) { mapBox.hidden = true; return; }
			if (!mapObj) {
				var c = bornes[0].geo;
				mapObj = new ml.Map({
					container: mapBox.querySelector('.dzn-map-in'),
					style: 'https://tiles.openfreemap.org/styles/dark',
					center: [c[1], c[0]], zoom: 5, attributionControl: { compact: true },
					cooperativeGestures: false, dragRotate: false, pitchWithRotate: false
				});
				mapObj.touchZoomRotate.disableRotation();
				// L'écran Bornes peut être caché à la création (panneau fermé) : la carte se recale dès que sa taille change
				var lastW = mapBox.clientWidth;
				if (window.ResizeObserver) {
					new ResizeObserver(function () {
						if (!mapObj) { return; }
						var w = mapBox.clientWidth, wasHidden = !lastW && w;
						lastW = w;
						mapObj.resize();
						if (wasHidden) { focusMap(bornes); }
					}).observe(mapBox);
				}
				mapObj.on('load', function () { var w = mapBox.querySelector('.dzn-map-wait'); if (w) { w.remove(); } mapObj.resize(); focusMap(bornes); });
				bornes.forEach(function (b) {
					var el = document.createElement('button');
					el.type = 'button'; el.className = 'dzn-pin'; el.setAttribute('aria-label', b.name);
					el.innerHTML = '<i></i>';
					el.addEventListener('click', function (e) { e.stopPropagation(); pickBorne(b.slug); });
					mapMarkers[b.slug] = new ml.Marker({ element: el, anchor: 'bottom' }).setLngLat([b.geo[1], b.geo[0]]).addTo(mapObj);
				});
				if (navigator.geolocation && document.querySelector('.dzm-gps.is-on')) {
					navigator.geolocation.getCurrentPosition(function (pos) {
						var me = document.createElement('span'); me.className = 'dzn-me';
						new ml.Marker({ element: me }).setLngLat([pos.coords.longitude, pos.coords.latitude]).addTo(mapObj);
					}, function () {}, { maximumAge: 300000, timeout: 8000 });
				}
				changed = true;
			} else {
				mapObj.resize();
			}
			if (changed) { focusMap(bornes); }
		}).catch(function () { if (mapBox) { mapBox.hidden = true; } });
	}

	/* --- Observateur commun : liens de suppression et pass affiché --- */
	// Une seule vérification par image, et seulement quand des éléments sont ajoutés ou retirés
	// (l'horloge de Mon compte change de texte chaque seconde : on l'ignore)
	var moQueued = false;
	function onDom() {
		moQueued = false;
		addDeleteLinks();
		try { if (document.querySelector('.dzm-bornes')) { mountMap(); } } catch (e) {}
		if (NATIVE) { checkPassSafe(); }
	}
	var mo = new MutationObserver(function (ms) {
		if (moQueued) { return; }
		for (var i = 0; i < ms.length; i++) {
			if (ms[i].type === 'attributes') {
				if (ms[i].target.classList && ms[i].target.classList.contains('cne-nayax-qr-modal')) { moQueued = true; requestAnimationFrame(onDom); return; }
				continue;
			}
			var l = [ms[i].addedNodes, ms[i].removedNodes];
			for (var k = 0; k < 2; k++) {
				for (var j = 0; j < l[k].length; j++) {
					if (l[k][j].nodeType === 1) { moQueued = true; requestAnimationFrame(onDom); return; }
				}
			}
		}
	});
	function checkPassSafe() { try { checkPass(); } catch (e) {} }
	function start() {
		addDeleteLinks();
		mo.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] });
	}
	if (document.body) { start(); } else { document.addEventListener('DOMContentLoaded', start); }
})();
