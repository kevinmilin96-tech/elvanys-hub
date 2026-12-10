// Hub Elvanys — « 📺 Les écrans du magasin » (07/12/2026, tronc commun). Chargé à la demande par app.js.
// Un seul programme pour tous les écrans reliés : ordre de TOUTES les diapos, Message du magasin, écrans reliés par code.
// Chaque application débloquée envoie ses diapos si elle est synchronisée (réglage aussi dans l'appli : Boost → Plus → En direct,
// Agorys → Réglages). Le serveur vérifie tout (routes /api/hub/ecrans*) ; ici, seulement l'affichage.
(function () {
  var etat = null; // réponse du serveur
  var brouillon = null; // { order, off, message, applis }
  var ctx = null;

  function h(s) { return ctx.esc(s); }
  function fmt(d) {
    if (!d) return '';
    // 10/12 (2e passage) : « 10 décembre à 12 h 39 » (jamais « 12:39 »), « 1er décembre »
    try {
      var x = new Date(String(d).replace(' ', 'T').replace(/Z?$/, 'Z'));
      return (x.getDate() === 1 ? '1er' : x.getDate()) + ' ' + x.toLocaleDateString('fr-FR', { month: 'long' }) + ' à ' + x.getHours() + '\u00a0h\u00a0' + String(x.getMinutes()).padStart(2, '0');
    } catch (_) { return ''; }
  }
  function charger() {
    ctx.el.innerHTML = '<p class="admin-empty">Chargement…</p>';
    ctx.api('GET', '/api/hub/ecrans').then(function (r) {
      if (r.status !== 200) { ctx.el.innerHTML = '<p class="admin-empty">' + h(r.data.message || 'Écrans indisponibles.') + '</p>'; return; }
      prendre(r.data);
    });
  }
  function prendre(d) {
    etat = d;
    brouillon = {
      order: d.settings.order.slice(), off: d.settings.off.slice(),
      message: { text: d.settings.message.text || '', emoji: d.settings.message.emoji || '📣', until: d.settings.message.until || '' },
      applis: {},
    };
    (d.applis || []).forEach(function (a) { brouillon.applis[a.id] = { sync: !!a.sync }; });
    dessiner();
  }
  function appli(id) { return (etat.applis || []).filter(function (a) { return a.id === id; })[0]; }
  function cat(id) { return (etat.catalogue || []).filter(function (c) { return c.id === id; })[0]; }

  function dessiner(note, erreur) {
    var html = '';
    if (note) html += '<p class="ecr-ok" role="status">' + h(note) + '</p>';
    if (erreur) html += '<p class="ecr-err" role="alert">' + h(erreur) + '</p>';

    // 1. Les écrans reliés
    html += '<section class="ecr-bloc"><h3>Les écrans reliés (' + (etat.ecrans || []).length + ')</h3>';
    // 09/12 (retour de l'utilisateur : « je ne vois pas le code et pas possible de copier le lien ») : l'adresse devient un lien, avec Ouvrir et Copier
    html += '<p class="ecr-note">Sur la télé ou le PC à relier, ouvrez ' + (ctx.ecranUrl ? '<a href="' + h(ctx.ecranUrl) + '" target="_blank" rel="noopener"><b>' + h(ctx.ecranUrl) + '</b></a>' : '<b>l’adresse « /ecran » du site de Boost</b>') + ' : c’est la TÉLÉ qui affiche un code de 6 caractères. Tapez-le ici.</p>';
    if (ctx.ecranUrl) html += '<div class="ecr-lien"><a class="btn-soft" href="' + h(ctx.ecranUrl) + '" target="_blank" rel="noopener">📺 Ouvrir l’écran</a> <button type="button" class="btn-soft" id="ecr-copier">📋 Copier le lien</button></div>';
    html += '<form class="ecr-relier" id="ecr-relier"><input id="ecr-code" maxlength="7" placeholder="Code de l’écran" autocomplete="off" aria-label="Code affiché par l’écran"><button type="submit" class="btn-soft">Relier cet écran</button></form>';
    if ((etat.ecrans || []).length) {
      html += '<ul class="ecr-liste">' + etat.ecrans.map(function (e, i) {
        // 07/12 soir : chaque télé choisit ce qu'elle affiche (le diaporama, ou un tableau de bord à cases)
        var tb = etat.tableaux || { list: [], ecrans: {} };
        var choix = tb.ecrans[e.id] || '';
        var sel = '<label class="ecr-affiche">Affiche <select data-affiche="' + h(e.id) + '"><option value="">🎞️ Le diaporama</option>' +
          tb.list.map(function (t) { return '<option value="' + h(t.id) + '"' + (choix === t.id ? ' selected' : '') + '>🧩 ' + h(t.nom) + '</option>'; }).join('') + '</select></label>';
        // 10/12 : écran TACTILE (Agorys sur la borne de la salle de pause) : grande page d'Agorys qu'on touche pour lire, réagir avec son code
        var tac = etat.tactile_possible ? '<label class="ecr-tactile"><input type="checkbox" data-tactile="' + h(e.id) + '"' + ((etat.tactiles || {})[e.id] ? ' checked' : '') + '> 👆 Écran tactile (Agorys)<small>Il affiche la grande page d’Agorys à la place du diaporama ou du tableau : on la touche pour lire ; pour réagir, chacun choisit son prénom et tape son code personnel.</small></label>' : '';
        return '<li><span>📺 Écran ' + (i + 1) + ((etat.tactiles || {})[e.id] ? ' · 👆 tactile' : '') + ' <small>relié le ' + h(fmt(e.paired_at)) + (e.seen_at && e.paired_at && e.seen_at > e.paired_at ? ' · vu pour la dernière fois le ' + h(fmt(e.seen_at)) : '') + '</small>' + sel + tac + '</span><span class="ecr-move">' + (ctx.ecranUrl ? '<button type="button" class="btn-soft" data-voir="' + h(e.id) + '">👁️ Voir cet écran</button>' : '') + '<button type="button" class="btn-soft" data-detacher="' + h(e.id) + '">Détacher</button></span></li>';
      }).join('') + '</ul>';
    }
    if (etat.mur) html += '<p class="ecr-note">En ce moment, le mur « ' + h(etat.mur.emoji + ' ' + etat.mur.title) + ' » de Boost passe devant le programme.</p>';
    html += '</section>';

    // 1 bis. Les tableaux de bord à cases (07/12 soir)
    var tb2 = etat.tableaux;
    if (tb2) {
      html += '<section class="ecr-bloc"><h3>🧩 Les tableaux de bord</h3><p class="ecr-note">Au lieu du diaporama, une télé peut afficher un tableau fait de cases (calendrier, heure et météo, À la une, Boost…), comme les widgets d’un téléphone. Choisissez ensuite ce qu’affiche chaque télé dans la liste ci-dessus.</p>';
      if (tb2.list.length) {
        html += '<ul class="ecr-liste">' + tb2.list.map(function (t) {
          var n = Object.keys(tb2.ecrans).filter(function (k) { return tb2.ecrans[k] === t.id; }).length;
          return '<li><span>🧩 ' + h(t.nom) + ' <small>' + (t.orientation === 'portrait' ? 'écran en hauteur' : 'écran en largeur') + ' · ' + t.cases.length + ' case' + (t.cases.length > 1 ? 's' : '') + ' · ' + (n ? 'sur ' + n + ' télé' + (n > 1 ? 's' : '') : 'sur aucune télé') + '</small></span>' +
            '<span class="ecr-move"><button type="button" class="btn-soft" data-modifier="' + h(t.id) + '">Modifier</button><button type="button" class="btn-soft" data-supprimer="' + h(t.id) + '">Supprimer</button></span></li>';
        }).join('') + '</ul>';
      }
      html += '<button type="button" class="btn-soft" id="ecr-nouveau-tb"' + (tb2.list.length >= tb2.max.tableaux ? ' disabled' : '') + '>＋ Nouveau tableau de bord</button>';
      html += '<details class="ecr-meteo"><summary>🌦️ Météo des tableaux : ' + h(tb2.meteo.ville || 'coordonnées réglées') + '</summary>' +
        '<p class="ecr-note">Par défaut, Blaye. Pour un autre magasin : le nom de la ville et ses coordonnées (latitude, longitude ; à copier depuis une carte en ligne).</p>' +
        '<div class="ecr-meteo-champs"><input id="ecr-ville" maxlength="40" value="' + h(tb2.meteo.ville) + '" placeholder="Ville" aria-label="Ville">' +
        '<input id="ecr-lat" inputmode="decimal" value="' + h(tb2.meteo.lat) + '" aria-label="Latitude"><input id="ecr-lon" inputmode="decimal" value="' + h(tb2.meteo.lon) + '" aria-label="Longitude">' +
        '<button type="button" class="btn-soft" id="ecr-meteo-ok">Enregistrer</button></div></details></section>';
    }

    // 2. Les applications
    html += '<section class="ecr-bloc"><h3>Les applications</h3><ul class="ecr-applis">';
    (etat.applis || []).forEach(function (a) {
      if (!a.debloquee) {
        html += '<li class="is-off"><span>' + h(a.emoji + ' ' + a.nom) + '<small>Pas ouverte pour votre entreprise : ses diapos n’apparaissent pas.</small></span></li>';
        return;
      }
      var on = brouillon.applis[a.id] && brouillon.applis[a.id].sync;
      html += '<li><label class="ecr-sync"><input type="checkbox" data-sync="' + h(a.id) + '"' + (on ? ' checked' : '') + '><span>' + h(a.emoji + ' ' + a.nom) +
        '<small>' + (on ? 'Synchronisée : ses diapos passent sur les écrans.' : 'Pas synchronisée : aucune de ses diapos.') + ' Se règle aussi dans ' + h(a.nom) + '.</small></span></label></li>';
    });
    html += '</ul></section>';

    // 3. Message du magasin
    var m = brouillon.message;
    html += '<section class="ecr-bloc"><h3>📣 Message du magasin</h3>' +
      '<div class="ecr-msg"><input id="ecr-emoji" maxlength="4" value="' + h(m.emoji) + '" aria-label="Émoji du message">' +
      '<textarea id="ecr-texte" maxlength="220" rows="2" placeholder="Ex. Merci à tous pour l’inventaire de dimanche !" aria-label="Texte du message">' + h(m.text) + '</textarea></div>' +
      '<label class="ecr-date">Affiché jusqu’au (facultatif) <input type="date" id="ecr-until" value="' + h(m.until) + '"></label>' +
      '<p class="ecr-note"><span id="ecr-compte">' + m.text.length + '</span> / 220 · signé « Le magasin », jamais un nom.</p></section>';

    // 4. Le programme : toutes les diapos, dans l'ordre
    var secs = Math.round((etat.ms || 15000) / 1000);
    html += '<section class="ecr-bloc"><h3>Le programme (' + secs + ' secondes par diapo)</h3>' +
      '<p class="ecr-note">L’ordre de passage de toutes les diapos. Une diapo sans contenu du moment ne passe pas.</p><ol class="ecr-prog">';
    brouillon.order.forEach(function (id, i) {
      var c = cat(id); if (!c) return;
      var a = c.app === 'hub' ? null : appli(c.app);
      var appOn = !a || (brouillon.applis[a.id] && brouillon.applis[a.id].sync);
      var on = brouillon.off.indexOf(id) === -1;
      var vide = id === 'message' ? !brouillon.message.text.trim() : !c.now;
      var etiquette = a ? a.emoji + ' ' + a.nom : '📺 Commun';
      html += '<li class="' + (on && appOn ? '' : 'is-off') + '"><label class="ecr-check"><input type="checkbox" data-diapo="' + h(id) + '"' + (on ? ' checked' : '') + (appOn ? '' : ' disabled') + '>' +
        '<span><b>' + h(c.emoji + ' ' + c.label) + '</b> <i class="ecr-app ecr-app-' + h(c.app) + '">' + h(etiquette) + '</i>' +
        '<small>' + h(c.hint || '') + (!appOn ? ' ' + h(a.nom) + ' n’est pas synchronisée.' : (on && vide ? ' Rien à montrer en ce moment.' : '')) + '</small></span></label>' +
        '<span class="ecr-move"><button type="button" class="btn-soft" data-monter="' + i + '"' + (i === 0 ? ' disabled' : '') + ' aria-label="Monter ' + h(c.label) + '">↑</button>' +
        '<button type="button" class="btn-soft" data-descendre="' + i + '"' + (i === brouillon.order.length - 1 ? ' disabled' : '') + ' aria-label="Descendre ' + h(c.label) + '">↓</button></span></li>';
    });
    html += '</ol>';
    var passe = (etat.slides || []).map(function (s) { var c = cat(s.kind); return c ? c.emoji + ' ' + c.label : s.kind; });
    html += '<p class="ecr-note">D’après le programme enregistré, les écrans montrent en ce moment : <b>' + h(passe.length ? passe.join(' · ') : 'l’accueil (aucune diapo à montrer)') + '</b>' + (passe.length > 1 ? ' (un tour en ' + passe.length * secs + ' s)' : '') + '.</p>';
    html += '<button type="button" class="btn-main" id="ecr-enregistrer">Enregistrer le programme</button></section>';

    ctx.el.innerHTML = html;
    brancher();
  }

  function lireMessage() {
    brouillon.message = { emoji: document.getElementById('ecr-emoji').value || '📣', text: document.getElementById('ecr-texte').value, until: document.getElementById('ecr-until').value };
  }
  function poster(chemin, corps, note) {
    return ctx.api('POST', chemin, corps).then(function (r) {
      if (r.status !== 200) { dessiner('', r.data.message || 'Action impossible.'); return; }
      prendre(r.data); dessiner(note);
    });
  }
  function brancher() {
    var q = function (s) { return ctx.el.querySelectorAll(s); };
    var cop = document.getElementById('ecr-copier');
    if (cop) cop.addEventListener('click', function () { var u = ctx.ecranUrl, ok = function () { cop.textContent = '✓ Lien copié'; setTimeout(function () { cop.textContent = '📋 Copier le lien'; }, 2500); };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(u).then(ok, function () { window.prompt('Copiez ce lien :', u); });
      else window.prompt('Copiez ce lien :', u); });
    document.getElementById('ecr-relier').addEventListener('submit', function (e) {
      e.preventDefault();
      lireMessage();
      poster('/api/hub/ecrans/relier', { code: document.getElementById('ecr-code').value }, 'Écran relié ✓ Il affiche le programme dans les secondes qui viennent.');
    });
    // 10/12 : « 👁️ Voir cet écran » : ouvre ce qu'affiche CET écran (aperçu, le jeton part après le #, jamais au serveur web)
    q('[data-voir]').forEach(function (b) { b.addEventListener('click', function () {
      var w = window.open('about:blank', '_blank');
      ctx.api('POST', '/api/hub/ecrans/apercu', { ecran: b.getAttribute('data-voir') }).then(function (r) {
        if (r.status !== 200 || !r.data.jeton) { if (w) w.close(); dessiner('', (r.data && r.data.message) || 'Aperçu impossible.'); return; }
        var u = ctx.ecranUrl + '#apercu=' + r.data.jeton;
        if (w) { try { w.opener = null; } catch (_) {} w.location.href = u; } else window.location.href = u;
      });
    }); });
    q('[data-detacher]').forEach(function (b) { b.addEventListener('click', function () { if (confirm('Détacher cet écran ? Il affichera un nouveau code.')) poster('/api/hub/ecrans/detacher', { ecran: b.getAttribute('data-detacher') }, 'Écran détaché.'); }); });
    q('[data-sync]').forEach(function (b) { b.addEventListener('change', function () { lireMessage(); brouillon.applis[b.getAttribute('data-sync')] = { sync: b.checked }; dessiner(); }); });
    q('[data-diapo]').forEach(function (b) {
      b.addEventListener('change', function () {
        lireMessage();
        var id = b.getAttribute('data-diapo');
        brouillon.off = brouillon.off.filter(function (x) { return x !== id; });
        if (!b.checked) brouillon.off.push(id);
        dessiner();
      });
    });
    var bouger = function (i, j) { lireMessage(); var o = brouillon.order; if (j < 0 || j >= o.length) return; var t = o[i]; o[i] = o[j]; o[j] = t; dessiner(); };
    q('[data-monter]').forEach(function (b) { b.addEventListener('click', function () { var i = +b.getAttribute('data-monter'); bouger(i, i - 1); }); });
    q('[data-descendre]').forEach(function (b) { b.addEventListener('click', function () { var i = +b.getAttribute('data-descendre'); bouger(i, i + 1); }); });
    document.getElementById('ecr-texte').addEventListener('input', function (e) { document.getElementById('ecr-compte').textContent = e.target.value.length; });
    // Tableaux de bord (07/12 soir)
    q('[data-tactile]').forEach(function (c) {
      c.addEventListener('change', function () {
        lireMessage();
        poster('/api/hub/ecrans/tactile', { ecran: c.getAttribute('data-tactile'), on: c.checked }, c.checked ? 'C’est fait ✓ Cet écran devient tactile dans les secondes qui viennent.' : 'C’est fait ✓ Cet écran n’est plus tactile.');
      });
    });
    q('[data-affiche]').forEach(function (sel) {
      sel.addEventListener('change', function () {
        lireMessage();
        poster('/api/hub/ecrans/affecter', { ecran: sel.getAttribute('data-affiche'), tableau: sel.value }, sel.value ? 'C’est fait ✓ La télé affiche le tableau de bord dans les secondes qui viennent.' : 'C’est fait ✓ La télé revient au diaporama.');
      });
    });
    q('[data-supprimer]').forEach(function (b) { b.addEventListener('click', function () { if (confirm('Supprimer ce tableau de bord ? Les télés qui l’affichent reviendront au diaporama.')) { lireMessage(); poster('/api/hub/ecrans/tableau-supprimer', { id: b.getAttribute('data-supprimer') }, 'Tableau supprimé.'); } }); });
    var tbl = function (id) { return id ? (etat.tableaux.list.filter(function (t) { return t.id === id; })[0] || null) : null; };
    q('[data-modifier]').forEach(function (b) { b.addEventListener('click', function () { editeur(tbl(b.getAttribute('data-modifier'))); }); });
    var nv = document.getElementById('ecr-nouveau-tb');
    if (nv) nv.addEventListener('click', function () { editeur(null); });
    var mo = document.getElementById('ecr-meteo-ok');
    if (mo) mo.addEventListener('click', function () {
      lireMessage();
      poster('/api/hub/ecrans/meteo', { ville: document.getElementById('ecr-ville').value, lat: String(document.getElementById('ecr-lat').value).replace(',', '.'), lon: String(document.getElementById('ecr-lon').value).replace(',', '.') }, 'Météo réglée ✓ (prise en compte dans la demi-heure).');
    });
    document.getElementById('ecr-enregistrer').addEventListener('click', function () {
      lireMessage();
      poster('/api/hub/ecrans', brouillon, 'Programme enregistré ✓ Les écrans le prennent dans les secondes qui viennent.');
    });
  }

  // L'éditeur des tableaux de bord : tableaux.js, chargé à la demande (même version que ce fichier)
  var tbCharge = null;
  function editeur(tab) {
    lireMessage();
    if (!tbCharge) {
      tbCharge = new Promise(function (ok, ko) {
        var me = document.querySelector('script[src*="ecrans.js"]');
        var sc = document.createElement('script');
        sc.src = me ? me.getAttribute('src').replace('ecrans.js', 'tableaux.js') : 'tableaux.js';
        sc.onload = ok; sc.onerror = ko;
        document.head.appendChild(sc);
      });
    }
    tbCharge.then(function () {
      window.HubTableaux.editer(ctx, etat.tableaux, tab, function (d, note) {
        if (d) { prendre(d); dessiner(note); } else charger();
        ctx.el.scrollIntoView && ctx.el.scrollIntoView({ block: 'start' });
      });
    }).catch(function () { tbCharge = null; dessiner('', 'Impossible de charger l’éditeur : réessayez.'); });
  }

  window.HubEcrans = {
    ouvrir: function (c) { ctx = c; charger(); },
  };
})();
