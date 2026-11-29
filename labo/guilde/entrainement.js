// =============================================================================================== LES ENTRAÎNEMENTS DE MOUSTACHE (18/11, demande de l'utilisateur)
// « Le tuto du Duel est bien mieux que les autres, qui ne sont que des messages : dans chaque mode, une courte instance de pratique, guidée. »
// Ce fichier = le moteur commun : le PROJECTEUR (copié du tutoriel du Duel : l'écran s'assombrit, seul l'élément utile reste touchable, une main montre où toucher)
// et un déroulé d'étapes. Chaque mode a son scénario (ex. expedition-entrainement.js) et l'appelle par Entrainement.lance(cle, etapes, options).
// Une étape : { c:'texte de Moustache', g:'réponse du héros' (facultatif), cible:'sélecteur' | () => élément | [éléments], ok:() => vrai quand c'est fait,
//   montre:() => vrai quand l'étape peut s'afficher (sinon le projecteur s'efface : animation, fenêtre…), libre:true (tout reste touchable),
//   avant:() => … (29/11 : préparé une seule fois en arrivant sur l'étape) }.
// 29/11 (bug signalé : bloqué deux tours, sans bulle, dans la Défense) : L'ENTRAÎNEMENT NE SE CASSE PLUS.
//   · la bulle de Moustache ne disparaît plus jamais : pendant une animation ou une fenêtre, elle reste avec un texte d'attente ;
//   · avec l'option bloque:true, rien d'autre que l'élément montré ne répond (et la fenêtre ouverte, pour pouvoir la fermer) ;
//     un toucher ailleurs = petite bulle « Suis Moustache : touche ce qui brille » ;
//   · recule:() => vrai (ou un nombre) = l'étape revient en arrière (ex. fenêtre fermée sans valider) ;
//   · possible:() => faux = l'étape ne peut plus réussir : « Reprendre ce tour » tout de suite ;
//   · gestes:['glisse'…] = les gestes permis à cette étape (Entrainement.permet(geste) pour le mode) ;
//   · point:true + options photo()/remet(d) : au début de chaque tour on prend une photo ; si une étape reste impossible,
//     Moustache le dit et propose « 🔄 Reprendre ce tour ».
//   Options de lance : { heros, fin, passer, bloque, fenetre:'sélecteur des fenêtres', photo, remet }.
// Une étape sans « ok » a un bouton « Suivant ». La liste de tous les entraînements est dans ⚙️ Paramètres (musique.js, ENTRAINEMENTS).
const Entrainement = (() => {
  let E = null, minuteur = null;
  const fait = () => { try { return JSON.parse(localStorage.getItem('guilde-entrainements') || '{}'); } catch (e) { return {}; } };
  function el() {
    let p = document.getElementById('projoE'); if (p) return p;
    p = document.createElement('div'); p.id = 'projoE';
    p.innerHTML = '<div class="pv h"></div><div class="pv b"></div><div class="pv g"></div><div class="pv d"></div><div class="anneauP"></div><div class="main1">👆</div><div class="bulleT"></div>';
    document.body.appendChild(p);
    const st = document.createElement('style'); st.textContent = `
      #projoE { position:fixed; inset:0; z-index:4800; pointer-events:none; font-family:Georgia, serif; }
      #projoE.cache { display:none; }
      #projoE .pv { position:fixed; background:#05030cb8; pointer-events:auto; transition:all .25s; }
      #projoE.libre .pv, #projoE.libre .anneauP, #projoE.libre .main1 { display:none; }
      #projoE.seul .anneauP, #projoE.seul .main1 { display:none; }
      #projoE .anneauP { position:fixed; border-radius:14px; box-shadow:0 0 0 3px #f3c96b, 0 0 22px 6px #f3c96baa; animation:pulsePE 1.2s ease-in-out infinite; transition:all .25s; pointer-events:none; }
      @keyframes pulsePE { 50% { box-shadow:0 0 0 5px #fff6d6, 0 0 30px 10px #f3c96bcc; } }
      #projoE .main1 { position:fixed; z-index:3; pointer-events:none; font-size:34px; filter:drop-shadow(0 3px 4px #000); animation:tapeE 1s ease-in-out infinite; transition:left .25s, top .25s; }
      @keyframes tapeE { 50% { transform:translate(-4px, -8px) scale(.92); } }
      #projoE .bulleT { position:fixed; left:50%; transform:translateX(-50%); width:min(94vw, 460px); pointer-events:auto; display:flex; flex-direction:column; gap:6px; }
      #projoE .ligneT { display:flex; gap:8px; align-items:flex-start; background:#fbf6e9; color:#2a2140; border-radius:16px; padding:9px 11px; box-shadow:0 6px 18px #000a; font-size:.95em; line-height:1.35; animation:entreTE .3s ease-out; }
      #projoE .ligneT.heros { flex-direction:row-reverse; background:#e7efff; margin-left:12%; }
      #projoE .ligneT .qui { display:block; font-size:.82em; color:#6b5fb0; font-weight:bold; }
      #projoE .av { width:40px; height:40px; flex:none; border-radius:50%; background:#2a2140; box-shadow:0 0 0 2px #f3c96b; object-fit:cover; }
      #projoE .boutonsT { display:flex; justify-content:space-between; align-items:center; gap:8px; }
      #projoE .boutonsT button { font:inherit; border:0; border-radius:20px; padding:8px 18px; font-weight:bold; background:linear-gradient(#f6d77e, #c8902f); color:#2a1a08; box-shadow:0 3px 8px #000a; animation:pulseTE 1.2s ease-in-out infinite; }
      @keyframes pulseTE { 50% { transform:scale(1.06); } }
      #projoE .boutonsT a { color:#e9e3ff; font-size:.82em; text-shadow:0 1px 3px #000; }
      #projoE.libre .bulleT { pointer-events:none; } #projoE.libre .boutonsT a, #projoE.libre .boutonsT button { pointer-events:auto; }
      #projoE .bulleT.deja .ligneT { animation:none; }
      #projoE.attente .anneauP, #projoE.attente .main1 { display:none; }
      #projoE .ligneT.att { background:#fff3c4; font-size:.88em; }
      #projoE .boutonsT button.rep { animation:none; background:linear-gradient(#bfe3ff, #5f9fd6); color:#0b2236; }
      #projoE .toastE { position:fixed; left:50%; transform:translateX(-50%); bottom:38%; z-index:5; background:#2a2140; color:#fff; border:2px solid #f3c96b; border-radius:14px; padding:8px 14px; font-size:.92em; box-shadow:0 6px 18px #000a; pointer-events:none; animation:entreTE .25s ease-out; }
      @keyframes entreTE { from { opacity:0; transform:translateY(8px); } }`;
    document.head.appendChild(st);
    p.querySelectorAll('.pv').forEach(v => v.addEventListener('pointerdown', ev => { ev.preventDefault(); ev.stopPropagation(); dit('Suis Moustache : touche ce qui brille ✨'); }));
    return p;
  }
  function projette(cible, html, o) {
    const p = el(); p.classList.remove('cache'); p.classList.toggle('libre', !!o.libre); p.classList.toggle('seul', !cible); p.classList.toggle('attente', !!o.attente);
    const W = innerWidth, H = innerHeight, m = 6, liste = Array.isArray(cible) ? cible : cible ? [cible] : [];
    const rs = liste.map(x => x.getBoundingClientRect());
    const r = rs.length ? { left:Math.min(...rs.map(x => x.left)), top:Math.min(...rs.map(x => x.top)), right:Math.max(...rs.map(x => x.right)), bottom:Math.max(...rs.map(x => x.bottom)) } : null;
    const [h, b, g, d] = p.querySelectorAll('.pv');
    if (r) { const L = Math.max(0, r.left - m), T = Math.max(0, r.top - m), R = Math.min(W, r.right + m), B = Math.min(H, r.bottom + m);
      Object.assign(h.style, { left:'0', top:'0', width:W + 'px', height:T + 'px' }); Object.assign(b.style, { left:'0', top:B + 'px', width:W + 'px', height:Math.max(0, H - B) + 'px' });
      Object.assign(g.style, { left:'0', top:T + 'px', width:L + 'px', height:(B - T) + 'px' }); Object.assign(d.style, { left:R + 'px', top:T + 'px', width:Math.max(0, W - R) + 'px', height:(B - T) + 'px' });
      Object.assign(p.querySelector('.anneauP').style, { left:L + 'px', top:T + 'px', width:(R - L) + 'px', height:(B - T) + 'px' });
      const main1 = p.querySelector('.main1'), dessous = B + 44 < H - 4; main1.textContent = dessous ? '👆' : '👇';
      Object.assign(main1.style, { left:Math.max(4, Math.min(W - 44, (L + R) / 2 - 17)) + 'px', top:(dessous ? B + 2 : Math.max(4, T - 44)) + 'px' });
      const bu = p.querySelector('.bulleT'), enHaut = (T + B) / 2 > H * .5; bu.style.top = enHaut ? '10px' : ''; bu.style.bottom = enHaut ? '' : '10px'; }
    else { Object.assign(h.style, { left:'0', top:'0', width:W + 'px', height:H + 'px' }); [b, g, d].forEach(x => Object.assign(x.style, { width:'0', height:'0' }));
      const bu = p.querySelector('.bulleT'); bu.style.top = o.libre ? '8px' : '24%'; bu.style.bottom = ''; }
    if (o.libre) { const bu = p.querySelector('.bulleT'); bu.style.top = '8px'; bu.style.bottom = ''; }
    const bu = p.querySelector('.bulleT'); if (bu.dataset.h !== html) { bu.innerHTML = html; bu.dataset.h = html; bu.classList.remove('deja'); } else bu.classList.add('deja');
  }
  let toastT = null;
  function dit(t) { const p = el(); let x = p.querySelector('.toastE'); if (!x) { x = document.createElement('div'); x.className = 'toastE'; p.appendChild(x); }
    x.textContent = t; x.style.display = ''; clearTimeout(toastT); toastT = setTimeout(() => { x.style.display = 'none'; }, 1600); }
  const cache = () => { const p = document.getElementById('projoE'); if (p) p.classList.add('cache'); };
  // 18/11 (l'utilisateur : « plus immersif ») : la réplique du héros n'apparaît qu'après une petite flèche « › », le temps de lire Moustache
  // la bulle d'attente : l'étape ne peut pas encore s'afficher (animation, fenêtre…), Moustache reste là quand même
  function bulleAtt(e, fenOuv, depuis) {
    const txt = typeof e.c === 'function' ? e.c() : e.c, coince = depuis > 8000 && E.photo;
    const att = fenOuv ? 'Termine ce qui est ouvert (ou ferme la fenêtre), puis on continue.' : depuis > 8000 ? 'Hum… ça ne bouge plus. On reprend ce tour depuis le début ?' : 'Un instant…';
    return `<div class="ligneT"><img class="av" src="ui/moustache.webp?v=1" alt="Moustache"><div><span class="qui">Moustache</span>${txt}</div></div>`
      + (depuis > 1200 ? `<div class="ligneT att"><div>⏳ ${att}</div></div>` : '')
      + `<div class="boutonsT"><a href="#" onclick="Entrainement.passer();return false">Passer l’entraînement</a>${coince ? '<button class="rep" onclick="Entrainement.reprendre()">🔄 Reprendre ce tour</button>' : '<span></span>'}</div>`;
  }
  function bulle(e) {
    const txt = typeof e.c === 'function' ? e.c() : e.c, h = E.heros, attendRep = e.g && h && E.rep !== E.i;
    return `<div class="ligneT"><img class="av" src="ui/moustache.webp?v=1" alt="Moustache"><div><span class="qui">Moustache</span>${txt}</div></div>`
      + (e.g && h && !attendRep ? `<div class="ligneT heros"><img class="av" src="${h.img}" alt=""><div><span class="qui">${h.nom}</span>${e.g}</div></div>` : '')
      + `<div class="boutonsT"><a href="#" onclick="Entrainement.passer();return false">Passer l’entraînement</a>${attendRep ? '<button onclick="Entrainement.replique()">›</button>' : e.ok ? '<span></span>' : '<button onclick="Entrainement.suivant()">Suivant ›</button>'}</div>`;
  }
  function maj() {
    if (!E) { cache(); return; }
    // 29/11 : « avant » (facultatif) = ce que l'étape prépare une seule fois en arrivant (dés imposés, monstres placés…) ;
    // « point » = le début d'un tour : on garde une photo de la partie pour « Reprendre ce tour »
    const prepare = x => { if (!x) return; if (x.point && E.o.photo && !x._ph) { x._ph = true; try { E.photo = { i:E.i, d:E.o.photo() }; } catch (er) { console.error(er); } }
      if (x.avant && !x._av) { x._av = true; try { x.avant(); } catch (er) { console.error(er); } } };
    for (let garde = 0; garde < 60; garde++) {
      while (E.i < E.etapes.length) { prepare(E.etapes[E.i]); if (E.etapes[E.i].ok && E.etapes[E.i].ok()) E.i++; else break; }
      const x = E.etapes[E.i]; let r = 0; if (x && x.recule) { try { r = x.recule(); } catch (er) {} }
      if (!r) break; E.i = Math.max(0, E.i - (r === true ? 1 : r));
    }
    const e = E.etapes[E.i]; if (!e) { arrete(); if (E.fin) E.fin(); return; }
    const fen = E.o.fenetre ? document.querySelector(E.o.fenetre) : null;
    let c = null, pret = !(e.montre && !e.montre());
    if (pret && e.cible) { try { c = typeof e.cible === 'function' ? e.cible() : document.querySelector(e.cible); } catch (er) { c = null; } if (!c || (Array.isArray(c) && !c.length)) pret = false; }
    // possible:() => faux = l'étape ne peut plus réussir (le plateau n'est plus celui prévu) : Moustache propose tout de suite de reprendre le tour
    let fichu = false; if (pret && e.possible) { try { fichu = !e.possible(); } catch (er) { fichu = true; } if (fichu) pret = false; }
    if (pret && fen && c && !(Array.isArray(c) ? c : [c]).every(x => fen.contains(x))) pret = false; // une fenêtre ouverte par-dessus : on la laisse fermer d'abord
    if (!pret) { // l'étape attend : la bulle reste, le plateau ne répond pas (sauf la fenêtre ouverte)
      if (!E.att || E.attI !== E.i) { E.att = Date.now() - (fichu ? 9000 : 0); E.attI = E.i; }
      projette(fen, bulleAtt(e, !!fen, Date.now() - E.att), { libre:!E.o.bloque, attente:true });
      return;
    }
    E.att = 0;
    if (E.vu !== E.i) { E.vu = E.i; if (typeof GM !== 'undefined' && E.i % 3 === 0) GM.son('miaou'); }
    projette(c, bulle(e), { libre:e.libre });
  }
  function arrete() { clearInterval(minuteur); minuteur = null; cache(); }
  return {
    // cle : le mode (ex. 'expedition') ; etapes : la liste ; o : { heros:{ nom, img }, fin:() => …, passer:() => … }
    lance(cle, etapes, o = {}) { etapes.forEach(x => { delete x._av; delete x._ph; }); E = { cle, etapes, i:0, heros:o.heros, fin:o.fin, passer:o.passer, o }; clearInterval(minuteur); minuteur = setInterval(maj, 250); maj(); },
    suivant() { if (!E) return; E.i++; maj(); },
    replique() { if (!E) return; E.rep = E.i; maj(); },
    // 29/11 : « Reprendre ce tour » : la partie revient à la photo du début du tour, et les étapes de ce tour se rejouent
    reprendre() { if (!E || !E.photo) return; const P = E.photo; for (let k = P.i; k < E.etapes.length; k++) { delete E.etapes[k]._av; if (k > P.i) delete E.etapes[k]._ph; }
      try { E.o.remet(P.d); } catch (er) { console.error(er); } E.i = P.i; E.vu = -1; E.att = 0; E.rep = -1; maj(); },
    permet:g => !E || !!((E.etapes[E.i] || {}).gestes || []).includes(g), dit,
    maj, arrete, en:() => !!E, etat:() => E && { i:E.i, n:E.etapes.length, e:E.etapes[E.i] },
    passer() { if (!E) return; const p = E.passer; arrete(); E = null; if (p) p(); },
    // à la fin : marque l'entraînement comme fait (une récompense d'XP la 1re fois) et renvoie le texte de Moustache
    termine(cle) { const f = fait(), premier = !f[cle]; f[cle] = new Date().toISOString(); localStorage.setItem('guilde-entrainements', JSON.stringify(f));
      if (premier && typeof gagneXP === 'function') gagneXP(100, 'Entraînement réussi'); E = null; arrete(); return premier; },
    fait,
  };
})();
