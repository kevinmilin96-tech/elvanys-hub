// =============================================================================================== L'ENTRAÎNEMENT DE L'ANCIENNE DÉFENSE DE LA PORTE (29/11, moteur commun : entrainement.js)
// LOT A (30/11) : la Défense est devenue la v4 ; son entraînement = defense-v4.html?entrainement=1 (une partie guidée par les bulles de Moustache).
// Cet entraînement-ci reste pour l'ANCIENNE Défense (defense.html?entrainement=1) ; la proposition de la 1re visite mène au nouveau.
// Demande de l'utilisateur (29/11) : « tu rajoutes toutes ces mécaniques au tuto ? ». defense.html?entrainement=1, ou ⚙️ → Les entraînements de Moustache.
// Trois tours joués en vrai avec Maëlle, les dés IMPOSÉS : lancer, une face = une sorte de tour, bâtir, monter de niveau, les dégâts prévus (orange → vert),
// vendre, relancer, la Tour-rune (une paire), le glisser-déposer (fusion ; déplacer et échanger expliqués), les étoiles et le POUVOIR à 5 ★,
// un dé sur une tour au maximum (Surcharge, Évolution, Recharge, Élan), le monstre bloqué ❄, l'Ultime et sa réserve d'avance, la difficulté. 5 à 7 minutes.
// La vraie partie gardée (guilde-defense-en-cours) n'est jamais touchée : la partie d'entraînement n'est pas sauvegardée.
const ENTR_D = 'defense';
let ENTR_REL = null, ENTR_IDS = {};
// pendant l'entraînement : pas de nouvelle vague, pas de sauvegarde, pas de guide ni de fenêtre de présentation (Moustache explique tout)
{ const _ap = apparitionsD; apparitionsD = function (X) { if (X && X.entr) return; return _ap.apply(this, arguments); }; }
{ const _g = gardeD; gardeD = function () { if (D && D.entr) return; return _g.apply(this, arguments); }; }
{ const _pr = presenteRune; presenteRune = function () { if (D && D.entr) return; return _pr.apply(this, arguments); }; }
{ const _pp = presentePouvoir; presentePouvoir = function () { if (D && D.entr) return; return _pp.apply(this, arguments); }; }
{ const _q = quitter; quitter = function () { if (D && D.entr) return Entrainement.passer(); return _q.apply(this, arguments); }; }
{ const _r = relance; relance = function () { const s = [...sel]; _r.apply(this, arguments); if (D && D.entr && ENTR_REL && s.length) { s.forEach((d, i) => { d.v = ENTR_REL[i % ENTR_REL.length]; }); ENTR_REL = null; logD(D, `Relance : ${D.des.map(d => d.v).join(' · ')}`); rendu(); } }; }
// 29/11 (bug : bloqué deux tours) : pendant l'entraînement, toucher une tour SANS dé choisi ouvre sa fiche mais ne la « sélectionne » pas
// (sinon un 2e toucher fusionnait ou déplaçait hors du chemin prévu) ; à l'étape du glisser, un simple toucher explique le geste.
{ const _tc = toucheCase; toucheCase = function (c) { if (D && D.entr && !sel.length && !attente) { selTour = -1;
    if (Entrainement.permet('glisse') && D.rempart[c]) { Entrainement.dit('Garde le doigt appuyé sur la tour, puis fais-la glisser.'); return; } }
  return _tc.apply(this, arguments); }; }
if (typeof Guide !== 'undefined') { const _gl = Guide.lance; Guide.lance = function () { if (D && D.entr) return false; return _gl.apply(this, arguments); }; }

// les petits outils pour viser un élément de l'écran
const eDe = (v, k = 0) => { if (!D || D.lanceT !== D.tour) return null; const L = D.des.map((d, i) => [d, i]).filter(([d]) => !d.pose && d.v === v); const x = L[k]; return x ? document.querySelectorAll('#desD .de')[x[1]] : null; };
const eDes = v => { const L = []; D.des.forEach((d, i) => { if (!d.pose && d.v === v) L.push(document.querySelectorAll('#desD .de')[i]); }); return L.filter(Boolean); };
const eCase = c => document.querySelector(`.rc[data-c="${c}"]`);
const eFen = t => () => { const f = document.querySelector('#fen .fenetre'); return f && [...f.querySelectorAll('button')].find(b => b.textContent.includes(t) && !b.disabled); };
const eAct = t => () => [...document.querySelectorAll('.acts button')].find(b => b.textContent.includes(t));
const ePrev = col => () => document.querySelectorAll('.prevD')[col];
const fenOuv = () => !!document.querySelector('#fen .fenetre');
const fenB = t => !!eFen(t)(); // la bonne fenêtre est ouverte (pas une autre)
const deuxCanons = () => { const a = D.rempart[0], b = D.rempart[3]; return fusionne() || (a && b && a.v === 4 && b.v === 4 && a.niv === b.niv && !a.rune && !b.rune); };
const archers = () => { const t = D.rempart[1]; return !!t && t.v === 3 && !t.rune; };
const fusionne = () => { const a = D.rempart[0], b = D.rempart[3]; return (!a && b && b.v === 4 && b.niv >= 2) || (!b && a && a.v === 4 && a.niv >= 2); };
const selV = v => sel.some(d => d.v === v);
const imposeDes = L => { D.des.forEach((d, i) => { d.v = L[i]; d.pose = false; d.gele = false; }); D.lanceT = 0; };
const leM = k => D.monstres.find(m => m.id === ENTR_IDS[k]);
function monstreE(k, t, pv, col, row) { let m = leM(k); if (!m) { m = { id:++DID, t, pv, pvMax:pv, col, row }; D.monstres.push(m); ENTR_IDS[k] = m.id; } else { m.row = row; m.col = col; } return m; }
const tourL = () => !enAnim && !animeD && D && D.lanceT === D.tour;

function entrainementDefense() {
  try { CFG.ferme(); } catch (e) {}
  fermer(); ENTR_REL = null; ENTR_IDS = {};
  D = nouvelleDefense('maelle', null, 'facile'); D.entr = true; D.av = null; D.sansFin = false; D.monstres = []; D.porte = D.porteMax = 30; D.pc = 4;
  monstreE('gob', 'gobelin', 20, 1, 1); monstreE('san', 'sanglier', 180, 0, 0); monstreE('gol', 'golem', 320, 2, 0);
  imposeDes([3, 3, 5, 1, 6]);
  sel = []; selTour = -1; attente = null; app.classList.add('jeu'); dis('Entraînement : suis Moustache.'); rendu();
  const T = () => D.rempart, aTour = c => !!T()[c];
  Entrainement.lance(ENTR_D, [
    // ---- tour 1 : bâtir, monter, les dégâts prévus, vendre, relancer, la Tour-rune
    { point:true, c:'Miaou ! Des monstres descendent ces <b>trois chemins</b> vers la porte de la Guilde. À la fin de chaque tour, <b>tes tours tirent</b>, puis les monstres avancent d’un pas. On s’entraîne trois tours, c’est court.', g:'Des tours avec des dés ? Je forge, moi. Je vais adorer.' },
    { c:'Tes 5 dés du tour sont cachés. Touche « 🎲 <b>Lancer</b> ».', cible:'.lancerD', ok:() => D.lanceT === D.tour && !animeD },
    { c:'<b>Chaque face donne une sorte de tour</b> : ❄ 1 givre · ☠ 2 poison · 🏹 3 archers · 💣 4 canon · ⚡ 5 foudre · 🗼 6 grande tour. Touche un <b>3</b> : des archers.', cible:() => eDe(3), ok:() => selV(3) || aTour(1), montre:tourL },
    { c:'Touche la <b>case verte</b> du rempart, devant le chemin du milieu. Bâtir coûte <b>1 PC</b> (en haut à droite : ◆ tes PC).', cible:() => eCase(1), ok:() => aTour(1), montre:tourL },
    { c:'Au pied de chaque chemin : ⚔ la <b>force</b> de tes tours de ce chemin pour le prochain tir (tous bonus compris) face à ❤ la vie des monstres. <b>Orange</b> : ce gobelin ne tombera pas.', cible:ePrev(1), montre:tourL,
      avant:() => { const m = leM('gob'), f = previsionD(D)[1].force; if (m) { m.pv = m.pvMax = Math.max(8, Math.ceil(f * 1.5)); } rendu(); } },
    { c:'Un dé <b>pareil</b> posé sur la tour la fait <b>monter d’un niveau</b> (1 PC, jusqu’au niveau 4). Touche l’autre <b>3</b>…', cible:() => eDe(3), ok:() => selV(3) || (T()[1] && T()[1].niv >= 2), montre:tourL },
    { c:'… puis ta tour d’archers.', cible:() => eCase(1), ok:() => T()[1] && T()[1].niv >= 2, montre:tourL },
    { c:'<b>Vert</b> : le gobelin tombera à la fin du tour. Toucher une pastille l’explique.', g:'Niveau 2. Ça tape déjà mieux.', cible:ePrev(1), montre:tourL },
    { c:'Le <b>5</b> ne nous sert pas : touche-le, puis ◆ <b>Vendre</b> (+1 PC).', cible:() => eDe(5), ok:() => selV(5) || D.des[2].pose, montre:tourL },
    { c:'◆ <b>Vendre</b>.', cible:eAct('Vendre'), ok:() => D.des[2].pose, montre:tourL },
    { c:'Le 1 et le 6 non plus ici. (Bon à savoir : un dé seul posé sur une case <b>orange</b> du <b>chemin</b> devient un <b>piège</b> pour 1 PC : 🟫 <b>1 = boue</b>, le monstre reste coincé un tour · 🌿 <b>2 à 5 = épines</b>, le premier qui passe perd une part de sa vie · 🪨 <b>6 = barricade</b>, il change de chemin.) Touche-les tous les deux : tu as <b>2 relances</b> par tour pour chercher d’autres faces.', cible:() => [eDe(1), eDe(6)].filter(Boolean), ok:() => (selV(1) && selV(6)) || D.relance < DEF.relances, montre:tourL, avant:() => { ENTR_REL = [2, 2]; } },
    { c:'🎲 <b>Relancer</b>.', cible:eAct('Relancer'), ok:() => D.relance < DEF.relances, montre:tourL },
    { c:'Deux <b>2</b> : une <b>PAIRE</b> ! Une paire bâtit une <b>Tour-rune</b> (2 PC). Touche les deux 2.', cible:() => eDes(2), ok:() => sel.filter(d => d.v === 2).length === 2 || aTour(4), montre:tourL },
    { c:'Touche la case juste <b>derrière</b> tes archers.', cible:() => eCase(4), ok:() => fenB('Bâtir') || aTour(4), montre:tourL },
    { c:'La fiche te dit ce qu’elle fait. « <b>Bâtir</b> ».', cible:eFen('Bâtir'), ok:() => aTour(4), recule:() => !fenOuv() && !aTour(4) },
    { c:'La Tour-rune <b>ne tire pas</b> : ses voisines (halo violet) tirent <b>+25 %</b> et prennent l’effet de sa paire : avec des 2, elles <b>empoisonnent</b>. Une autre paire de 2 la ferait grandir. La pastille, c’est son pouvoir : on le garde pour une vraie partie.', g:'Une enclume qui chauffe les voisins. Comme à la forge.', cible:() => [eCase(1), eCase(4)].filter(Boolean), montre:tourL },
    { c:'Ton tour est fini : « <b>Fin du tour</b> ». Regarde tes tours tirer.', cible:'.acts .fin', ok:() => D.tour >= 2 && !enAnim, avant:() => { finTourOk = true; } },
    // ---- tour 2 : glisser-déposer
    { point:true, c:'Nouveau tour : <b>+1 PC</b>, et 5 dés neufs. Lance !', cible:'.lancerD', ok:() => D.lanceT === D.tour && !animeD, montre:() => !enAnim && !fenOuv(),
      avant:() => { imposeDes([4, 4, 6, 5, 2]); D.pc = Math.max(D.pc, 3); monstreE('san', 'sanglier', 180, 0, 0); monstreE('gol', 'golem', 320, 2, 0); rendu(); } },
    { c:'Bâtis un <b>canon 💣</b> : touche un 4…', cible:() => eDe(4), ok:() => selV(4) || aTour(0), montre:tourL },
    { c:'… puis la case en haut à gauche.', cible:() => eCase(0), ok:() => aTour(0), montre:tourL },
    { c:'Et l’autre 4 juste <b>dessous</b>.', cible:() => eDe(4) || eCase(3), ok:() => selV(4) || aTour(3), montre:tourL },
    { c:'Ici.', cible:() => eCase(3), ok:() => aTour(3), montre:tourL },
    { c:'Deux tours <b>pareilles</b>, du même niveau, qui se touchent : elles <b>fusionnent</b>. <b>Appuie longtemps</b> sur le canon du haut et fais-le <b>glisser</b> sur celui du dessous : la case s’allume en <b>vert</b>.', cible:() => [eCase(0), eCase(3)].filter(Boolean),
      ok:() => fenB('Fusionner') || fusionne(), montre:tourL, gestes:['glisse'], possible:deuxCanons },
    { c:'Avant de fusionner, on te montre ce que ça donne. « <b>Fusionner</b> ».', cible:eFen('Fusionner'), ok:fusionne, possible:deuxCanons, recule:() => !fenOuv() && !fusionne() },
    { c:'En glissant une tour, les cases s’allument : <b>vert</b> = fusionner · <b>bleu</b> = la déplacer sur une case vide · <b>violet</b> = l’échanger avec une autre tour. Le 1er déplacement du tour vers une case voisine est <b>gratuit</b>, sinon 1 PC ; on te demande toujours avant.', cible:'.rempartD', montre:tourL },
    { c:'Les dés qui restent sont <b>vendus</b> tout seuls à la fin du tour (+1 PC chacun). « <b>Fin du tour</b> » !', cible:'.acts .fin', ok:() => D.tour >= 3 && !enAnim, montre:tourL, avant:() => { finTourOk = true; } },
    // ---- tour 3 : étoiles, pouvoir, tour au maximum, ❄, l'Ultime, la difficulté
    { point:true, c:'Je te fais gagner du temps : tes archers sont au <b>niveau 4</b>, le plus haut. À ce niveau, chaque dé de sa face ajoute une <b>étoile de maîtrise ★</b> (+35 % de dégâts). Elle en a déjà 4.', g:'Quatre étoiles. Il en manque une, je parie.', cible:() => eCase(1), montre:() => !enAnim && !fenOuv(),
      avant:() => { const t = T()[1]; if (t) { t.niv = NIV_MAX; t.et = ETOILES_MAX - 1; t.pretT = 0; } imposeDes([3, 3, 1, 6, 6]); D.pc = Math.max(D.pc, 3); monstreE('gob2', 'gobelin', 260, 1, 0); monstreE('san', 'sanglier', 180, 0, 1); rendu(); } },
    { c:'Lance tes dés.', cible:'.lancerD', ok:() => D.lanceT === D.tour && !animeD, montre:() => !enAnim && !fenOuv(), possible:archers },
    { c:'Un <b>3</b>…', cible:() => eDe(3), ok:() => selV(3) || (T()[1] && T()[1].et >= ETOILES_MAX), montre:tourL, possible:archers },
    { c:'… sur tes archers : la 5e étoile.', cible:() => eCase(1), ok:() => T()[1] && T()[1].et >= ETOILES_MAX, montre:tourL, possible:archers },
    { c:'<b>5 ★ : un POUVOIR !</b> Chaque sorte de tour a le sien. Touche la <b>pastille dorée</b> sur la tour.', cible:() => document.querySelector('.rc[data-c="1"] .pouvT'), ok:() => fenB('Lancer') || !pouvoirPretT(D, T()[1]), montre:tourL, possible:archers },
    { c:'« <b>Lancer</b> » la Pluie de flèches.', cible:eFen('Lancer'), ok:() => !pouvoirPretT(D, T()[1]), recule:() => !fenOuv() && pouvoirPretT(D, T()[1]), possible:archers },
    { c:'Ensuite le pouvoir <b>se recharge 3 tours</b> : la pastille affiche ⏳ et le nombre de tours.', cible:() => document.querySelector('.rc[data-c="1"] .pouvT') || eCase(1), montre:tourL, possible:archers },
    { c:'Ta tour est maintenant <b>au maximum</b> (niveau 4, 5 ★). Un dé de sa face sert encore ! Touche l’autre <b>3</b>…', cible:() => eDe(3), ok:() => selV(3) || fenB('Surcharge') || T()[1].surchT === D.tour, montre:tourL, possible:archers },
    { c:'… puis ta tour.', cible:() => eCase(1), ok:() => fenB('Surcharge') || T()[1].surchT === D.tour, montre:tourL, possible:archers },
    { c:'Quatre choix : ⚡ <b>Surcharge</b> (3 tirs ce tour-ci) · ⭐ <b>Évolution</b> (2 dés de sa face : sa forme ultime) · 🔄 <b>Recharge</b> (son pouvoir, un tour plus tôt) · 💫 <b>Élan</b> (+1 cran d’Ultime). Prends la <b>Surcharge</b>.', cible:eFen('Surcharge'), ok:() => T()[1].surchT === D.tour, recule:() => !fenOuv() && T()[1].surchT !== D.tour, possible:archers },
    { c:'Ce sanglier porte un <b>❄</b> : il est <b>bloqué</b>, il ne bougera pas au prochain pas (le givre, la boue, certains pouvoirs). Touche n’importe quel monstre pour sa fiche : qui le contre, ce qui rate.', cible:() => document.querySelector(`.mo[data-m="${ENTR_IDS.san}"]`), montre:() => tourL() && !fenOuv(),
      avant:() => { const m = leM('san') || monstreE('san', 'sanglier', 180, 0, 1); m.colle = 1; rendu(); } },
    { c:'Chaque monstre abattu remplit ta <b>jauge d’Ultime</b>. Elle est pleine, et les monstres abattus en plus comptent <b>d’avance</b> pour le suivant (« +2 d’avance »). Touche-la.', cible:'.blocU', ok:() => fenB('Choisir la cible') || D.jauge < DEF.jaugeMax, montre:tourL,
      avant:() => { D.jauge = DEF.jaugeMax; D.jaugeRes = 2; if (!D.monstres.length) monstreE('gob3', 'gobelin', 200, 1, 1); rendu(); } },
    { c:'Le Grand Martelage de Maëlle vise un monstre : « <b>Choisir la cible</b> ».', cible:eFen('Choisir la cible'), ok:() => !!attente || D.jauge < DEF.jaugeMax, recule:() => !fenOuv() && !attente && D.jauge >= DEF.jaugeMax },
    { c:'Touche un monstre.', cible:() => [...document.querySelectorAll('.mo.cible')], ok:() => D.jauge < DEF.jaugeMax, recule:() => !attente && D.jauge >= DEF.jaugeMax ? 2 : 0 },
    { c:'Boum. La jauge repart avec ton <b>avance</b>. Dernière chose : au lancement d’une vraie partie, tu choisis la <b>difficulté</b> : 🌱 Facile pour découvrir, ⚔️ Normal, 🔥 Difficile pour les experts.', g:'Je commence par Facile. Le temps de chauffer le métal.', montre:() => !enAnim && !fenOuv() },
  ], { heros:{ nom:'Maëlle', img:IMG('maelle') }, fin:finEntrD, passer:() => { D = null; Entrainement.arrete(); fermer(); app.classList.remove('jeu'); accueil(); },
    // 29/11 : rien d'autre que ce que montre Moustache ne répond ; « Reprendre ce tour » remet la partie du début du tour
    bloque:true, fenetre:'#fen .fenetre > div',
    photo:() => { const c = Object.assign({}, D, { fx:[] }); delete c.rng; return JSON.stringify({ D:c, ids:ENTR_IDS }); },
    remet:t => { const x = JSON.parse(t); fermer(); D = x.D; D.rng = Math.random; D.fx = []; ENTR_IDS = x.ids; ENTR_REL = null; sel = []; selTour = -1; attente = null; finTourOk = false; dis('On reprend ce tour : suis Moustache.'); rendu(); } });
}
function finEntrD() {
  const premier = Entrainement.termine(ENTR_D); try { localStorage.setItem('guilde-guide-defense-27-11', '1'); } catch (e) {}
  // 29/11 (l'utilisateur : « il a répété son tuto ») : ce que l'entraînement a montré ne se représente plus en partie
  try { localStorage.setItem(CLE_RUNE_VUE, '1'); const v = JSON.parse(localStorage.getItem(CLE_POUV) || '[]'); if (!v.includes(3)) { v.push(3); localStorage.setItem(CLE_POUV, JSON.stringify(v)); } } catch (e) {} // le guide de la 1re partie redirait la même chose
  D = null; app.classList.remove('jeu');
  fenetre(`<div style="text-align:center"><img src="ui/moustache.webp?v=1" alt="" style="width:84px;height:84px;border-radius:50%;object-fit:cover;box-shadow:0 0 0 3px #f3c96b"></div>
    <h2>🎓 Entraînement réussi !</h2><p><b>Moustache :</b> « Bâtir, monter, lire les dégâts prévus, vendre, relancer, les Tours-runes, glisser tes tours, les étoiles, les pouvoirs et l’Ultime : tu sais tout. Le reste, c’est de la pratique. »</p>
    ${premier ? '<p>🏆 +100 XP pour ton rang de la Guilde.</p>' : ''}
    <p><b>Moustache :</b> « Et si jamais tu as besoin, retrouve-moi dans les <b>Paramètres</b> pour refaire une session ensemble. »</p>
    <div class="choixh"><button class="or" onclick="fermer();accueil()">🏰 Une vraie partie</button><button onclick="location.href='menu.html'">⌂ Menu</button></div>`);
}
// au premier passage dans le mode : Moustache propose l'entraînement (avec « Passer »)
function proposeEntrD() {
  if (D || Entrainement.fait()[ENTR_D] || localStorage.getItem('guilde-def-entr-propose') || /entrainement=1/.test(location.search)) return;
  try { localStorage.setItem('guilde-def-entr-propose', '1'); } catch (e) {}
  fenetre(`<div style="text-align:center"><img src="ui/moustache.webp?v=1" alt="" style="width:84px;height:84px;border-radius:50%;object-fit:cover;box-shadow:0 0 0 3px #f3c96b"></div><h2>Première défense ?</h2>
    <p><b>Moustache :</b> « On garde la porte ensemble ? Je t’explique tout pendant la partie, bulle par bulle : les dés habillés, la paire, la roue des éléments, les coups annoncés, la Salve. »</p>
    <div class="choixh"><button class="or" onclick="fermer();location.href='defense-v4.html?entrainement=1'">🎓 L’entraînement</button><button onclick="fermer()">Passer</button></div>`);
}
{ const _ac = accueil; accueil = function () { const x = _ac.apply(this, arguments); proposeEntrD(); return x; }; }
if (/entrainement=1/.test(location.search)) setTimeout(() => { history.replaceState(null, '', location.pathname); entrainementDefense(); }, 300);
else proposeEntrD(); // l'accueil a déjà été dessiné
