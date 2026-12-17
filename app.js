// Hub Elvanys : connexion au compte du magasin, puis applications autorisées pour ce compte.
(function () {
  'use strict';

  var store = {
    get: function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set: function (k, v) { try { localStorage.setItem(k, v); } catch (e) { /* stockage indisponible */ } },
  };

  // --- Entreprise : sous-domaine (blaye.elvanys.fr) ou ?e=blaye, sinon celle par défaut ---------
  var all = window.HUB_ENTREPRISES || {};
  var fromQuery = new URLSearchParams(location.search).get('e');
  var fromHost = location.hostname.split('.')[0].replace(/-hub$/, '');
  var id = (fromQuery && all[fromQuery]) ? fromQuery : (all[fromHost] ? fromHost : window.HUB_ENTREPRISE_PAR_DEFAUT);
  var ent = all[id];
  if (!ent) { document.body.textContent = 'Entreprise inconnue.'; return; }

  var $ = function (sel) { return document.querySelector(sel); };
  var root = document.documentElement;

  // --- Identité --------------------------------------------------------------------------------
  document.title = ent.nom;
  $('#nom').textContent = ent.nom;
  $('#societe').textContent = ent.societe || '';
  $('#accueil').textContent = ent.accueil || '';
  $('#contact').textContent = ent.contact || '';
  loadContact();
  if (ent.pastille) { $('#pastille').src = ent.pastille; } else { $('#pastille').remove(); }
  $('#logo').alt = ent.nom;

  // --- Contact « Besoin d'aide ? » : réglé dans Vigilys (Paramètres > Hub du magasin) ----------
  // Sans réponse du serveur (fichier ouvert en local, coupure), le message de la fiche reste affiché.
  function loadContact() {
    if (!ent.contactApi || !/^https?:$/.test(location.protocol) || !window.fetch) return;
    fetch(ent.contactApi, { cache: 'no-store' })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (c) {
        if (!c) return;
        var name = [c.prenom, c.nom].filter(Boolean).join(' ');
        if (!name && !c.email) return;
        var el = $('#contact');
        el.textContent = 'Contactez ' + (name || 'nous') + (c.email ? ' : ' : '');
        if (c.email) {
          var a = document.createElement('a');
          a.href = 'mailto:' + c.email;
          a.textContent = c.email;
          el.appendChild(a);
        }
      })
      .catch(function () { /* message par défaut conservé */ });
  }

  var date = new Date();
  var d = date.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });
  $('#date').textContent = d.charAt(0).toUpperCase() + d.slice(1);

  // --- Thème (clair / sombre), couleurs de l'entreprise ----------------------------------------
  function applyTheme(theme) {
    root.dataset.theme = theme;
    var c = (ent.couleurs && ent.couleurs[theme === 'dark' ? 'sombre' : 'clair']) || {};
    if (c.principale) root.style.setProperty('--brand', c.principale);
    if (c.accent) root.style.setProperty('--accent', c.accent);
    var logo = ent.logo && (theme === 'dark' ? ent.logo.sombre : ent.logo.clair);
    if (logo) $('#logo').src = logo;
    $('#theme-toggle').setAttribute('aria-checked', String(theme === 'dark'));
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', theme === 'dark' ? '#0a1622' : (c.principale || '#0e70b5'));
  }
  applyTheme(root.dataset.theme === 'dark' ? 'dark' : 'light');
  $('#theme-toggle').addEventListener('click', function () {
    var next = root.dataset.theme === 'dark' ? 'light' : 'dark';
    store.set('hub_theme', next);
    applyTheme(next);
  });

  // --- Icônes des applications (traits fins, comme les tuiles de la maquette) -------------------
  var ICONS = {
    boost: '<svg viewBox="0 0 48 48" fill="none" stroke-width="2.2" aria-hidden="true"><circle cx="24" cy="24" r="21" stroke="#5fb84a"/><circle cx="24" cy="24" r="16.5" stroke="#f7862a"/><circle cx="24" cy="24" r="12" stroke="#2a7fc1"/><circle cx="24" cy="24" r="7.5" stroke="#e5262c"/><circle cx="24" cy="24" r="3" fill="#6b2bd9" stroke="none"/></svg>',
    // Couleurs de Registrys (14/10) : encre bleu-nuit + vert menthe, comme son logo
    registrys: '<svg viewBox="0 0 48 48" fill="none" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="M11 5 H33 L38 10 V43 H11 Z" stroke="var(--reg-ink)"/><path d="M17 15 H32 M17 22 H32" stroke="var(--reg-ink)" opacity=".55"/><circle cx="31" cy="33" r="8.5" fill="#0e9e72" stroke="none"/><path d="M27 33 L30 36 L35.5 30" stroke="#fff" stroke-width="2.6"/></svg>',
    // Couleurs de Vigilys (14/10, celles de la présentation) : indigo → bleu ciel → menthe
    maintys: '<svg viewBox="0 0 48 48" fill="none" stroke-width="2.4" stroke-linejoin="round" aria-hidden="true"><defs><linearGradient id="mt-grad" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#0272b5"/><stop offset=".6" stop-color="#4CC3F5"/><stop offset="1" stop-color="#2fd3b5"/></linearGradient></defs><path d="M24 4 L41.3 14 V34 L24 44 L6.7 34 V14 Z" stroke="url(#mt-grad)"/><rect x="14" y="14" width="20" height="20" transform="rotate(45 24 24)" stroke="#0272b5" opacity=".85"/><circle cx="24" cy="24" r="6" stroke="#4CC3F5"/><circle cx="24" cy="24" r="2.4" fill="#2fd3b5" stroke="none"/></svg>',
    vigilys: '<svg viewBox="0 0 48 48" fill="none" stroke-width="2.4" stroke-linejoin="round" aria-hidden="true"><defs><linearGradient id="vg-grad" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#4F4FD0"/><stop offset=".55" stop-color="#4CC3F5"/><stop offset="1" stop-color="#2fd3b5"/></linearGradient></defs><path d="M24 4 L44 24 L24 44 L4 24 Z" stroke="url(#vg-grad)"/><rect x="11" y="11" width="26" height="26" stroke="#4F4FD0" opacity=".85"/><circle cx="24" cy="24" r="8" stroke="#4CC3F5"/><circle cx="24" cy="24" r="3" fill="#2fd3b5" stroke="none"/></svg>',
    // Hop-là (15/10) : la cigogne d'Alsace en traits fins (vert santé, bec et pattes orange), comme les autres tuiles
    guilde: '<svg viewBox="0 0 48 48" fill="none" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M24 3.5 L41.5 13.5 V34.5 L24 44.5 L6.5 34.5 V13.5 Z" stroke="#8b5cf6" fill="#8b5cf622"/><path d="M6.5 13.5 L24 23.5 L41.5 13.5 M24 23.5 V44.5" stroke="#8b5cf6"/><path d="M24 8.5 l2.2 2.6 -2.2 2.6 -2.2 -2.6 Z" fill="#f3c96b" stroke="#f3c96b" stroke-width="1"/><circle cx="12.5" cy="22.5" r="1.8" fill="#c084fc" stroke="none"/><circle cx="17.5" cy="31" r="1.8" fill="#c084fc" stroke="none"/><path d="M30 28 q3 -4 6 0 M30.5 34 q2.5 3 5 0" stroke="#f3c96b"/></svg>',
    hopla: '<svg viewBox="0 0 48 48" fill="none" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="24" cy="24" r="21.5" stroke="var(--hop-vert)"/><path d="M12.5 30.5 Q9 34.5 11 37 Q15.5 36 17.5 32.5 Z" fill="var(--hop-vert)" stroke="var(--hop-vert)" stroke-width="1.4"/><path d="M13.5 30 Q18.5 22.5 28 25 Q30.5 29.5 27.5 32.5 Q21 36.5 14.5 33.5 Z" stroke="var(--hop-vert)"/><path d="M27.3 25.6 Q31.8 18.8 28.8 13.4" stroke="var(--hop-vert)"/><circle cx="29.6" cy="11.4" r="3.4" stroke="var(--hop-vert)"/><circle cx="30.4" cy="10.8" r=".9" fill="var(--hop-vert)" stroke="none"/><path d="M33 10.3 L40.5 12.2 L33 13.5 Z" fill="#f07a3a" stroke="#f07a3a" stroke-width="1.2"/><path d="M19.6 34.8 L19.2 40.8 M17 40.8 H21.6 M24.3 34.4 L26.6 38.4 L23.8 40.2" stroke="#f07a3a"/></svg>',
    // Aureus : logo choisi le 15/10 (bouclier or gravé « AU » sur disque bleu-nuit cerclé d'or)
    aureus: '<svg viewBox="0 0 100 100" aria-hidden="true"><defs><linearGradient id="aul-or" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f6dc8e"/><stop offset=".45" stop-color="#d4a73c"/><stop offset="1" stop-color="#9c6f17"/></linearGradient><radialGradient id="aul-nuit" cx=".35" cy=".3" r=".9"><stop offset="0" stop-color="#34436a"/><stop offset=".6" stop-color="#1b2333"/><stop offset="1" stop-color="#0d121c"/></radialGradient></defs><circle cx="50" cy="50" r="44" fill="url(#aul-nuit)"/><circle cx="50" cy="50" r="44" fill="none" stroke="url(#aul-or)" stroke-width="3.5"/><path d="M50 27 L70 34.7 V51.6 C70 63.9 61.6 72.4 50 77 C38.4 72.4 30 63.9 30 51.6 V34.7 Z" fill="url(#aul-or)"/><text x="50" y="58.5" text-anchor="middle" font-family="system-ui, sans-serif" font-weight="900" font-size="17" fill="#1b2333">AU</text></svg>',
    // Agorys (06/11) : deux bulles de parole dans le cercle de l'agora ; palette « Terracotta Énergisé » (corail vif → terracotta, jaune soleil, teal), comme son appli
    agorys: '<svg viewBox="0 0 48 48" fill="none" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><defs><linearGradient id="ag-grad" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ff7a45"/><stop offset=".5" stop-color="#ff5722"/><stop offset="1" stop-color="#e2552d"/></linearGradient></defs><circle cx="24" cy="24" r="21.5" stroke="url(#ag-grad)"/><path d="M10.5 15.5 h15 a3 3 0 0 1 3 3 v7 a3 3 0 0 1 -3 3 h-8 l-5 4 v-4 h-2 a3 3 0 0 1 -3 -3 v-7 a3 3 0 0 1 3 -3 z" stroke="#ff5722"/><path d="M31.5 21.5 h5 a3 3 0 0 1 3 3 v6 a3 3 0 0 1 -3 3 h-1 v3.5 l-4.5 -3.5 h-6 a3 3 0 0 1 -3 -3 v-1" stroke="var(--ag-prune)"/><circle cx="14.5" cy="22" r="1.3" fill="#14b8a6" stroke="none"/><circle cx="18.5" cy="22" r="1.3" fill="#14b8a6" stroke="none"/><circle cx="22.5" cy="22" r="1.3" fill="#14b8a6" stroke="none"/></svg>',
    // Pointys (06/11) : une porte d'entrée cochée, bleu canard + ambre (comme son appli)
    pointys: '<svg viewBox="0 0 48 48" fill="none" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="24" cy="24" r="21.5" stroke="var(--pz-canard)"/><path d="M15 36 V13.5 a2 2 0 0 1 2-2 h12 a2 2 0 0 1 2 2 V36" stroke="var(--pz-canard)"/><path d="M11 36 h26" stroke="var(--pz-canard)"/><path d="M21 24.5 l3.2 3.2 l6.3-6.8" stroke="#f2a541" stroke-width="3"/></svg>',
    // Santé d'Elvanys (09/12) : un cœur et son tracé de pouls, vert soin
    sante: '<svg viewBox="0 0 48 48" fill="none" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="24" cy="24" r="21.5" stroke="var(--tone)"/><path d="M24 36 C14 29.5 10.5 24.5 10.5 19.5 a6.5 6.5 0 0 1 13.5 -2.5 a6.5 6.5 0 0 1 13.5 2.5 c0 5 -3.5 10 -13.5 16.5 Z" stroke="var(--tone)"/><path d="M13 24 h6 l2.5 -5 l4 9 l2.5 -4 h7" stroke="#e8891c"/></svg>',
    bientot: '<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><circle cx="24" cy="17" r="10"/><circle cx="17" cy="29" r="10"/><circle cx="31" cy="29" r="10"/></svg>',
  };

  // --- Comptes : connexion, tuiles selon le compte, accès direct, administration -------------
  // Tout passe par les routes /api/hub/* du serveur du magasin (même adresse que le hub).
  // Copie locale (localhost) : serveur de test, réglable par localStorage « hub_api ».
  var isLocal = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
  var API = isLocal ? (store.get('hub_api') || 'http://127.0.0.1:8098') : '';
  // Copie locale : adresse de Boost à essayer (localStorage « hub_boost_url », ex. http://127.0.0.1:5182)
  if (isLocal && /^http:\/\/(localhost|127\.0\.0\.1):\d+\/?$/.test(store.get('hub_boost_url') || '')) {
    (ent.applications || []).forEach(function (a) { if (a.id === 'boost') a.url = store.get('hub_boost_url').replace(/\/$/, ''); });
  }
  var SESSION_KEY = 'hub_session_' + id;
  var token = store.get(SESSION_KEY);
  var account = null;
  var profils = ent.profils || [];
  var params = new URLSearchParams(location.search);
  var stay = params.has('rester');
  // ?kiosque : on arrive de la tablette partagée du magasin (Boost) ; après la connexion, le hub ouvre Boost et
  // oublie aussitôt sa propre session sur cette tablette (le compte n'y reste pas pour le suivant)
  // ?tablette=1 (une fois, 15/10) : cet appareil est la tablette du magasin, retenu pour toujours ; il se comporte alors
  // toujours comme ?kiosque (aucune session gardée ici). ?tablette=0 enlève le mode. Sans risque : ce mode ne fait
  // qu'oublier les comptes plus vite.
  var TABLET_KEY = 'hub_tablette_' + id;
  if (params.has('tablette')) {
    if (params.get('tablette') === '0') { try { localStorage.removeItem(TABLET_KEY); } catch (e) { /* ignoré */ } }
    else store.set(TABLET_KEY, '1');
    params.delete('tablette');
    history.replaceState(history.state, '', location.pathname + (params.toString() ? '?' + params.toString() : '') + location.hash);
  }
  // L'appli Kiosque Elvanys (borne Android) se reconnaît à son nom dans le navigateur : toujours en mode tablette
  var kioskApp = /KiosqueElvanys\//.test(navigator.userAgent);
  // Kiosque 1.3 (07/11) en mode « poste de sécurité » : Hub normal (le compte partagé du poste reste connecté), jamais le
  // mode tablette de Boost ; les agents entrent ensuite dans Vigilys avec leur nom et leur code
  var posteApp = /KiosqueElvanys\/[0-9.]+ poste/.test(navigator.userAgent);
  var tablet = !posteApp && (kioskApp || store.get(TABLET_KEY) === '1');
  var kiosk = params.has('kiosque') || tablet;
  // 13/12 : lien « Installer Elvanys » (installer.html) seulement si l'appli n'est pas déjà installée et hors bornes
  (function () {
    var deja = (window.matchMedia && matchMedia('(display-mode: standalone)').matches) || window.navigator.standalone === true
      || /ElvanysAppli\//.test(navigator.userAgent) || kioskApp;
    var l = document.getElementById('install-link');
    if (l && !deja && !kiosk) l.hidden = false;
  })();
  // ?inscription : une appli (ex. l'Académie de Boost) envoie ici pour créer un compte
  var wantSignup = params.has('inscription');
  // ?reset=<jeton> : lien « mot de passe oublié » reçu par e-mail (retiré tout de suite de l'adresse)
  var resetToken = params.get('reset') || '';
  // #demo=<code> : carte testeur de la démo (QR). Le code est après le #, donc jamais envoyé au serveur web ni écrit dans
  // ses journaux ; on l'efface aussitôt de l'adresse, puis on l'échange contre une session (démo seulement, côté serveur).
  var demoMatch = /(?:^#|&)demo=([A-Za-z0-9]{20,64})/.exec(location.hash);
  var demoCode = demoMatch ? demoMatch[1] : '';
  if (demoMatch) history.replaceState(history.state, '', location.pathname + location.search);
  if (stay || wantSignup || resetToken || kiosk) {
    params.delete('kiosque');
    params.delete('rester');
    params.delete('inscription');
    params.delete('reset');
    var q = params.toString();
    history.replaceState(history.state, '', location.pathname + (q ? '?' + q : '') + location.hash);
  }

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (ch) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]; }); }

  function api(method, path, body) {
    var headers = { 'Content-Type': 'application/json' };
    if (token) headers.Authorization = token;
    // Tests du 18/11 (D5) : l'identifiant de cet appareil accompagne chaque demande (le verrou de l'administration est
    // tenu par le serveur, pour cet appareil)
    headers['X-Hub-Device'] = deviceId();
    return fetch(API + path, { method: method, headers: headers, body: body ? JSON.stringify(body) : undefined, cache: 'no-store' })
      .then(function (r) {
        return r.json().catch(function () { return {}; }).then(function (data) {
          data = data || {};
          // Le serveur refuse : administration verrouillée (10 min sans action), ou mot de passe provisoire à changer
          if (r.status === 403 && data.code === 'verrou_admin') setTimeout(function () { verrouServeur(); }, 0);
          if (r.status === 403 && data.code === 'mdp_provisoire' && account) setTimeout(askNewPassword, 0);
          return { status: r.status, data: data };
        });
      })
      .catch(function () { return { status: 0, data: { message: 'Pas de connexion au serveur. Réessayez.' } }; });
  }

  // Identifiant de cet appareil pour le code des nouveaux appareils (12/10) : tiré au hasard une fois, gardé ici
  function deviceId() {
    var d = store.get('hub_device_id');
    if (!d || !/^[A-Za-z0-9_-]{16,80}$/.test(d)) {
      var a = new Uint8Array(16);
      (window.crypto || window.msCrypto).getRandomValues(a);
      d = Array.prototype.map.call(a, function (x) { return ('0' + x.toString(16)).slice(-2); }).join('');
      store.set('hub_device_id', d);
    }
    return d;
  }
  var codeTicket = null;

  function setSession(t) {
    token = t || null;
    if (t) store.set(SESSION_KEY, t); else { try { localStorage.removeItem(SESSION_KEY); } catch (e) { /* ignoré */ } }
  }

  function profilName(pid) {
    var p = profils.find(function (x) { return x.id === pid; });
    return p ? p.nom : '';
  }
  function appById(aid) {
    return (ent.applications || []).find(function (a) { return a.id === aid; });
  }

  // Couleurs de Boost : une par lettre (Bien-être, Organisation, Optimisation, Sécurité, Travail)
  var BOOST_COLORS = ['#5fb84a', '#f7862a', '#2a7fc1', '#e5262c', '#6b2bd9'];
  function tileName(a) {
    // Registrys en deux tons : « Regis » à l'encre, « trys » en vert menthe
    // Aureus en deux tons : « Au » (le symbole de l'or) doré, « reus » à l'encre bleu-nuit
    if (a.couleur === 'aureus') return '<span class="au-a">' + esc(String(a.nom).slice(0, 2)) + '</span><span class="au-b">' + esc(String(a.nom).slice(2)) + '</span>';
    // Hop-là en deux tons : « Hop » vert santé, « -là » orange (le bec de la cigogne)
    if (a.couleur === 'hopla') return '<span class="hop-a">' + esc(String(a.nom).slice(0, 3)) + '</span><span class="hop-b">' + esc(String(a.nom).slice(3)) + '</span>';
    // Agorys en deux tons : même rouge, police de journal
    if (a.couleur === 'agorys') return '<span class="ag-a">' + esc(String(a.nom).slice(0, 3)) + '</span><span class="ag-b">' + esc(String(a.nom).slice(3)) + '</span>';
    // Pointys en deux tons : « Point » bleu canard, « ys » ambre
    if (a.couleur === 'pointys') return '<span class="pz-a">' + esc(String(a.nom).slice(0, 5)) + '</span><span class="pz-b">' + esc(String(a.nom).slice(5)) + '</span>';
    if (a.couleur === 'registrys') return '<span class="reg-a">' + esc(String(a.nom).slice(0, 5)) + '</span><span class="reg-b">' + esc(String(a.nom).slice(5)) + '</span>';
    // La Guilde des Runes : « La Guilde » violet, « des Runes » doré
    if (a.couleur === 'guilde') return '<span class="gu-a">La Guilde</span> <span class="gu-b">des Runes</span>';
    if (a.couleur !== 'boost') return esc(a.nom);
    return String(a.nom).toUpperCase().split('').map(function (ch, i) {
      return '<span style="color:' + BOOST_COLORS[i % BOOST_COLORS.length] + '">' + esc(ch) + '</span>';
    }).join('');
  }

  // Lien vers une application, avec l'adresse du hub (bouton « Espace magasin » dans l'application)
  // et, si l'application sait le lire, un passe à usage unique (pas de seconde connexion).
  function appLink(a, code) {
    var back = location.href.split('#')[0];
    var url = a.url + (a.url.indexOf('?') === -1 ? '?' : '&') + 'hub=' + encodeURIComponent(back);
    return code ? url + '&sso=' + encodeURIComponent(code) : url;
  }
  function openApp(a) {
    if (!a.sso) { location.href = appLink(a); return; }
    if (account && account.mdp_provisoire) { askNewPassword(); return; }
    api('POST', '/api/hub/sso/start', { app: a.id }).then(function (r) {
      if (r.status === 403 && r.data.code === 'mdp_provisoire') return; // la fenêtre « Mon compte » s'ouvre
      location.href = appLink(a, r.status === 200 ? r.data.code : null);
    });
  }

  // --- Écrans ---
  function show(state) {
    $('#auth').hidden = state !== 'auth';
    $('#apps').hidden = state !== 'apps';
    $('#profile-chip').hidden = state !== 'apps';
  }

  function greet() {
    var hour = new Date().getHours();
    var base = (hour < 6 || hour >= 18) ? 'Bonsoir' : 'Bonjour';
    $('#hello').textContent = account ? base + ' ' + account.prenom : base;
  }

  function renderApps() {
    var mine = (ent.applications || []).filter(function (a) { return account.apps.indexOf(a.id) !== -1; });
    var html = mine.map(function (a, i) {
      return '<a class="tile tone-' + esc(a.couleur || 'principale') + '" href="' + esc(appLink(a)) + '" data-app="' + esc(a.id) + '" style="--i:' + i + '">' +
        '<span class="tile-ico">' + (ICONS[a.icone] || ICONS.bientot) + '</span>' +
        '<span class="tile-name">' + tileName(a) + '</span>' +
        '<span class="tile-desc">' + esc(a.description) + '</span>' +
        '<span class="tile-foot"><span class="tile-chip">' + esc(a.public || '') + '</span>' +
        '<span class="tile-go">Ouvrir <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg></span></span>' +
        '</a>';
    }).join('');
    // Santé d'Elvanys (09/12) : page réservée, sur la démo seulement (fiche « sante ») ; le serveur dit si ce compte la voit
    if (ent.sante && account.sante) {
      html += '<a class="tile tone-sante" href="' + esc(ent.sante) + '" style="--i:' + mine.length + '">' +
        '<span class="tile-ico">' + ICONS.sante + '</span><span class="tile-name">Santé d’Elvanys</span>' +
        '<span class="tile-desc">Sauvegardes, contrôle et tests de nuit, serveur : tout d’un coup d’œil.</span>' +
        '<span class="tile-foot"><span class="tile-chip">Réservé</span><span class="tile-go">Ouvrir <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg></span></span></a>';
    }
    if (!mine.length) {
      html = '<div class="tile is-soon"><span class="tile-name">Aucune application</span><span class="tile-desc">Votre responsable n\'a pas encore ouvert d\'application pour votre compte.</span></div>';
    } else {
      html += '<div class="tile is-soon" style="--i:' + mine.length + '"><span class="tile-ico">' + ICONS.bientot + '</span>' +
        '<span class="tile-name">Bientôt</span><span class="tile-desc">Les prochains outils du magasin apparaîtront ici.</span></div>';
    }
    // D2 (18/11) : mot de passe provisoire : les applis restent fermées (le serveur refuse aussi) tant qu'il n'est pas changé
    if (account.mdp_provisoire) {
      html = '<div class="prov-note" role="alert"><b>🔑 Choisissez d’abord votre mot de passe</b><span>Votre responsable vous a donné un mot de passe provisoire. Les applications s’ouvrent dès que vous avez choisi le vôtre.</span><button type="button" class="btn-main" id="prov-go">Choisir mon mot de passe</button></div>' + html;
    }
    $('#tiles').innerHTML = html;
    var pg = $('#prov-go'); if (pg) pg.addEventListener('click', askNewPassword);
    pastilleAgorys();
  }
  // Agorys, lot 3 (06/11) : le nombre de messages non lus sur la tuile (un seul nombre, rien d'autre), redemandé
  // chaque minute quand la page est visible. Absent si zéro, ou si le serveur ne répond pas.
  function pastilleAgorys() {
    var t = document.querySelector('#tiles a.tile[data-app="agorys"]');
    if (!t || !token) return;
    api('GET', '/api/hub/agorys/non-lus').then(function (r) {
      var n = r.status === 200 ? Number(r.data.messages) || 0 : 0;
      var b = t.querySelector('.tile-nonlus');
      if (!n) { if (b) b.remove(); return; }
      if (!b) { b = document.createElement('span'); b.className = 'tile-nonlus'; t.appendChild(b); }
      b.textContent = n > 99 ? '99+' : String(n);
      b.setAttribute('aria-label', n + (n > 1 ? ' messages non lus' : ' message non lu'));
    });
  }
  setInterval(function () { if (!document.hidden) pastilleAgorys(); }, 60000);
  $('#tiles').addEventListener('click', function (e) {
    var t = e.target.closest('a.tile[data-app]');
    if (!t) return;
    var a = appById(t.getAttribute('data-app'));
    if (account && account.mdp_provisoire) { e.preventDefault(); askNewPassword(); return; }
    if (!a || !a.sso) return; // lien simple
    e.preventDefault();
    openApp(a);
  });

  function setBadge(pending) {
    var badge = $('#admin-badge');
    badge.hidden = !pending;
    badge.textContent = pending ? String(pending) : '';
  }

  function enter(acc, pending, fromLogin) {
    account = acc;
    greet();
    $('#profile-label').textContent = acc.prenom;
    renderApps();
    renderPhoto(); // la photo de profil dans la puce « Mon compte »
    show('apps');
    $('#admin-btn').hidden = !acc.admin;
    $('#tools-btn').hidden = !acc.admin;
    // 07/12 : les écrans du magasin (tronc commun) : administrateurs et animateurs (le serveur vérifie leurs rubriques)
    $('#ecrans-btn').hidden = !(acc.admin || acc.animateur);
    setBadge(pending);
    // Accès direct : on part tout de suite dans l'application (sauf retour volontaire au hub)
    if (acc.mdp_provisoire) { setTimeout(askNewPassword, 0); return; }
    var direct = acc.acces_direct && appById(acc.acces_direct);
    if (direct && acc.apps.indexOf(direct.id) !== -1 && (!stay || fromLogin)) startDirect(direct);
  }
  // Mot de passe provisoire (donné par un administrateur) : on demande d'en choisir un tout de suite
  function askNewPassword() {
    $('#profile-chip').click();
    var box = document.querySelector('#account-sheet .account-pwd');
    if (box) box.open = true;
    var m = $('#password-form .auth-msg');
    m.classList.remove('is-ok');
    m.textContent = 'Votre responsable vous a donné un mot de passe provisoire : choisissez le vôtre avant d’ouvrir les applications (tapez d’abord le mot de passe provisoire).';
  }

  var directTimer = null;
  function startDirect(a) {
    $('#direct-text').textContent = 'Ouverture de ' + a.nom + '…';
    $('#direct').hidden = false;
    directTimer = setTimeout(function () { openApp(a); }, 1200);
  }
  $('#direct-stay').addEventListener('click', function () {
    clearTimeout(directTimer);
    $('#direct').hidden = true;
  });

  function leave(message) {
    account = null;
    setSession(null);
    greet();
    show('auth');
    switchTab('login');
    if (message) $('#login-form .auth-msg').textContent = message;
  }

  // --- Connexion / demande de compte ---
  function switchTab(tab) {
    document.querySelectorAll('.auth-tab').forEach(function (b) {
      var on = b.getAttribute('data-tab') === tab;
      b.classList.toggle('is-on', on);
      b.setAttribute('aria-selected', String(on));
    });
    $('#login-form').hidden = tab !== 'login';
    $('#signup-form').hidden = tab !== 'signup';
    if (tab === 'signup') loadSectors();
    $('#forgot-form').hidden = true;
    $('#reset-form').hidden = true;
    $('#code-form').hidden = true;
    $('#auth-done').hidden = true;
    $('#kiosk-admin').hidden = true;
    document.querySelector('.auth-tabs').hidden = false;
  }
  // Écrans « mot de passe oublié » et « nouveau mot de passe » (sans les onglets)
  function showAuthForm(id) {
    ['#login-form', '#signup-form', '#forgot-form', '#reset-form', '#code-form', '#auth-done', '#kiosk-admin'].forEach(function (sel) { $(sel).hidden = sel !== id; });
    document.querySelector('.auth-tabs').hidden = true;
    var first = $(id).querySelector('input');
    if (first) first.focus();
  }
  document.querySelectorAll('.auth-tab').forEach(function (b) {
    b.addEventListener('click', function () { switchTab(b.getAttribute('data-tab')); });
  });
  document.querySelectorAll('.pwd-eye').forEach(function (b) {
    b.addEventListener('click', function () {
      var input = b.parentNode.querySelector('input');
      input.type = input.type === 'password' ? 'text' : 'password';
    });
  });
  // Administrateur sur un nouvel appareil : le serveur envoie un code par e-mail avant d'ouvrir la session
  function showCode(data) {
    codeTicket = data.ticket;
    $('#code-lead').textContent = data.message || 'Nouvel appareil : un code à 6 chiffres vient de partir sur votre adresse e-mail.';
    $('#code-form').reset();
    $('#code-form .auth-msg').textContent = '';
    showAuthForm('#code-form');
  }
  function sessionOpened(r) {
    // Borne Kiosque Elvanys : un administrateur peut ouvrir les réglages de la borne (16/10)
    if (kioskApp && r.data.meta && r.data.meta.account && r.data.meta.account.admin) { kioskAdminChoice(r.data.token, r); return; }
    if (kiosk) { kioskOpenBoost(r.data.token); return; }
    setSession(r.data.token);
    unlockAdmin();
    $('#login-form').reset();
    enter(r.data.meta.account, 0, true);
    refreshMe();
  }
  // Administrateur sur la borne : Boost, ou les réglages de l'appli (lien spécial « kiosque-elvanys://menu » que seule
  // l'appli Kiosque Elvanys comprend ; elle demande ensuite le code de sortie). Aucune session gardée sur la borne.
  function kioskAdminChoice(t, r) {
    showAuthForm('#kiosk-admin');
    var suite = $('#kiosk-admin-boost');
    if (posteApp) {
      // Poste de sécurité : l'administrateur continue dans le Hub, comme sur un appareil normal
      suite.textContent = 'Continuer dans le Hub';
      suite.onclick = function () { setSession(t); unlockAdmin(); $('#login-form').reset(); enter(r.data.meta.account, 0, true); refreshMe(); };
    } else {
      suite.textContent = 'Ouvrir Boost';
      suite.onclick = function () { kioskOpenBoost(t); };
    }
    $('#kiosk-admin-menu').onclick = function () {
      token = t; setSession(null); $('#login-form').reset(); switchTab('login');
      location.href = 'kiosque-elvanys://menu';
    };
    // Sans choix au bout de 2 minutes : on referme (la borne ne garde jamais une session ouverte)
    setTimeout(function () { if (!$('#kiosk-admin').hidden) { setSession(null); $('#login-form').reset(); switchTab('login'); } }, 120000);
    if (posteApp) $('#kiosk-admin p').textContent = 'Vous êtes sur la tablette du poste de sécurité. Les réglages (wifi, entreprise, usage, code de sortie) demandent ensuite le code de sortie.';
  }
  // Tablette du magasin : passe vers Boost avec la session qui vient de s'ouvrir, puis plus aucune session gardée ici
  function kioskOpenBoost(t) {
    var boost = (ent.applications || []).find(function (a) { return a.id === 'boost'; });
    token = t;
    api('POST', '/api/hub/sso/start', { app: 'boost' }).then(function (r) {
      setSession(null);
      $('#login-form').reset();
      if (!boost) { leave(); return; }
      location.href = appLink(boost, r.status === 200 ? r.data.code : null);
    });
  }

  $('#code-form').addEventListener('submit', function (e) {
    e.preventDefault();
    var f = e.target, msg = f.querySelector('.auth-msg');
    var code = String(f.code.value || '').replace(/\D/g, '');
    if (code.length !== 6) { msg.textContent = 'Le code a 6 chiffres.'; return; }
    busy(f, true);
    api('POST', '/api/hub/login/code', { ticket: codeTicket, code: code, device: deviceId() }).then(function (r) {
      busy(f, false);
      if (r.status === 200 && r.data.token) { codeTicket = null; f.reset(); sessionOpened(r); }
      else msg.textContent = r.data.message || 'Code refusé.';
    });
  });

  function doneScreen(icon, title, text) {
    $('#login-form').hidden = true;
    $('#signup-form').hidden = true;
    $('#forgot-form').hidden = true;
    $('#reset-form').hidden = true;
    document.querySelector('.auth-tabs').hidden = true;
    document.querySelector('.auth-done-ico').textContent = icon;
    $('#auth-done-title').textContent = title;
    $('#auth-done-text').textContent = text;
    $('#auth-done').hidden = false;
  }
  $('#auth-back').addEventListener('click', function () { switchTab('login'); });

  function busy(form, on) {
    var b = form.querySelector('button[type="submit"]');
    b.disabled = on;
    if (on) { b.dataset.label = b.textContent; b.textContent = 'Un instant…'; } else if (b.dataset.label) b.textContent = b.dataset.label;
  }

  $('#login-form').addEventListener('submit', function (e) {
    e.preventDefault();
    var f = e.target, msg = f.querySelector('.auth-msg');
    msg.textContent = '';
    if (!f.email.value.trim() || !f.password.value) { msg.textContent = 'Indiquez votre e-mail (ou votre identifiant) et votre mot de passe.'; return; }
    busy(f, true);
    api('POST', '/api/hub/login', { email: f.email.value, password: f.password.value, device: deviceId() }).then(function (r) {
      busy(f, false);
      if (r.status === 200 && r.data.mfa) {
        f.password.value = '';
        showCode(r.data);
      } else if (r.status === 200 && r.data.token) {
        sessionOpened(r); // compteur des demandes (administrateurs) : refreshMe
      } else if (r.status === 403 && r.data.code === 'en_attente') {
        doneScreen('⏳', 'Compte en attente', 'Votre compte attend encore la validation d\'un responsable du magasin.');
      } else {
        msg.textContent = r.data.message || 'Connexion impossible.';
      }
    });
  });

  // « Vos données » (formulaire Créer un compte) : la mention RGPD réglée par l'animateur de Boost (/api/hub/rgpd, public,
  // aucune donnée sur les collaborateurs). Le détail complet est dans Hub → Mon compte → « Mes données » (18/11).
  (function () {
    var btn = document.getElementById('signup-rgpd-btn');
    var box = document.getElementById('signup-rgpd');
    if (!btn || !box) return;
    var TODO = 'à compléter par le magasin';
    btn.addEventListener('click', function () {
      var show = box.hidden;
      box.hidden = !show;
      btn.setAttribute('aria-expanded', show ? 'true' : 'false');
      if (!show || box.dataset.loaded) return;
      box.textContent = 'Chargement…';
      api('GET', '/api/hub/rgpd').then(function (r) {
        if (r.status !== 200) { box.textContent = 'Détail indisponible pour le moment : réessayez dans un instant.'; return; }
        var g = r.data || {};
        box.dataset.loaded = '1';
        box.innerHTML =
          '<p><b>Ce qui est gardé :</b> vos prénom, nom, e-mail et secteur ; votre photo de profil si vous en ajoutez une ; ' +
          'les actions faites sur votre compte (journal du Hub : validation, changement de mot de passe…). Puis, selon les ' +
          'applications ouvertes pour vous : dans <b>Boost</b> votre progression (points, succès), vos parties et les mercis ; ' +
          'dans <b>Agorys</b> ce que vous publiez, vos commentaires et vos messages ; dans <b>Vigilys / Maintys</b> votre fiche ' +
          'et vos appareils. Vos réponses aux questionnaires Pulse restent <b>anonymes</b>.</p>' +
          '<p><b>Jamais utilisé</b> pour évaluer ou noter qui que ce soit : la direction ne voit que des totaux.</p>' +
          '<p><b>Durée :</b> ' + esc(g.duree_compte || TODO) + ' (activité : ' + esc(g.duree_activite || TODO) + '). ' +
          'Une demande de compte refusée est effacée 30 jours après, une demande jamais traitée 90 jours après. ' +
          'Dans le journal du Hub, votre nom est remplacé par « Ancien collaborateur » 12 mois après votre départ.</p>' +
          '<p><b>Compte inactif :</b> sans connexion pendant 12 mois, le compte est suspendu puis effacé 3 mois plus tard ; un e-mail vous prévient un mois avant, et une simple connexion suffit à le garder.</p>' +
          '<p><b>Responsable :</b> ' + esc(g.responsable || TODO) + (g.adresse ? ', ' + esc(g.adresse) : '') +
          '. <b>Contact :</b> ' + esc(g.contact || TODO) + '.</p>' +
          '<p>Vous pouvez voir et télécharger toutes vos données, les faire corriger ou demander leur suppression : Hub → « Mon compte » → « Mes données ». ' +
          'Une question ou un souci se règle d’abord avec le contact ci-dessus ; en dernier recours, la loi prévoit de pouvoir saisir la CNIL (cnil.fr).</p>';
      });
    });
  })();

  // Secteurs du magasin (liste publique) : le champ n'apparaît que si l'entreprise en a.
  var LATER = '__plus_tard';
  var sectorsLoaded = false;
  function loadSectors() {
    if (sectorsLoaded) return;
    sectorsLoaded = true;
    api('GET', '/api/hub/sectors').then(function (r) {
      var tree = (r.status === 200 && r.data.tree) || [];
      if (!tree.length) return;
      var html = '<option value="">Choisissez votre secteur…</option>';
      tree.forEach(function (loc) {
        if (loc.children.length) {
          html += '<optgroup label="' + esc((loc.emoji ? loc.emoji + ' ' : '') + loc.name) + '">' + loc.children.map(function (c) {
            return '<option value="' + esc(c.id) + '">' + esc((c.emoji ? c.emoji + ' ' : '') + c.name) + '</option>';
          }).join('') + '</optgroup>';
        } else {
          html += '<option value="' + esc(loc.id) + '">' + esc((loc.emoji ? loc.emoji + ' ' : '') + loc.name) + '</option>';
        }
      });
      html += '<option value="' + LATER + '">Je ne trouve pas mon secteur (je le choisirai plus tard)</option>';
      $('#signup-form').secteur.innerHTML = html;
      $('#signup-sector').hidden = false;
    });
  }

  $('#signup-form').addEventListener('submit', function (e) {
    e.preventDefault();
    var f = e.target, msg = f.querySelector('.auth-msg');
    msg.textContent = '';
    if (!f.prenom.value.trim()) { msg.textContent = 'Indiquez votre prénom.'; return; }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email.value.trim())) { msg.textContent = 'Adresse e-mail invalide.'; return; }
    var sectorOn = !$('#signup-sector').hidden;
    if (sectorOn && !f.secteur.value) { msg.textContent = 'Choisissez votre secteur (ou « Je ne trouve pas mon secteur »).'; return; }
    if (f.password.value.length < 8) { msg.textContent = 'Mot de passe : 8 caractères minimum.'; return; }
    busy(f, true);
    var secteur = sectorOn && f.secteur.value !== LATER ? f.secteur.value : '';
    api('POST', '/api/hub/signup', { prenom: f.prenom.value, nom: f.nom.value, email: f.email.value, password: f.password.value, secteur: secteur }).then(function (r) {
      busy(f, false);
      if (r.status === 200) {
        f.reset();
        doneScreen('✅', 'Demande envoyée', 'Un responsable du magasin va valider votre compte. Vous pourrez ensuite vous connecter avec votre e-mail et votre mot de passe.');
      } else {
        msg.textContent = r.data.message || 'Envoi impossible.';
      }
    });
  });

  // --- Mot de passe oublié ---
  $('#forgot-open').addEventListener('click', function () {
    var mail = $('#login-form').email.value.trim();
    showAuthForm('#forgot-form');
    $('#forgot-form .auth-msg').textContent = '';
    // G9 (18/11) : seulement une adresse e-mail est recopiée ; un identifiant (compte sans e-mail) est expliqué
    if (mail && mail.indexOf('@') !== -1) $('#forgot-form').email.value = mail;
    else if (mail) $('#forgot-form .auth-msg').textContent = 'Vous vous connectez avec un identifiant (sans e-mail) : demandez à votre responsable un mot de passe provisoire.';
  });
  document.querySelectorAll('[data-back-login]').forEach(function (b) {
    b.addEventListener('click', function () { switchTab('login'); });
  });
  $('#forgot-form').addEventListener('submit', function (e) {
    e.preventDefault();
    var f = e.target, msg = f.querySelector('.auth-msg');
    msg.textContent = '';
    if (f.email.value.trim() && f.email.value.indexOf('@') === -1) { msg.textContent = 'Indiquez l’adresse e-mail de votre compte. Vous vous connectez avec un identifiant (sans e-mail) ? Demandez à votre responsable un mot de passe provisoire.'; return; }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email.value.trim())) { msg.textContent = 'Adresse e-mail invalide.'; return; }
    busy(f, true);
    api('POST', '/api/hub/password/forgot', { email: f.email.value }).then(function (r) {
      busy(f, false);
      if (r.status === 200) {
        f.reset();
        doneScreen('📧', 'Regardez vos e-mails', 'Si cette adresse correspond à un compte validé, un lien vient de partir. Il marche une seule fois, pendant 30 minutes. Pensez à regarder dans les indésirables.');
      } else {
        msg.textContent = r.data.message || 'Envoi impossible.';
      }
    });
  });
  $('#reset-form').addEventListener('submit', function (e) {
    e.preventDefault();
    var f = e.target, msg = f.querySelector('.auth-msg');
    msg.textContent = '';
    if (f.password.value.length < 8) { msg.textContent = 'Mot de passe : 8 caractères minimum.'; return; }
    if (f.password.value !== f.password2.value) { msg.textContent = 'Les deux mots de passe ne sont pas identiques.'; return; }
    busy(f, true);
    api('POST', '/api/hub/password/reset', { token: resetToken, password: f.password.value }).then(function (r) {
      busy(f, false);
      if (r.status === 200) {
        resetToken = '';
        f.reset();
        doneScreen('🔑', 'Mot de passe changé', 'Vous pouvez maintenant vous connecter avec votre nouveau mot de passe.');
      } else {
        msg.textContent = r.data.message || 'Enregistrement impossible.';
      }
    });
  });

  // --- Mon compte ---
  function openSheet(d) { if (typeof d.showModal === 'function') d.showModal(); else d.setAttribute('open', ''); }
  function closeSheet(d) { if (d.close) d.close(); else d.removeAttribute('open'); }
  document.querySelectorAll('[data-close]').forEach(function (b) {
    b.addEventListener('click', function () { closeSheet(b.closest('dialog')); });
  });
  // Toucher à côté de la fenêtre la ferme (demande de l'utilisateur, 14/10 : la liste des comptes est longue).
  // Le geste doit commencer ET finir à côté : sélectionner un texte dans la fenêtre ne la ferme pas.
  ['account-sheet', 'admin-sheet', 'tools-sheet', 'donnees-sheet', 'ecrans-sheet'].forEach(function (id) {
    var d = document.getElementById(id);
    if (!d) return;
    var downOutside = false;
    d.addEventListener('pointerdown', function (e) { downOutside = e.target === d; });
    d.addEventListener('click', function (e) { if (e.target === d && downOutside) closeSheet(d); downOutside = false; });
  });

  $('#profile-chip').addEventListener('click', function () {
    if (!account) return;
    var apps = account.apps.map(function (aid) { var a = appById(aid); return a ? a.nom : aid; });
    var direct = account.acces_direct && appById(account.acces_direct);
    $('#account-card').innerHTML =
      '<strong>' + esc(account.prenom + ' ' + (account.nom || '')) + '</strong>' +
      '<span>' + esc(account.email || ('Identifiant : ' + (account.identifiant || ''))) + '</span>' +
      '<span>' + esc(profilName(account.profil) || 'Profil non défini') + (account.admin ? ' · Administrateur' : '') + '</span>' +
      '<span>Applications : ' + esc(apps.join(', ') || 'aucune') + '</span>' +
      (direct ? '<span>Ouverture directe : ' + esc(direct.nom) + '</span>' : '');
    $('#password-form .auth-msg').textContent = '';
    $('#photo-msg').textContent = '';
    renderPhoto();
    openSheet($('#account-sheet'));
  });

  // --- Photo de profil commune au Hub (06/11) : routes /api/hub/photo ; la photo est réduite ICI, sur le téléphone
  // (carrée, 512 px, ≈ 200 Ko au plus ; le serveur refuse au-delà de 400 Ko). Lue avec la session (fichier protégé).
  var photoUrl = { v: '', url: '' };
  function initialsOf(a) { return ((a.prenom || '').trim().charAt(0) + (a.nom || '').trim().charAt(0)).toUpperCase() || '?'; }
  function loadPhoto(a) {
    if (!a || !a.photo) return Promise.resolve('');
    if (photoUrl.v === a.photo) return Promise.resolve(photoUrl.url);
    return fetch(API + '/api/hub/photo/' + a.id + '?v=' + encodeURIComponent(a.photo), { headers: { Authorization: token || '' } })
      .then(function (r) { return r.ok ? r.blob() : null; })
      .then(function (b) { if (!b) return ''; if (photoUrl.url) URL.revokeObjectURL(photoUrl.url); photoUrl = { v: a.photo, url: URL.createObjectURL(b) }; return photoUrl.url; })
      .catch(function () { return ''; });
  }
  function renderPhoto() {
    if (!account) return;
    var box = $('#account-photo-img');
    $('#photo-choose').textContent = account.photo ? 'Changer' : 'Ajouter une photo';
    $('#photo-remove').hidden = !account.photo;
    box.textContent = initialsOf(account);
    box.classList.remove('has-photo');
    var chip = $('#profile-chip');
    var old = chip.querySelector('img');
    if (old && !account.photo) { old.remove(); chip.querySelector('svg').style.display = ''; }
    loadPhoto(account).then(function (u) {
      if (!u || !account) return;
      box.innerHTML = '<img alt="" src="' + u + '">';
      box.classList.add('has-photo');
      var img = chip.querySelector('img');
      if (!img) { img = document.createElement('img'); img.alt = ''; img.className = 'chip-photo'; chip.insertBefore(img, chip.firstChild); }
      img.src = u; chip.querySelector('svg').style.display = 'none';
    });
  }
  function squarePhoto(file) {
    return new Promise(function (ok, ko) {
      var url = URL.createObjectURL(file), img = new Image();
      img.onerror = function () { URL.revokeObjectURL(url); ko(new Error('Cette image ne s’ouvre pas. Choisissez une photo (JPEG, PNG, WebP…).')); };
      img.onload = function () {
        URL.revokeObjectURL(url);
        var c = Math.min(img.naturalWidth, img.naturalHeight), sizes = [512, 384, 288], qs = [0.85, 0.75, 0.62];
        function essai(i, j) {
          if (i >= sizes.length) { ko(new Error('Cette photo est trop lourde, même réduite.')); return; }
          var cv = document.createElement('canvas'); cv.width = cv.height = Math.min(sizes[i], c);
          var ctx = cv.getContext('2d'); ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, cv.width, cv.height);
          ctx.drawImage(img, (img.naturalWidth - c) / 2, (img.naturalHeight - c) / 2, c, c, 0, 0, cv.width, cv.height);
          cv.toBlob(function (b) {
            if (b && b.type !== 'image/webp') { cv.toBlob(function (b2) { fin(b2); }, 'image/jpeg', qs[j]); return; } // Safari 16 : pas de WebP
            fin(b);
          }, 'image/webp', qs[j]);
          function fin(b) { if (b && b.size <= 200 * 1024) ok(b); else if (j + 1 < qs.length) essai(i, j + 1); else essai(i + 1, 0); }
        }
        essai(0, 0);
      };
      img.src = url;
    });
  }
  function photoSend(method, body) {
    return fetch(API + '/api/hub/photo', { method: method, headers: { Authorization: token || '' }, body: body, cache: 'no-store' })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (d) { return { status: r.status, data: d || {} }; }); })
      .catch(function () { return { status: 0, data: { message: 'Pas de connexion au serveur. Réessayez.' } }; });
  }
  $('#photo-choose').addEventListener('click', function () { $('#photo-input').click(); });
  $('#photo-input').addEventListener('change', function (e) {
    var f = e.target.files && e.target.files[0], msg = $('#photo-msg');
    e.target.value = '';
    if (!f) return;
    msg.classList.remove('is-ok'); msg.textContent = 'Réduction de la photo…';
    squarePhoto(f).then(function (b) {
      var d = new FormData(); d.append('photo', b, 'photo.' + (b.type === 'image/webp' ? 'webp' : 'jpg'));
      return photoSend('POST', d);
    }).then(function (r) {
      if (r.status === 200) { account.photo = r.data.photo; msg.textContent = 'Photo enregistrée.'; msg.classList.add('is-ok'); renderPhoto(); }
      else msg.textContent = r.data.message || 'Envoi impossible.';
    }).catch(function (err) { msg.textContent = err.message; });
  });
  $('#photo-remove').addEventListener('click', function () {
    if (!window.confirm('Retirer votre photo de profil ? Elle disparaît de toutes les applis du magasin.')) return;
    var msg = $('#photo-msg'); msg.classList.remove('is-ok');
    photoSend('DELETE').then(function (r) {
      if (r.status === 200) { account.photo = ''; msg.textContent = 'Photo retirée.'; msg.classList.add('is-ok'); renderPhoto(); }
      else msg.textContent = r.data.message || 'Impossible pour le moment.';
    });
  });

  $('#password-form').addEventListener('submit', function (e) {
    e.preventDefault();
    var f = e.target, msg = f.querySelector('.auth-msg');
    msg.classList.remove('is-ok');
    if (f.password.value.length < 8) { msg.textContent = 'Nouveau mot de passe : 8 caractères minimum.'; return; }
    if (f.password.value !== f.password2.value) { msg.textContent = 'Les deux nouveaux mots de passe ne sont pas identiques.'; return; }
    if (f.password.value === f.current.value) { msg.textContent = 'Choisissez un mot de passe différent de l’actuel.'; return; }
    busy(f, true);
    api('POST', '/api/hub/password', { current: f.current.value, password: f.password.value }).then(function (r) {
      busy(f, false);
      if (r.status === 200 && r.data.token) {
        setSession(r.data.token);
        f.reset();
        msg.textContent = 'Mot de passe modifié.';
        msg.classList.add('is-ok');
        if (account && account.mdp_provisoire) { account.mdp_provisoire = false; renderApps(); }
      } else {
        msg.textContent = r.data.message || 'Modification impossible.';
      }
    });
  });

  // DO4 (18/11) : « Mes données » pour tout compte (mot de passe redemandé), lisible et téléchargeable
  var donneesPreuve = '', donneesJson = null;
  $('#donnees-btn').addEventListener('click', function () {
    $('#donnees-form').reset();
    $('#donnees-form .auth-msg').textContent = '';
    $('#donnees-form').hidden = false;
    $('#donnees-vue').hidden = true;
    openSheet($('#donnees-sheet'));
  });
  function ligne(t, v) { return v === '' || v == null ? '' : '<li><b>' + esc(t) + ' :</b> ' + esc(v) + '</li>'; }
  function renderDonnees(d) {
    var c = d.compte || {}, ag = d.agorys || {}, vg = d.vigilys || {}, bo = d.boost;
    var appsN = (c.applications || []).map(function (x) { var a = appById(x); return a ? a.nom : x; }).join(', ');
    var html = '<h3>Mon compte</h3><ul class="donnees">' + ligne('Prénom', c.prenom) + ligne('Nom', c.nom) + ligne('E-mail', c.email) + ligne('Identifiant', c.identifiant) +
      ligne('Secteur', c.secteur) + ligne('Profil', profilName(c.profil)) + ligne('Applications', appsN || 'aucune') + ligne('Rôles', (c.roles || []).join(', ')) +
      ligne('Profil Vigilys / Maintys', c.profil_vigilys) + ligne('Créé le', fmtDate(c.cree_le)) + ligne('Validé le', fmtDate(c.valide_le) + (c.valide_par ? ' par ' + c.valide_par : '')) +
      ligne('Dernière connexion', fmtDate(c.derniere_connexion)) + ligne('Photo de profil', c.photo_de_profil) + '</ul>';
    html += '<h3>Journal du Hub (' + (d.journal || []).length + ')</h3><ul class="donnees">' + (d.journal || []).slice(0, 50).map(function (j) { return '<li>' + esc(fmtDate(j.date)) + ' · ' + esc(j.action) + ' (' + esc(j.par) + ')</li>'; }).join('') + '</ul>';
    if ((d.candidatures || []).length) html += '<h3>Candidatures</h3><ul class="donnees">' + d.candidatures.map(function (x) { return '<li>' + esc(ROLE_LABEL[x.role] || x.role) + ' · ' + esc(CAND_STATUS[x.statut] || x.statut) + ' · « ' + esc(x.motivation) + ' »</li>'; }).join('') + '</ul>';
    html += '<h3>Agorys</h3><ul class="donnees">' + ligne('Publications', (ag.publications || []).length) + ligne('Commentaires', (ag.commentaires || []).length) + ligne('Messages envoyés', (ag.messages_envoyes || []).length) +
      ligne('Réactions', ag.reactions) + ligne('Participations aux événements', ag.participations) + ligne('Présentation', ag.presentation) +
      (ag.profil ? ligne('Anniversaire', ag.profil.anniversaire) + ligne('Arrivée', ag.profil.arrivee) : '') + '</ul>';
    html += '<h3>Vigilys / Maintys</h3><ul class="donnees">' + (vg.fiche ? ligne('Fiche', vg.fiche.fiche + ' (' + vg.fiche.role + ')') : '<li>Aucune fiche reliée.</li>') + ligne('Appareils reliés', (vg.appareils || []).length) + '</ul>';
    if (bo) html += '<h3>Boost</h3><ul class="donnees">' + ligne('Points', bo.xp) + ligne('Succès', bo.badges) + ligne('Quiz joués', bo.quiz_joues) + ligne('Parties de Versus', bo.parties_versus) + ligne('Mercis envoyés', bo.mercis_envoyes) + ligne('Mercis reçus', bo.mercis_recus) + '</ul>';
    html += '<p class="auth-hint">' + esc(d.note || '') + '</p>' +
      '<p><button type="button" class="btn-main" id="donnees-dl">Télécharger mes données (fichier)</button></p>' +
      '<details class="donnees-suppr"><summary>Demander la suppression de mes données</summary><label>Un mot (facultatif)<textarea id="donnees-note" rows="2" maxlength="500"></textarea></label><button type="button" class="btn-soft danger" id="donnees-suppr">Envoyer la demande</button><p class="auth-msg" id="donnees-suppr-msg" role="status"></p></details>';
    $('#donnees-vue').innerHTML = html;
    $('#donnees-vue').hidden = false;
    $('#donnees-dl').addEventListener('click', function () {
      var blob = new Blob([JSON.stringify(donneesJson, null, 2)], { type: 'application/json' });
      var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'mes-donnees.json'; document.body.appendChild(a); a.click(); a.remove();
    });
    $('#donnees-suppr').addEventListener('click', function () {
      var m = $('#donnees-suppr-msg');
      api('POST', '/api/hub/mes-donnees/suppression', { preuve: donneesPreuve, text: $('#donnees-note').value }).then(function (r) {
        m.textContent = r.status === 200 ? 'Demande envoyée : le magasin va vous recontacter.' : (r.data.message || 'Envoi impossible.');
        m.classList.toggle('is-ok', r.status === 200);
      });
    });
  }
  $('#donnees-form').addEventListener('submit', function (e) {
    e.preventDefault();
    var f = e.target, msg = f.querySelector('.auth-msg');
    if (!f.password.value) { msg.textContent = 'Indiquez votre mot de passe.'; return; }
    busy(f, true);
    api('POST', '/api/hub/mes-donnees', { password: f.password.value }).then(function (r) {
      busy(f, false);
      if (r.status !== 200) { msg.textContent = r.data.message || 'Impossible pour le moment.'; return; }
      donneesPreuve = r.data.preuve || ''; donneesJson = r.data.donnees;
      f.reset(); f.hidden = true;
      renderDonnees(r.data.donnees || {});
    });
  });

  // G8 (18/11) : « Me déconnecter de cet appareil » (seulement ici) ou « Me déconnecter partout » (tous les appareils et les
  // applis ouvertes, après confirmation). Le serveur ferme alors aussi les sessions des applis (Boost…).
  $('#logout-here').addEventListener('click', function () {
    closeSheet($('#account-sheet'));
    leave('Vous êtes déconnecté de cet appareil.');
  });
  $('#logout-btn').addEventListener('click', function () {
    if (!window.confirm('Vous déconnecter de TOUS vos appareils (téléphone, ordinateur, tablette) et de toutes les applis ouvertes ?')) return;
    closeSheet($('#account-sheet'));
    api('POST', '/api/hub/logout').then(function () { leave('Vous êtes déconnecté de tous vos appareils.'); });
  });

  // --- Administration des comptes ---
  var adminList = [];
  var adminFilter = 'en_attente';
  var FILTER_LABEL = { en_attente: 'En attente', valide: 'Validés', autres: 'Suspendus / refusés' };
  var STATUT_LABEL = { en_attente: 'En attente', valide: 'Validé', refuse: 'Refusé', suspendu: 'Suspendu' };

  function fmtDate(v) {
    if (!v) return '';
    var d = new Date(String(v).replace(' ', 'T'));
    return isNaN(d) ? '' : d.toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit', year: 'numeric' });
  }

  function inFilter(a, f) {
    return f === 'autres' ? (a.statut === 'refuse' || a.statut === 'suspendu') : a.statut === f;
  }

  // Vigilys / Maintys (31/10) : profils et fiches qu'on peut relier à un compte (lus avec la liste des comptes)
  var VIGILYS = { profils: ['Superviseur', 'Chef de sécurité', 'Agent', 'Technicien', 'Responsable technique', 'Direction', 'Administratif', 'Demandeur'], fiches: [] };
  function loadVigilys() {
    return api('GET', '/api/hub/admin/vigilys-fiches').then(function (r) {
      if (r.status === 200 && r.data) VIGILYS = { profils: r.data.profils || VIGILYS.profils, fiches: r.data.fiches || [] };
    }).catch(function () {});
  }
  function vigilysBlock(a) {
    var profOpts = '<option value="">— Pas encore choisi —</option>' + VIGILYS.profils.filter(function (p) {
      return a.email || p !== 'Superviseur'; // un compte sans e-mail ne peut pas être Superviseur (refusé par le serveur)
    }).map(function (p) {
      return '<option value="' + esc(p) + '"' + (a.profil_vigilys === p ? ' selected' : '') + '>' + esc(p) + '</option>';
    }).join('');
    var ficheOpts = '<option value="">Créer sa fiche toute seule à sa première ouverture</option>' + VIGILYS.fiches.map(function (f) {
      var pris = f.lie_a && f.lie_a !== a.id;
      return '<option value="' + esc(f.id) + '"' + (a.vigilys_agent === f.id ? ' selected' : '') + (pris ? ' disabled' : '') + '>Relier à la fiche existante : ' + esc(f.name) + ' (' + esc(f.role) + ')' + (pris ? ' · déjà reliée' : '') + '</option>';
    }).join('');
    var cur = a.vigilys_agent && !VIGILYS.fiches.some(function (f) { return f.id === a.vigilys_agent; }) ? '<option value="' + esc(a.vigilys_agent) + '" selected>Sa fiche créée par le Hub</option>' : '';
    return '<fieldset class="vg-block"><legend>Vigilys / Maintys</legend>' +
      '<label class="chk"><input type="checkbox" name="partage"' + (a.partage ? ' checked' : '') + '> Compte partagé du poste de sécurité (Gmail commun : chaque agent entre ensuite avec son nom et son code)</label>' +
      '<label>Profil dans Vigilys et Maintys (compte personnel : il entre directement par la tuile, sans code)<select name="profil_vigilys">' + profOpts + '</select></label>' +
      '<label>Fiche<select name="vigilys_agent">' + cur + ficheOpts + '</select></label>' +
      '<p class="auth-hint">Les droits viennent du profil (comme dans Vigilys). Votre propre compte : reliez-le à votre fiche Superviseur pour garder votre historique.</p>' +
      '</fieldset>';
  }

  // G5 (18/11) : secteurs du magasin, pour voir et corriger celui d'un compte
  var SECTEURS = null;
  function loadSecteursAdmin() {
    if (SECTEURS) return Promise.resolve();
    return api('GET', '/api/hub/sectors').then(function (r) { SECTEURS = (r.status === 200 && r.data.tree) || []; }).catch(function () { SECTEURS = []; });
  }
  function secteurSelect(a) {
    if (!SECTEURS || !SECTEURS.length) return '';
    var opt = function (x) { return '<option value="' + esc(x.id) + '"' + (a.secteur === x.id ? ' selected' : '') + '>' + esc((x.emoji ? x.emoji + ' ' : '') + x.name) + '</option>'; };
    var html = '<option value="">— Pas encore choisi —</option>' + SECTEURS.map(function (loc) {
      return loc.children.length ? '<optgroup label="' + esc(loc.name) + '">' + loc.children.map(opt).join('') + '</optgroup>' : opt(loc);
    }).join('');
    return '<label>Secteur <small>(choisi à l’inscription ; il sert aux équipes de Boost)</small><select name="secteur">' + html + '</select></label>';
  }

  function loadAdmin() {
    $('#admin-list').innerHTML = '<p class="admin-empty">Chargement…</p>';
    // Fiches Vigilys d'abord, pour que la liste « Fiche » soit remplie à l'affichage
    return Promise.all([loadVigilys(), api('GET', '/api/hub/admin/accounts'), loadSecteursAdmin()]).then(function (res) {
      var r = res[1];
      if (r.status !== 200) { $('#admin-list').innerHTML = '<p class="admin-empty">' + esc(r.data.message || 'Liste indisponible.') + '</p>'; return; }
      adminList = r.data;
      refreshCandCount();
      renderAdmin();
    });
  }

  // Applications prévues pour un profil (champ « pour » de la fiche entreprise)
  function appsForProfil(pid) {
    return (ent.applications || []).filter(function (app) { return (app.pour || []).indexOf(pid) !== -1; }).map(function (app) { return app.id; });
  }

  function accountForm(a) {
    // Demande : applications précochées selon le profil proposé
    var checked = a.statut === 'en_attente' && !a.apps.length ? appsForProfil(a.profil || 'collaborateur') : a.apps;
    var apps = (ent.applications || []).map(function (app) {
      return '<label class="chk"><input type="checkbox" name="apps" value="' + esc(app.id) + '"' + (checked.indexOf(app.id) !== -1 ? ' checked' : '') + '> ' + esc(app.nom) + '</label>';
    }).join('');
    var profilOpts = profils.map(function (p) {
      return '<option value="' + esc(p.id) + '"' + (a.profil === p.id ? ' selected' : '') + '>' + esc(p.nom) + '</option>';
    }).join('');
    var directOpts = '<option value="">Non (espace magasin)</option>' + (ent.applications || []).map(function (app) {
      return '<option value="' + esc(app.id) + '"' + (a.acces_direct === app.id ? ' selected' : '') + '>Oui : ouvrir ' + esc(app.nom) + '</option>';
    }).join('');
    // Compte sans e-mail : accès d'un collaborateur seulement (décision du 12/10) → ni profil à changer, ni rôles
    if (!a.email) {
      return '<div class="acc-fields">' +
        '<fieldset><legend>Applications</legend>' + apps + '</fieldset>' +
        '<label>Accès direct<select name="acces_direct">' + directOpts + '</select></label>' +
        secteurSelect(a) +
        vigilysBlock(a) +
        '<p class="auth-hint">Compte sans e-mail : accès d’un collaborateur seulement (ni administrateur, ni animateur, ni modérateur, ni créateur). Mot de passe oublié : « Mot de passe provisoire ».</p>' +
        '</div>';
    }
    return '<div class="acc-fields">' +
      '<label>Profil<select name="profil">' + profilOpts + '</select></label>' +
      '<fieldset><legend>Applications</legend>' + apps + '</fieldset>' +
      '<label>Accès direct<select name="acces_direct">' + directOpts + '</select></label>' +
      secteurSelect(a) +
      vigilysBlock(a) +
      '<label class="chk"><input type="checkbox" name="admin"' + (a.admin ? ' checked' : '') + (a.id === account.id ? ' disabled' : '') + '> Administrateur (gère les comptes)</label>' +
      '<label class="chk"><input type="checkbox" name="moderateur"' + (a.moderateur ? ' checked' : '') + '> Modérateur de Boost (relit les propositions des collaborateurs dans Boost ; les modérateurs d’Agorys se choisissent dans Agorys ; à désigner avec la direction et le CSE)</label>' +
      '<label class="chk"><input type="checkbox" name="createur"' + (a.createur ? ' checked' : '') + '> Créateur (crée des quiz dans le Studio ; sur candidature)</label>' +
      '<label class="chk"><input type="checkbox" name="testeur"' + (a.testeur ? ' checked' : '') + '> Testeur (voit les démos express privées de Boost, pour les présentations au CSE et à la direction)</label>' +
      '<label class="chk"><input type="checkbox" name="parcours_lecteur"' + (a.parcours_lecteur ? ' checked' : '') + '> Lit les résultats du parcours d’intégration (direction, RH : lecture seule, dans Boost → Profil)</label>' +
      '<label class="chk"><input type="checkbox" name="idees_direction"' + (a.idees_direction ? ' checked' : '') + '> Répond aux idées : direction (boîte à idées d’Agorys : donne la suite des idées des sujets de la direction)</label>' +
      '<label class="chk"><input type="checkbox" name="idees_cse"' + (a.idees_cse ? ' checked' : '') + '> Répond aux idées : CSE (boîte à idées d’Agorys : donne la suite des idées des sujets du CSE)</label>' +
      '<label class="chk"><input type="checkbox" name="animateur"' + (a.animateur ? ' checked' : '') + '> Animateur de Boost (entre dans l’espace animateur avec son mot de passe du hub, seulement dans les rubriques cochées)</label>' +
      animPermsBlock(a) +
      '</div>';
  }

  // Rubriques de l'espace animateur de Boost. Même liste que le serveur (boost_anim_logic.js) et Boost (App.jsx, NAV) :
  // les changer ensemble. Un administrateur a toujours toutes les rubriques.
  var ANIM_RUBRIQUES = [
    ['questionnaires', 'Questionnaires'], ['validation', 'À valider (relecture des quiz)'], ['tokens', 'Jetons'], ['results', 'Résultats'], ['messages', 'Messages'],
    ['direct', 'En direct (mur de réponses)'], ['versus', 'Versus'], ['championnat', 'Championnat'], ['escape', 'Escape game'],
    ['raid', 'Raid du magasin'], ['pronos', 'Pronostics'], ['suggestions', 'Suggestions de quiz'], ['creations', 'Quiz des créateurs et Atelier'],
    ['idees', 'Boîte à idées'], ['saviez', 'Le saviez-vous ?'], ['mercis', 'Mercis'], ['jauges', 'Jauges solidaires (montants privés)'], ['marche', 'Marche (défi de pas)'],
    ['modules', 'Modules à débloquer'], ['sectors', 'Secteurs'], ['indicateurs', 'Indicateurs de la direction'],
    ['calendrier', 'Calendrier de l’année'], ['appearance', 'Apparence'], ['devices', 'Appareils'], ['settings', 'Réglages et « Mes données »'],
    ['testeurs', 'Testeurs (démo)'],
  ];
  var ANIM_PRESETS = {
    animateur: ['questionnaires', 'validation', 'tokens', 'results', 'messages', 'versus', 'championnat', 'escape', 'raid', 'direct', 'pronos', 'suggestions', 'creations', 'idees', 'mercis', 'marche', 'saviez'],
    chef: ['direct'], // chef d'équipe : seulement de petites animations en direct (mur de réponses)
    relecteur: ['validation'], // relecteur (ex. référent sécurité) : lit les quiz en attente et laisse des remarques (décision du 12/10)
  };
  function animPermsBlock(a) {
    var mine = a.anim_perms || [];
    var boxes = ANIM_RUBRIQUES.map(function (r) {
      return '<label class="chk"><input type="checkbox" name="anim_perms" value="' + r[0] + '"' + (mine.indexOf(r[0]) !== -1 ? ' checked' : '') + '> ' + esc(r[1]) + '</label>';
    }).join('');
    return '<fieldset class="anim-perms"' + (a.animateur ? '' : ' style="display:none"') + '><legend>Rubriques de l’espace animateur</legend>' +
      (a.admin ? '<p class="journal-note">Administrateur : il a déjà toutes les rubriques.</p>' : '') +
      '<p class="anim-presets">Profil tout prêt : <button type="button" class="btn-soft" data-preset="animateur">Animateur</button> ' +
      '<button type="button" class="btn-soft" data-preset="chef">Chef d’équipe (En direct seulement)</button> ' +
      '<button type="button" class="btn-soft" data-preset="relecteur">Relecteur (À valider seulement)</button></p>' + boxes + '</fieldset>';
  }
  function setAnimPerms(card, list) {
    card.querySelectorAll('input[name="anim_perms"]').forEach(function (b) { b.checked = list.indexOf(b.value) !== -1; });
  }

  // Recherche d'un compte : sans majuscules ni accents
  function norm(s) { return String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').trim(); }
  function matches(a, q) {
    // Aussi par « titre » (demande de l'utilisateur) : profil, rôles, applications ouvertes
    var titres = [profilName(a.profil),
      a.admin ? 'administrateur admin' : '', a.animateur ? 'animateur' : '', a.moderateur ? 'moderateur' : '',
      a.testeur ? 'testeur' : '', a.parcours_lecteur ? 'parcours lecteur' : '', a.idees_direction ? 'repond aux idees direction' : '', a.idees_cse ? 'repond aux idees cse' : '', a.createur ? 'createur' : '',
      a.profil_vigilys || '', a.profil_vigilys ? 'vigilys maintys' : '', a.partage ? 'partage poste de securite' : '', a.secteur_nom || '',
      (a.apps || []).map(function (id) { var x = appById(id); return x ? x.nom : id; }).join(' ')];
    var hay = norm([a.prenom, a.nom, a.prenom && a.nom ? a.nom + ' ' + a.prenom : '', a.identifiant, a.email].concat(titres).join(' | '));
    return q.split(/\s+/).every(function (w) { return hay.indexOf(w) !== -1; });
  }
  $('#admin-sort').addEventListener('change', function () { renderAdmin(); });
  $('#admin-search').addEventListener('input', function () { if (adminFilter === 'journal') renderJournal(); else renderAdmin(); });

  function renderAdmin() {
    document.querySelectorAll('#admin-filter button').forEach(function (b) {
      var f = b.getAttribute('data-filter');
      var n = adminList.filter(function (a) { return inFilter(a, f); }).length;
      b.classList.toggle('is-on', f === adminFilter);
      b.setAttribute('aria-selected', f === adminFilter ? 'true' : 'false'); // accessibilité (08/12)
      b.textContent = f === 'journal' ? 'Journal' : f === 'candidatures' ? 'Candidatures' + (candPending ? ' (' + candPending + ')' : '') : FILTER_LABEL[f] + ' (' + n + ')';
    });
    $('#admin-search-box').hidden = adminFilter === 'candidatures';
    $('#admin-sort-box').hidden = adminFilter === 'journal' || adminFilter === 'candidatures';
    if (adminFilter === 'journal') { if (journalRows && journalPour === adminFilter) renderJournal(); else loadJournal(0); return; }
    if (adminFilter === 'candidatures') { loadCandidatures(); return; }
    // Recherche (14/10) : quand on tape un nom, on cherche dans TOUS les comptes, quel que soit l'onglet
    var q = norm($('#admin-search').value);
    var list = q ? adminList.filter(function (a) { return matches(a, q); })
      : adminList.filter(function (a) { return inFilter(a, adminFilter); });
    // G3 (18/11) : tri au choix (le plus récent d'abord par défaut)
    var tri = ($('#admin-sort') || {}).value || 'recent';
    var cle = function (a) {
      if (tri === 'nom') return norm((a.nom || '') + ' ' + (a.prenom || ''));
      if (tri === 'prenom') return norm((a.prenom || '') + ' ' + (a.nom || ''));
      if (tri === 'profil') return norm(profilName(a.profil) + ' ' + (a.profil_vigilys || '') + ' ' + a.nom);
      return '';
    };
    list = list.slice();
    if (tri === 'connexion') list.sort(function (x, y) { return String(x.dernier_acces || '').localeCompare(String(y.dernier_acces || '')); });
    else if (tri !== 'recent') list.sort(function (x, y) { return cle(x).localeCompare(cle(y), 'fr'); });
    if (!list.length) {
      $('#admin-list').innerHTML = '<p class="admin-empty">' + (q ? 'Aucun compte ne correspond à « ' + esc($('#admin-search').value.trim()) + ' ».'
        : adminFilter === 'en_attente' ? 'Aucune demande en attente.' : 'Aucun compte ici.') + '</p>';
      return;
    }
    var found = q ? '<p class="journal-note">' + list.length + ' compte' + (list.length > 1 ? 's' : '') + ' trouvé' + (list.length > 1 ? 's' : '') + ', tous statuts confondus.</p>' : '';
    // G3 : au téléphone comme au PC, les comptes validés sont repliés (nom, e-mail, dates) ; on touche pour les modifier
    var replie = function (a) { return a.statut === 'valide' && !(q && list.length === 1); };
    $('#admin-list').innerHTML = found + list.map(function (a) {
      var self = a.id === account.id;
      var meta = a.statut === 'en_attente' ? 'Demande du ' + fmtDate(a.created) + (a.demande_effacee_le ? ' · effacée automatiquement le ' + fmtDate(a.demande_effacee_le) + ' si elle n’est pas traitée' : '')
        : a.statut === 'refuse' ? 'Demande refusée' + (a.demande_effacee_le ? ' · effacée automatiquement le ' + fmtDate(a.demande_effacee_le) : '')
        : a.statut === 'suspendu' && a.suspendu_le ? 'Suspendu le ' + fmtDate(a.suspendu_le) + (a.efface_le ? ' · effacé automatiquement le ' + fmtDate(a.efface_le) + ' (avec ses données de Boost)' : '')
        : (a.valide_le ? 'Validé le ' + fmtDate(a.valide_le) + (a.valide_par ? ' par ' + a.valide_par : '') : STATUT_LABEL[a.statut]) +
          (a.dernier_acces ? ' · dernière connexion le ' + fmtDate(a.dernier_acces) : '');
      var infos = [];
      if (a.secteur_nom) infos.push('Secteur : ' + a.secteur_nom);
      if (a.profil_vigilys) infos.push('Vigilys / Maintys : ' + a.profil_vigilys);
      if (a.mdp_provisoire) infos.push('🔑 Mot de passe provisoire pas encore changé');
      // G7 (18/11) : le rappel d'inactivité est parti, la suspension approche
      var alerte = a.inactif_prevenu_le ? '<p class="acc-alerte">⚠️ Pas de connexion depuis presque 12 mois : ' + (a.email ? 'prévenu par e-mail le ' : 'rappel noté le (sans e-mail : prévenez-le de vive voix) ') + esc(fmtDate(a.inactif_prevenu_le)) + '. Compte suspendu vers le ' + esc(fmtDate(a.inactif_suspendu_vers)) + ' s’il ne se connecte pas.</p>' : '';
      var actions;
      if (a.statut === 'en_attente') {
        actions = '<button type="button" class="btn-main" data-act="valider">Valider</button>' +
          '<button type="button" class="btn-soft" data-act="refuser">Refuser</button>';
      } else if (a.statut === 'valide') {
        actions = '<button type="button" class="btn-main" data-act="enregistrer">Enregistrer</button>' +
          (self ? '' : '<button type="button" class="btn-soft" data-act="mdp">' + (a.email ? 'Envoyer un lien de mot de passe' : 'Mot de passe provisoire') + '</button>' +
            '<button type="button" class="btn-soft" data-act="deconnecter" title="Ferme toutes ses sessions (téléphone perdu…) sans suspendre le compte">Déconnecter partout</button>' +
            '<button type="button" class="btn-soft danger" data-act="suspendre">Suspendre</button>');
      } else {
        actions = '<button type="button" class="btn-main" data-act="valider">Réactiver</button>' +
          '<button type="button" class="btn-soft danger" data-act="supprimer">' + (a.statut === 'suspendu' ? 'Supprimer maintenant' : 'Supprimer') + '</button>';
      }
      if (a.appareil_en_attente && !self) actions += '<button type="button" class="btn-soft" data-act="appareil" title="Le code par e-mail n’arrive pas ? Faites confiance à l’appareil qui l’a demandé.">Faire confiance à son nouvel appareil</button>';
      // B1 (18/11) : une demande refusée montre aussi ses applications, pour pouvoir la réactiver
      var corps = accountForm(a) + '<p class="acc-msg" role="status"></p>' + '<div class="acc-actions">' + actions + '</div>';
      if (a.statut === 'refuse') corps = '<p class="journal-note">Pour réactiver : cochez ses applications, puis « Réactiver ».</p>' + corps;
      return '<article class="acc" data-id="' + esc(a.id) + '">' +
        '<div class="acc-head"><span class="acc-avatar" aria-hidden="true">' + esc((a.prenom || '?').charAt(0).toUpperCase()) + '</span>' +
        '<div><strong>' + esc(a.prenom + ' ' + (a.nom || '')) + (self ? ' <em>(vous)</em>' : '') + '</strong><span>' + esc(a.email || ('🔑 Identifiant : ' + (a.identifiant || '') + ' · sans e-mail')) + '</span><small>' + esc(meta) + '</small>' +
        (infos.length ? '<small>' + esc(infos.join(' · ')) + '</small>' : '') + '</div></div>' + alerte +
        (replie(a) ? '<details class="acc-more"><summary>Modifier ses accès</summary>' + corps + '</details>' : corps) +
        '</article>';
    }).join('');
  }

  // Changer le profil d'une demande recoche les applications prévues pour ce profil
  // Case « Animateur » : montre les rubriques ; cochée la première fois, profil « Animateur » précoché
  $('#admin-list').addEventListener('change', function (e) {
    if (e.target.name !== 'animateur') return;
    var card = e.target.closest('.acc');
    var box = card.querySelector('.anim-perms');
    if (box) box.style.display = e.target.checked ? '' : 'none';
    var any = Array.prototype.some.call(card.querySelectorAll('input[name="anim_perms"]'), function (b) { return b.checked; });
    if (e.target.checked && !any) setAnimPerms(card, ANIM_PRESETS.animateur);
  });
  $('#admin-list').addEventListener('click', function (e) {
    var b = e.target.closest('button[data-preset]');
    if (!b) return;
    setAnimPerms(b.closest('.acc'), ANIM_PRESETS[b.getAttribute('data-preset')] || []);
  });

  $('#admin-list').addEventListener('change', function (e) {
    if (e.target.name !== 'profil') return;
    var card = e.target.closest('.acc');
    var acc = adminList.find(function (x) { return x.id === card.getAttribute('data-id'); });
    if (!acc || acc.statut !== 'en_attente') return;
    var want = appsForProfil(e.target.value);
    card.querySelectorAll('input[name="apps"]').forEach(function (b) { b.checked = want.indexOf(b.value) !== -1; });
  });

  // --- Candidatures « Devenir modérateur / créateur » (envoyées depuis le Profil de Boost) ---
  // Décision avec la direction et le CSE ; accepter coche la case du compte ; un refus demande un mot d'explication.
  var candPending = 0;
  var ROLE_LABEL = { moderateur: 'Modérateur de Boost', createur: 'Créateur', testeur: 'Testeur', parcours_lecteur: 'Lecteur du parcours', idees_direction: 'Répond aux idées : direction', idees_cse: 'Répond aux idées : CSE' };
  var CAND_STATUS = { en_attente: 'En attente', acceptee: 'Acceptée', refusee: 'Refusée' };
  function refreshCandCount() {
    api('GET', '/api/hub/admin/candidatures').then(function (r) {
      if (r.status !== 200) return;
      candPending = r.data.filter(function (c) { return c.status === 'en_attente'; }).length;
      var b = document.querySelector('#admin-filter button[data-filter="candidatures"]');
      if (b) b.textContent = 'Candidatures' + (candPending ? ' (' + candPending + ')' : '');
    });
  }
  function loadCandidatures() {
    $('#admin-list').innerHTML = '<p class="admin-empty">Chargement…</p>';
    api('GET', '/api/hub/admin/candidatures').then(function (r) {
      if (adminFilter !== 'candidatures') return;
      if (r.status !== 200) { $('#admin-list').innerHTML = '<p class="admin-empty">' + esc(r.data.message || 'Indisponible.') + '</p>'; return; }
      candPending = r.data.filter(function (c) { return c.status === 'en_attente'; }).length;
      var intro = '<p class="journal-note">Les collaborateurs candidatent depuis leur Profil dans Boost. Décidez avec la direction et le CSE : accepter coche la case du compte ; refuser demande un mot d’explication, que la personne lira.</p>';
      if (!r.data.length) { $('#admin-list').innerHTML = intro + '<p class="admin-empty">Aucune candidature pour le moment.</p>'; return; }
      $('#admin-list').innerHTML = intro + r.data.map(function (c) {
        var a = c.account || {};
        var head = '<div class="acc-head"><span class="acc-avatar" aria-hidden="true">' + esc((a.prenom || '?').charAt(0).toUpperCase()) + '</span>' +
          '<div><strong>' + esc((a.prenom || '') + ' ' + (a.nom || '')) + ' · ' + esc(ROLE_LABEL[c.role] || c.role) + '</strong>' +
          '<span>' + esc(a.email || '') + (a.sector ? ' · ' + esc(a.sector) : '') + '</span>' +
          '<small>Candidature du ' + esc(fmtDate(c.created)) + (a.since ? ' · compte depuis le ' + esc(fmtDate(a.since)) : '') + '</small></div></div>';
        var body = '<p class="cand-motivation">« ' + esc(c.motivation) + ' »</p>';
        if (c.status !== 'en_attente') {
          return '<article class="acc">' + head + body + '<p class="acc-msg">' + esc(CAND_STATUS[c.status] || c.status) + (c.decided_by ? ' par ' + esc(c.decided_by) : '') + (c.note ? ' · « ' + esc(c.note) + ' »' : '') + '</p></article>';
        }
        return '<article class="acc" data-cand="' + esc(c.id) + '">' + head + body +
          '<label class="cand-note">Mot pour la personne <small>(obligatoire en cas de refus)</small><textarea rows="2" maxlength="500"></textarea></label>' +
          '<p class="acc-msg" role="status"></p>' +
          '<div class="acc-actions"><button type="button" class="btn-main" data-cand-act="acceptee">Accepter</button><button type="button" class="btn-soft" data-cand-act="refusee">Refuser</button></div></article>';
      }).join('');
    });
  }
  $('#admin-list').addEventListener('click', function (e) {
    var b = e.target.closest('button[data-cand-act]');
    if (!b) return;
    var card = b.closest('[data-cand]');
    var decision = b.getAttribute('data-cand-act');
    var note = card.querySelector('textarea').value;
    if (decision === 'acceptee' && !window.confirm('Accepter cette candidature ? La case sera cochée sur son compte.')) return;
    b.disabled = true;
    api('POST', '/api/hub/admin/candidatures/' + card.getAttribute('data-cand'), { decision: decision, note: note }).then(function (r) {
      b.disabled = false;
      if (r.status !== 200) { card.querySelector('.acc-msg').textContent = r.data.message || 'Impossible.'; return; }
      loadAdmin();
    });
  });

  // --- Journal : qui a fait quoi sur les comptes (lecture seule) ---
  var ACTION_LABEL = {
    boost_resultats_effaces: 'a effacé les résultats d’un questionnaire de Boost',
    demande: 'a demandé un compte',
    validation: 'a validé le compte de',
    reactivation: 'a réactivé le compte de',
    refus: 'a refusé la demande de',
    suspension: 'a suspendu le compte de',
    remise_en_attente: 'a remis en attente le compte de',
    droits: 'a modifié les droits de',
    mot_de_passe_provisoire: 'a donné un mot de passe provisoire à',
    mot_de_passe_modifie: 'a changé son mot de passe',
    mot_de_passe_reinitialise: 'a choisi un nouveau mot de passe (lien reçu par e-mail)',
    suppression: 'a supprimé le compte de',
    suppression_auto: 'a effacé (3 mois après la suspension) le compte de',
    inactivite_rappel: 'a envoyé un rappel (bientôt 12 mois sans connexion) à',
    suspension_inactivite: 'a suspendu (12 mois sans connexion) le compte de',
    nouvelle_connexion: 's’est connecté(e) depuis un nouvel appareil',
    appareil_approuve: 'a fait confiance au nouvel appareil de',
    creation_sans_email: 'a créé un compte sans e-mail pour',
    candidature: 'a envoyé une candidature',
    candidature_refusee: 'n’a pas retenu la candidature de',
    entree_animateur: 'a ouvert l’espace animateur de Boost',
    sante_accorde: 'a ouvert la page « Santé d’Elvanys » à',
    sante_retire: 'a fermé la page « Santé d’Elvanys » à',
    lien_mot_de_passe_envoye: 'a envoyé un lien de nouveau mot de passe à',
    deconnexion_partout_admin: 'a fermé toutes les sessions de',
  };
  var FIELD_LABEL = { secteur: 'Secteur', partage: 'Compte partagé du poste', profil_vigilys: 'Profil Vigilys / Maintys', vigilys_agent: 'Fiche Vigilys', statut: 'Statut', profil: 'Profil', apps: 'Applications', acces_direct: 'Accès direct', admin: 'Administrateur', moderateur: 'Modérateur de Boost', createur: 'Créateur', testeur: 'Testeur', parcours_lecteur: 'Lecteur du parcours', idees_direction: 'Répond aux idées : direction', idees_cse: 'Répond aux idées : CSE', animateur: 'Animateur', anim_perms: 'Rubriques animateur' };
  function shortName(label) { return String(label || '').replace(/s*<[^>]*>$/, '') || '(compte supprimé)'; }
  function fieldValue(k, v) {
    if (k === 'admin' || k === 'moderateur' || k === 'createur' || k === 'testeur' || k === 'parcours_lecteur' || k === 'idees_direction' || k === 'idees_cse' || k === 'animateur') return v ? 'oui' : 'non';
    if (k === 'anim_perms') {
      var ids = String(v || '').split(',').filter(Boolean);
      return ids.length ? ids.map(function (id) { var r = ANIM_RUBRIQUES.filter(function (x) { return x[0] === id; })[0]; return r ? r[1] : id; }).join(', ') : 'aucune';
    }
    if (k === 'statut') return STATUT_LABEL[v] || v;
    if (k === 'apps') return v ? String(v).split(',').map(function (id) { var x = (ent.applications || []).filter(function (a) { return a.id === id; })[0]; return x ? x.nom : id; }).join(', ') : 'aucune';
    if (k === 'profil') { var p = profils.filter(function (x) { return x.id === v; })[0]; return p ? p.nom : v; }
    if (k === 'acces_direct' && v) { var ap = (ent.applications || []).filter(function (x) { return x.id === v; })[0]; return ap ? ap.nom : v; }
    if (k === 'secteur') {
      var nomS = '';
      (SECTEURS || []).forEach(function (loc) { if (loc.id === v) nomS = loc.name; (loc.children || []).forEach(function (c) { if (c.id === v) nomS = c.name; }); });
      return nomS || (v ? 'un secteur' : 'aucun');
    }
    return v || 'aucun';
  }
  function fmtDateTime(v) {
    var d = new Date(String(v || '').replace(' ', 'T'));
    return isNaN(d) ? '' : d.toLocaleString('fr-FR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  }
  // G2 (18/11) : le journal se cherche (nom, action), cache par défaut les entrées dans l'espace animateur, et se lit page
  // par page (« Voir les plus anciennes ») au-delà des 300 dernières lignes
  var journalRows = null, journalPage = 0, journalPour = '', journalPlus = false;
  function loadJournal(page) {
    journalPage = page || 0;
    if (!journalPage) $('#admin-list').innerHTML = '<p class="admin-empty">Chargement…</p>';
    var sansAnim = !journalAnim;
    api('GET', '/api/hub/admin/audit?page=' + journalPage + (sansAnim ? '&sans_anim=1' : '')).then(function (r) {
      if (adminFilter !== 'journal') return;
      if (r.status !== 200) { $('#admin-list').innerHTML = '<p class="admin-empty">' + esc(r.data.message || 'Journal indisponible.') + '</p>'; return; }
      journalRows = (journalPage ? (journalRows || []) : []).concat(r.data);
      journalPlus = r.data.length === 300;
      journalPour = 'journal';
      renderJournal();
    });
  }
  function journalLine(l) {
    var who = l.actor ? shortName(l.actor) : (l.action === 'demande' ? shortName(l.target) : (l.action === 'suppression_auto' || l.action === 'inactivite_rappel' || l.action === 'suspension_inactivite') ? 'Le hub' : (l.action === 'sante_accorde' || l.action === 'sante_retire') ? 'L’atelier' : 'Sécurité');
    var verb = ACTION_LABEL[l.action] || l.action;
    var target = (l.action === 'demande' || l.action === 'mot_de_passe_modifie' || l.action === 'mot_de_passe_reinitialise' || l.action === 'entree_animateur' || l.action === 'nouvelle_connexion') ? '' : ' ' + shortName(l.target);
    var det = Object.keys(l.details || {}).filter(function (k) { return FIELD_LABEL[k] && Array.isArray(l.details[k]); }).map(function (k) {
      return '<li>' + esc(FIELD_LABEL[k]) + ' : ' + esc(fieldValue(k, l.details[k][0])) + ' → <b>' + esc(fieldValue(k, l.details[k][1])) + '</b></li>';
    }).join('');
    var line = l.action === 'compte_bloque'
      ? '🔒 Compte de <b>' + esc(shortName(l.target)) + '</b> bloqué 15 min' + (l.details && l.details.appareils ? ' après ' + esc(l.details.essais || 20) + ' mots de passe faux depuis ' + esc(l.details.appareils) + ' appareils' : ' après des mots de passe faux')
      : '<b>' + esc(who) + '</b> ' + esc(verb) + '<b>' + esc(target) + '</b>';
    // 16/12 : appareil jamais vu pour ce compte (hub_connexion_logic.js)
    var appareil = l.action === 'nouvelle_connexion' && l.details ? [l.details.appareil, l.details.appli, l.details.premiere ? 'première connexion' : ''].filter(Boolean).join(' · ') : '';
    if (appareil) line += ' <small>(' + esc(appareil) + ')</small>';
    if (l.action === 'suppression_auto' && l.details && l.details.motif) line += ' <small>(' + esc(l.details.motif) + ')</small>';
    return { html: '<div class="journal-row"><span class="journal-date">' + esc(fmtDateTime(l.created)) + '</span><p>' + line + '</p>' + (det ? '<ul>' + det + '</ul>' : '') + '</div>',
      // 10/12 (2e passage) : la recherche lit aussi le détail (« Répond aux idées », « Applications »…)
      texte: norm([who, verb, l.target, l.actor, appareil].concat(Object.keys(l.details || {}).filter(function (k) { return FIELD_LABEL[k]; }).map(function (k) { return FIELD_LABEL[k]; })).join(' ')) };
  }
  function renderJournal() {
    var q = norm($('#admin-search').value);
    var rows = (journalRows || []).map(journalLine).filter(function (x) { return !q || q.split(/\s+/).every(function (w) { return x.texte.indexOf(w) !== -1; }); });
    var tete = '<p class="journal-note">Le journal ne peut être ni modifié ni effacé depuis le Hub. Le nom d’une personne partie devient « Ancien collaborateur » 12 mois après son départ.</p>' +
      '<label class="chk journal-anim"><input type="checkbox" id="journal-anim"' + (journalAnim ? ' checked' : '') + '> Montrer aussi les entrées dans l’espace animateur de Boost</label>';
    var fin = journalPlus ? '<p><button type="button" class="btn-soft" id="journal-plus">Voir les plus anciennes</button></p>' : '';
    $('#admin-list').innerHTML = tete + (rows.length ? rows.map(function (x) { return x.html; }).join('') : '<p class="admin-empty">' + (q ? 'Rien dans le journal pour « ' + esc($('#admin-search').value.trim()) + ' ».' : 'Rien dans le journal pour le moment.') + '</p>') + fin;
    $('#journal-anim').addEventListener('change', function (e) { journalAnim = e.target.checked; loadJournal(0); });
    var plus = $('#journal-plus'); if (plus) plus.addEventListener('click', function () { loadJournal(journalPage + 1); });
  }
  var journalAnim = false;

  $('#noemail-form').addEventListener('submit', function (e) {
    e.preventDefault();
    var f = e.target, msg = f.querySelector('.auth-msg');
    msg.classList.remove('is-ok');
    if (f.prenom.value.trim().length < 2) { msg.textContent = 'Indiquez au moins le prénom.'; return; }
    busy(f, true);
    api('POST', '/api/hub/admin/accounts', { prenom: f.prenom.value, nom: f.nom.value }).then(function (r) {
      busy(f, false);
      if (r.status !== 200) { msg.textContent = r.data.message || 'Création impossible.'; return; }
      var a = r.data.account;
      msg.innerHTML = 'Compte de ' + esc(a.prenom) + ' créé. Identifiant : <code>' + esc(a.identifiant) + '</code> · mot de passe provisoire : <code>' + esc(r.data.password) + '</code><br>Remettez-les en main propre (sur papier) : la personne choisira son mot de passe à la première connexion. Le mot de passe ne sera plus affiché.';
      msg.classList.add('is-ok');
      f.prenom.value = ''; f.nom.value = '';
      loadAdmin();
    });
  });

  $('#admin-filter').addEventListener('click', function (e) {
    var b = e.target.closest('button[data-filter]');
    if (!b) return;
    adminFilter = b.getAttribute('data-filter');
    journalPour = '';
    renderAdmin();
  });

  function readForm(card) {
    var out = {};
    var profil = card.querySelector('select[name="profil"]');
    if (profil) out.profil = profil.value;
    var boxes = card.querySelectorAll('input[name="apps"]');
    if (boxes.length) out.apps = Array.prototype.filter.call(boxes, function (b) { return b.checked; }).map(function (b) { return b.value; });
    var direct = card.querySelector('select[name="acces_direct"]');
    if (direct) out.acces_direct = direct.value;
    var sect = card.querySelector('select[name="secteur"]');
    if (sect) out.secteur = sect.value;
    var part = card.querySelector('input[name="partage"]');
    if (part) out.partage = part.checked;
    var pv = card.querySelector('select[name="profil_vigilys"]');
    if (pv) out.profil_vigilys = pv.value;
    var va = card.querySelector('select[name="vigilys_agent"]');
    if (va) out.vigilys_agent = va.value;
    var adm = card.querySelector('input[name="admin"]');
    if (adm && !adm.disabled) out.admin = adm.checked;
    var mod = card.querySelector('input[name="moderateur"]');
    if (mod) out.moderateur = mod.checked;
    var crea = card.querySelector('input[name="createur"]');
    if (crea) out.createur = crea.checked;
    var tst = card.querySelector('input[name="testeur"]');
    if (tst) out.testeur = tst.checked;
    var plc = card.querySelector('input[name="parcours_lecteur"]');
    if (plc) out.parcours_lecteur = plc.checked;
    var idd = card.querySelector('input[name="idees_direction"]');
    if (idd) out.idees_direction = idd.checked;
    var idc = card.querySelector('input[name="idees_cse"]');
    if (idc) out.idees_cse = idc.checked;
    var anim = card.querySelector('input[name="animateur"]');
    if (anim) {
      out.animateur = anim.checked;
      if (anim.checked) out.anim_perms = Array.prototype.filter.call(card.querySelectorAll('input[name="anim_perms"]'), function (b) { return b.checked; }).map(function (b) { return b.value; });
    }
    return out;
  }

  // Double appui pour confirmer (pas de fenêtre système) : le bouton change de texte 4 s.
  function confirmInline(btn, label) {
    if (btn.dataset.confirm === '1') { btn.dataset.confirm = ''; return true; }
    var old = btn.textContent;
    btn.dataset.confirm = '1';
    btn.textContent = label;
    setTimeout(function () { if (btn.dataset.confirm === '1') { btn.dataset.confirm = ''; btn.textContent = old; } }, 4000);
    return false;
  }

  $('#admin-list').addEventListener('click', function (e) {
    var b = e.target.closest('button[data-act]');
    if (!b) return;
    var card = b.closest('.acc');
    var aid = card.getAttribute('data-id');
    var acc = adminList.find(function (x) { return x.id === aid; });
    var msg = card.querySelector('.acc-msg');
    var act = b.getAttribute('data-act');
    msg.textContent = '';
    msg.classList.remove('is-ok');

    if (act === 'appareil') {
      if (!confirmInline(b, 'Confirmer : c’est bien elle ou lui ?')) return;
      api('POST', '/api/hub/admin/accounts/' + aid + '/appareil').then(function (r) {
        b.textContent = 'Faire confiance à son nouvel appareil';
        if (r.status !== 200) { msg.textContent = r.data.message || 'Impossible.'; return; }
        msg.textContent = 'Appareil reconnu pour 30 jours : ' + acc.prenom + ' peut se reconnecter, sans code.';
        msg.classList.add('is-ok');
      });
      return;
    }
    if (act === 'mdp') {
      // Q1 (18/11) : avec e-mail, un lien part chez la personne (personne d'autre ne voit son mot de passe) ;
      // sans e-mail, un mot de passe provisoire à remettre en main propre (à changer avant d'ouvrir les applis)
      var label = acc.email ? 'Envoyer un lien de mot de passe' : 'Mot de passe provisoire';
      if (!confirmInline(b, acc.email ? 'Confirmer : envoyer le lien ?' : 'Confirmer ?')) return;
      api('POST', '/api/hub/admin/accounts/' + aid + '/password').then(function (r) {
        b.textContent = label;
        if (r.status !== 200) { msg.textContent = r.data.message || 'Impossible.'; return; }
        if (r.data.envoye) msg.textContent = 'Un lien pour choisir un nouveau mot de passe vient de partir sur l’adresse e-mail de ' + acc.prenom + ' (valable 30 minutes, une seule fois). Personne d’autre ne voit son mot de passe ; l’actuel reste valable tant qu’il n’a pas servi.';
        else msg.innerHTML = 'Mot de passe provisoire de ' + esc(acc.prenom) + ' : <code>' + esc(r.data.password) + '</code><br>À remettre en main propre : à sa prochaine connexion, ' + esc(acc.prenom) + ' devra en choisir un (les applications restent fermées d’ici là). Il ne sera plus affiché.';
        msg.classList.add('is-ok');
      });
      return;
    }
    if (act === 'deconnecter') {
      if (!confirmInline(b, 'Confirmer : tout fermer ?')) return;
      api('POST', '/api/hub/admin/accounts/' + aid + '/deconnecter').then(function (r) {
        b.textContent = 'Déconnecter partout';
        if (r.status !== 200) { msg.textContent = r.data.message || 'Impossible.'; return; }
        msg.textContent = 'Toutes les sessions de ' + acc.prenom + ' sont fermées (Hub et applis, sur tous ses appareils). Son compte reste actif.';
        msg.classList.add('is-ok');
      });
      return;
    }
    if (act === 'supprimer') {
      if (!confirmInline(b, 'Confirmer la suppression')) return;
      api('DELETE', '/api/hub/admin/accounts/' + aid).then(function (r) {
        if (r.status !== 200) { msg.textContent = r.data.message || 'Impossible.'; return; }
        loadAdmin().then(refreshMe);
      });
      return;
    }
    if (act === 'suspendre' && !confirmInline(b, 'Confirmer ?')) return;
    if (act === 'refuser' && !confirmInline(b, 'Confirmer le refus')) return;

    var body = act === 'refuser' ? { statut: 'refuse' } : act === 'suspendre' ? { statut: 'suspendu' } : readForm(card);
    if (act === 'valider') {
      body.statut = 'valide';
      if (!body.apps || !body.apps.length) { msg.textContent = 'Cochez au moins une application.'; return; }
    }
    b.disabled = true;
    api('POST', '/api/hub/admin/accounts/' + aid, body).then(function (r) {
      b.disabled = false;
      if (r.status !== 200) { msg.textContent = r.data.message || 'Impossible.'; return; }
      var i = adminList.findIndex(function (x) { return x.id === aid; });
      adminList[i] = r.data;
      if (aid === account.id) { account = Object.assign(account, r.data); renderApps(); }
      // 10/12 (2e passage) : « Répond aux idées » sans Agorys = la personne ne verra jamais les idées : on le dit
      var sansAgorys = (body.idees_direction || body.idees_cse) && !body.admin && body.apps && body.apps.indexOf('agorys') === -1;
      if (act === 'enregistrer') { msg.textContent = sansAgorys ? 'Enregistré. Attention : « Répond aux idées » ne sert à rien sans l’application Agorys : cochez aussi Agorys.' : 'Enregistré.'; msg.classList.add(sansAgorys ? 'is-warn' : 'is-ok'); return; }
      renderAdmin();
      refreshMe();
    });
  });

  // --- Verrou de l'administration : mot de passe redemandé après 10 min sans activité ---
  // La dernière activité est gardée sur l'appareil : rouvrir le hub le lendemain redemande le mot de passe.
  var ADMIN_IDLE = 10 * 60 * 1000;
  var ACTIVITY_KEY = 'hub_activity_' + id;
  var lastActivity = Number(store.get(ACTIVITY_KEY)) || 0;
  var savedAt = 0;
  var pingAt = 0;
  function markActivity() {
    var now = Date.now();
    if (now - lastActivity > ADMIN_IDLE) return; // déjà verrouillé : seule la confirmation rouvre
    lastActivity = now;
    if (now - savedAt > 15000) { savedAt = now; store.set(ACTIVITY_KEY, String(now)); }
    // D5 (18/11) : le verrou est tenu par le serveur ; tant qu'on se sert de l'administration (ou de la boîte à outils),
    // on le lui dit toutes les 2 minutes au plus
    if (now - pingAt > 120000 && ($('#admin-sheet').open || $('#tools-sheet').open)) { pingAt = now; api('POST', '/api/hub/admin/actif', {}); }
  }
  // Le serveur dit « verrouillé » (10 minutes sans action, redémarrage, autre appareil) : l'écran suit
  var apresVerrou = null;
  function verrouServeur() {
    lastActivity = 0;
    store.set(ACTIVITY_KEY, '0');
    var ouvert = $('#tools-sheet').open ? 'outils' : 'comptes';
    if ($('#admin-sheet').open) closeSheet($('#admin-sheet'));
    if ($('#tools-sheet').open) closeSheet($('#tools-sheet'));
    if (account && account.admin && !$('#admin-lock').open) demanderMotDePasse(ouvert);
  }
  function demanderMotDePasse(suite) {
    apresVerrou = suite;
    var f = $('#admin-lock-form');
    f.reset();
    f.querySelector('.auth-msg').textContent = '';
    openSheet($('#admin-lock'));
  }
  function unlockAdmin() {
    lastActivity = Date.now();
    savedAt = lastActivity;
    store.set(ACTIVITY_KEY, String(lastActivity));
  }
  function adminLocked() { return Date.now() - lastActivity > ADMIN_IDLE; }
  ['pointerdown', 'keydown', 'scroll', 'touchstart'].forEach(function (ev) {
    window.addEventListener(ev, markActivity, { passive: true, capture: true });
  });
  // Administration ouverte mais plus personne ne s'en sert : on la referme.
  setInterval(function () {
    if (adminLocked() && $('#admin-sheet').open) closeSheet($('#admin-sheet'));
    if (adminLocked() && $('#tools-sheet').open) closeSheet($('#tools-sheet'));
  }, 10000);

  function openAdmin() {
    adminFilter = 'en_attente';
    openSheet($('#admin-sheet'));
    loadAdmin();
  }
  // Les écrans du magasin (07/12) : la fenêtre est dessinée par ecrans.js, chargé à la première ouverture (même version que app.js)
  var ecransCharge = null;
  $('#ecrans-btn').addEventListener('click', function () {
    openSheet($('#ecrans-sheet'));
    if (!ecransCharge) {
      ecransCharge = new Promise(function (ok, ko) {
        var me = document.querySelector('script[src*="app.js"]');
        var sc = document.createElement('script');
        sc.src = me ? me.getAttribute('src').replace('app.js', 'ecrans.js') : 'ecrans.js';
        sc.onload = ok; sc.onerror = ko;
        document.head.appendChild(sc);
      });
    }
    ecransCharge.then(function () { var bo = appById('boost'); window.HubEcrans.ouvrir({ api: api, esc: esc, el: $('#ecrans-body'), ecranUrl: bo && bo.url ? bo.url.replace(/\/+$/, '') + '/ecran' : '' }); })
      .catch(function () { ecransCharge = null; $('#ecrans-body').innerHTML = '<p class="admin-empty">Impossible de charger les écrans : réessayez.</p>'; });
  });

  // Boîte à outils (15/10) : Kiosque Elvanys, téléchargé depuis le site de Boost de l'entreprise
  $('#tools-btn').addEventListener('click', function () {
    // D5 (18/11) : la boîte à outils est verrouillée comme les comptes (le code bureau du catalogue s'y change)
    if (adminLocked()) { demanderMotDePasse('outils'); return; }
    markActivity();
    openTools();
  });
  function openTools() {
    // Le fichier est servi par le Hub lui-même (16/10) : passé par Boost, l'ancienne mémoire hors ligne d'un téléphone
    // pouvait détourner le lien vers l'accueil de Boost. Le Hub n'a pas de mémoire hors ligne.
    $('#kiosque-dl').href = 'telecharger/kiosque-elvanys-' + KIOSQUE_VERSION + '.apk?v=1';
    $('#kiosque-ent').textContent = id;
    // Catalogue des promotions (03/11) : site à part, adresse « catalogue » de la fiche ; carte cachée tant que l'entreprise n'en a pas
    var cat = ent.catalogue || '';
    $('#catalogue-card').hidden = !cat;
    $('#catalogue-lien').href = cat;
    $('#catalogue-url').textContent = cat;
    if (cat) etatCodeCatalogue();
    openSheet($('#tools-sheet'));
  }
  // G6 (18/11) : une seule version du Kiosque, partout (titre, commande à copier, fichier téléchargé)
  var KIOSQUE_VERSION = '1.14';
  document.querySelectorAll('.kiosque-version').forEach(function (el) { el.textContent = KIOSQUE_VERSION; });
  // Code bureau du catalogue (tests du 18/11, G10) : choisi par un administrateur du Hub ; le changer ferme toutes les
  // sessions du bureau ouvertes. Le code n’est jamais réaffiché.
  function etatCodeCatalogue() {
    $('#catalogue-code-msg').textContent = '';
    api('GET', '/api/hub/catalogue/code-bureau').then(function (r) {
      $('#catalogue-code-etat').textContent = r.status !== 200 ? (r.data.message || 'État inconnu.') : r.data.choisi
        ? 'Déjà choisi. En choisir un autre ici (code oublié) ferme toutes les sessions du bureau.'
        : 'Pas encore choisi : choisissez-le pour que le bureau puisse ouvrir le catalogue.';
    });
  }
  $('#catalogue-code-form').addEventListener('submit', function (ev) {
    ev.preventDefault();
    var code = $('#catalogue-code').value.trim();
    if (!/^\d{6,8}$/.test(code)) { $('#catalogue-code-msg').textContent = 'Le code bureau a 6 à 8 chiffres.'; return; }
    if (!window.confirm('Choisir ce code bureau ? Les sessions du bureau déjà ouvertes seront fermées.')) { $('#catalogue-code-msg').textContent = ''; return; }
    api('POST', '/api/hub/catalogue/code-bureau', { code: code }).then(function (r) {
      $('#catalogue-code').value = '';
      etatCodeCatalogue();
      setTimeout(function () { $('#catalogue-code-msg').textContent = r.status === 200 ? 'Code bureau enregistré ✓ Donnez-le aux personnes du bureau.' : (r.data.message || 'Le serveur ne répond pas.'); }, 300);
    });
  });
  document.querySelectorAll('[data-copy]').forEach(function (b) {
    b.addEventListener('click', function () {
      var t = ($('#' + b.getAttribute('data-copy')) || {}).textContent || '';
      if (navigator.clipboard) navigator.clipboard.writeText(t).then(function () { b.textContent = 'Copié ✓'; setTimeout(function () { b.textContent = 'Copier'; }, 1500); });
    });
  });
  $('#admin-btn').addEventListener('click', function () {
    if (!adminLocked()) { markActivity(); openAdmin(); return; }
    demanderMotDePasse('comptes');
  });
  $('#admin-lock-form').addEventListener('submit', function (e) {
    e.preventDefault();
    var f = e.target;
    var msg = f.querySelector('.auth-msg');
    if (!f.password.value) { msg.textContent = 'Indiquez votre mot de passe.'; return; }
    busy(f, true);
    api('POST', '/api/hub/login', { email: account.email, password: f.password.value, device: deviceId() }).then(function (r) {
      busy(f, false);
      if (r.status === 200 && r.data.mfa) {
        // L'appareil n'est plus reconnu (30 jours passés) : on repasse par le code
        f.reset();
        closeSheet($('#admin-lock'));
        leave();
        showCode(r.data);
      } else if (r.status === 200 && r.data.token) {
        setSession(r.data.token);
        unlockAdmin();
        closeSheet($('#admin-lock'));
        if (apresVerrou === 'outils') openTools(); else openAdmin();
        apresVerrou = null;
      } else {
        msg.textContent = r.status === 400 ? 'Mot de passe incorrect.' : (r.data.message || 'Vérification impossible.');
      }
    });
  });

  // --- Démarrage : session existante ? ---
  function refreshMe() {
    return api('GET', '/api/hub/me').then(function (r) {
      if (r.status === 200) {
        if (r.data.token) setSession(r.data.token); // 11/11 : session glissante de 7 jours
        if (!account) enter(r.data.account, r.data.pending || 0, false);
        else { account = r.data.account; setBadge(r.data.pending || 0); }
      } else if (r.status === 401 || r.status === 403) {
        leave(r.status === 403 ? r.data.message : 'Votre session a expiré, reconnectez-vous.');
      } else if (!account) {
        show('auth');
        $('#login-form .auth-msg').textContent = r.data.message || 'Serveur injoignable.';
      }
    });
  }

  // Lien « Pulse sans compte » sur l'écran de connexion (si l'entreprise a Boost)
  (function () {
    var boost = (ent.applications || []).find(function (a) { return a.id === 'boost'; });
    var link = $('#pulse-link');
    if (!boost || !link) return;
    // &sanscompte=1 (22/10) : Boost oublie tout compte gardé sur l'appareil (sinon, sur la tablette, le compte du
    // collaborateur précédent réapparaissait)
    link.href = appLink(boost) + '&sanscompte=1';
    link.hidden = false;
  })();

  greet();
  if (kiosk && token) setSession(null); // tablette partagée : jamais la session de quelqu'un d'autre
  if (tablet) {
    // Tablette du magasin : Chrome ne doit pas proposer d'enregistrer ni remplir le compte du collaborateur précédent
    $('#login-form [name="email"]').setAttribute('autocomplete', 'off');
    $('#login-form [name="password"]').setAttribute('autocomplete', 'off');
    var tabletNote = $('#tablet-note');
    if (tabletNote) tabletNote.hidden = false;
    // Appareil mis en mode tablette par erreur (ou essai fini) : un lien pour l'enlever, sauf dans l'appli Kiosque Elvanys
    var tabletOff = $('#tablet-off');
    if (tabletOff && !kioskApp) {
      tabletOff.hidden = false;
      tabletOff.addEventListener('click', function () {
        if (!window.confirm('Cet appareil n’est pas la tablette du magasin ? Le hub gardera de nouveau votre connexion ici.')) return;
        try { localStorage.removeItem(TABLET_KEY); } catch (e) { /* ignoré */ }
        location.reload();
      });
    }
    // Quelqu'un part en pleine saisie : le formulaire se vide après 90 s sans toucher (le suivant ne voit rien)
    var tabletTimer = null;
    $('#login-form').addEventListener('input', function () {
      clearTimeout(tabletTimer);
      tabletTimer = setTimeout(function () { $('#login-form').reset(); $('#login-form .auth-msg').textContent = ''; }, 90 * 1000);
    });
  }
  if (demoCode) {
    // Carte testeur : la session de la carte remplace celle qui serait restée sur ce téléphone
    setSession(null);
    show('auth');
    var demoNote = $('#demo-note');
    demoNote.className = 'demo-note';
    demoNote.textContent = 'Connexion à la démo…';
    demoNote.hidden = false;
    api('POST', '/api/hub/demo/exchange', { code: demoCode }).then(function (r) {
      if (r.status === 200 && r.data.token) {
        demoNote.hidden = true;
        sessionOpened(r);
        return;
      }
      demoNote.className = 'demo-note' + (r.data.veille ? ' is-sleep' : ' is-off');
      demoNote.textContent = r.data.veille
        ? '🌙 Cette carte de démonstration est en veille. Demandez à l’animateur de l’allumer, puis scannez-la de nouveau.'
        : (r.status === 0 ? r.data.message : 'Cette carte n’est plus valable. Demandez une autre carte à l’animateur.');
    });
  } else if (resetToken) {
    // Lien reçu par e-mail : on choisit le nouveau mot de passe (toutes les sessions tomberont ensuite)
    show('auth');
    showAuthForm('#reset-form');
  } else if (token) refreshMe();
  else {
    show('auth');
    if (wantSignup) {
      switchTab('signup');
      setTimeout(function () { $('#signup-form').scrollIntoView({ block: 'start' }); }, 300);
    }
  }

  // --- Bulles (clin d'œil au logo du magasin) ---------------------------------------------------
  var bubbles = $('.bubbles');
  for (var i = 0; i < 14; i++) {
    var b = document.createElement('span');
    var size = 12 + Math.round(Math.random() * 46);
    b.style.width = b.style.height = size + 'px';
    b.style.left = Math.round(Math.random() * 100) + '%';
    b.style.animationDuration = (10 + Math.random() * 12).toFixed(1) + 's';
    b.style.animationDelay = (-Math.random() * 20).toFixed(1) + 's';
    bubbles.appendChild(b);
  }
})();

// --- Nouvelle version : le hub vérifie version.txt et propose de recharger -------------------------
// (le profil choisi et le thème restent enregistrés sur l'appareil)
(function () {
  var meta = document.querySelector('meta[name="hub-version"]');
  var current = meta ? meta.content : '';
  if (!current || current === '__VERSION__') return; // copie locale, pas encore mise en ligne
  var shown = false;

  function show() {
    if (shown) return;
    shown = true;
    var bar = document.createElement('div');
    bar.className = 'update-bar';
    bar.setAttribute('role', 'status');
    bar.innerHTML = '<span><strong>Nouvelle version du hub</strong><br>Mettez à jour, vos choix sont gardés.</span>' +
      '<button type="button">Mettre à jour</button>';
    bar.querySelector('button').addEventListener('click', function () {
      this.textContent = 'Un instant…';
      this.disabled = true;
      location.reload();
    });
    document.body.appendChild(bar);
  }

  function check() {
    fetch('version.txt?t=' + Date.now(), { cache: 'no-store' })
      .then(function (r) { return r.ok ? r.text() : ''; })
      .then(function (v) { v = (v || '').trim(); if (v && v !== current) show(); })
      .catch(function () { /* hors ligne : on réessaiera */ });
  }

  check();
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible') check(); });
  setInterval(check, 10 * 60 * 1000);
})();
