// Hub Elvanys — LES TABLEAUX DE BORD À CASES des écrans du magasin (07/12/2026 soir). Chargé à la demande par ecrans.js.
// Comme les widgets d'un téléphone : on choisit des cases dans une liste, on les fait GLISSER au doigt (téléphone) ou à la
// souris (PC) sur l'aperçu de la télé, on choisit leur taille (petite, moyenne, grande). L'aperçu montre le contenu du moment
// (mêmes données que la télé, demandées au serveur). Grille 12 × 6 en paysage (16:9), 6 × 12 en portrait.
// Le serveur vérifie tout (route /api/hub/ecrans/tableau) : chevauchement, débordement, cases d'une appli pas débloquée.
(function () {
  var ctx = null, vue = null, donnees = {}, t = null, choisie = null, fini = null, note = '', erreur = '';
  function h(s) { return ctx.esc(s == null ? '' : String(s)); }
  function type(id) { return (vue.types || []).filter(function (x) { return x.id === id; })[0]; }
  function grille() { return vue.grilles[t.orientation] || { cols: 12, rows: 6 }; }
  function dims(c) { var T = vue.tailles[c.taille] || vue.tailles.petite; return { w: T.w, h: T.h }; }
  function libre(x, y, w, hh, sauf) {
    var g = grille();
    if (x < 0 || y < 0 || x + w > g.cols || y + hh > g.rows) return false;
    return t.cases.every(function (c) {
      if (c === sauf) return true;
      var d = dims(c);
      return x + w <= c.x || c.x + d.w <= x || y + hh <= c.y || c.y + d.h <= y;
    });
  }
  function placeLibre(w, hh, sauf) {
    var g = grille();
    for (var y = 0; y <= g.rows - hh; y += 1) for (var x = 0; x <= g.cols - w; x += 1) if (libre(x, y, w, hh, sauf)) return { x: x, y: y };
    return null;
  }

  // ---------- L'aperçu du contenu de chaque case (simplifié, avec les vraies données du moment) ----------
  var JOURS = ['L', 'M', 'M', 'J', 'V', 'S', 'D'];
  function fmtJour(ymd) { try { return new Date(String(ymd).slice(0, 10) + 'T12:00:00').toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' }); } catch (_) { return ''; } }
  function vide(e, txt) { return '<div class="tbh-vide"><span>' + e + '</span><p>' + h(txt) + '</p></div>'; }
  function lignes(l) { return '<ul class="tbh-lignes">' + l.map(function (x) { return '<li><span>' + h(x[0]) + '</span><span>' + x[1] + '</span></li>'; }).join('') + '</ul>'; }
  function contenu(c) {
    var d = donnees[c.type];
    var ty = type(c.type) || { emoji: '?', label: c.type };
    if (d === undefined) return vide(ty.emoji, 'Chargement…');
    if (d === null) return vide(ty.emoji, (ty.app === 'boost' ? 'Boost' : 'Agorys') + ' n’est pas synchronisée : cette case restera cachée sur la télé.');
    var titre = function (e, l) { return '<p class="tbh-titre">' + e + ' ' + h(l) + '</p>'; };
    switch (c.type) {
      case 'calendrier': {
        var cs = []; var k; for (k = 0; k < d.premier; k += 1) cs.push(''); for (k = 1; k <= d.nb; k += 1) cs.push(k); while (cs.length % 7) cs.push('');
        var g = '<div class="tbh-cal">' + JOURS.map(function (j) { return '<b>' + j + '</b>'; }).join('') + cs.map(function (j) { return '<span class="' + (j === d.jour ? 'is-auj' : '') + (j && d.marques && d.marques[j] ? ' a-marque' : '') + '">' + j + '</span>'; }).join('') + '</div>';
        var auj = (d.aujourdhui || []).length ? lignes(d.aujourdhui.map(function (x) { return [x.emoji, (x.heure ? '<b>' + h(x.heure.replace(':', ' h ')) + '</b> · ' : '') + h(x.texte)]; })) : '<p class="tbh-calme">Rien de prévu aujourd’hui.</p>';
        return '<div class="tbh-calbloc">' + (c.taille === 'petite' ? '' : '<div>' + titre('🗓️', d.mois) + g + '</div>') + '<div><p class="tbh-sous">Aujourd’hui</p>' + auj + '</div></div>';
      }
      case 'horloge': {
        var n = new Date();
        var m = d.meteo;
        return '<div class="tbh-horloge"><div><b class="tbh-heure">' + h(n.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }).replace(':', ' h ')) + '</b><p>' + h(n.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })) + '</p></div>' +
          (m ? '<div class="tbh-meteo"><b>' + h(m.emoji + ' ' + m.temp + '°') + '</b><p>' + h(m.label + (d.ville ? ' à ' + d.ville : '')) + '</p></div>' : '<div class="tbh-meteo"><p>Météo indisponible</p></div>') + '</div>';
      }
      case 'message': return d.vide ? vide('📣', 'Pas de message du magasin en ce moment (il se règle plus bas).') : titre(d.emoji, 'Message du magasin') + '<p class="tbh-gros">' + h(d.text) + '</p>';
      case 'diaporama': return '<div class="tbh-diapo">🎞️<p>Le diaporama : ' + (d.slides || []).length + ' diapo' + ((d.slides || []).length > 1 ? 's' : '') + ' en ce moment</p></div>';
      case 'ag_une': return d.vide ? vide('📌', 'Rien à la une en ce moment.') : titre('📌', 'À la une') + '<p class="tbh-txt">' + h((d.posts[0] || {}).texte) + '</p>';
      case 'ag_fetes': return d.vide ? vide('🎂', 'Pas d’anniversaire cette semaine.') : titre('🎂', 'Anniversaires') + lignes((d.anniversaires || []).slice(0, 4).map(function (a) { return ['🎂', '<b>' + h(a.nom) + '</b> · ' + (a.aujourdhui ? 'aujourd’hui' : h(fmtJour(a.date)))]; }).concat((d.anciennetes || []).slice(0, 2).map(function (a) { return ['🎖️', '<b>' + h(a.nom) + '</b> · ' + a.ans + ' an' + (a.ans > 1 ? 's' : '')]; })));
      case 'ag_photos': return d.vide ? vide('📸', 'Pas de photo officielle cette semaine.') : '<div class="tbh-diapo">📸<p>' + d.photos.length + ' photo' + (d.photos.length > 1 ? 's' : '') + ' officielle' + (d.photos.length > 1 ? 's' : '') + ' de la semaine</p></div>';
      case 'ag_idee': return (d.vide || !(d.idees || []).length) ? vide('💡', 'Pas d’idée réalisée ces 14 jours : la télé invite à proposer la sienne (Agorys → + → Proposer une idée).') : titre('🏁', (d.idees.length > 1 ? 'Idées réalisées' : 'Idée réalisée')) + lignes(d.idees.slice(0, 3).map(function (x) { return ['✅', '<b>' + h(x.titre) + '</b> · ' + (x.auteur ? 'une idée de ' + h(x.auteur) : 'une idée d’un collègue')]; }));
      case 'ag_offres': return d.vide ? vide('💼', 'Pas d’offre ouverte.') : titre('💼', 'Offres du moment') + lignes(d.offres.slice(0, 3).map(function (o) { return ['💼', '<b>' + h(o.titre) + '</b>' + (o.contrat ? ' · ' + h(o.contrat) : '')]; }));
      case 'b_theme': return d.vide ? vide('🎨', 'Pas de thème en ce moment.') : '<div class="tbh-centre"><span class="tbh-emoji">' + h(d.emoji) + '</span><p class="tbh-gros">' + h(d.label) + '</p></div>';
      case 'b_jauge': return d.vide ? vide('💗', 'Pas de défi solidaire en ce moment.') : titre(d.emoji, d.title) + '<p class="tbh-gros">' + d.pct + ' %</p><div class="tbh-barre"><i style="width:' + d.pct + '%"></i></div>';
      case 'b_semaine': return (!d.quiz && !d.enigme && !d.jour) ? vide('🧩', 'Les rendez-vous reprennent lundi.') : titre('🧩', 'Cette semaine dans Boost') + (d.jour ? '<p class="tbh-txt"><b>' + h(d.jour.emoji + ' ' + d.jour.label) + '</b></p>' : '') + (d.quiz ? '<p class="tbh-txt">🎯 ' + h(d.quiz.titre) + '</p>' : '') + (d.enigme ? '<p class="tbh-txt">🧩 ' + h(d.enigme.texte) + '</p>' : '');
      case 'b_mercis': return d.vide ? vide('🎆', 'Vendredi 17 h : le feu d’artifice des mercis.') : '<div class="tbh-centre">' + titre('🎆', 'Mercis de la semaine') + '<p class="tbh-gros">' + d.week + '</p></div>';
      case 'b_qr': return '<div class="tbh-centre"><p class="tbh-titre">📲 Rejoins Boost</p><span class="tbh-qr">▦</span><p class="tbh-txt">QR code à scanner</p></div>';
      default: return vide(ty.emoji, ty.label);
    }
  }

  // ---------- L'éditeur ----------
  function dessiner() {
    var g = grille();
    var portrait = t.orientation === 'portrait';
    var html = '<div class="tbh">';
    html += '<p><button type="button" class="btn-soft" id="tbh-retour">‹ Retour aux écrans</button></p>';
    if (note) html += '<p class="ecr-ok" role="status">' + h(note) + '</p>';
    if (erreur) html += '<p class="ecr-err" role="alert">' + h(erreur) + '</p>';
    html += '<section class="ecr-bloc"><h3>' + (t.id ? 'Modifier le tableau de bord' : 'Nouveau tableau de bord') + '</h3>' +
      '<label class="tbh-nom">Nom du tableau <input id="tbh-nom" maxlength="40" value="' + h(t.nom) + '" placeholder="Ex. Salle de pause"></label>' +
      '<div class="tbh-sens" role="group" aria-label="Sens de l’écran"><button type="button" class="' + (portrait ? 'btn-soft' : 'btn-main') + '" data-sens="paysage">▭ Écran en largeur (16:9)</button>' +
      '<button type="button" class="' + (portrait ? 'btn-main' : 'btn-soft') + '" data-sens="portrait">▯ Écran en hauteur</button></div></section>';

    // L'aperçu de la télé
    html += '<section class="ecr-bloc"><h3>L’aperçu de la télé</h3><p class="ecr-note">Faites glisser une case pour la déplacer. Touchez une case pour changer sa taille ou la retirer.</p>' +
      '<div class="tbh-tv-cadre' + (portrait ? ' is-portrait' : '') + '"><div class="tbh-tv" id="tbh-tv" style="--cols:' + g.cols + ';--rows:' + g.rows + '">';
    for (var x = 0; x < g.cols; x += 1) for (var y = 0; y < g.rows; y += 1) html += '<i class="tbh-trou" style="grid-column:' + (x + 1) + ';grid-row:' + (y + 1) + '"></i>';
    t.cases.forEach(function (c, i) {
      var d = dims(c); var ty = type(c.type) || {};
      html += '<div class="tbh-case tbh-app-' + h(ty.app) + ' tbh-t-' + h(c.taille) + (choisie === i ? ' is-choisie' : '') + '" data-i="' + i + '" tabindex="0" role="button" aria-label="' + h((ty.label || c.type) + ', ' + (vue.tailles[c.taille] || {}).label) + '" style="grid-column:' + (c.x + 1) + ' / span ' + d.w + ';grid-row:' + (c.y + 1) + ' / span ' + d.h + '">' + contenu(c) + '</div>';
    });
    html += '</div></div>';
    html += '<p class="tbh-grand-btn"><button type="button" class="btn-soft" id="tbh-grand">🔍 Voir en grand</button></p>';
    if (choisie != null && t.cases[choisie]) {
      var c = t.cases[choisie]; var ty2 = type(c.type) || {};
      html += '<div class="tbh-outils"><b>' + h((ty2.emoji || '') + ' ' + (ty2.label || c.type)) + '</b><div class="tbh-tailles" role="group" aria-label="Taille">' +
        ['petite', 'moyenne', 'grande'].map(function (k) { return '<button type="button" class="' + (c.taille === k ? 'btn-main' : 'btn-soft') + '" data-taille="' + k + '">' + h(vue.tailles[k].label) + '</button>'; }).join('') + '</div>' +
        '<div class="tbh-fleches" role="group" aria-label="Déplacer"><button type="button" class="btn-soft" data-bouge="-1,0" aria-label="Vers la gauche">←</button><button type="button" class="btn-soft" data-bouge="0,-1" aria-label="Vers le haut">↑</button><button type="button" class="btn-soft" data-bouge="0,1" aria-label="Vers le bas">↓</button><button type="button" class="btn-soft" data-bouge="1,0" aria-label="Vers la droite">→</button></div>' +
        '<button type="button" class="btn-soft tbh-retirer" id="tbh-retirer">Retirer la case</button></div>';
    }
    html += '</section>';

    // Ajouter une case
    html += '<section class="ecr-bloc"><h3>＋ Ajouter une case (' + t.cases.length + ' / ' + vue.max.cases + ')</h3><ul class="tbh-liste">';
    (vue.types || []).forEach(function (ty) {
      var deja = t.cases.some(function (c) { return c.type === ty.id; });
      html += '<li><button type="button" class="tbh-ajout" data-ajout="' + h(ty.id) + '"' + (t.cases.length >= vue.max.cases ? ' disabled' : '') + '><span class="tbh-ajout-e">' + h(ty.emoji) + '</span><span><b>' + h(ty.label) + (deja ? ' <i>déjà sur le tableau</i>' : '') + '</b><small>' + h(ty.hint) + (ty.sync ? '' : ' ' + (ty.app === 'boost' ? 'Boost' : 'Agorys') + ' n’est pas synchronisée : la case restera cachée.') + '</small></span></button></li>';
    });
    html += '</ul></section>';
    html += '<div class="tbh-bas"><button type="button" class="btn-main" id="tbh-enregistrer">Enregistrer le tableau</button></div></div>';
    ctx.el.innerHTML = html;
    brancher();
  }

  function message(n, e) { note = n || ''; erreur = e || ''; }
  function brancher() {
    var el = ctx.el;
    var q = function (s) { return el.querySelectorAll(s); };
    document.getElementById('tbh-nom').addEventListener('input', function (e) { t.nom = e.target.value; });
    document.getElementById('tbh-retour').addEventListener('click', function () { grandFermer(); fini(); });
    q('[data-sens]').forEach(function (b) {
      b.addEventListener('click', function () {
        var s = b.getAttribute('data-sens'); if (s === t.orientation) return;
        if (t.cases.length && !confirm('Changer le sens de l’écran replace toutes les cases. Continuer ?')) return;
        t.orientation = s;
        var anciennes = t.cases; t.cases = [];
        anciennes.forEach(function (c) { var d = dims(c); var p = placeLibre(d.w, d.h, null); if (!p) { c.taille = 'petite'; d = dims(c); p = placeLibre(d.w, d.h, null); } if (p) { c.x = p.x; c.y = p.y; t.cases.push(c); } });
        choisie = null; message(t.cases.length < anciennes.length ? 'Certaines cases n’avaient plus de place : retirées.' : 'Cases replacées pour le nouveau sens.'); dessiner();
      });
    });
    q('[data-ajout]').forEach(function (b) {
      b.addEventListener('click', function () {
        var ty = type(b.getAttribute('data-ajout'));
        var ordre = [ty.tailleConseil || 'petite', 'moyenne', 'petite'].filter(function (k, i, l) { return l.indexOf(k) === i; });
        for (var i = 0; i < ordre.length; i += 1) {
          var T = vue.tailles[ordre[i]]; var p = placeLibre(T.w, T.h, null);
          if (p) { t.cases.push({ type: ty.id, taille: ordre[i], x: p.x, y: p.y }); choisie = t.cases.length - 1; message('« ' + ty.label + ' » ajoutée : faites-la glisser où vous voulez.'); dessiner(); document.getElementById('tbh-tv').scrollIntoView({ block: 'center', behavior: 'smooth' }); return; }
        }
        message('', 'Plus de place sur le tableau : retirez ou rapetissez une case.'); dessiner();
      });
    });
    q('[data-taille]').forEach(function (b) {
      b.addEventListener('click', function () {
        var c = t.cases[choisie]; var k = b.getAttribute('data-taille'); var T = vue.tailles[k];
        if (libre(c.x, c.y, T.w, T.h, c)) { c.taille = k; message(''); }
        else { var p = placeLibre(T.w, T.h, c); if (p) { c.taille = k; c.x = p.x; c.y = p.y; message('Pas assez de place ici : la case a été déplacée.'); } else message('', 'Pas assez de place pour la taille « ' + T.label + ' ».'); }
        dessiner();
      });
    });
    q('[data-bouge]').forEach(function (b) {
      b.addEventListener('click', function () {
        var c = t.cases[choisie]; var v = b.getAttribute('data-bouge').split(','); var d = dims(c);
        if (libre(c.x + +v[0], c.y + +v[1], d.w, d.h, c)) { c.x += +v[0]; c.y += +v[1]; message(''); } else message('', 'Impossible : bord du tableau ou case occupée.');
        dessiner();
      });
    });
    var ret = document.getElementById('tbh-retirer');
    if (ret) ret.addEventListener('click', function () { t.cases.splice(choisie, 1); choisie = null; message(''); dessiner(); });
    document.getElementById('tbh-enregistrer').addEventListener('click', enregistrer);
    document.getElementById('tbh-grand').addEventListener('click', grand);
    glisser();
  }

  // Glisser au doigt ou à la souris (pointer events) ; un toucher sans mouvement = choisir la case
  function glisser() {
    var tv = document.getElementById('tbh-tv');
    var g = grille();
    tv.querySelectorAll('.tbh-case').forEach(function (el) {
      var i = +el.getAttribute('data-i');
      el.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); choisie = i; dessiner(); } });
      el.addEventListener('pointerdown', function (e) {
        if (e.button > 0) return;
        e.preventDefault();
        var r = tv.getBoundingClientRect(); var cw = r.width / g.cols, ch = r.height / g.rows;
        var c = t.cases[i]; var d = dims(c);
        var dx = e.clientX - (r.left + c.x * cw), dy = e.clientY - (r.top + c.y * ch);
        var bouge = false, x0 = e.clientX, y0 = e.clientY, cible = null;
        try { el.setPointerCapture(e.pointerId); } catch (_) { /* rien */ }
        function move(ev) {
          if (!bouge && Math.abs(ev.clientX - x0) + Math.abs(ev.clientY - y0) < 6) return;
          bouge = true; el.classList.add('is-glisse');
          el.style.transform = 'translate(' + (ev.clientX - x0) + 'px,' + (ev.clientY - y0) + 'px)';
          var nx = Math.round((ev.clientX - r.left - dx) / cw), ny = Math.round((ev.clientY - r.top - dy) / ch);
          nx = Math.max(0, Math.min(g.cols - d.w, nx)); ny = Math.max(0, Math.min(g.rows - d.h, ny));
          cible = { x: nx, y: ny, ok: libre(nx, ny, d.w, d.h, c) };
          var fant = tv.querySelector('.tbh-fantome');
          if (!fant) { fant = document.createElement('div'); fant.className = 'tbh-fantome'; tv.appendChild(fant); }
          fant.classList.toggle('is-non', !cible.ok);
          fant.style.gridColumn = (nx + 1) + ' / span ' + d.w; fant.style.gridRow = (ny + 1) + ' / span ' + d.h;
        }
        function up() {
          el.removeEventListener('pointermove', move); el.removeEventListener('pointerup', up); el.removeEventListener('pointercancel', up);
          if (!bouge) { choisie = i; message(''); dessiner(); return; }
          if (cible && cible.ok) { c.x = cible.x; c.y = cible.y; choisie = i; message(''); } else message('', 'Place occupée : la case revient à sa place.');
          dessiner();
        }
        el.addEventListener('pointermove', move); el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
      });
    });
  }

  // ---------- « Voir en grand » : l'aperçu en plein écran (même dessin, vraies données), rien ne défile derrière ----------
  var grandEl = null, grandAvant = null;
  function grandDessin() {
    if (!grandEl) return;
    var g = grille();
    var tv = '<div class="tbh-tv tbh-grand-tv" style="--cols:' + g.cols + ';--rows:' + g.rows + '">';
    t.cases.forEach(function (c) {
      var d = dims(c); var ty = type(c.type) || {};
      tv += '<div class="tbh-case tbh-app-' + h(ty.app) + ' tbh-t-' + h(c.taille) + '" style="grid-column:' + (c.x + 1) + ' / span ' + d.w + ';grid-row:' + (c.y + 1) + ' / span ' + d.h + '">' + contenu(c) + '</div>';
    });
    if (!t.cases.length) tv += '<p class="tbh-grand-vide">Aucune case pour l’instant : ajoutez-en depuis la liste.</p>';
    tv += '</div>';
    grandEl.querySelector('.tbh-grand-scene').innerHTML = tv;
  }
  function grandFermer() {
    if (!grandEl) return;
    var el = grandEl; grandEl = null;
    try { el.close(); } catch (_) { /* rien */ }
    el.remove();
    document.documentElement.style.overflow = grandAvant.html; document.body.style.overflow = grandAvant.body;
    var b = document.getElementById('tbh-grand'); if (b) b.focus();
  }
  function grand() {
    if (grandEl) return;
    grandAvant = { html: document.documentElement.style.overflow, body: document.body.style.overflow };
    document.documentElement.style.overflow = 'hidden'; document.body.style.overflow = 'hidden';
    // Une fenêtre <dialog> ouverte en modale : elle passe au-dessus de la fenêtre des écrans (elle-même une modale)
    grandEl = document.createElement('dialog');
    grandEl.className = 'tbh-grand' + (t.orientation === 'portrait' ? ' is-portrait' : ' is-paysage');
    grandEl.setAttribute('aria-label', 'Aperçu de la télé en grand');
    grandEl.innerHTML = '<div class="tbh-grand-haut"><b>' + h(t.nom.trim() || 'Aperçu de la télé') + '</b><button type="button" class="tbh-grand-x" aria-label="Fermer">✕</button></div>' +
      '<p class="tbh-grand-tourne">📱↻ Tourne ton téléphone pour voir en grand</p><div class="tbh-grand-scene"></div>';
    grandEl.querySelector('.tbh-grand-x').addEventListener('click', grandFermer);
    grandEl.addEventListener('click', function (e) { if (e.target === grandEl) grandFermer(); });
    grandEl.addEventListener('touchmove', function (e) { e.preventDefault(); }, { passive: false });
    grandEl.addEventListener('cancel', function (e) { e.preventDefault(); grandFermer(); });
    document.body.appendChild(grandEl);
    if (grandEl.showModal) grandEl.showModal(); else grandEl.setAttribute('open', '');
    grandDessin();
    grandEl.querySelector('.tbh-grand-x').focus();
  }

  function enregistrer() {
    t.nom = document.getElementById('tbh-nom').value;
    var corps = { id: t.id || undefined, nom: t.nom, orientation: t.orientation, cases: t.cases.map(function (c) { return { id: c.id, type: c.type, taille: c.taille, x: c.x, y: c.y }; }) };
    ctx.api('POST', '/api/hub/ecrans/tableau', corps).then(function (r) {
      if (r.status !== 200) { message('', r.data.message || 'Enregistrement impossible.'); dessiner(); return; }
      fini(r.data, 'Tableau « ' + t.nom.trim() + ' » enregistré ✓ Choisissez maintenant quelle télé l’affiche.');
    });
  }

  window.HubTableaux = {
    // c : { api, esc, el } ; v : la partie « tableaux » de la vue du serveur ; tab : un tableau (ou null = nouveau) ; retour(vueServeur?, note?)
    editer: function (c, v, tab, retour) {
      ctx = c; vue = v; choisie = null; message('');
      t = tab ? JSON.parse(JSON.stringify(tab)) : { nom: '', orientation: 'paysage', cases: [] };
      fini = retour;
      dessiner();
      ctx.api('GET', '/api/hub/ecrans/cases').then(function (r) { if (r.status === 200) { donnees = r.data.cases || {}; if (window.HubTableaux.ouvert()) dessiner(); grandDessin(); } });
    },
    ouvert: function () { return !!(ctx && ctx.el && ctx.el.querySelector('.tbh')); },
  };
})();
