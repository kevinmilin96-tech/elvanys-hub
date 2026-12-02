// =============================================================================================== LES GARDIENS DU PALIER ET LES POUVOIRS DES PANOPLIES (29/11, lot 4 partie 2)
// Cahier des charges : panoplies-proposition.html, section 4 (combats à dés : Odyssée, Grande aventure ; Invasion et Chroniques : plus tard).
// Le Gardien d'un palier = le boss de fin du mode d'aventure joué à ce palier. Une mécanique de plus par palier :
//   II  se protège : sous la moitié de sa vie, il se couvre UNE fois d'un bouclier de 10 % de sa vie maximum, qui se recharge de 1 à chaque tour
//   III enragé : dès son 4e tour, ses coups font +20 %, puis encore +5 % tous les 2 tours
//   IV  renforts : à 75 % et à 40 % de sa vie, il appelle 2 serviteurs
//   V   second souffle : la 1re fois qu'il tombe, il se relève avec 30 % de sa vie et perd ses malus
//   Runes noires : toutes à la fois (la rune de la saison viendra au lot 5)
// Les panoplies (heros-etoiles.js) : bonus à 4 pièces de combat (Bran +25 % contre un bouclier, Sève soins +20 %, Lanternes relance au 1er tour) partout
// où l'on se bat avec ce moteur contre des monstres ; le pouvoir à 6 pièces SEULEMENT en aventure (S.panAv). Règle du dé brut : paires, brelans et
// suites se lisent sur la valeur des dés posés (S.derVs), jamais modifiée par une stat.
// Chargé par duel.html AVANT le script principal : rien ne s'exécute ici, tout est lu au moment du combat (S, log, fx, degats, invoque…).
const GARD_MECA = { 2:'prot', 3:'rage', 4:'renfort', 5:'souffle' };
const GARD_TXT = {
  prot:['🛡', 'Se protège', 'Sous la moitié de sa vie, il se couvre une fois d’un bouclier (10 % de sa vie), qui se recharge de 1 à chaque tour.'],
  rage:['💢', 'Enragé', 'Dès son 4e tour, ses coups font +20 %, puis encore +5 % tous les 2 tours.'],
  renfort:['📯', 'Renforts', 'À 75 % et à 40 % de sa vie, il appelle 2 serviteurs.'],
  souffle:['💫', 'Second souffle', 'La première fois qu’il tombe, il se relève avec 30 % de sa vie et perd ses malus.'],
};
// réglages : la page disait 15 % / 2, +30 % / +10 %, 40 %, Rouages 25 % ; adoucis au simulateur le 29/11 (choix fait seul, à valider)
// (mesurés au simulateur : outils/simuler-gardiens.mjs, section 22 du plan des modes)
const GARD_REG = { prot:0.1, protRecharge:1, rage0:1.2, ragePas:0.05, rageTour:4, renfortSeuils:[0.75, 0.40], renfortV:0.05, renfortA:1, souffle:0.3, souffleRouages:0.2, feuCamp:0.1, ecorce:0.04, renfortBouclier:3 };
const GARD_PAST = {
  gardien:['👑 Gardien du palier', 'Le boss de fin de ce palier. Le battre une fois ouvre le palier suivant dans ce mode. Chaque palier lui ajoute une mécanique.'],
  g_prot:['🛡 Se protège', GARD_TXT.prot[2] + ' La panoplie « Forge de Bran » complète casse ce bouclier avec une paire.'],
  g_rage:['💢 Enragé', GARD_TXT.rage[2] + ' La panoplie « Sève » complète donne un bouclier d’écorce chaque tour, et un brelan le calme un tour.'],
  g_renfort:['📯 Renforts', GARD_TXT.renfort[2] + ' La panoplie « Granit » complète : 3 de bouclier par renfort, et une suite de 3 dés frappe aussi les renforts.'],
  g_souffle:['💫 Second souffle', GARD_TXT.souffle[2] + ' La panoplie « Rouages » complète : il ne revient qu’avec 20 %, et tu rejoues ton tour aussitôt.'],
};
const gVals = vs => (vs || []).filter(v => v >= 1 && v <= 6);
const gPaire = vs => { const c = {}; return gVals(vs).some(v => (c[v] = (c[v] || 0) + 1) >= 2); };
const gBrelan = vs => { const c = {}; return gVals(vs).some(v => (c[v] = (c[v] || 0) + 1) >= 3); };
const gSuite3 = vs => { const s = new Set(gVals(vs)); return [1, 2, 3, 4].some(a => s.has(a) && s.has(a + 1) && s.has(a + 2)); };
const gA = m => !!(S && S.gardien && S.gardien.m.includes(m));
const pan6 = (k, H) => !!(S && S.panAv && (H || S.J) && ((H || S.J).pan6 || []).includes(k));
// 02/12 (Gardiens de l'Invasion) : dans l'Invasion (S.coop), « le héros » = chacun des deux héros de l'équipe
const gHeros = J => !!J && S && (J === S.J || (S.coop && (S.equipe || []).includes(J)));
const gDebout = () => S.coop ? (S.equipe || []).filter(h => !h.aTerre) : [S.J];
// la rage du moment (1 = pas en rage)
function gardienRage() { if (!gA('rage') || !S.O) return 1; const t = S.O.tours || 0; if (t < GARD_REG.rageTour || S.gCalme === t) return 1;
  return Math.round((GARD_REG.rage0 + GARD_REG.ragePas * Math.floor((t - GARD_REG.rageTour) / 2)) * 100) / 100; }
const gardienEnRage = () => gA('rage') && (S.O.tours || 0) >= GARD_REG.rageTour - 1; // enragé maintenant, ou à son prochain tour
// au début d'un combat de boss d'aventure (duel.html prepareCombatOdyssee)
function gardienPrepare(k) {
  k = k | 0; if (!S || !S.O) return; const m = k >= 6 ? ['prot', 'rage', 'renfort', 'souffle'] : GARD_MECA[k] ? [GARD_MECA[k]] : [];
  S.gardien = { k, m }; S.gRenf = 0; S.gProt = false; S.gSouffle = false;
  if (typeof PASTILLES !== 'undefined') Object.assign(PASTILLES, GARD_PAST);
  const nom = typeof Paliers !== 'undefined' ? Paliers.nom(k) : k;
  log(`👑 ${S.O.nom} est le Gardien du palier ${nom}${m.length ? ' : ' + m.map(x => GARD_TXT[x][1].toLowerCase()).join(', ') : ''}. Bats-le pour ouvrir le palier suivant.`);
  if (!S.auto) fx({ t:'annonce', txt:`👑 Gardien du palier ${nom}${m.length ? '<br><small>' + m.map(x => GARD_TXT[x][0] + ' ' + GARD_TXT[x][1]).join(' · ') + '</small>' : ''}`, html:true });
}
// les pastilles du Gardien sur le plateau (effetsListe de duel.html)
function gardienEffets(P) {
  if (!S || P !== S.O || !S.gardien) return []; const l = [['gardien', '👑', `Gardien ${typeof Paliers !== 'undefined' ? Paliers.par(S.gardien.k).n : S.gardien.k}`]];
  S.gardien.m.forEach(x => { if (x === 'rage') { const r = gardienRage(); l.push(['g_rage', '💢', r > 1 ? `Rage ${Math.round((r - 1) * 100)}` : `Rage au tour ${GARD_REG.rageTour}`]); }
    else if (x === 'renfort') l.push(['g_renfort', '📯', `Renforts ${S.gRenf}/2`]); else if (x === 'souffle') l.push(['g_souffle', '💫', S.gSouffle ? 'Souffle utilisé' : 'Second souffle']);
    else if (x === 'prot') l.push(['g_prot', '🛡', S.gProt ? 'Protégé' : 'Se protège']); });
  return l;
}
// dans degats(), avant les boucliers : la rage, la Forge de Bran (4 et 6), le Granit (6) ; renvoie les dégâts
function gardienDegats(k, n) {
  if (!S || S.fini) return n; const J = S.J, O = S.O, contreO = S.acteur === J && k.J === O && !k.u;
  if (S.acteur === O && gHeros(k.J)) { const r = gardienRage(); if (r > 1) n = Math.round(n * r); }
  if (contreO) {
    if (pan6('bran') && gPaire(S.derVs) && S.brTour !== J.tours && (O.bouclier || O.gardeB)) { S.brTour = J.tours; const b = (O.bouclier || 0) + (O.gardeB || 0); O.bouclier = 0; O.gardeB = 0;
      log(`🔨 Brise-garde (Forge de Bran) : la paire casse tout le bouclier de ${O.nom} (${b}).`); if (!S.auto) fx({ t:'annonce', txt:'🔨 Brise-garde !' }); }
    if (J.briseB && O.bouclier) n = Math.round(n * (1 + J.briseB / 100));
    if (pan6('granit') && gSuite3(S.derVs) && !S.gSuite) { const R = O.front.filter(u => u.renfortG); if (R.length) { S.gSuite = true; const m = Math.floor(n / 2);
      log(`🪨 Rempart vivant (Granit) : la suite frappe aussi les renforts (${m}).`); R.forEach(u => degats({ J:O, u }, m)); S.gSuite = false; } }
  }
  return n;
}
// dans degats(), après les PV perdus par un héros (ou le boss) : la protection et les renforts du Gardien
function gardienApres(Jc) {
  if (!S || !S.gardien || Jc !== S.O || S.O.pv <= 0) return; const O = S.O;
  if (gA('prot') && !S.gProt && O.pv <= O.pvMax / 2) { S.gProt = true; const b = Math.round(O.pvMax * GARD_REG.prot); O.bouclier = (O.bouclier || 0) + b;
    log(`🛡 ${O.nom} se protège : bouclier ${b} (+${GARD_REG.protRecharge} à chaque tour).`); if (!S.auto) fx({ t:'annonce', txt:`🛡 ${O.nom} se protège !` }); }
  if (gA('renfort')) while (S.gRenf < GARD_REG.renfortSeuils.length && O.pv <= O.pvMax * GARD_REG.renfortSeuils[S.gRenf]) { S.gRenf++;
    const v = Math.max(3, Math.round(O.pvMax * GARD_REG.renfortV)), a = GARD_REG.renfortA + Math.floor(Math.min(S.gardien.k, 6) / 2);
    for (let i = 0; i < 2; i++) invoque(O, { n:'Serviteur du Gardien', a, v, renfortG:true });
    log(`📯 ${O.nom} appelle des renforts : 2 serviteurs (${a} / ${v}).`); if (!S.auto) fx({ t:'annonce', txt:'📯 Les renforts arrivent !' });
    gDebout().filter(H => pan6('granit', H)).forEach(H => { H.bouclier = (H.bouclier || 0) + 2 * GARD_REG.renfortBouclier; log(`🪨 Rempart vivant${S.coop ? ' (' + H.nom + ')' : ''} : +${2 * GARD_REG.renfortBouclier} de bouclier (3 par renfort).`); }); }
}
// au début du tour : la recharge de la protection ; l'écorce de la Sève
function gardienDebut(J) {
  if (!S || !S.gardien) return;
  if (J === S.O && gA('prot') && S.gProt) J.bouclier = (J.bouclier || 0) + GARD_REG.protRecharge;
  if (J === S.O && gA('rage') && J.tours === GARD_REG.rageTour && S.gCalme !== J.tours) { log(`💢 ${J.nom} entre en rage : ses coups font +20 %.`); if (!S.auto) fx({ t:'annonce', txt:`💢 ${J.nom} entre en rage !` }); }
  if (gHeros(J) && pan6('seve', J) && gardienEnRage()) { const b = Math.max(1, Math.round(J.pvMax * GARD_REG.ecorce)); J.bouclier = (J.bouclier || 0) + b; log(`🌳 Racines patientes : bouclier d’écorce ${b}.`); }
}
// après chaque action posée (S.derVs) : un brelan calme le Gardien enragé pour son prochain tour (Sève à 6 pièces)
function gardienPose(J, vs) {
  if (!S || !gHeros(J) || J === S.O || !gA('rage') || !pan6('seve', J) || !gBrelan(vs) || S.gCalme === (S.O.tours || 0) + 1) return;
  if (!gardienEnRage()) return; S.gCalme = (S.O.tours || 0) + 1; log(`🌳 Racines patientes : le brelan calme ${S.O.nom} pour son prochain tour.`); if (!S.auto) fx({ t:'annonce', txt:'🌳 Le Gardien se calme un tour' });
}
// dans fin() : le second souffle (renvoie true si le Gardien s'est relevé)
function gardienSouffle() {
  if (!S || !gA('souffle') || S.gSouffle || S.O.pv > 0 || !gDebout().some(h => h.pv > 0)) return false; const O = S.O; S.gSouffle = true;
  const rou = gDebout().some(h => pan6('rouages', h)), p = rou ? GARD_REG.souffleRouages : GARD_REG.souffle; O.pv = Math.max(1, Math.round(O.pvMax * p));
  O.poison = 0; O.saigne = 0; O.handicap = 0; O.souillure = 0; O.gel = 0;
  if (typeof HEROS !== 'undefined' && HEROS[O.id] && HEROS[O.id].phases && typeof phaseBoss === 'function') phaseBoss(O);
  log(`💫 ${O.nom} se relève (second souffle) avec ${O.pv} PV et perd ses malus !${rou ? (S.coop ? ' ⏳ Le temps rattrapé (Rouages) : il ne revient qu’avec 20 %.' : ' ⏳ Le temps rattrapé (Rouages) : il ne revient qu’avec 20 %, et tu rejoues ton tour.') : ''}`);
  if (!S.auto) fx({ t:'annonce', txt:`💫 ${O.nom} se relève !${rou ? (S.coop ? '<br><small>⏳ Le temps rattrapé : seulement 20 % de sa vie</small>' : '<br><small>⏳ Le temps rattrapé : tu rejoues ton tour</small>') : ''}`, html:true });
  if (rou && !S.coop) S.gRejoue = true; return true; // dans l'Invasion, pas de tour rejoué (deux héros) : seulement 20 %
}
// juste avant d'écrire le résultat d'un combat gagné : le Feu de camp (Lanternes à 6 pièces)
function panFinCombat() {
  if (!S || S.fini !== 'gagne' || !pan6('lanternes')) return; const J = S.J, a = J.pv; J.pv = Math.min(J.pvMax, J.pv + Math.max(1, Math.round(J.pvMax * GARD_REG.feuCamp)));
  if (J.pv > a) log(`🏮 Feu de camp (Lanternes) : ${J.nom} reprend ${J.pv - a} PV.`);
}
// =============================================================================================== 02/12 : L'INVASION À UN PALIER (les Gardiens de l'Invasion)
// Scénario validé le 02/12 (gardiens-chroniques-invasion-proposition.html) : le palier se choisit sur la page de l'Invasion (campement.html, clé de
// mode « invasion », un palier commun à toute l'Invasion). Le boss de fin du combat (la dernière vague d'un acte, ou le grand boss) est le Gardien,
// avec les 4 mécaniques de l'Odyssée telles quelles. À deux héros, le même palier pour les deux.
//   • Palier I : RIEN ne change (les héros gardent leurs stats de base, comme avant) ; seul le 👑 « Gardien du palier I » s'affiche.
//   • Palier II et plus : les héros lisent ENFIN leurs stats (bonusHerosPvE + panoplies, comme l'Odyssée : sinon le palier serait un mur
//     que la progression ne fait jamais tomber), les ennemis suivent le palier (PAL_INV : vie ×, coups ×), le pouvoir à 6 pièces agit.
// PAL_INV réglé au simulateur (outils/simuler-gardiens-invasion.mjs) : ≈ 40 % à l'entrée d'un palier, ≈ 90 % très monté.
const PAL_INV = { k:[[1, 1], [1.9, 1.4], [2.3, 1.55], [2.5, 1.62], [2.8, 1.72]], pente:[.3, .1] }; // réglé le 02/12 (simulateur, voir Equilibrage-personnages.md)
function palierInvasion(k) { const T = PAL_INV.k; k = Math.max(1, k | 0); const d = T[Math.min(k, T.length) - 1], e = Math.max(0, k - T.length); return [d[0] + PAL_INV.pente[0] * e, d[1] + PAL_INV.pente[1] * e].map(x => Math.round(x * 100) / 100); }
// les stats d'un héros de l'équipe (id de progression : la voie, ou l'id du héros d'aventure)
function invStatsHeros(P, id) {
  if (!P || !id || typeof bonusHerosPvE !== 'function') return; const b = bonusHerosPvE(id), L = [];
  if (b.pv) { P.pv += b.pv; P.pvMax += b.pv; L.push(`❤ +${b.pv}`); } if (b.bouclier) { P.bouclier = (P.bouclier || 0) + b.bouclier; L.push(`🛡 ${b.bouclier}`); }
  if (b.pc) { P.pc = Math.min(6, P.pc + b.pc); L.push(`+${b.pc} PC`); } if (b.relance) { P.relanceRang = (P.relanceRang || 0) + b.relance; L.push(`+${b.relance} relance`); }
  if (b.main && typeof pioche === 'function') { pioche(P, b.main); L.push(`+${b.main} carte${b.main > 1 ? 's' : ''}`); }
  if (typeof panCombat === 'function') { const pc = panCombat(id); P.relance1 = pc.relance1; P.briseB = pc.briseB; P.soinPct = pc.soinPct; P.pan6 = pc.pan6;
    (pc.pan6 || []).forEach(k => { if (typeof panDe === 'function' && panDe(k)) L.push(`🛡 ${panDe(k).n6}`); }); }
  if (L.length) log(`⭐ ${P.nom} : ${L.join(' · ')}.`);
}
// un ennemi de l'Invasion à ce palier (le boss au début, chaque nouvelle vague)
function invasionEnnemi(O) {
  if (!S || !S.invPal || S.invPal[0] <= 1 || !O) return; const f = S.invPal[0];
  O.pvMax = Math.round(O.pvMax * f); O.pv = O.pvMax; if (O.g) { O.g = O.g.map(v => Math.round(v * f)); O.pv = O.g[0] + O.g[1]; O.pvMax = O.pv; }
}
// juste après la création du combat (duel.html partieCampement, simuleCamp) ; ids = les ids de progression des deux héros
function invasionPalier(k, ids) {
  if (!S || !S.coop) return; k = Math.max(1, k | 0); S.palierK = k; S.panAv = k >= 2;
  if (k >= 2) { const pt = palierInvasion(k); S.invPal = pt; S.invFd = pt[1]; S.equipe.forEach((P, i) => invStatsHeros(P, (ids || [])[i]));
    invasionEnnemi(S.O); log(`🏔 Palier ${typeof Paliers !== 'undefined' ? Paliers.nom(k) : k} : ennemis ×${String(pt[0]).replace('.', ',')} de vie, coups ×${String(pt[1]).replace('.', ',')} ; vos héros jouent avec leurs stats.`); }
  if (!S.vagues || S.vagues.length <= 1) gardienPrepare(k);
}
