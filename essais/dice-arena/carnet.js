// 23/11 (l'utilisateur : « on a deux endroits : Aujourd'hui, quêtes du jour, quêtes de la semaine… il faut tout regrouper ») :
// LE CARNET DE LA GUILDE = un seul endroit, deux onglets : ☀ Aujourd'hui (les rendez-vous du jour + les 3 quêtes du jour, récupérées sur place)
// et 🗓️ Cette semaine (les 3 quêtes de la semaine, le Duel de la semaine, la Chasse au boss). Sur le menu, UN bandeau (le butin garde le sien, choix de l'utilisateur).
// 24/11 : POUR TOUS (d'abord en aperçu). menu.html?carnet=0 = l'ancien affichage sur ce téléphone, ?carnet=1 pour revenir au carnet.
(function () {
  const q = new URLSearchParams(location.search);
  // 25/11 : menu.html?ouvrir=carnet ouvre le carnet (tuile Quêtes, ancienne adresse route.html#quetes)
  if (q.get('ouvrir') === 'carnet') { try { sessionStorage.setItem('guilde-dans-mode', '1'); } catch (e) {} history.replaceState(null, '', location.pathname + location.hash); addEventListener('load', () => setTimeout(() => { if (typeof carnetOuvre === 'function') carnetOuvre(); }, 300)); }
  try { if (q.get('carnet') === '1') localStorage.setItem('guilde-carnet-apercu', '1'); if (q.get('carnet') === '0') localStorage.setItem('guilde-carnet-apercu', 'non'); } catch (e) {}
  // 24/11 : l'aperçu avait la clé « guilde-carnet », déjà prise par le journal des parties (musique.js) : il l'écrasait et le profil restait vide
  try { if (localStorage.getItem('guilde-carnet') === '1') { localStorage.setItem('guilde-carnet-apercu', '1'); localStorage.removeItem('guilde-carnet'); } } catch (e) {}
  window.CARNET = localStorage.getItem('guilde-carnet-apercu') !== 'non'; // 24/11 ~20 h : le carnet est POUR TOUS (accord de l'utilisateur) ; ?carnet=0 = l'ancien affichage, ce téléphone seulement
  // 24/11 : sans le carnet (joueurs hors aperçu), les récompenses des flashs et de l'énigme ne restent pas bloquées : elles sont données à l'ouverture du menu
  if (!window.CARNET) { try { const J = c => { try { return JSON.parse(localStorage.getItem(c) || 'null') || {}; } catch (e) { return {}; } };
    const jl = typeof envJourLocal === 'function' ? envJourLocal() : null, ju = typeof envJourUTC === 'function' ? envJourUTC() : jl; let xp = 0, or = 0;
    [['guilde-crypte', o => o.flash], ['guilde-crypte-folle', o => o.j], ['guilde-expedition4-meta', o => o.flash], ['guilde-eclair', o => o], ['guilde-enigmes', o => o]].forEach(([cle, acc]) => {
      const o = J(cle), m = acc(o) || {}; let chg = false;
      Object.keys(m).forEach(k => { const f = m[k]; if (f && f.rec && f.recup === false) { f.recup = true; xp += f.rec.xp | 0; or += f.rec.or | 0; chg = true; } });
      if (chg) localStorage.setItem(cle, JSON.stringify(o)); });
    if (xp && typeof gagneXP === 'function') gagneXP(xp, 'Rendez-vous du jour'); if (or && typeof donneRessources === 'function') donneRessources(or, 0);
    if ((xp || or) && typeof annonceRang === 'function') setTimeout(() => annonceRang(`🎁 Rendez-vous du jour : +${xp} XP${or ? ` · 🪙 +${or}` : ''}`, true), 1500);
  } catch (e) {} }
  if (!window.CARNET || typeof envieRendezVous !== 'function') return;

  const st = document.createElement('style');
  st.textContent = `
  .bandeau-quetes { display:none !important; }
  /* 23/11 (l'utilisateur : « bizarre de passer de l'un à l'autre et voir le menu descendre plus petit ») : le carnet garde TOUJOURS la même hauteur */
  #env-auj .boite { height:88vh; height:88dvh; max-height:none; }
  #env-auj .ongl { display:flex; gap:6px; margin:0 0 10px; } #env-auj .ongl button { flex:1; border:1px solid #6b5fb0; background:#1d1838; color:#d9d0ff; border-radius:12px; padding:9px 4px; font:bold 14px Georgia, serif; }
  #env-auj .ongl button.on { background:linear-gradient(#f3c96b, #d99a2b); color:#2a1a00; border-color:#f3c96b; }
  #env-auj .ongl button i { font-style:normal; font-size:11px; margin-left:4px; opacity:.85; }
  #env-auj .qt { display:flex; align-items:center; gap:10px; width:100%; text-align:left; background:#1d1838; border:1px solid #4b4580; border-radius:12px; padding:9px 10px; margin-bottom:6px; color:#f1ecff; font:14px Georgia, serif; box-sizing:border-box; }
  #env-auj .qt.fait { background:#133024; border-color:#2fbf47; } #env-auj .qt .e { font-size:20px; } #env-auj .qt .t { flex:1; min-width:0; } #env-auj .qt .t small { display:block; color:#b9b1e0; font-size:12px; }
  #env-auj .qt .barre { height:5px; background:#0d0b1f; border-radius:3px; margin-top:4px; overflow:hidden; } #env-auj .qt .barre i { display:block; height:100%; background:linear-gradient(90deg, #c78a2c, #f3c96b); }
  #env-auj .qt .rec, #env-auj .liste .rec { border:0; border-radius:10px; padding:7px 10px; font:bold 13px Georgia, serif; background:linear-gradient(#7dff8a, #2fbf47); color:#0b3a12; white-space:nowrap; animation:halo 1s ease-in-out infinite alternate; }
  #env-auj .qt .ok { color:#7ff0a8; font-size:18px; }`;
  document.head.appendChild(st);

  // les quêtes (rang.js) : une ligne = le texte, la barre, ce qu'elle rapporte, et « Récupérer » sur place
  const quetesHTML = jour => {
    if (typeof lireQuetes !== 'function') return '';
    const Q = lireQuetes(), L = jour === 'z' ? Q.z || [] : jour ? Q.j : Q.s, g = (typeof GAIN_QUETE !== 'undefined' && GAIN_QUETE[jour === 'z' ? 'saison' : jour ? 'jour' : 'semaine']) || {};
    return L.map((qq, i) => { const def = defQuete(qq, jour) || ['', '', '', 1], va = !qq.fait && typeof QUETE_VA !== 'undefined' && QUETE_VA[def[2]], aRec = qq.fait && qq.recup === false;
      return `<div class="qt ${qq.fait && !aRec ? 'fait' : ''}"${va ? ` onclick="envieVa('${va}')" style="cursor:pointer"` : ''}><span class="e">${qq.fait ? '✅' : jour === 'z' ? '❄' : '📜'}</span><span class="t"><b>${texteQuete(qq, jour).replace(/^❄ /, '')}</b>
        <small>${qq.prog || 0} / ${def[3]} · ${qq.fait && !aRec ? '<b style="color:#7ff0a8">récompense déjà récupérée</b>' : `+${g.xp || 0} XP${g.or ? ` · 🪙 ${g.or}` : ''}`}</small><span class="barre"><i style="width:${Math.min(100, Math.round((qq.prog || 0) / def[3] * 100))}%"></i></span></span>
        ${aRec ? `<button class="rec" onclick="event.stopPropagation();carnetRecup(${jour === 'z' ? "'z'" : jour}, ${i})">🎁 Récupérer</button>` : qq.fait ? '<span class="ok">✓</span>' : jour === false && Q.changeS !== Q.semaine && typeof changeQueteSemaine === 'function' ? `<button class="chg" onclick="event.stopPropagation();carnetChange(${i})" style="flex:none;background:none;border:1px solid #6b5fb0;color:#c9c1ea;border-radius:10px;padding:5px 7px;font:inherit;font-size:.78em;cursor:pointer">🔄</button>` : '<span class="ok" style="color:#f3c96b">›</span>'}</div>`; }).join('')
      + (jour === false ? `<p style="margin:4px 2px 8px;font-size:.8em;color:#a9a3cc">${Q.changeS === Q.semaine ? '🔄 Tu as déjà changé une quête cette semaine (une fois par semaine).' : '🔄 Une fois par semaine, tu peux changer une quête qui ne te plaît pas (touche 🔄 sur sa ligne), gratuitement.'}</p>` : '');
  };
  // 29/11 soir : changer une quête de la semaine (avec confirmation, la règle du jeu : on dit ce qui va se passer avant)
  window.carnetChange = i => { confirmeChange(i); };
  const confirmeChange = i => { const Q = lireQuetes(), q = Q.s[i], p = document.getElementById('env-auj'), b = p && p.querySelector('.boite'); if (!b) return false;
    const d = document.createElement('div'); d.className = 'chg-conf'; d.style.cssText = 'position:sticky;bottom:0;background:#1d1838;border:2px solid #f3c96b;border-radius:14px;padding:10px;margin-top:8px;text-align:center';
    d.innerHTML = `<p style="margin:0 0 8px">🔄 Changer « ${texteQuete(q, false)} » ? Elle est remplacée par une autre quête de la semaine (même récompense). Gratuit, <b>une fois par semaine</b>.</p><button onclick="this.parentNode.remove()" style="background:#3a335f;color:#fff;border:0;border-radius:10px;padding:7px 14px;font:inherit;cursor:pointer">Annuler</button> <button onclick="carnetChangeOk(${i})" style="background:#f3c96b;color:#1c1030;border:0;border-radius:10px;padding:7px 14px;font:inherit;font-weight:bold;cursor:pointer">🔄 Changer</button>`;
    b.querySelectorAll('.chg-conf').forEach(x => x.remove()); b.appendChild(d); d.scrollIntoView({ block:'nearest' }); return true; };
  window.carnetChangeOk = i => { const ok = changeQueteSemaine(i); if (typeof GM !== 'undefined') try { GM.son(ok ? 'choisir' : 'erreur'); } catch (e) {}
    if (ok && typeof annonceRang === 'function') annonceRang('🔄 Nouvelle quête de la semaine', true); carnetOuvre('semaine'); envieBandeau(); };
  window.carnetRecup = (jour, i) => { const g = typeof recupQuete === 'function' && recupQuete(jour === 'z' ? 'z' : !!jour, i);
    if (g && typeof annonceRang === 'function') annonceRang(`🎁 Quête récupérée : +${g.xp} XP${g.or ? ` · 🪙 +${g.or}` : ''}`, true);
    if (typeof GM !== 'undefined') try { GM.son('pieces'); } catch (e) {} carnetOuvre(jour === true ? 'jour' : 'semaine'); envieBandeau(); };

  // 24/11 (l'utilisateur : « récupérer les récompenses directement dans cette fenêtre avec le bouton cadeau ») : le butin se ramasse sur place
  // 24/11 : après les 3 ramassages de la quête, le bouton ne revient que pour au moins une heure de butin (pas pour 3 pièces)
  const butinDispo = () => { if (typeof butinCalcule !== 'function') return false; const g = butinCalcule(), n = typeof butinFois === 'function' ? butinFois() : 0;
    return (g.xp >= 1 || g.eclats >= 1 || g.or >= 1) && (n < 3 || g.h >= 1); };
  window.carnetButin = () => { const g = typeof butinRamasse === 'function' ? butinRamasse() : null;
    try { localStorage.setItem('guilde-butin-jour', envJourLocal()); } catch (e) {} if (typeof GM !== 'undefined') GM.son('choisir');
    if (g && typeof annonceRang === 'function') annonceRang(`🎁 Butin ramassé${g.or ? ` · 🪙 +${g.or}` : ''}${g.pou ? ` · 🔹 +${g.pou}` : ''}${g.xp ? ` · +${g.xp} XP` : ''}`, true);
    const rm = document.getElementById('rangmenu'); if (rm && typeof bandeauRangHTML === 'function') rm.innerHTML = bandeauRangHTML() + (typeof butinHTML === 'function' ? butinHTML() : '');
    setTimeout(() => { carnetOuvre(onglet); if (typeof envieBandeau === 'function') envieBandeau(); }, 60); };
  // 24/11 : la récompense des flashs du jour se récupère ici
  const FLASH = { flashcrypte:() => [ENV_J('guilde-crypte', {}), 'guilde-crypte', o => (o.flash || {}), envJourLocal()],
    flashvoyage:() => [ENV_J('guilde-expedition4-meta', {}) || {}, 'guilde-expedition4-meta', o => (o.flash || {}), envJourUTC()],
    eclair:() => [ENV_J('guilde-eclair', {}), 'guilde-eclair', o => o, envJourLocal()],
    enigme:() => [ENV_J('guilde-enigmes', {}), 'guilde-enigmes', o => o, envJourLocal()],
    folle:() => [ENV_J('guilde-crypte-folle', {}) || {}, 'guilde-crypte-folle', o => (o.j || {}), envJourLocal()] }; // 02/12 : la Crypte folle (1er essai du jour) // 24/11 : l'énigme du jour aussi
  const flashRec = k => { if (!FLASH[k]) return null; const [o, , acc, j] = FLASH[k](); const f = acc(o)[j]; return f && f.rec && f.recup === false ? f : null; };
  window.carnetFlash = k => { const [o, cle, acc, j] = FLASH[k](), f = acc(o)[j]; if (!f || !f.rec || f.recup !== false) return;
    f.recup = true; try { localStorage.setItem(cle, JSON.stringify(o)); } catch (e) { return; }
    const nom = k === 'enigme' ? 'Énigme du jour' : k === 'folle' ? 'Crypte folle du jour' : 'Flash du jour';
    if (typeof gagneXP === 'function') try { gagneXP(f.rec.xp, nom); } catch (e) {}
    if (f.rec.or && typeof donneRessources === 'function') try { donneRessources(f.rec.or, 0); } catch (e) {}
    if (typeof GM !== 'undefined') GM.son('choisir');
    if (typeof annonceRang === 'function') annonceRang(`🎁 ${nom} : +${f.rec.xp} XP${f.rec.or ? ` · 🪙 +${f.rec.or}` : ''}`, true);
    setTimeout(() => { carnetOuvre(onglet); if (typeof envieBandeau === 'function') envieBandeau(); }, 60); };
  // 25/11 (choix de l'utilisateur) : « Si tu as le temps » (crypte du jour, île du jour, voyage du jour, défi de la Défense) : la 1re partie du jour
  // de chacun donne +30 XP, 🪙 30 et 🔹 20 poussière, à récupérer ici avec le cadeau
  const TEMPS = ['crypte', 'ile', 'voyage', 'defense'], TEMPS_REC = { xp:30, or:30, pou:20 }, TEMPS_CLE = 'guilde-temps-rec';
  const tempsJour = () => new Date().toISOString().slice(0, 10);
  const tempsPris = () => { try { return (JSON.parse(localStorage.getItem(TEMPS_CLE) || '{}'))[tempsJour()] || []; } catch (e) { return []; } };
  const tempsRec = (k, fait) => TEMPS.includes(k) && fait && !tempsPris().includes(k);
  window.carnetTemps = k => { const L = envieRendezVous(), x = L.find(y => y[0] === k); if (!x || !tempsRec(k, x[4])) return;
    let o = {}; try { o = JSON.parse(localStorage.getItem(TEMPS_CLE) || '{}'); } catch (e) {} const j = tempsJour(); o[j] = (o[j] || []).concat(k);
    Object.keys(o).sort().slice(0, -7).forEach(d => delete o[d]); try { localStorage.setItem(TEMPS_CLE, JSON.stringify(o)); } catch (e) { return; }
    if (typeof gagneXP === 'function') try { gagneXP(TEMPS_REC.xp, x[2]); } catch (e) {}
    if (typeof donneRessources === 'function') try { donneRessources(TEMPS_REC.or, TEMPS_REC.pou, true); } catch (e) {}
    if (typeof GM !== 'undefined') GM.son('choisir');
    if (typeof annonceRang === 'function') annonceRang(`🎁 ${x[2]} : +${TEMPS_REC.xp} XP · 🪙 +${TEMPS_REC.or} · 🔹 +${TEMPS_REC.pou}`, true);
    setTimeout(() => { carnetOuvre(onglet); if (typeof envieBandeau === 'function') envieBandeau(); }, 60); };
  // 25/11 (l'utilisateur : « pas eu la validation et le cadeau ») : la Chasse au boss de la semaine : ✓ quand on a chassé cette semaine,
  // et les paliers atteints (40, 80, 130 dégâts) ou le boss tombé (jusqu'à la mort) attendent ici, « 🎁 Récupérer »
  const CH_PAL = [[40, 4, 30], [80, 8, 60], [130, 15, 100]], CH_TUE = [10, 200];
  const chasseLit = () => { const c = ENV_J('guilde-chasse', {}) || {}; return c.semaine === (typeof semaineCle === 'function' ? semaineCle() : '') ? c : null; };
  window.carnetChasse = () => { const c = chasseLit(); if (!c || !(c.aRec || []).length) return; let xp = 0, ecl = 0;
    c.aRec.forEach(i => { const g = i === 'tue' ? CH_TUE : [CH_PAL[i][1], CH_PAL[i][2]], m = (c.aRecM || {})[i] || 1; /* 29/11 (lot 3b) : × le palier de la Chasse */ ecl += Math.round(g[0] * m); xp += Math.round(g[1] * m); }); c.aRec = []; c.aRecM = {};
    try { localStorage.setItem('guilde-chasse', JSON.stringify(c)); } catch (e) { return; }
    if (typeof gagneXP === 'function') try { gagneXP(xp, 'Chasse au boss'); } catch (e) {} if (typeof donneLibres === 'function') try { donneLibres(ecl); } catch (e) {}
    if (typeof GM !== 'undefined') GM.son('choisir');
    if (typeof annonceRang === 'function') annonceRang(`🎁 Chasse au boss : +${xp} XP · 💠 +${ecl}`, true);
    setTimeout(() => { carnetOuvre(onglet); if (typeof envieBandeau === 'function') envieBandeau(); }, 60); };
  const chasseLigne = () => { const c = chasseLit(), fait = !!c && ((c.meilleur || 0) > 0 || (c.mortMax || 0) > 0), rec = c && (c.aRec || []).length;
    const d = !c ? 'Le même boss pour tous, jusqu’à dimanche' : `Meilleur : ${c.meilleur || 0} dégâts${c.mortMax ? ` · jusqu’à la mort : ${c.tue ? 'tombé ✅' : c.mortMax}` : ''}${(c.paliers || []).length ? ` · paliers ${c.paliers.length}/3${(c.aRec || []).length ? '' : ' · récompenses déjà reçues'}` : ''}`;
    if (rec) return `<button onclick="carnetChasse()"><span class="e">🎯</span><span class="t"><b>La Chasse au boss de la semaine</b><small>${d}</small></span><span class="rec" style="flex:none">🎁 Récupérer</span></button>`;
    return ligne(['chasse', '🎯', 'La Chasse au boss de la semaine', d, fait, "envieVa('epreuves.html#chasse')"]); };
  // 24/11 (choix de l'utilisateur) : un ❓ explique ce que rapportent les flashs et l'énigme
  window.carnetAide = () => { if (document.getElementById('carnet-aide')) return; const a = document.createElement('div'); a.id = 'carnet-aide';
    a.innerHTML = `<div class="boite"><button class="x" onclick="document.getElementById('carnet-aide').remove()" aria-label="Fermer">✕</button><h2>❓ Ce que rapportent les rendez-vous rapides</h2>
      <p>Les <b>3 flashs du jour</b> (Crypte, Expéditions, duel éclair) rapportent la même chose, <b>au 1er essai du jour</b> :</p>
      <table><tr><th>Résultat</th><th>XP</th><th>🪙 Or</th></tr><tr><td>Perdu</td><td>+10</td><td>0</td></tr><tr><td>★</td><td>+15</td><td>+5</td></tr><tr><td>★★</td><td>+20</td><td>+10</td></tr><tr><td>★★★</td><td>+25</td><td>+15</td></tr></table>
      <p>Les essais suivants sont « pour le plaisir » : ils ne rapportent rien de plus.</p>
      <p>🧩 <b>L’énigme du jour</b> résolue : <b>+${typeof XP_EVT !== 'undefined' && XP_EVT.enigme || 20} XP</b>, et ta série de jours avance (titres à 7, 30 et 100 jours).</p>
      <p>🗺 <b>Si tu as le temps</b> (crypte du jour, île du jour, voyage du jour, défi de la Défense) : la 1re partie du jour de chacun rapporte <b>+30 XP, 🪙 30 et 🔹 20 poussière</b>.</p>
      <p>La récompense <b>attend ici</b> : touche « 🎁 Récupérer » sur la ligne.</p>
      <details class="gains"><summary><b>Ce que rapporte chaque partie</b></summary><p>Chaque partie rapporte de l’expérience, même perdue : duel gagné 30 (perdu 10), salle vidée 5, élite 20, boss 60, escale 15, Titan 60, acte de l’Invasion 50, vague tenue 10, énigme 20, quête du jour 40, quête de la semaine 150.</p>${(() => { const d = typeof lireRang === 'function' ? lireRang() : null; return d && d.journal && d.journal.length ? `<p><b>Mes derniers gains</b></p>${d.journal.slice(0, 12).map(j => `<div>+${j.xp} · ${j.raison} <small>${new Date(j.q).toLocaleString('fr-FR', { day:'2-digit', month:'2-digit', hour:'2-digit', minute:'2-digit' })}</small></div>`).join('')}` : ''; })()}</details></div>`;
    a.onclick = ev => { if (ev.target === a) a.remove(); }; document.body.appendChild(a); };
  const ligne = ([k, e, n, d, fait, a]) => { if (tempsRec(k, fait)) return `<button onclick="carnetTemps('${k}')"><span class="e">${e}</span><span class="t"><b>${n}</b><small>${d} · +${TEMPS_REC.xp} XP · 🪙 ${TEMPS_REC.or} · 🔹 ${TEMPS_REC.pou}</small></span><span class="rec" style="flex:none">🎁 Récupérer</span></button>`;
    if (flashRec(k)) return `<button onclick="carnetFlash('${k}')"><span class="e">${e}</span><span class="t"><b>${n}</b><small>${d}</small></span><span class="rec" style="flex:none">🎁 Récupérer</span></button>`;
    const rec = k === 'butin' && !fait && butinDispo(); // 25/11 (l'utilisateur) : 3/3 = quête finie, plus de bouton (le butin se ramasse encore depuis le menu)
    return `<button class="${fait && !rec ? 'fait' : ''}" onclick="${rec ? 'carnetButin()' : a}"><span class="e">${e}</span><span class="t"><b>${n}</b><small>${d}</small></span>${rec ? '<span class="rec" style="flex:none">🎁 Récupérer</span>' : `<span class="c">${fait ? '✓' : '›'}</span>`}</button>`; };
  const compte = () => { const L = envieRendezVous().filter(x => x[0] !== 'quetes'), Q = typeof lireQuetes === 'function' ? lireQuetes() : { j:[], s:[] };
    const sem = typeof regleDeLaSemaine === 'function' ? regleDeLaSemaine() : null, sc = sem && ENV_J('guilde-sceaux', {})[sem.semaine];
    const jf = L.filter(x => x[4]).length + Q.j.filter(x => x.fait).length, jn = L.length + Q.j.length, ch = chasseLit(), sf = Q.s.filter(x => x.fait).length + (Q.z || []).filter(x => x.fait).length + (sc ? 1 : 0) + (ch && ((ch.meilleur || 0) > 0 || (ch.mortMax || 0) > 0) ? 1 : 0), sn = Q.s.length + (Q.z || []).length + 2;
    // 29/11 soir (retour de l'utilisateur : « les cadeaux ne marchent plus sur le bandeau de l'accueil ») : les flashs, l'énigme et « Si tu as le temps » à récupérer
    // n'étaient pas comptés (seulement les quêtes) : le bandeau ne montrait pas le 🎁 alors que le carnet avait un « Récupérer »
    const rd = L.filter(x => flashRec(x[0]) || tempsRec(x[0], x[4])).length;
    const cs = typeof coffreSemDispo === 'function' && coffreSemDispo(Q) ? 1 : 0, mr = typeof moisARecuperer === 'function' ? moisARecuperer() : 0; // 30/11 : coffre de la semaine, tableau du mois
    const qj = Q.j.filter(x => x.fait && x.recup === false).length + rd, qs = [...Q.s, ...(Q.z || [])].filter(x => x.fait && x.recup === false).length + (ch && (ch.aRec || []).length ? 1 : 0) + cs;
    return { jf, jn, sf, sn, rec:qj + qs + mr, recJ:qj, recS:qs, recM:mr, sem, sc }; };

  // ------------------------------------------------------------------ 30/11 : LE COFFRE DE LA SEMAINE (les 5 quêtes faites) et LE TABLEAU DU MOIS (calendrier + bingo)
  const st2 = document.createElement('style');
  st2.textContent = `
  #env-auj .ongl button { position:relative; font-size:12.5px; padding:8px 2px; } #env-auj .ongl button i { display:block; margin:1px 0 0; }
  #env-auj .ongl .pt { position:absolute; top:-5px; right:-3px; min-width:16px; height:16px; line-height:16px; border-radius:8px; background:#ff4d4d; color:#fff; font:bold 10.5px Georgia, serif; box-shadow:0 0 0 2px #1d1838; }
  #env-auj .coffre-s .rec, #env-auj .bingo-r .rec, #env-auj .boite > .rec { border:0; border-radius:10px; padding:7px 10px; font:bold 13px Georgia, serif; background:linear-gradient(#7dff8a, #2fbf47); color:#0b3a12; white-space:nowrap; cursor:pointer; flex:none; animation:halo 1s ease-in-out infinite alternate; }
  #env-auj .coffre-s { display:flex; align-items:center; gap:10px; background:linear-gradient(135deg, #3a2a10, #1d1838); border:2px solid #8a6a2a; border-radius:14px; padding:10px; margin:2px 0 10px; }
  #env-auj .coffre-s.dispo { border-color:#f3c96b; box-shadow:0 0 16px #f3c96b77; } #env-auj .coffre-s.pris { opacity:.7; border-color:#2fbf47; }
  #env-auj .coffre-s .ic { font-size:34px; } #env-auj .coffre-s.dispo .ic { animation:cadeauR 1.2s ease-in-out infinite; } #env-auj .coffre-s .t { flex:1; min-width:0; }
  #env-auj .coffre-s small { display:block; color:#d9cfa8; font-size:12px; } #env-auj .coffre-s .barre { height:6px; background:#0d0b1f; border-radius:3px; margin-top:5px; overflow:hidden; } #env-auj .coffre-s .barre i { display:block; height:100%; background:linear-gradient(90deg, #c78a2c, #f3c96b); }
  #env-auj .choix-c { position:sticky; bottom:0; background:#1d1838; border:2px solid #f3c96b; border-radius:14px; padding:10px; margin-top:8px; }
  #env-auj .choix-c p { margin:0 0 8px; } #env-auj .choix-c .opt { display:block; width:100%; text-align:left; background:#2a2350; border:1px solid #6b5fb0; color:#f1ecff; border-radius:12px; padding:8px 10px; margin:6px 0; font:13.5px Georgia, serif; cursor:pointer; }
  #env-auj .choix-c .opt.on { border-color:#f3c96b; background:#3a2f12; } #env-auj .choix-c .cases { display:flex; flex-wrap:wrap; gap:6px; margin-top:6px; }
  #env-auj .choix-c .cases button { flex:1 1 30%; border:1px solid #6b5fb0; background:#1d1838; color:#f1ecff; border-radius:10px; padding:5px 3px; font:12px Georgia, serif; cursor:pointer; }
  #env-auj .choix-c .cases button.on { border-color:#f3c96b; background:#3a2f12; } #env-auj .choix-c .cases img { width:34px; height:34px; object-fit:contain; display:block; margin:0 auto 2px; }
  #env-auj .choix-c .bt { display:flex; gap:8px; justify-content:center; margin-top:8px; } #env-auj .choix-c .bt button { border:0; border-radius:10px; padding:8px 14px; font:bold 14px Georgia, serif; cursor:pointer; }
  #env-auj .cal { display:grid; grid-template-columns:repeat(7, 1fr); gap:5px; margin:4px 0 10px; }
  #env-auj .cal .cj { position:relative; aspect-ratio:1/1.08; border-radius:10px; background:#1d1838; border:1px solid #4b4580; display:flex; flex-direction:column; align-items:center; justify-content:center; font:11px Georgia, serif; color:#c9c1ea; padding:0; cursor:pointer; }
  #env-auj .cal .cj .e { font-size:19px; line-height:1.1; } #env-auj .cal .cj .n { position:absolute; top:1px; left:4px; font-size:9.5px; opacity:.8; }
  #env-auj .cal .cj.gros { background:linear-gradient(160deg, #4a3612, #1d1838); border-color:#c9a03a; } #env-auj .cal .cj.gros .e { font-size:23px; }
  #env-auj .cal .cj.rec { border:2px solid #7dff8a; box-shadow:0 0 10px #7dff8a88; animation:cadeauR 1.2s ease-in-out infinite; }
  #env-auj .cal .cj.pris { background:#133024; border-color:#2fbf47; } #env-auj .cal .cj.pris::after { content:'✓'; position:absolute; right:3px; bottom:1px; color:#7dff8a; font-weight:bold; font-size:13px; }
  #env-auj .cal .cj.loin { opacity:.55; }
  #env-auj .bingo { display:grid; grid-template-columns:repeat(4, 1fr); gap:5px; margin:4px 0 8px; }
  #env-auj .bingo .bc { position:relative; aspect-ratio:1/1.05; border-radius:10px; background:#1d1838; border:1px solid #4b4580; color:#f1ecff; font:10.5px/1.15 Georgia, serif; padding:4px 3px; display:flex; flex-direction:column; align-items:center; justify-content:space-between; text-align:center; cursor:pointer; overflow:hidden; }
  #env-auj .bingo .bc .e { font-size:18px; } #env-auj .bingo .bc .tx { flex:1; display:flex; align-items:center; overflow:hidden; } #env-auj .bingo .bc .pg { font-size:10px; color:#f3c96b; }
  #env-auj .bingo .bc.fait { background:linear-gradient(160deg, #1f5a35, #133024); border-color:#7dff8a; } #env-auj .bingo .bc.fait .pg { color:#7dff8a; }
  #env-auj .bingo .bc.ligne { box-shadow:0 0 0 2px #f3c96b inset; }
  #env-auj .bingo-r { display:flex; align-items:center; gap:10px; background:#1d1838; border:1px solid #4b4580; border-radius:12px; padding:8px 10px; margin:6px 0; font:13px Georgia, serif; }
  #env-auj .bingo-r .t { flex:1; } #env-auj .bingo-r small { display:block; color:#b9b1e0; font-size:12px; }
  #env-auj .bingo-r img.cad { width:46px; height:46px; object-fit:contain; flex:none; }
  #env-auj .bingo-d { position:sticky; bottom:0; background:#1d1838; border:2px solid #f3c96b; border-radius:14px; padding:10px; margin-top:8px; text-align:center; }
  #env-auj .bingo-d button { border:0; border-radius:10px; padding:7px 14px; font:bold 14px Georgia, serif; cursor:pointer; margin:0 3px; }`;
  document.head.appendChild(st2);
  const MODE_E = { crypte:'🪦', descente:'🗺️', odyssee:'🏝', expedition:'⛵', defense:'🏰', defense4:'🧪', rempart:'🛡', fosse:'🕳️', chroniques:'📜', duel:'⚔️', epreuves:'🗼', invasion:'🔥', forgeron:'⚒', enigme:'🧩', flash:'⚡', amis:'💌', palier:'🏔', guilde:'🎁' };
  const btnOk = 'background:#f3c96b;color:#1c1030', btnNon = 'background:#3a335f;color:#fff';
  // le coffre de la semaine (onglet Cette semaine, sous les quêtes)
  const coffreHTML = () => { if (typeof coffreSemDispo !== 'function') return ''; const Q = lireQuetes(), n = Q.s.length, f = Q.s.filter(q => q.fait).length, pris = Q.coffreS === Q.semaine, dispo = coffreSemDispo(Q);
    return `<div class="coffre-s${dispo ? ' dispo' : ''}${pris ? ' pris' : ''}"><span class="ic">🎁</span><span class="t"><b>Le coffre de la semaine</b>
      <small>${pris ? 'Ouvert cette semaine ✓ · un nouveau coffre lundi' : `Finis les ${n} quêtes de la semaine : <b>${f}/${n}</b>`}</small>
      <small>+${COFFRE_SEMAINE.xp} XP · 💠 ${COFFRE_SEMAINE.eclats}, puis au choix : 🛡 une pièce de panoplie, ou 🏅 ${COFFRE_SEMAINE.marques} marques · 🪙 ${COFFRE_SEMAINE.or} · 🔹 ${COFFRE_SEMAINE.pou}</small>
      ${pris ? '' : `<span class="barre"><i style="width:${Math.round(f / Math.max(1, n) * 100)}%"></i></span>`}</span>${dispo ? '<button class="rec" onclick="carnetCoffre()">🎁 Ouvrir</button>' : pris ? '<span class="ok">✓</span>' : ''}</div>`; };
  let choixC = null; // { o:'A'|'B', slot }
  window.carnetCoffre = (o, slot) => { const p = document.getElementById('env-auj'), b = p && p.querySelector('.boite'); if (!b) return; choixC = o ? { o, slot:slot || null } : choixC || null;
    const P = coffrePanoplie(), manque = P ? EQ_CASES.filter(c => !panPossede(P.k, c.k)) : [], A = P && manque.length;
    if (!A && (!choixC || choixC.o === 'A')) choixC = { o:'B' };
    const pret = choixC && (choixC.o === 'B' || choixC.slot);
    const d = document.createElement('div'); d.className = 'choix-c';
    d.innerHTML = `<p>🎁 <b>Le coffre de la semaine</b> : +${COFFRE_SEMAINE.xp} XP et 💠 ${COFFRE_SEMAINE.eclats} éclats, et <b>choisis ton trésor</b> :</p>
      ${A ? `<div class="opt ${choixC && choixC.o === 'A' ? 'on' : ''}" onclick="carnetCoffre('A')">🛡 <b>Une pièce de ${P.nom}</b> (palier ${P.p}), la case que tu veux parmi celles qui te manquent (${manque.length}/6)
        ${choixC && choixC.o === 'A' ? `<span class="cases">${manque.map(c => `<button class="${choixC.slot === c.k ? 'on' : ''}" onclick="event.stopPropagation();carnetCoffre('A','${c.k}')"><img src="${panImg(P.k, c.k)}" alt="" onerror="this.outerHTML='<span style=&quot;font-size:26px&quot;>${c.e}</span>'">${P.noms[c.k]}</button>`).join('')}</span>` : ''}</div>`
        : `<p style="font-size:.85em;color:#b9b1e0">🛡 ${P ? `Tu as déjà toute la panoplie ${P.nom} : ` : ''}le trésor est donc le sac de marques.</p>`}
      <div class="opt ${choixC && choixC.o === 'B' ? 'on' : ''}" onclick="carnetCoffre('B')">🏅 <b>${COFFRE_SEMAINE.marques} marques</b> du palier ${P ? P.p : 1} ${typeof marqueIco === 'function' ? marqueIco(P ? P.p : 1) : ''} · 🪙 <b>${COFFRE_SEMAINE.or}</b> · 🔹 <b>${COFFRE_SEMAINE.pou}</b></div>
      ${pret ? `<p style="margin:6px 0 0;font-size:.9em">Tu prends : <b>${choixC.o === 'A' ? P.noms[choixC.slot] + ' (' + P.nom + ')' : `${COFFRE_SEMAINE.marques} marques, 🪙 ${COFFRE_SEMAINE.or} et 🔹 ${COFFRE_SEMAINE.pou}`}</b>. On ne peut pas changer après.</p>` : `<p style="margin:6px 0 0;font-size:.85em;color:#b9b1e0">${choixC && choixC.o === 'A' ? 'Touche la pièce que tu veux.' : 'Touche un trésor.'}</p>`}
      <div class="bt"><button style="${btnNon}" onclick="this.closest('.choix-c').remove()">Plus tard</button>${pret ? `<button style="${btnOk}" onclick="carnetCoffreOk()">🎁 Ouvrir le coffre</button>` : ''}</div>`;
    b.querySelectorAll('.choix-c, .chg-conf, .bingo-d').forEach(x => x.remove()); b.appendChild(d); d.scrollIntoView({ block:'nearest' }); };
  window.carnetCoffreOk = () => { if (!choixC) return; const g = ouvreCoffreSemaine(choixC.o, choixC.slot); choixC = null; if (typeof GM !== 'undefined') try { GM.son(g ? 'gagne' : 'erreur'); } catch (e) {}
    if (g && typeof annonceRang === 'function') annonceRang(g.piece ? `🎁 Coffre de la semaine : ${g.piece.nom} +${g.piece.niv} · +${g.xp} XP · 💠 +${g.eclats}` : `🎁 Coffre de la semaine : 🏅 +${g.marques} marques · 🪙 +${g.or} · 🔹 +${g.pou} · 💠 +${g.eclats}`, true);
    carnetOuvre('semaine'); envieBandeau(); };

  // le tableau du mois
  const moisHTML = () => { if (typeof lireMois !== 'function') return '';
    const M = lireMois(), joues = M.jours.length, rec = calARecuperer(M), nbJ = new Date(new Date().getFullYear(), new Date().getMonth() + 1, 0).getDate(), resteJ = nbJ - new Date().getDate() + 1;
    const cases = Array.from({ length:CAL_NB }, (_, i) => { const n = i + 1, R = calRecompense(n), pris = M.cal.includes(n), r = rec.includes(n);
      return `<button class="cj${R.gros ? ' gros' : ''}${pris ? ' pris' : r ? ' rec' : ''}${n > joues + resteJ ? ' loin' : ''}" onclick="carnetCal(${n})"><span class="n">${n}</span><span class="e">${R.e}</span></button>`; }).join('');
    const L = bingoLignesFaites(M), lrec = L.filter(i => !M.b.l.includes(i)), plein = bingoGrillePleine(M), T = bingoTitreDe(M.m), surL = new Set(L.flatMap(i => BINGO_LIGNES[i]));
    const cells = M.b.g.map((id, i) => { const d = bingoDef(id), p = Math.min(d[4], M.b.p[id] || 0), ok = p >= d[4];
      return `<button class="bc${ok ? ' fait' : ''}${surL.has(i) ? ' ligne' : ''}" onclick="carnetBingo(${i})"><span class="e">${ok ? '✅' : MODE_E[d[1]] || '🎲'}</span><span class="tx">${d[2]}</span><span class="pg">${ok ? 'réussi' : `${p} / ${d[4]}`}</span></button>`; }).join('');
    const cad = T.cadre ? `<img class="cad" src="cadres/profil-${T.cadre}.webp?v=1" alt="">` : `<span style="flex:none;width:46px;height:46px;border-radius:50%;box-shadow:0 0 0 4px ${T.c}, 0 0 14px ${T.c};display:grid;place-items:center;font-size:22px">${T.e}</span>`;
    return `<h3 class="grp">🗓️ Le calendrier de la Guilde <small>${moisNom(M.m)} · une case par jour joué</small></h3>
      <p style="margin:0 2px 6px;font-size:.82em;color:#b9b1e0">Tu as joué <b style="color:#ffd27a">${joues} jour${joues > 1 ? 's' : ''}</b> ce mois-ci (pas besoin de jours à la suite). Chaque jour joué ouvre une case ; gros lots aux cases 7, 14, 21 et 28.</p>
      ${rec.length > 1 ? `<button class="rec" style="display:block;margin:0 auto 6px" onclick="carnetCalTout()">🎁 Tout récupérer (${rec.length})</button>` : ''}
      <div class="cal">${cases}</div>
      <h3 class="grp">🎲 Le bingo du mois <small>la même grille pour toute la Guilde</small></h3>
      <p style="margin:0 2px 6px;font-size:.82em;color:#b9b1e0">Un défi dans presque chaque mode. Une <b>ligne</b>, une <b>colonne</b> ou une <b>diagonale</b> = un coffre (🪙 ${BINGO_LIGNE.or} · 🔹 ${BINGO_LIGNE.pou} · 💠 ${BINGO_LIGNE.eclats} · +${BINGO_LIGNE.xp} XP). Touche une case pour y aller.</p>
      <div class="bingo">${cells}</div>
      <div class="bingo-r"><span style="font-size:26px">🎁</span><span class="t"><b>Les coffres des lignes</b><small>${L.length} ligne${L.length > 1 ? 's' : ''} sur 10 · ${M.b.l.length} coffre${M.b.l.length > 1 ? 's' : ''} ouvert${M.b.l.length > 1 ? 's' : ''}</small></span>${lrec.length ? `<button class="rec" onclick="carnetBingoLignes()">🎁 Récupérer (${lrec.length})</button>` : ''}</div>
      <div class="bingo-r">${cad}<span class="t"><b>La grille entière : « ${T.nom} »</b><small>Le titre du mois et son cadre (on ne le revoit jamais), 💠 ${BINGO_GRILLE.eclats} · 🪙 ${BINGO_GRILLE.or} · 🔹 ${BINGO_GRILLE.pou}. ${M.b.fini ? '<b style="color:#7ff0a8">Gagné ✓</b>' : `${M.b.g.filter((_, i) => bingoFait(M, i)).length}/16 cases.`}</small></span>${plein && !M.b.fini ? '<button class="rec" onclick="carnetBingoGrille()">🎁 Récupérer</button>' : ''}</div>
      <p style="margin:8px 2px;font-size:.78em;color:#a9a3cc">Tout change le 1er du mois. Ce que tu n’as pas récupéré t’est donné tout seul : rien n’est perdu (sauf le titre d’un bingo pas fini).</p>`; };
  window.carnetCal = n => { const M = lireMois(), R = calRecompense(n), p = document.getElementById('env-auj'), b = p && p.querySelector('.boite');
    if (calARecuperer(M).includes(n)) { const g = calPrendre(n); if (typeof GM !== 'undefined') try { GM.son('pieces'); } catch (e) {} if (g && typeof annonceRang === 'function') annonceRang(`🎁 Case ${n} : ${g.d}`, true); carnetOuvre('mois'); envieBandeau(); return; }
    if (typeof annonceRang === 'function') annonceRang(`Case ${n} : ${R.n} · ${R.d} ${M.cal.includes(n) ? '✔ Récupérée.' : `Il faut ${n} jour${n > 1 ? 's' : ''} joué${n > 1 ? 's' : ''} ce mois-ci.`}`); };
  window.carnetCalTout = () => { calARecuperer().forEach(n => calPrendre(n)); if (typeof GM !== 'undefined') try { GM.son('gagne'); } catch (e) {} carnetOuvre('mois'); envieBandeau(); };
  window.carnetBingo = i => { const M = lireMois(), d = bingoDef(M.b.g[i]), p = Math.min(d[4], M.b.p[d[0]] || 0), b = document.querySelector('#env-auj .boite'); if (!b) return;
    const x = document.createElement('div'); x.className = 'bingo-d'; const ok = p >= d[4];
    x.innerHTML = `<p style="margin:0 0 6px"><span style="font-size:22px">${MODE_E[d[1]] || '🎲'}</span> <b>${d[2]}</b><br><small style="color:#b9b1e0">${ok ? '✅ Réussi !' : `Où tu en es : ${p} / ${d[4]}`}</small></p>
      <button style="${btnNon}" onclick="this.parentNode.remove()">Fermer</button>${ok ? '' : `<button style="${btnOk}" onclick="envieVa('${BINGO_VA[d[1]] || 'menu.html'}')">Y aller ›</button>`}`;
    b.querySelectorAll('.choix-c, .chg-conf, .bingo-d').forEach(y => y.remove()); b.appendChild(x); x.scrollIntoView({ block:'nearest' }); };
  window.carnetBingoLignes = () => { const n = bingoPrendreLignes(); if (n) { if (typeof GM !== 'undefined') try { GM.son('gagne'); } catch (e) {}
    if (typeof annonceRang === 'function') annonceRang(`🎁 ${n} coffre${n > 1 ? 's' : ''} du bingo : 🪙 +${BINGO_LIGNE.or * n} · 🔹 +${BINGO_LIGNE.pou * n} · 💠 +${BINGO_LIGNE.eclats * n} · +${BINGO_LIGNE.xp * n} XP`, true); } carnetOuvre('mois'); envieBandeau(); };
  window.carnetBingoGrille = () => { const t = bingoPrendreGrille(); if (t) { if (typeof GM !== 'undefined') try { GM.son('gagne'); } catch (e) {}
    if (typeof annonceRang === 'function') annonceRang(`👑 Bingo complet ! Titre « ${t.nom} » et son cadre : choisis-les dans l’atelier du profil`, true); } carnetOuvre('mois'); envieBandeau(); };

  let onglet = 'jour';
  window.carnetOuvre = function (o) {
    const memeOnglet = !o || o === onglet; // 25/11 (l'utilisateur : « quand je clique sur récupérer ça remonte en haut ») : même onglet = on garde la place
    if (o) onglet = o; let p = document.getElementById('env-auj'); const garde = p && o; // changer d'onglet : on remplace le contenu sans refaire la fenêtre (ni animation, ni saut)
    const haut = garde ? p.querySelector('.boite').scrollTop : 0; if (p && !garde) p.remove();
    const C = compte(), L = envieRendezVous().filter(x => x[0] !== 'quetes'), RAP = ['enigme', 'flashcrypte', 'flashvoyage', 'eclair', 'butin'];
    if (!garde) { p = document.createElement('div'); p.id = 'env-auj'; }
    const corps = onglet === 'jour'
      ? `<h3 class="grp">⚡ Rapide <small>quelques minutes</small><button class="aide-rec" onclick="carnetAide()" aria-label="Ce que ça rapporte">❓</button></h3><div class="liste">${L.filter(x => RAP.includes(x[0])).map(ligne).join('')}</div>
         <h3 class="grp">📜 Les quêtes du jour <small>elles changent à minuit</small></h3>${quetesHTML(true)}
         <h3 class="grp">🗺 Si tu as le temps <small>une vraie partie</small></h3><div class="liste">${L.filter(x => !RAP.includes(x[0])).map(ligne).join('')}</div>`
      : onglet === 'mois' ? moisHTML()
      : `${(lireQuetes().z || []).length ? `<h3 class="grp">❄ Les quêtes de la saison <small>L’Hiver des runes · elles changent le lundi</small></h3>${quetesHTML('z')}` : ''}<h3 class="grp">📜 Les quêtes de la semaine <small>elles changent le lundi</small></h3>${quetesHTML(false)}${coffreHTML()}
         <h3 class="grp">🗓️ Les rendez-vous de la semaine <small>jusqu’à dimanche soir</small></h3><div class="liste">
         ${ligne(['semaine', '🔏', 'Le Duel de la semaine', C.sc ? 'Sceau gagné cette semaine' : C.sem ? `« ${C.sem.n} » : gagne pour le Sceau` : 'Une règle nouvelle chaque semaine', !!C.sc, "envieVa('duel.html?semaine=1')"])}
         ${chasseLigne()}</div>`;
    const html = `<div class="boite"><button class="x" onclick="document.getElementById('env-auj').remove()" aria-label="Fermer">✕</button>
      <h2><img src="ui/barre/ui-carnet.webp?v=1" alt="" style="width:34px;height:34px;object-fit:contain;vertical-align:middle" onerror="this.outerHTML='📜'"> Le carnet de la Guilde</h2>
      <div class="ongl"><button class="${onglet === 'jour' ? 'on' : ''}" onclick="carnetOuvre('jour')">☀ Aujourd’hui<i>${C.jf}/${C.jn}</i>${C.recJ ? `<span class="pt">${C.recJ}</span>` : ''}</button><button class="${onglet === 'semaine' ? 'on' : ''}" onclick="carnetOuvre('semaine')">📜 Cette semaine<i>${C.sf}/${C.sn}</i>${C.recS ? `<span class="pt">${C.recS}</span>` : ''}</button><button class="${onglet === 'mois' ? 'on' : ''}" onclick="carnetOuvre('mois')">🗓️ Ce mois-ci<i>${typeof lireMois === 'function' ? lireMois().jours.length + ' j joué' + (lireMois().jours.length > 1 ? 's' : '') : ''}</i>${C.recM ? `<span class="pt">${C.recM}</span>` : ''}</button></div>
      ${corps}</div>`;
    if (garde) { const b = p.querySelector('.boite'), t = document.createElement('div'); t.innerHTML = html; b.innerHTML = t.firstElementChild.innerHTML; b.scrollTop = memeOnglet ? haut : 0; return; }
    p.innerHTML = html; p.onclick = ev => { if (ev.target === p) p.remove(); };
    document.body.appendChild(p);
  };
  window.envieAujourdhui = function (rouvre) { const p = document.getElementById('env-auj'); if (p && !rouvre) { p.remove(); return; } carnetOuvre(); };

  // le bandeau du menu : un seul, pour le jour et la semaine
  const _band = envieBandeau;
  window.envieBandeau = envieBandeau = function () {
    _band(); const b = document.getElementById('env-bandeau'); if (!b) return; const C = compte();
    b.innerHTML = `<span class="sol" style="font-size:28px"><img src="ui/barre/ui-carnet.webp?v=1" alt="" draggable="false" style="width:40px;height:40px;object-fit:contain;display:block" onerror="this.outerHTML='📜'"></span><span class="t"><b>Le carnet de la Guilde</b><small>Aujourd’hui <b style="color:#ffd27a">${C.jf}/${C.jn}</b> · Semaine <b style="color:#ffd27a">${C.sf}/${C.sn}</b>${C.rec ? ` · <b style="color:#7dff8a">🎁 ${C.rec} à récupérer</b>` : ''}</small></span><span class="n"${C.rec ? ' style="background:linear-gradient(#7dff8a,#2fbf47);color:#0b3a12"' : ''}>${C.rec ? '🎁 ' + C.rec : C.jf + '/' + C.jn}</span>`;
  };
})();
