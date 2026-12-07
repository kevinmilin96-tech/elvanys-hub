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
    try { return new Date(String(d).replace(' ', 'T').replace(/Z?$/, 'Z')).toLocaleString('fr-FR', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' }); } catch (_) { return ''; }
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
    html += '<p class="ecr-note">Sur la télé ou le PC à relier, ouvrez <b>' + h(ctx.ecranUrl || 'l’adresse « /ecran » du site de Boost') + '</b> : un code de 6 caractères s’affiche. Tapez-le ici.</p>';
    html += '<form class="ecr-relier" id="ecr-relier"><input id="ecr-code" maxlength="7" placeholder="Code de l’écran" autocomplete="off" aria-label="Code affiché par l’écran"><button type="submit" class="btn-soft">Relier cet écran</button></form>';
    if ((etat.ecrans || []).length) {
      html += '<ul class="ecr-liste">' + etat.ecrans.map(function (e, i) {
        return '<li><span>📺 Écran ' + (i + 1) + ' <small>relié le ' + h(fmt(e.paired_at)) + ' · vu ' + h(fmt(e.seen_at)) + '</small></span><button type="button" class="btn-soft" data-detacher="' + h(e.id) + '">Détacher</button></li>';
      }).join('') + '</ul>';
    }
    if (etat.mur) html += '<p class="ecr-note">En ce moment, le mur « ' + h(etat.mur.emoji + ' ' + etat.mur.title) + ' » de Boost passe devant le programme.</p>';
    html += '</section>';

    // 2. Les applications
    html += '<section class="ecr-bloc"><h3>Les applications</h3><ul class="ecr-applis">';
    (etat.applis || []).forEach(function (a) {
      if (!a.debloquee) {
        html += '<li class="is-off"><span>' + h(a.emoji + ' ' + a.nom) + '<small>Pas ouverte pour votre entreprise : ses diapos n’apparaissent pas.</small></span></li>';
        return;
      }
      var on = brouillon.applis[a.id] && brouillon.applis[a.id].sync;
      html += '<li><label class="ecr-sync"><input type="checkbox" data-sync="' + h(a.id) + '"' + (on ? ' checked' : '') + '><span>' + h(a.emoji + ' ' + a.nom) +
        '<small>' + (on ? 'Synchronisée : ses diapos passent sur les écrans.' : 'Pas synchronisée : aucune de ses diapos.') + ' Se règle aussi dans ' + h(a.nom) + '.</small></span></label></li>';
    });
    html += '</ul></section>';

    // 3. Message du magasin
    var m = brouillon.message;
    html += '<section class="ecr-bloc"><h3>📣 Message du magasin</h3>' +
      '<div class="ecr-msg"><input id="ecr-emoji" maxlength="4" value="' + h(m.emoji) + '" aria-label="Émoji du message">' +
      '<textarea id="ecr-texte" maxlength="220" rows="2" placeholder="Ex. Merci à tous pour l’inventaire de dimanche !" aria-label="Texte du message">' + h(m.text) + '</textarea></div>' +
      '<label class="ecr-date">Affiché jusqu’au (facultatif) <input type="date" id="ecr-until" value="' + h(m.until) + '"></label>' +
      '<p class="ecr-note"><span id="ecr-compte">' + m.text.length + '</span> / 220 · signé « Le magasin », jamais un nom.</p></section>';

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
      html += '<li class="' + (on && appOn ? '' : 'is-off') + '"><label class="ecr-check"><input type="checkbox" data-diapo="' + h(id) + '"' + (on ? ' checked' : '') + (appOn ? '' : ' disabled') + '>' +
        '<span><b>' + h(c.emoji + ' ' + c.label) + '</b> <i class="ecr-app ecr-app-' + h(c.app) + '">' + h(etiquette) + '</i>' +
        '<small>' + h(c.hint || '') + (!appOn ? ' · ' + h(a.nom) + ' n’est pas synchronisée' : (on && vide ? ' · rien à montrer en ce moment' : '')) + '</small></span></label>' +
        '<span class="ecr-move"><button type="button" class="btn-soft" data-monter="' + i + '"' + (i === 0 ? ' disabled' : '') + ' aria-label="Monter ' + h(c.label) + '">↑</button>' +
        '<button type="button" class="btn-soft" data-descendre="' + i + '"' + (i === brouillon.order.length - 1 ? ' disabled' : '') + ' aria-label="Descendre ' + h(c.label) + '">↓</button></span></li>';
    });
    html += '</ol>';
    var passe = (etat.slides || []).map(function (s) { var c = cat(s.kind); return c ? c.emoji + ' ' + c.label : s.kind; });
    html += '<p class="ecr-note">D’après le programme enregistré, les écrans montrent en ce moment : <b>' + h(passe.length ? passe.join(' · ') : 'l’accueil (aucune diapo à montrer)') + '</b>' + (passe.length > 1 ? ' (un tour en ' + passe.length * secs + ' s)' : '') + '.</p>';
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
    document.getElementById('ecr-relier').addEventListener('submit', function (e) {
      e.preventDefault();
      lireMessage();
      poster('/api/hub/ecrans/relier', { code: document.getElementById('ecr-code').value }, 'Écran relié ✓ Il affiche le programme dans les secondes qui viennent.');
    });
    q('[data-detacher]').forEach(function (b) { b.addEventListener('click', function () { if (confirm('Détacher cet écran ? Il affichera un nouveau code.')) poster('/api/hub/ecrans/detacher', { ecran: b.getAttribute('data-detacher') }, 'Écran détaché.'); }); });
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
    document.getElementById('ecr-enregistrer').addEventListener('click', function () {
      lireMessage();
      poster('/api/hub/ecrans', brouillon, 'Programme enregistré ✓ Les écrans le prennent dans les secondes qui viennent.');
    });
  }

  window.HubEcrans = {
    ouvrir: function (c) { ctx = c; charger(); },
  };
})();
