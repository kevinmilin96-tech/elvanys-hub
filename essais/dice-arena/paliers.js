// =============================================================================================== LES PALIERS DE DIFFICULTÉ (29/11, lot 1 du plan des modes)
// Plan validé : ~/perso/dice-arena/Architecture-des-modes-29-11.md (sections 2, 8 et 9). Fichier commun, chargé juste après heros-etoiles.js.
// LOT 1 = LE SOCLE SEULEMENT : la table des paliers, ce qui est ouvert, ce qui est choisi. RIEN ICI NE CHANGE ENCORE UN COMBAT
// (les modes ne lisent pas le palier choisi : lot 3 pour la récolte, lot 4 pour l'aventure). Le choix ne se voit qu'en mode atelier.
//   • Famille 2, la RÉCOLTE (Rempart, Défense, Crypte, Descente, Expéditions, Fosse, Tour, Chasse) : un palier s'ouvre quand la PUISSANCE
//     du héros (puissanceHeros, heros-etoiles.js) atteint la Puissance demandée.
//   • Famille 3, l'AVENTURE (Chroniques, Odyssée, Grande aventure, Invasion) : il faut AUSSI avoir battu le Gardien du palier d'avant,
//     MODE PAR MODE (choix de l'utilisateur) ; la Puissance reste commune. Un palier ouvert ne se referme jamais.
// Après le palier V viennent les RUNES NOIRES I à X (nom validé ; image : rune noire parcourue de veines de lumière violette qui grandissent).
// Stockage (clés guilde-… : sauvegardées sur le serveur par sauvegarde.js comme toutes les autres) :
//   guilde-paliers        = { <mode>: numéro du palier le plus haut ouvert par un Gardien }   (aventure)
//   guilde-palier-choisi  = { <mode>: numéro du palier choisi la dernière fois }
// ATTENTION : le nom global PALIERS est déjà pris (epreuves.html, descente-moteur.js) : tout passe par window.Paliers.
(function () {
  const RN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'];
  // k : numéro (1 à 15) · req : Puissance demandée (29/11 ~19 h 15 : ×10 comme la Puissance, décision de l'utilisateur) · monstres / recompense : multiplicateurs · butin : chance de butin en plus (0,05 = +5 %)
  // nivObjet : PLAFOND DU NIVEAU D'OBJET du butin (lot 4 partie 1 : appliqué, voir nivMax / plafondNiv plus bas) · meca : mécanique que le Gardien gagne à ce palier (lot 4)
  const TABLE = [
    { k:1, n:'I', nom:'Normal', req:0, monstres:1, recompense:1, butin:0, nivObjet:20, meca:'—' },
    { k:2, n:'II', nom:'Difficile', req:1000, monstres:1.3, recompense:1.3, butin:.05, nivObjet:40, meca:'se protège sous la moitié de sa vie' },
    { k:3, n:'III', nom:'Expert', req:2000, monstres:1.7, recompense:1.7, butin:.10, nivObjet:60, meca:'enragé après 3 tours' },
    { k:4, n:'IV', nom:'Maître', req:3500, monstres:2.2, recompense:2.2, butin:.15, nivObjet:80, meca:'appelle des renforts' },
    { k:5, n:'V', nom:'Légende', req:5000, monstres:2.8, recompense:2.8, butin:.20, nivObjet:100, meca:'second souffle (se relève une fois)' },
  ].concat(RN.map((r, i) => ({ k:6 + i, n:'Rune noire ' + r, nom:'Rune noire ' + r, noire:i + 1, req:6000 + 1000 * i,
    monstres:Math.round((2.8 + .32 * (i + 1)) * 100) / 100, recompense:Math.round((2.8 + .32 * (i + 1)) * 100) / 100, butin:Math.round((.20 + .02 * (i + 1)) * 100) / 100,
    nivObjet:100 + 20 * (i + 1), meca:'une rune noire de plus (lot 4)' })));
  const K_OUV = 'guilde-paliers', K_CH = 'guilde-palier-choisi';
  const lit = k => { try { return JSON.parse(localStorage.getItem(k) || '{}') || {}; } catch (e) { return {}; } };
  const ecrit = (k, o) => { try { localStorage.setItem(k, JSON.stringify(o)); } catch (e) {} };
  const nb = x => { const p = typeof x === 'object' && x ? x.k : +x; return Math.max(1, Math.min(TABLE.length, p | 0 || 1)); };
  const par = x => TABLE[nb(x) - 1];
  // l'id de progression d'un héros (« av:xxx » → xxx) ; une équipe (tableau) prend la Puissance de son héros le plus faible
  const idProg = h => typeof h === 'string' && h.startsWith('av:') ? h.slice(3) : h;
  function puissance(h) {
    if (Array.isArray(h)) return h.length ? Math.min(...h.map(puissance)) : 0;
    if (!h || typeof puissanceHeros !== 'function') return 0;
    try { return puissanceHeros(idProg(h)) | 0; } catch (e) { return 0; }
  }
  const pt = n => typeof puissTxt === 'function' ? puissTxt(n) : String(n);
  const atelier = () => { try { return localStorage.getItem('guilde-atelier') === '1'; } catch (e) { return false; } };

  const P = window.Paliers = {
    TABLE, atelier, puissance, par,
    liste:() => TABLE.slice(),
    nom:x => { const p = par(x); return p.noire ? p.nom : `${p.n} · ${p.nom}`; },
    // 29/11 soir : les images peintes des paliers (ui/paliers) : I à V une par palier, Runes noires une image pour deux crans (I-II, III-IV…)
    img:x => { const p = par(x); return p.noire ? `ui/paliers/rune-noire-${Math.ceil(p.noire / 2)}.webp?v=1` : `ui/paliers/palier-${p.k}.webp?v=1`; },
    ico:(x, t = 1.6) => `<img src="${P.img(x)}" alt="" style="width:${t}em;height:${t}em;object-fit:contain;vertical-align:middle;margin-right:.2em" onerror="this.remove()">`,
    // RÉCOLTE : les paliers que la Puissance ouvre
    ouvertsPuissance:h => { const pu = puissance(h); return TABLE.filter(p => pu >= p.req); },
    maxPuissance:h => P.ouvertsPuissance(h).length || 1,
    // AVENTURE : le palier le plus haut ouvert par les Gardiens, dans CE mode (au moins le I)
    ouvertMode:mode => nb(lit(K_OUV)[mode] || 1),
    // le prochain Gardien à battre dans ce mode : { palier, Puissance demandée pour l'affronter } (null : tout est ouvert)
    gardien:mode => { const o = P.ouvertMode(mode); if (o >= TABLE.length) return null; const p = TABLE[o - 1]; return { palier:p, ouvre:TABLE[o], req:p.req }; },
    // à appeler quand le Gardien du palier le plus haut est battu (lot 4) ; ne redescend jamais
    ouvrirSuivant:(mode, battu) => { const o = lit(K_OUV), cur = nb(o[mode] || 1), b = battu ? nb(battu) : cur; if (b < cur || cur >= TABLE.length) return par(cur);
      o[mode] = Math.min(TABLE.length, b + 1); ecrit(K_OUV, o); return par(o[mode]); },
    // un palier est-il jouable ? → '' si oui, sinon la raison (affichée sur la pastille)
    raison:(x, h, famille, mode) => { const p = par(x);
      if (famille === 'aventure' && p.k > P.ouvertMode(mode)) return `bats le Gardien du palier ${TABLE[p.k - 2].n}`;
      return puissance(h) >= p.req ? '' : `Puissance ${pt(p.req)} demandée`; },
    ouverts:(h, famille, mode) => TABLE.filter(p => !P.raison(p, h, famille, mode)),
    choisi:mode => nb(lit(K_CH)[mode] || 1),
    choisir:(mode, x) => { const o = lit(K_CH); o[mode] = nb(x); ecrit(K_CH, o); return par(o[mode]); },
    // le palier CONSEILLÉ (choix fait seul, à valider) : le plus haut où la Puissance dépasse la moitié du chemin vers le palier suivant
    // (≈ 55-70 % de victoires visés au lot 3) ; sinon celui d'en dessous. Parmi les paliers ouverts seulement.
    conseille:(h, famille, mode) => { const pu = puissance(h), ok = P.ouverts(h, famille, mode); let c = ok[0] || TABLE[0];
      ok.forEach(p => { const s = TABLE[p.k]; if (!s || pu >= p.req + (s.req - p.req) / 2) c = p; }); return c; },
    // la petite ligne sous la Puissance sur la fiche du héros (rien pour les joueurs tant que les modes ne lisent pas les paliers)
    ligne:h => { if (!atelier()) return ''; const o = P.ouvertsPuissance(h), m = o[o.length - 1]; return `🛠 paliers de récolte ouverts : ${o.length > 1 ? 'I à ' + m.n : 'I'}`; },
    // l'explication de la Puissance (toucher le chiffre sur la fiche)
    explique:h => { const pu = puissance(h), o = P.ouvertsPuissance(h), s = TABLE[o.length];
      const txt = `<h3 style="margin:0 0 8px;color:#f3c96b">${typeof icoPuiss === 'function' ? icoPuiss(1.6) : '⚡'} La Puissance : ${pt(pu)}</h3><p style="margin:0 0 8px;line-height:1.4">Un seul nombre pour dire la force de ton héros : son niveau, son rang, son équipement, son dé forgé et la Constellation. Monte-le et ta Puissance grimpe.</p>`
        + (atelier() ? `<p style="margin:0;line-height:1.4;color:#c9c1ea">🛠 Atelier : paliers ouverts par la Puissance : ${o.map(p => p.n).join(', ')}${s ? ` · prochain : ${s.n} à ${pt(s.req)}` : ''}.</p>` : '');
      if (typeof fhFen === 'function') fhFen(txt); else alert(txt.replace(/<[^>]+>/g, ' ')); },
    // ---------------------------------------------------------------- LOT 4, partie 1 (29/11) : LE PLAFOND DE NIVEAU D'OBJET
    // Table de la section 10.B (nivObjet : I 20, II 40, III 60, IV 80, V 100, Runes noires 120 à 300). Une pièce d'équipement a un +N (1 à 25) :
    // 1 point de +N = 4 points de niveau d'objet, donc le plafond d'un palier en +N = nivObjet ÷ 4 : I +5, II +10, III +15, IV +20, V +25
    // (= le maximum d'une pièce commune, rare, épique, légendaire, mythique). Runes noires : +30 à +75 (aucune pièce n'y monte encore).
    // Les reliques de l'armurerie (★ à ★★★) : 1 étoile = 20 de niveau d'objet → palier I ★, II ★★, III et plus ★★★.
    nivMax:x => Math.round(par(x).nivObjet / 4),
    // le palier le plus haut OUVERT sur le compte (choix fait seul, à valider : commun au compte, pas par héros) :
    // le plus haut ouvert par la Puissance d'un des héros, ou par un Gardien battu dans un mode ; gardé 2 s (on le lit pour chaque pièce affichée)
    plafondK:() => { const t = Date.now(); if (P._pk && t - P._pk[1] < 2000) return P._pk[0]; let k = 1;
      try { const d = typeof lireEtoiles === 'function' ? lireEtoiles() : { heros:{} }; Object.keys(d.heros || {}).forEach(h => { k = Math.max(k, P.maxPuissance(h)); }); } catch (e) {}
      Object.values(lit(K_OUV)).forEach(v => { k = Math.max(k, nb(v)); }); P._pk = [k, t]; return k; },
    plafondNiv:() => P.nivMax(P.plafondK()),
    // le +N d'une pièce TROUVÉE à un palier (choix fait seul, à valider) : palier I = +1 comme avant ; palier k ≥ II = tirée dans la bande
    // du palier d'avant (+1 à +5 au II, +6 à +10 au III…), jamais plus que le maximum de sa rareté : il reste à l'améliorer jusqu'au plafond du palier.
    nivTrouve:(x, maxRarete) => { const k = nb(x); if (k <= 1) return 1; const hi = Math.min(maxRarete || 25, P.nivMax(k - 1)), lo = Math.min(hi, P.nivMax(k - 1) - 4);
      return Math.max(1, lo + Math.floor(Math.random() * (hi - lo + 1))); },
    // combien d'exemplaires d'une relique un palier laisse tomber au plus (★★ à 3 exemplaires, ★★★ à 5 : heros-etoiles.js niveauEquip)
    relMax:x => { const k = nb(x); return k >= 3 ? Infinity : k === 2 ? 4 : 2; },
    // ---------------------------------------------------------------- l'option « 🏔 Palier » du configurateur commun (configurateur.js)
    // def.paliers = 'recolte' | 'aventure' | (modeK) => l'un des deux ou null ; def.herosId = () => la clé du héros choisi (ou un tableau) ;
    // def.paliersMode = (modeK) => la clé du mode pour les paliers (sinon def.jeu). VISIBLE SEULEMENT EN MODE ATELIER (lot 1).
    familleDe:(def, m) => { const f = typeof def.paliers === 'function' ? def.paliers(m) : def.paliers; return f === 'recolte' || f === 'aventure' ? f : null; },
    modeDe:(def, m) => def.paliersMode ? def.paliersMode(m) : def.jeu,
    option:(def, m) => {
      // 29/11 (lot 3a) : visible POUR TOUS dans les modes qui lisent vraiment le palier (P.RECOLTE_OUVERTE) ; ailleurs, toujours en mode atelier seulement
      const fam = P.familleDe(def, m); if (!fam) return null; const branche = P.RECOLTE_OUVERTE.includes(P.modeDe(def, m)) || P.AVENTURE_OUVERTE.includes(P.modeDe(def, m)); if (!branche && !atelier()) return null;
      const h = def.herosId ? def.herosId() : null, mode = P.modeDe(def, m), pu = puissance(h), c = P.conseille(h, fam, mode);
      // on montre les paliers ouverts, puis le premier fermé (et le reste replié : 15 pastilles, c'est trop)
      const ok = P.ouverts(h, fam, mode), noire = ok.length > 5, vus = TABLE.slice(0, noire ? Math.min(TABLE.length, ok.length + 1) : 5); // 29/11 soir : tant qu'aucune Rune noire n'est ouverte, UNE pastille pour les 10
      return { k:'palier', titre:branche ? '🏔 Palier' : '🏔 Palier <i>(🛠 atelier : les modes ne le lisent pas encore)</i>', def:c.k,
        aide:`${typeof icoPuiss === 'function' ? icoPuiss() : '⚡'} Puissance ${pt(pu)}${fam === 'aventure' ? ` · ${(g => g ? `prochain Gardien à battre : palier ${g.palier.n}` : 'tous les Gardiens battus')(P.gardien(mode))}` : ''}${noire ? '' : ' · après le palier V viennent 10 paliers de Runes noires'}`,
        choix:vus.map(p => { const r = P.raison(p, h, fam, mode);
          return { v:p.k, dis:!!r, n:`${P.ico(p)}${p.n}${p.k === c.k ? ' ★ Conseillé' : ''}${r ? ` · ${r}` : ''}`,
            d:`<b>${P.nom(p)}</b> · monstres plus solides · récompenses ×${String(p.recompense).replace('.', ',')}${p.butin ? ` · butin +${Math.round(p.butin * 100)}&nbsp;%` : ''} · cases d’équipement jusqu’à +${P.nivMax(p)}${p.k >= 3 ? ` · pièces trouvées au moins ${EQ_RARE[Math.min(3, p.k - 2)].n}s` : ''}${fam === 'aventure' && p.k > 1 ? ` · Gardien : ${def.mecaTxt ? def.mecaTxt(p) : p.meca}` : ''}` }; }).concat(noire ? [] : [{ v:6, dis:true, n:`${P.ico(6)}Runes noires I à X · après le palier V`,
            d:`Après le palier V viennent 10 paliers de Runes noires (Puissance ${pt(TABLE[5].req)} à ${pt(TABLE[TABLE.length - 1].req)}), toujours plus durs, toujours mieux payés.` }]) };
    },
    // ---------------------------------------------------------------- LOT 3a (29/11) : la RÉCOLTE branchée (Crypte au hasard, Descente, Fosse, Défense)
    // Les modes dont le palier change vraiment la partie : le choix du palier y est visible pour tous. (Lot 3b : rempart, expedition, tour, chasse.)
    // 29/11 (lot 4 partie 2) : l'AVENTURE branchée : l'Odyssée (Saison 1 et la Grande aventure, Sans fin, Route) lit le palier, son boss de fin est le Gardien
    AVENTURE_OUVERTE:['odyssee', 'odyssee-sansfin', 'odyssee-route', 'invasion', 'chroniques'], // 02/12 : + l'Invasion et les Chroniques (leurs Gardiens)
    RECOLTE_OUVERTE:['crypte', 'descente', 'fosse', 'defense', 'rempart', 'expeditions', 'tour', 'chasse'],
    // Rendements doux : à partir de la 15e partie de récolte du JOUR (tous les modes de récolte comptés ENSEMBLE : choix le plus simple, à valider),
    // les récompenses passent à 70 %. Coffre du jour : la 1re partie GAGNÉE du jour, dans CHAQUE mode, double la récompense de fin.
    DOUX_APRES:15, DOUX:0.7,
    // au lancement d'une partie : on la compte et on fige ce qu'elle rapportera (gardé dans la sauvegarde de la partie)
    debut:(mode, x) => { const j = jourK(); let o = lit(K_JOUR); if (o.j !== j) o = { j, n:0, g:{} }; o.n++; ecrit(K_JOUR, o);
      const p = par(x || P.choisi(mode)); return { mode, k:p.k, m:p.recompense, butin:p.butin, mon:p.monstres, doux:o.n >= P.DOUX_APRES ? P.DOUX : 1, n:o.n }; },
    // le multiplicateur des récompenses PENDANT la partie (monstre tombé, vague tenue, combat de la Descente)
    enCours:G => G ? Math.round(G.m * G.doux * 100) / 100 : 1,
    // la récompense de FIN : à appeler une seule fois ; le coffre du jour (×2) si c'est la 1re victoire du jour dans ce mode
    fin:(G, gagne) => { if (!G) return { mult:1, butin:0, coffre:false };
      if (G.fini == null) { G.fini = !!gagne; G.coffre = false;
        if (gagne) { const j = jourK(); let o = lit(K_JOUR); if (o.j !== j) o = { j, n:1, g:{} }; o.g = o.g || {}; if (!o.g[G.mode]) { o.g[G.mode] = 1; G.coffre = true; ecrit(K_JOUR, o); /* 29/11 (lot 4 partie 2) : 1 marque du palier au coffre du jour */ if (typeof donneMarques === 'function') { donneMarques(G.k, PAN_GAIN.coffre); G.marque = PAN_GAIN.coffre; } } } }
      return { mult:Math.round(G.m * G.doux * (G.coffre ? 2 : 1) * 100) / 100, butin:G.butin || 0, coffre:G.coffre }; },
    // les infos à passer à guildeEvt (rang.js) : la récompense × palier, la chance de butin en plus
    info:(G, fin) => G ? { mult:fin ? P.fin(G, true).mult : P.enCours(G), butin:G.butin || 0, palier:G.k, fin:!!fin } : {}, // 29/11 soir : palier et fin pour la quête « palier II ou plus »
    // le petit texte de l'écran de fin
    texteFin:G => { if (!G) return ''; const v = x => String(x).replace('.', ',');
      return `<p style="text-align:center;font-size:.92em;margin:6px 0;color:#f3c96b">${P.ico(G.k, 2)}Palier ${P.nom(G.k)} · récompenses ×${v(G.m)}${G.coffre ? `<br>🎁 <b>Coffre du jour ×2</b>&nbsp;: ta première victoire d’aujourd’hui dans ce mode !${G.marque && typeof marqueIco === 'function' ? `<br>${marqueIco(G.k)} +${G.marque} marque du palier ${P.par(G.k).n} (tu en as ${marquesDe(G.k)})` : ''}` : ''}${G.doux < 1 ? `<br><span style="color:#c9c1ea">Récompenses à ${Math.round(G.doux * 100)}&nbsp;% aujourd’hui (${G.n}e partie de récolte). Reviens demain !</span>` : ''}</p>`; },
    // la ligne du récapitulatif du configurateur
    resume:mode => { const j = jourK(), o = lit(K_JOUR), n = o.j === j ? o.n : 0, g = o.j === j && o.g && o.g[mode];
      return `${g ? '' : ' · 🎁 coffre du jour ×2 à ta 1re victoire'}${n + 1 >= P.DOUX_APRES ? ` · récompenses à ${Math.round(P.DOUX * 100)}&nbsp;% (${n + 1}e partie aujourd’hui)` : ''}`; },
  };
  const K_JOUR = 'guilde-recolte-jour';
  function jourK() { const d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); }
})();
