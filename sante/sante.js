// Santé d'Elvanys (09/12/2026) : la page lit GET /api/hub/sante avec la session du Hub (même appareil, même compte).
// Le serveur répond 403 à tout compte qui n'a pas le droit (posé par l'atelier seulement) : la page le dit, rien d'autre.
(function () {
  'use strict';
  var NB = ' ';
  var $ = function (s) { return document.querySelector(s); };
  var get = function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } };
  var all = ['demo', 'blaye', 'perso'];
  var q = new URLSearchParams(location.search).get('e');
  var hote = location.hostname.split('.')[0].replace(/-hub$/, '');
  var ent = q && all.indexOf(q) !== -1 ? q : (all.indexOf(hote) !== -1 ? hote : 'demo');
  var local = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
  var API = local ? (get('hub_api') || 'http://127.0.0.1:8098') : '';
  var jeton = get('hub_session_' + ent);

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  // espaces insécables avant : ; ! ? et dans « » (texte français)
  function fr(s) { return String(s == null ? '' : s).replace(/ ([:;!?»])/g, NB + '$1').replace(/« /g, '«' + NB); }
  function t(s) { return esc(fr(s)); }
  var SYM = { vert: '✓', orange: '!', rouge: '✗', gris: '–' };
  var MOT = { vert: 'tout va bien', orange: 'à regarder', rouge: 'problème', gris: 'pas encore relié' };
  function p(etat, cls) { etat = SYM[etat] ? etat : 'gris'; return '<span class="p ' + etat + (cls ? ' ' + cls : '') + '" role="img" aria-label="' + MOT[etat] + '">' + SYM[etat] + '</span>'; }
  var ORDRE = { gris: 0, vert: 1, orange: 2, rouge: 3 };
  function pire(l) { return l.reduce(function (a, b) { return ORDRE[b] > ORDRE[a] ? b : a; }, 'vert'); }

  function quand(iso) {
    var d = new Date(iso); if (isNaN(d)) return '';
    var f = new Intl.DateTimeFormat('fr-FR', { timeZone: 'Europe/Paris', weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }).formatToParts(d);
    var o = {}; f.forEach(function (x) { o[x.type] = x.value; });
    return o.weekday + ' ' + o.day + ' ' + o.month + ' à ' + Number(o.hour) + NB + 'h' + NB + o.minute;
  }
  function jourFr(j) { var d = new Date(j + 'T12:00:00Z'); return isNaN(d) ? j : new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'long', timeZone: 'UTC' }).format(d); }
  function ilya(iso, maintenant) {
    var m = Math.round((maintenant - new Date(iso)) / 60000);
    if (isNaN(m)) return '';
    if (m < 1) return 'à l’instant';
    if (m < 60) return 'il y a ' + m + NB + 'min';
    var h = Math.round(m / 60); if (h < 48) return 'il y a ' + h + NB + 'h';
    return 'il y a ' + Math.round(h / 24) + NB + 'jours';
  }

  function api() {
    var h = { 'Content-Type': 'application/json', 'X-Hub-Device': get('hub_device_id') || '' };
    if (jeton) h.Authorization = jeton;
    return fetch(API + '/api/hub/sante', { headers: h, cache: 'no-store' }).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (j) { return { s: r.status, j: j }; });
    }).catch(function () { return { s: 0, j: {} }; });
  }

  function partie(etat, titre, resume, corps, ouvert) {
    return '<details class="partie"' + (ouvert ? ' open' : '') + '><summary>' + p(etat) + '<span class="t"><b>' + t(titre) + '</b><span>' + t(resume) + '</span></span></summary><div class="corps">' + corps + '</div></details>';
  }
  function ligne(etat, txt, sous) { return '<div class="ligne">' + p(etat) + '<div>' + t(txt) + (sous ? '<small>' + t(sous) + '</small>' : '') + '</div></div>'; }
  function pre(l) { return l && l.length ? '<pre class="detail">' + esc(l.map(fr).join('\n')) + '</pre>' : ''; }

  function sauvegardes(s, mt) {
    s = s || { etat: 'gris', titre: 'Pas encore relié (clé à ranger)' };
    var c = '';
    if (!s.relie && !(s.controles || []).length) c = '<p class="note">' + t('Pour relier : sur l’atelier, lancez ~/outils/cle-healthchecks.sh et collez la clé « en lecture seule » de healthchecks.io.') + '</p>';
    (s.controles || []).forEach(function (k) {
      c += ligne(k.etat, k.nom + ' : ' + k.statut, (k.dernier ? 'Dernier passage : ' + quand(k.dernier) + ' (' + ilya(k.dernier, mt) + ')' : 'Jamais passé') + (k.prochain ? ' · prochain : ' + quand(k.prochain) : ''));
    });
    return partie(s.etat, 'Sauvegardes', s.titre || '', c || '<p class="note">Rien à montrer.</p>');
  }
  function verif(v) {
    v = v || { etat: 'rouge', titre: 'Rien reçu', entreprises: [] };
    var dep = v.depots || [], ok = dep.filter(function (l) { return l.charAt(0) === '✓'; }).length;
    var c = '<h3>Dépôts et base</h3>';
    c += ligne(ok === dep.length && dep.length ? 'vert' : 'rouge', ok + ' dépôt(s) à jour sur ' + dep.length);
    (v.base || []).forEach(function (l) { c += ligne(l.charAt(0) === '✓' ? 'vert' : 'rouge', l.replace(/^[✓✗?]\s*/, '')); });
    c += '<h3>Chaque entreprise</h3>';
    (v.entreprises || []).forEach(function (e) {
      c += '<details class="sous"><summary>' + p(e.etat) + '<div><b>' + t(NOMS[e.nom] || e.nom) + '</b> · ' + t(e.resultat || '') + (e.note ? '<small class="note">' + t(e.note) + '</small>' : '') + '</div></summary>' + pre(e.detail) + '</details>';
    });
    return partie(v.etat, 'Contrôle de nuit « même version partout »', (v.date ? 'Du ' + v.date.replace(/ 0?(\d\d?):(\d\d)$/, ' à $1' + NB + 'h' + NB + '$2') + ' · ' : '') + (v.titre || ''), c);
  }
  function tests(x) {
    x = x || { etat: 'rouge', titre: 'Rien reçu' };
    var res = x.lances ? (x.bons + ' bons sur ' + x.lances + ' · ' + (x.reculs || []).length + ' recul(s)') : (x.titre || '');
    var c = '';
    if (x.lances) c += ligne(x.etat, x.titre, 'Nuit du ' + jourFr(x.date) + ' · main ' + x.commit + ' · ' + x.minutes + NB + 'min · ✓' + x.bons + ' ✗' + x.mauvais);
    (x.reculs || []).forEach(function (r) { c += ligne(r.instable ? 'orange' : 'rouge', 'Recul : ' + r.test, r.instable ? 'test instable (change souvent d’une nuit à l’autre)' : ''); });
    if ((x.detail || []).length) c += '<details class="sous"><summary>' + p('gris') + '<div>Le détail (reculs, nouveaux, échecs connus)</div></summary>' + pre(x.detail) + '</details>';
    return partie(x.etat, 'Tests de nuit', res, c || '<p class="note">' + t(x.titre || '') + '</p>');
  }
  function serveur(s) {
    s = s || { etat: 'orange', titre: 'Rien reçu', conteneurs: [] };
    var c = '<h3>Conteneurs</h3>';
    (s.conteneurs || []).forEach(function (k) { c += ligne(k.etat, k.nom, k.statut); });
    if ((s.sites || []).length) c += '<h3>Sites en ligne</h3><div class="puces">' + s.sites.map(function (x) { return '<span>' + t(x) + '</span>'; }).join('') + '</div>';
    if ((s.actions || []).length) c += '<h3>Dernières mises en ligne</h3>' + pre(s.actions);
    c += '<h3>Disque, mémoire, versions</h3>';
    if (s.disque || s.memoire || s.versions) {
      if (s.disque) c += ligne(s.disque_pc >= 90 ? 'rouge' : s.disque_pc >= 80 ? 'orange' : 'vert', 'Disque : ' + s.disque.join(' · '));
      if (s.memoire) c += ligne('gris', 'Mémoire : ' + s.memoire.join(' · '));
      if (s.versions) c += pre(s.versions);
    } else c += '<p class="note">' + t('Plus tard : le serveur ne les donne pas encore (à ajouter depuis le PC).') + '</p>';
    if (s.journal_sauvegardes) c += '<h3>Journal des sauvegardes</h3>' + pre(s.journal_sauvegardes);
    return partie(s.etat, 'Le serveur', s.titre || '', c);
  }

  var NOMS = { demo: 'La démo', blaye: 'Blaye', perso: 'Le labo perso' };
  var PARTIES = [['sauvegardes', 'Sauvegardes'], ['verif', 'Contrôle'], ['tests', 'Tests'], ['serveur', 'Serveur']];
  function historique(rap, jours) {
    var h = {};
    (rap.historique || []).forEach(function (x) { h[x.jour] = x; });
    var liste = (rap.historique || []).map(function (x) { return x.jour; });
    Object.keys(jours || {}).forEach(function (j) {
      if (liste.indexOf(j) === -1) liste.push(j);
      h[j] = h[j] || {}; PARTIES.forEach(function (pt) { if (!h[j][pt[0]] && jours[j][pt[0]]) h[j][pt[0]] = jours[j][pt[0]]; });
    });
    liste.sort(); liste = liste.slice(-30);
    if (!liste.length) return '';
    var fmt = new Intl.DateTimeFormat('fr-FR', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' });
    var tete = '<tr class="jours"><th></th>' + liste.map(function (j, i) { var d = +j.slice(8); return '<th>' + (i === liste.length - 1 || d % 5 === 0 ? d : '') + '</th>'; }).join('') + '</tr>';
    var corps = PARTIES.map(function (pt) {
      return '<tr><th>' + t(pt[1]) + '</th>' + liste.map(function (j) {
        var e = (h[j] || {})[pt[0]] || '';
        var lib = fmt.format(new Date(j + 'T12:00:00Z')) + ' · ' + pt[1] + ' : ' + (e ? MOT[e] : 'pas de relevé');
        return '<td><button type="button" class="' + (e || 'vide') + '" data-i="' + esc(fr(lib)) + '" aria-label="' + esc(fr(lib)) + '"></button></td>';
      }).join('') + '</tr>';
    }).join('');
    return '<section class="carte"><b>Les 30 derniers jours</b><div class="histo"><table>' + tete + corps + '</table></div><div class="histo-info" id="hinfo">' + t('Touchez une pastille pour le détail du jour.') + '</div>' +
      '<div class="legende"><span>' + p('vert', 'petit') + 'bien</span><span>' + p('orange', 'petit') + 'à regarder</span><span>' + p('rouge', 'petit') + 'problème</span><span>' + p('gris', 'petit') + 'pas relié</span></div></section>';
  }

  function dessiner(j) {
    var mt = new Date(j.maintenant || Date.now());
    if (!j.dernier) { $('#contenu').innerHTML = '<p class="sp-vide">' + t('Aucun relevé reçu pour l’instant : le collecteur de l’atelier n’a encore rien envoyé.') + '</p>'; return; }
    var r = j.dernier.rapport || {};
    var res = r.resume || {};
    var genere = r.genere || j.dernier.recu;
    var vieux = (mt - new Date(genere)) / 3600000 > 26;
    var global = pire(PARTIES.map(function (pt) { return res[pt[0]] || 'gris'; }).filter(function (e) { return e !== 'gris'; }));
    if (vieux) global = pire([global, 'orange']);
    var phrase = { vert: 'Tout va bien.', orange: 'Quelque chose est à regarder.', rouge: 'Un problème demande votre attention !' }[global];
    var h = '<section class="carte ensemble">' + p(global) + '<div><b>' + t(phrase) + '</b><small>' + t('Dernier relevé : ' + quand(genere) + ' (' + ilya(genere, mt) + ')') + '</small></div></section>';
    if (vieux) h += '<section class="carte alerte">' + t('Pas de relevé depuis plus de 26 h : le collecteur de l’atelier (6 h 05) n’a pas tourné, ou n’a pas pu envoyer.') + '</section>';
    h += sauvegardes(r.sauvegardes, mt) + verif(r.verif) + tests(r.tests) + serveur(r.serveur);
    h += historique(r, j.jours);
    h += '<p class="meta">' + t('Relevés reçus : ' + (j.releves || []).length + ' récents, gardés 40 jours. Aucune alerte par e-mail : seulement les pastilles.') + '</p>';
    $('#contenu').innerHTML = h;
    var hi = document.querySelector('.histo'); if (hi) hi.scrollLeft = hi.scrollWidth;
  }

  function charger() {
    $('#contenu').innerHTML = '<p class="sp-attente">Chargement…</p>';
    if (!jeton) { $('#contenu').innerHTML = '<div class="refus carte"><b>' + t('Connectez-vous d’abord au Hub.') + '</b><a class="sp-retour" href="../index.html?rester">Aller au Hub</a></div>'; return; }
    api().then(function (r) {
      if (r.s === 200) return dessiner(r.j);
      if (r.s === 401) { $('#contenu').innerHTML = '<div class="refus carte"><b>' + t('Votre session du Hub est terminée.') + '</b><a class="sp-retour" href="../index.html?rester">Se reconnecter</a></div>'; return; }
      if (r.s === 403) { $('#contenu').innerHTML = '<div class="refus carte"><b>' + t('Cette page est réservée.') + '</b>' + t('Elle n’est pas ouverte pour votre compte.') + '</div>'; return; }
      $('#contenu').innerHTML = '<div class="refus carte"><b>' + t('Pas de réponse du serveur.') + '</b>' + t('Réessayez dans un instant (bouton ↻).') + '</div>';
    });
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest('.histo button'); if (!b) return;
    var i = $('#hinfo'); if (i) i.textContent = b.getAttribute('data-i');
  });
  $('#maj').addEventListener('click', charger);
  charger();
})();
