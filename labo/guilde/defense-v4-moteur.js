// =============================================================================================== LA DÉFENSE DE LA PORTE · v4 (ESSAI) · le MOTEUR (29-30/11)
// CASE ESSAI à côté de la Défense actuelle (règle guilde-case-essai) : rien ici ne touche defense-moteur.js.
// Cahier des charges : ~/perso/dice-arena/Defense-boucle-v4-proposition.md (retour de l'utilisateur : « en tour par tour il faut trouver du
// satisfaisant » : préparer un coup, le voir marcher). Le cœur :
//   1. LA ROUE DES ÉLÉMENTS (idée de l'utilisateur) : ❄ Gelé + 🔥 feu = ♨ Vapeur (laisse 💧 Mouillé) ; 💧 Mouillé + ⚡ foudre = ⚡ Électrocution
//      (laisse 🔥 Fumant) ; 🔥 Fumant + ☠ poison = ☁ Nuage toxique (laisse ☠ Empoisonné) ; ☠ Empoisonné + ❄ givre = 💎 Cristaux (laisse ❄ Gelé)… et ça boucle.
//      Archers 🏹 et grande tour 🗼 sont NEUTRES : ils consomment un état pour un coup plus fort.
//   2. LES MONSTRES ANNONCENT LEUR COUP (Into the Breach) : ❄ Gelé ou ⚡ électrocuté = il rate ; une tour visée qu'on déplace = raté aussi → « 🛡 Parade ! ».
//   3. LES POUVOIRS DES TOURS PARTENT SEULS (fin du tour, meilleure cible) + UN ORDRE DU HÉROS par tour (1 parmi 3).
//   4. SURCHARGE LIMITÉE (une recharge de 3 tours par tour).
//   Lot B : spécialisation au niveau 4, reliques au chef et aux boss, cartes, moments forts. Lot C : le terrain (tuiles de chemin).
// Moteur sans dessin : sert à l'écran defense-v4.html et au simulateur ~/perso/dice-arena/outils/simuler-defense-v4.mjs. Utilise donnees.js (HEROS).
// Tous les noms finissent par 4 (ou commencent par V4) pour ne jamais se mélanger avec la Défense actuelle.

const DEF4 = { autelAllee:1.2, porte:20, pcDepart:4, pcTour:2, pcMax:10, relances:2, jaugeMax:8, chemin:4, nivVoie:4, nivPente:1.2, coutPas:5, killsPC:2, coutBatir:1, coutDeplace:1, coutOrdre:1, recharge:3, surcharge:3, ordreH:3,
  etatT:2, etoilesMax:2, etoile:.25, ech:100, vieK:20, chaine:.2, chaineMax:5, reliquesMax:6, sfPorte:0, sfEch:1.15, sfVie:.22, sfVieMax:1e9, sfBoss:3, sfFleauPente:1.3, sfDur:20, sfFleau:25, armure:.3 };
// =============================================================================================== LE TABLEAU DE RÉFÉRENCE (30/11, décision de l'utilisateur)
// UNE SEULE ÉCHELLE pour la vie des monstres ET pour TOUS les dégâts du joueur (tours, pouvoirs, réactions, ordres, Ultime, cartes, nuages) :
//   ech4(D)   = DEF4.ech (×100 : de GROS chiffres) × PAL4 (l'échelle de la vague, qui monte pour tout le monde) ;
//   vie       = facteur du monstre × DEF4.vieK × ech4(D) × RAMPE4 (la vie monte un peu plus que l'échelle : ce sont les NIVEAUX des tours qui suivent) ;
//   tir       = BASE_NIV4[niveau] × mul de la sorte × ech4(D) ;
//   réactions = un tir × leur multiplicateur + un POURCENTAGE de la vie du monstre (vapeur 15 %, électrocution 10 %, cristaux 20 %, nuage 4 % par tour).
// Le simulateur vérifie vague par vague que (vie d'un monstre ordinaire) / (tir moyen d'une tour au niveau attendu) reste entre 1 et 40.
const PAL4 = [1, 1.25, 1.55, 1.9, 2.35, 2.9];           // vagues 1 à 6 ; en sans fin : × DEF4.sfEch par vague
let RAMPE4 = [1, 2, 3.4, 5.5, 8.5, 12];                 // la vie des monstres, en plus (vagues 1 à 6)
const BASE_NIV4 = [0, 10, 18, 30, 48, 70, 100, 140];     // niveaux 1 à 7 ; ensuite +20 % par niveau (DEF4.nivPente) : PAS DE NIVEAU MAXIMUM (lot A, 30/11)
// LOT A (30/11, l'utilisateur : « plus on l'augmente, plus on fait de dégâts, c'est normal ») : une tour monte TOUJOURS.
// Un dé de sa face = +1 niveau ; une PAIRE de dés de sa face = +2 niveaux d'un coup (pour le prix d'un seul) ; au niveau 4 elle choisit sa voie et gagne son pouvoir ;
// tous les 5 niveaux à partir du 10e, elle s'ÉVEILLE (🌟 +25 % cumulés). Le prix d'un niveau monte doucement : 1 PC aux niveaux 1-2, 2 PC du 3 au 5, 3 PC du 6 au 8…
const baseNiv4 = n => { n = Math.max(1, n | 0); return n < BASE_NIV4.length ? BASE_NIV4[n] : BASE_NIV4[BASE_NIV4.length - 1] * Math.pow(DEF4.nivPente, n - BASE_NIV4.length + 1); };
const coutNiv4 = t => DEF4.coutBatir + Math.floor(Math.max(0, ((t && t.niv) || 0)) / DEF4.coutPas); // 30/11 (l'utilisateur) : 1 PC jusqu'au niveau 4 (passer au 5), puis +1 PC tous les 5 niveaux
const eveilDe4 = t => t && t.niv >= 10 ? Math.floor(t.niv / 5) - 1 : 0;
const NIV_ATTENDU4 = v => v < 6 ? [1, 2, 3, 4, 5, 6][v] : 6 + Math.round((v - 5) * 1.5); // lot A : mesuré chez le bon joueur (sans plafond, les niveaux continuent en sans fin)
const MUL_MOYEN4 = .83;                                  // la moyenne des 6 sortes de tours
const palier4 = v => v < PAL4.length ? PAL4[v] : PAL4[PAL4.length - 1] * Math.pow(DEF4.sfEch, v - PAL4.length + 1);
const vagueE4 = D => Math.min(D.vague, D.sansFin ? 999 : PAL4.length - 1);
const ech4 = (D, v) => DEF4.ech * palier4(v == null ? vagueE4(D) : v);
const rampeV4 = v => v < RAMPE4.length ? RAMPE4[v] : RAMPE4[RAMPE4.length - 1] * Math.min(DEF4.sfVieMax, Math.pow(1 + DEF4.sfVie, v - RAMPE4.length + 1));
// la vie d'un monstre « ordinaire » (facteur 10) et le tir moyen attendu, à la vague v : les deux colonnes du tableau
const pvStd4 = (D, v) => { v = v == null ? vagueE4(D) : v; return Math.round(10 * DEF4.vieK * ech4(D, v) * rampeV4(v)); };
const tirRef4 = (D, niv, v) => Math.round(baseNiv4(niv || 1) * MUL_MOYEN4 * ech4(D, v));
// les grands nombres en court : 950 · 8 450 · 12 k · 1,5 M (espaces insécables)
function fmt4(n) { n = Math.round(n || 0); const a = Math.abs(n);
  if (a < 10000) return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '\u202f');
  if (a < 1e6) return (a < 1e5 ? (n / 1000).toFixed(1).replace('.0', '') : Math.round(n / 1000)).toString().replace('.', ',') + '\u00a0k';
  if (a < 1e9) return (n / 1e6).toFixed(a < 1e7 ? 1 : 0).replace('.0', '').replace('.', ',') + '\u00a0M';
  return (n / 1e9).toFixed(1).replace('.0', '').replace('.', ',') + '\u00a0Md'; }

// ---------------------------------------------------------------- la roue des éléments
const ELEM4 = { 1:'givre', 2:'poison', 4:'feu', 5:'foudre' };
const ELEMS4 = {
  givre:{ e:'❄', n:'givre', etat:'gele' }, feu:{ e:'🔥', n:'feu', etat:'fumant' }, foudre:{ e:'⚡', n:'foudre', etat:null }, poison:{ e:'☠', n:'poison', etat:'empoisonne' } };
const ETATS4 = {
  gele:{ e:'❄', n:'Gelé', c:'#9fd8ff', d:'Ralenti : un pas de moins (jamais deux tours de suite), et il rate le coup qu’il avait annoncé.' },
  mouille:{ e:'💧', n:'Mouillé', c:'#4aa3ff', d:'Trempé : la foudre ⚡ va l’électrocuter.' },
  fumant:{ e:'🔥', n:'Fumant', c:'#ff8a2a', d:'Il brûle un peu à chaque tour. Le poison ☠ fera un nuage toxique.' },
  empoisonne:{ e:'☠', n:'Empoisonné', c:'#7dff6a', d:'Le poison le ronge à chaque tour (il traverse l’armure) et il ne se soigne plus. Le givre ❄ le fera éclater en cristaux.' } };
const REACT4 = {
  vapeur:{ e:'♨', n:'Vapeur', de:'gele', par:'feu', laisse:'mouille', mul:1.6, eclat:.8, pct:.15, pctE:.08, d:'Le feu sur la glace : une explosion de vapeur (15 % de sa vie en plus du tir) touche la case et tout autour, et laisse tout le monde Mouillé 💧.' },
  electro:{ e:'⚡', n:'Électrocution', de:'mouille', par:'foudre', laisse:'fumant', mul:1.5, saut:1, sauts:3, pct:.10, pctE:.10, d:'La foudre sur un mouillé (10 % de sa vie en plus) : la décharge saute sur 3 voisins (10 % de leur vie chacun) (sur les mouillés d’abord, qui s’électrocutent à leur tour), les étourdit et les laisse Fumants 🔥.' },
  nuage:{ e:'☁', n:'Nuage toxique', de:'fumant', par:'poison', laisse:'empoisonne', mul:1, nuage:.6, tours:3, pct:.10, pctE:.04, d:'Le poison sur la fumée (10 % de sa vie) : un nuage vert reste 3 tours sur la case et ronge (4 % de leur vie par tour) tous ceux qui y passent, qui ressortent Empoisonnés ☠.' },
  cristaux:{ e:'💎', n:'Cristaux', de:'empoisonne', par:'givre', laisse:'gele', mul:2.2, eclat:.8, pct:.20, pctE:.10, d:'Le givre sur le poison : il cristallise et éclate (20 % de sa vie en plus, traverse l’armure), les éclats touchent devant et derrière, et tout le monde finit Gelé ❄.' } };
const ROUE4 = ['vapeur', 'electro', 'nuage', 'cristaux'];
const reactionDe4 = (etat, el) => ROUE4.find(k => REACT4[k].de === etat && REACT4[k].par === el) || null;
// ce que ferait un élément sur un monstre (pour l'annonce « ⚡ ici = électrocution »)
function predit4(D, m, el) {
  if (!m || !el) return null; const M = MONSTRES4[m.t];
  if (m.immun === el || M.fleau || (el === 'poison' && M.antiPoison)) return { resiste:true, txt:'🚫' };
  if (M.titan && el === 'givre') return { etat:'mouille', txt:'→ 💧' };
  let k = reactionDe4(m.etat, el);
  if (!k && el === 'feu' && m.etat === 'mouille' && D.reliques.includes('poudre')) k = 'vapeur';
  if (!k && el === 'foudre' && m.etat === 'gele' && D.reliques.includes('paratonnerre')) k = 'cristaux';
  if (k) return { k, txt:`${REACT4[k].e} ${REACT4[k].n} !` };
  if (el === 'givre' && (M.boss || M.nonGel)) return null;
  const e = ELEMS4[el].etat; return e && m.etat !== e ? { etat:e, txt:`→ ${ETATS4[e].e}` } : null;
}
// ---------------------------------------------------------------- les tours
const SORTES4 = {
  1:{ n:'Tour de givre', e:'❄', mul:.6, el:'givre', d:'Gèle sa cible (❄ Gelé : un pas de moins, il rate son coup). Sur un empoisonné ☠ : 💎 Cristaux !' },
  2:{ n:'Tour de poison', e:'☠', mul:.45, el:'poison', d:'Empoisonne sa cible (☠ : il est rongé chaque tour). Sur un fumant 🔥 : ☁ Nuage toxique !' },
  3:{ n:'Tour d’archers', e:'🏹', mul:.6, neutre:'archers', d:'Deux flèches ; voit les chauves-souris ; vise d’abord le chaman. Neutre : sur un monstre ❄ Gelé, la flèche brise la glace (dégâts ×2, le gel part).' },
  4:{ n:'Canon', e:'💣', mul:1, el:'feu', eclats:.5, d:'Boulet de feu : la cible devient 🔥 Fumante, éclats devant et derrière. Sur un gelé ❄ : ♨ Vapeur !' },
  5:{ n:'Tour de foudre', e:'⚡', mul:.9, el:'foudre', saut:.6, d:'L’éclair saute sur la tête d’un chemin voisin, voit le spectre. Sur un mouillé 💧 : ⚡ Électrocution !' },
  6:{ n:'Grande tour', e:'🗼', mul:1.4, neutre:'grande', perce:true, d:'Le plus gros tir, traverse l’armure. Neutre : sur un monstre Fumant 🔥 ou Empoisonné ☠, coup de grâce (dégâts ×1,6, l’état part).' } };
// les pouvoirs partent SEULS à la fin du tour (tour au niveau 4), puis se rechargent 3 tours
const POUV4 = {
  1:{ n:'Blizzard', e:'❄', d:'Tout son chemin prend un tir de givre (donc gèle… ou éclate en cristaux sur les empoisonnés).' },
  2:{ n:'Nappe toxique', e:'☠', d:'Pose un nuage toxique sur la case la plus chargée de son chemin.' },
  3:{ n:'Pluie de flèches', e:'🏹', d:'Trois flèches sur chaque monstre de son chemin (brise-glace compris).' },
  4:{ n:'Bombardement', e:'💣', d:'Un gros boulet de feu sur la case la plus chargée des 3 chemins, et autour (vapeur sur les gelés !).' },
  5:{ n:'Tempête', e:'⚡', d:'La foudre frappe chaque monstre des 3 chemins (électrocution sur les mouillés !).' },
  6:{ n:'Tir perçant', e:'🗼', d:'Un tir énorme traverse tout son chemin et l’armure.' } };
// LOT B : la spécialisation au niveau 4, une voie sur deux, définitive
const SPECS4 = {
  1:{ a:{ k:'hiver', n:'Hiver éternel', d:'Son tir gèle aussi les monstres de la même case et de la case derrière : un morceau de chemin entier se fige.' },
      b:{ k:'tranchante', n:'Glace tranchante', d:'Sur un monstre déjà gelé : dégâts ×2. Ses Cristaux 💎 font deux fois plus mal.' } },
  2:{ a:{ k:'peste', n:'Peste', d:'Quand un monstre empoisonné tombe, son poison saute sur le monstre le plus proche.' },
      b:{ k:'nuee', n:'Nuée', d:'Chaque tir laisse un petit nuage toxique sur la case (1 tour).' } },
  3:{ a:{ k:'elite', n:'Tireur d’élite', d:'Vise le monstre le plus solide de son chemin (boss, élite) avec des flèches ×1,5 ; brise-glace ×3.' },
      b:{ k:'pluie', n:'Pluie de flèches', d:'Quatre flèches au lieu de deux, réparties sur son chemin.' } },
  4:{ a:{ k:'mortier', n:'Mortier', d:'Éclats à pleine force, et sa Vapeur ♨ s’étend sur les 3 chemins de la rangée.' },
      b:{ k:'flammes', n:'Lance-flammes', d:'Met le feu à tous les monstres à une case de sa cible (Fumants, ou Vapeur sur les gelés).' } },
  5:{ a:{ k:'chaine', n:'Chaîne', d:'L’électrocution saute sur 2 monstres de plus.' },
      b:{ k:'orage', n:'Orage', d:'L’éclair saute sur la tête des DEUX chemins voisins, à pleine force.' } },
  6:{ a:{ k:'perce', n:'Perforation', d:'Le tir traverse tout son chemin : chaque monstre derrière la cible prend la moitié.' },
      b:{ k:'grace', n:'Coup de grâce', d:'Sur un état : dégâts ×2,5 au lieu de ×1,6 ; achève un monstre sous 20 % de sa vie.' } } };
const specDe4 = t => t && t.spec ? (SPECS4[t.v].a.k === t.spec ? SPECS4[t.v].a : SPECS4[t.v].b) : null;
const aSpec4 = (D, k) => D.rempart.some(t => t && t.spec === k);

// ---------------------------------------------------------------- les monstres (repris de la Défense actuelle ; mêmes images)
const MONSTRES4 = {
  gobelin:{ n:'Gobelin', e:'👺', pv:5, vit:2, dg:2, d:'Peu de vie, rapide : avance de 2 cases.' },
  sanglier:{ n:'Sanglier', e:'🐗', pv:16, vit:1, dg:4, charge:true, d:'Solide. Il annonce parfois une charge (💨 fonce vers la porte).' },
  bouclier:{ n:'Porte-bouclier', e:'🛡', pv:10, vit:1, dg:3, armure:true, d:'Ses boucliers retirent 30 % des tirs (la grande tour 🗼, le poison et les cristaux traversent).' },
  chauve:{ n:'Chauve-souris', e:'🦇', pv:6, vit:1, dg:2, vol:true, d:'Vole : la tour de devant de son chemin ne la voit pas (sauf les archers). Passe au-dessus des tuiles de terrain.' },
  rat:{ n:'Rat', e:'🐀', pv:6, vit:1, dg:2, fuit:true, d:'Blessé sans tomber, il file sur un chemin voisin.' },
  feufollet:{ n:'Feu follet', e:'🔥', pv:6, vit:2, dg:2, nonGel:true, d:'Rapide. Il ne gèle pas : le givre le fait reculer d’une case.' },
  mineur:{ n:'Mineur', e:'⛏', pv:9, vit:1, dg:3, sous:true, d:'Creuse sous terre et ressort à la 3e case. Sous terre, seuls les éclats du canon le touchent.' },
  chaman:{ n:'Chaman', e:'✚', pv:9, vit:1, dg:2, soigne:.1, renfort:true, d:'Soigne son chemin (10 %), sauf les empoisonnés. Annonce des renforts.' },
  troll:{ n:'Troll', e:'🧌', pv:15, vit:1, dg:5, regen:.08, frappeur:true, d:'Se soigne de 8 % chaque tour, sauf s’il est empoisonné. Annonce des coups sur tes tours.' },
  spectre:{ n:'Spectre', e:'👻', pv:8, vit:1, dg:3, spectre:true, d:'Invisible un tour sur deux : seule la foudre le voit alors.' },
  etendard:{ n:'Porte-étendard', e:'🚩', pv:11, vit:1, dg:3, etendard:true, renfort:true, d:'Ceux qui marchent derrière lui avancent d’une case de plus. Annonce des renforts.' },
  golem:{ n:'Golem de pierre', e:'🗿', pv:22, vit:1, lent:2, dg:6, antiPoison:true, frappeur:true, d:'Lent et énorme ; le poison ne prend pas. Annonce des coups sur tes tours.' },
  squelette:{ n:'Squelette', e:'💀', pv:6, vit:1, dg:2, d:'Relevé par le Roi des Os.' },
  titan:{ n:'Titan de feu', e:'🌋', pv:36, vit:1, lent:2, dg:99, boss:true, titan:true, d:'Le boss : annonce chaque tour quelle tour il va faire FONDRE (déplace-la ou électrocute-le). Il ne gèle pas : le givre fond sur lui et le laisse Mouillé 💧. S’il touche la porte, elle tombe.' },
  colosse:{ n:'Colosse des racines', e:'🌳', pv:36, vit:1, lent:2, dg:99, boss:true, racines:.03, d:'Le boss : reprend 3 % de sa vie chaque tour, sauf empoisonné. Annonce des coups sur tes tours.' },
  roios:{ n:'Roi des Os', e:'👑', pv:30, vit:1, lent:2, dg:99, boss:true, releve:true, d:'Le boss : annonce des renforts (deux squelettes sur les autres chemins).' },
  roihiver:{ n:'Roi de l’Hiver', e:'❄', pv:34, vit:1, lent:2, dg:99, boss:true, blizzard:true, d:'Le boss : son blizzard gèle un de tes dés chaque tour et GÈLE tous les monstres de son chemin (le feu adore ça).' } };
// SANS FIN (30/11) : l'ennemi final, inévitable (comme la Mort de Vampire Survivors) : il arrive à la vague 25 et grossit à chaque vague
MONSTRES4.fleau = { n:'Le Fléau', e:'☄', pv:30, vit:1, dg:999, boss:true, fleau:true, d:'L’ennemi final du sans fin. Aucun état ne prend sur lui, rien ne le ralentit, et il grossit de 30 % à chaque vague. S’il touche la porte, elle tombe. Il faut l’abattre avant, avec tout ce que tu as.' };
// LOT A (30/11) : le Fléau n'est plus un mur (+30 % par vague au lieu de +60 %) ; le Savoir de la Garde (lot C) pourra encore l'affaiblir (D.savoir.fleau)
const fleauMul4 = D => Math.pow(DEF4.sfFleauPente, Math.max(0, D.vague - (DEF4.sfFleau - 1))) * ((D.savoir && D.savoir.fleau) || 1);
// à partir de la vague 20 : chaque monstre arrive avec UNE capacité (tirée au hasard)
const CAPAS4 = { blinde:{ e:'🛡', n:'Blindé', d:'retire 30 % des tirs (comme un porte-bouclier)' }, regen:{ e:'✚', n:'Régénère', d:'reprend 6 % de sa vie chaque tour (sauf empoisonné)' },
  rapide:{ e:'💨', n:'Rapide', d:'avance d’une case de plus' }, immun:{ e:'🚫', n:'Immunisé', d:'un élément ne lui fait pas d’état' } };
const BOSS_SF4 = ['titan', 'colosse', 'roios', 'roihiver'];
const ELITE4 = { pv:1.8, dg:1.3 };
// « * » = une élite ; « ! » = le CHEF DE VAGUE (élite qui donne une relique quand il tombe)
const VAGUES4 = [
  [['gobelin'], ['gobelin', 'gobelin'], ['gobelin'], ['sanglier']],
  [['gobelin', 'gobelin'], ['sanglier'], ['chauve', 'rat'], ['sanglier', 'rat']],
  [['chauve', 'chauve'], ['bouclier', 'feufollet'], ['BOSS3', 'chauve'], ['bouclier', 'feufollet']],   // LOT A : un BOSS toutes les 3 vagues (tiré au début : Colosse, Roi des Os ou Roi de l'Hiver)
  [['sanglier', 'mineur'], ['bouclier', 'chaman', 'gobelin'], ['sanglier', 'mineur'], ['chauve', 'rat', 'bouclier*']],
  [['troll', 'bouclier'], ['spectre', 'chauve', 'sanglier'], ['bouclier', 'chaman', 'gobelin'], ['troll', 'spectre', 'chauve*']],
  [['titan', 'gobelin'], ['etendard', 'chauve'], ['golem', 'gobelin'], ['spectre', 'bouclier*']] ];
const POOL_SF4 = { gobelin:3, sanglier:3, bouclier:3, chauve:3, rat:2, feufollet:2, mineur:2, chaman:2, troll:2, spectre:2, etendard:1.5, golem:1 };
const typeV4 = (x, D) => { const t = String(x).replace(/[*!]/g, ''); return t === 'BOSS3' ? (D && D.boss3) || 'roios' : t; };

// ---------------------------------------------------------------- les coups annoncés (Into the Breach)
const INTENTS4 = {
  frappe:{ e:'👊', n:'Coup sur une tour', d:'À la fin du tour, il frappe la tour visée : elle perd un niveau. Parade : ❄ gèle-le, ⚡ électrocute-le, ou déplace la tour.' },
  fond:{ e:'🌋', n:'Fait fondre une tour', d:'À la fin du tour, il fait fondre la tour visée (−2 niveaux). Parade : ⚡ électrocute-le ou déplace la tour.' },
  saut:{ e:'🦘', n:'Saut', d:'Au prochain pas, il bondit de 2 cases de plus. Parade : ❄ gèle-le ou ⚡ électrocute-le.' },
  renfort:{ e:'📯', n:'Appelle des renforts', d:'À la fin du tour, des renforts arrivent en haut des chemins. Parade : ❄ gèle-le ou ⚡ électrocute-le.' },
  fonce:{ e:'💨', n:'Charge vers la porte', d:'Il fonce : 2 cases de plus, et il frappe la porte 50 % plus fort. Parade : ❄ gèle-le ou ⚡ électrocute-le.' } };

// ---------------------------------------------------------------- les ordres du héros (un par tour, au choix parmi 3)
const ORDRES4 = {
  concentre:{ e:'🎯', n:'Feu concentré', col:true, d:'Les tours du chemin choisi tirent +50 % ce tour.' },
  gel:{ e:'🌬', n:'Vent glacé', col:true, offensif:true, d:'Chaque monstre du chemin choisi prend un coup de givre tout de suite (la moitié de la force moyenne de tes tours), puis le givre : il gèle… ou éclate en 💎 cristaux s’il est empoisonné.' },
  averse:{ e:'🌧', n:'Averse', d:'Les monstres SANS état deviennent Mouillés 💧 tout de suite (ceux qui ont déjà un état le gardent). Prépare ⚡ l’électrocution.' },
  braises:{ e:'🔥', n:'Braises', col:true, offensif:true, d:'Chaque monstre du chemin choisi prend un coup de feu tout de suite (60 % de la force moyenne de tes tours), puis le feu : il devient Fumant… ou ♨ Vapeur s’il est gelé.' },
  // 30/11 (l'utilisateur : « je peux mettre du feu, de la glace, de l'eau, mais pas du poison ») : les deux éléments qui manquaient
  miasme:{ e:'☠', n:'Miasme', col:true, offensif:true, d:'Chaque monstre du chemin choisi prend un coup de poison tout de suite (40 % de la force moyenne de tes tours), puis le poison : il est Empoisonné… ou ☁ nuage toxique s’il est Fumant.' },
  orage:{ e:'⛈', n:'Orage', col:true, offensif:true, d:'Chaque monstre du chemin choisi prend un coup de foudre tout de suite (50 % de la force moyenne de tes tours) : ⚡ électrocution s’il est Mouillé.' },
  porte:{ e:'🛡', n:'Renforcer la porte', d:'La porte reprend 2 PV, et elle ne prend que la moitié des coups ce tour.' },
  relance:{ e:'🎲', n:'Relance de plus', d:'+2 relances ce tour.' },
  manoeuvre:{ e:'🧭', n:'Manœuvre', d:'Déplacer tes tours ne coûte rien ce tour.' },
  // l'ordre propre à chaque héros (toujours proposé)
  forge:{ e:'⚒', n:'Coup de forge', heros:'maelle', tour:true, d:'Une tour de ton choix monte d’un niveau, sans dé.' },
  cor:{ e:'📯', n:'Cor de guerre', heros:'gorm', d:'Toutes tes tours tirent +50 % ce tour.' },
  benir:{ e:'✨', n:'Bénédiction', heros:'aldric', d:'La porte reprend 1 PV, et tes tours font +40 % aux élites et aux boss ce tour.' },
  lianes:{ e:'🌿', n:'Lianes', heros:'pip', col:true, d:'Les monstres du chemin choisi restent sur place au prochain pas (sauf les élites et les boss).' },
  vue:{ e:'🔭', n:'Longue-vue', heros:'oria', d:'Les tours de la dernière rangée (contre la porte) tirent +80 % ce tour.' },
  souffle:{ e:'💨', n:'Souffle', heros:'zephine', col:true, d:'Les monstres du chemin choisi reculent d’une case (sauf les élites et les boss).' } };
const ORDRES_COMMUNS4 = ['concentre', 'gel', 'braises', 'miasme', 'orage', 'averse', 'porte', 'relance', 'manoeuvre'];
// 30/11 (l'utilisateur : ordres « tirés au hasard, toujours pareils, inutiles au mauvais moment ») : on CHOISIT son ordre dans la liste complète.
// Un ordre commun coûte 1 PC ; l'ordre propre du héros est gratuit (un tour sur trois). Un ordre qui ne servirait à rien est grisé, avec la raison.
const coutOrdre4 = (D, k) => ORDRES4[k] && ORDRES4[k].heros ? 0 : DEF4.coutOrdre;
function inutileOrdre4(D, k, cible) {
  const O = ORDRES4[k], vis = D.monstres.filter(m => !m.sous), tours = D.rempart.some(Boolean);
  const duCh = c => vis.filter(m => m.col === c), petits = c => duCh(c).filter(m => !MONSTRES4[m.t].boss && !m.elite);
  if (O.col && cible != null) {
    if ((k === 'lianes' || k === 'souffle') && !petits(cible).length) return 'aucun petit monstre sur ce chemin (élites et boss ne bougent pas)';
    if (k === 'concentre' && ![0, 1, 2].some(r => D.rempart[r * 3 + cible])) return 'aucune tour sur ce chemin';
    if (!duCh(cible).length) return 'aucun monstre sur ce chemin';
    return null; }
  if (O.col) return [0, 1, 2].every(c => inutileOrdre4(D, k, c)) ? (k === 'concentre' ? 'aucun chemin avec des tours ET des monstres' : k === 'lianes' || k === 'souffle' ? 'aucun petit monstre à retenir' : 'aucun monstre sur le chemin') : null;
  if (!vis.length && !['relance', 'manoeuvre', 'forge'].includes(k)) return 'aucun monstre sur le chemin';
  if (k === 'averse' && !vis.some(m => !m.etat && m.immun !== 'eau')) return 'tous les monstres ont déjà un état';
  if (k === 'relance' && (!lances4(D) || !libres4(D).some(d => !d.gele))) return 'plus aucun dé à relancer';
  if ((k === 'manoeuvre' || k === 'cor') && !tours) return 'aucune tour';
  if (k === 'forge' && !D.rempart.some(Boolean)) return 'aucune tour';
  if (k === 'vue' && ![6, 7, 8].some(c => D.rempart[c])) return 'aucune tour sur la dernière rangée';
  if (k === 'benir' && D.porte >= D.porteMax && !vis.some(m => m.elite || MONSTRES4[m.t].boss)) return 'porte pleine, ni élite ni boss';
  if (k === 'porte' && D.porte >= D.porteMax && !vis.some(m => m.row >= 2)) return 'porte pleine et aucun monstre près d’elle';
  return null;
}
const ORDRE_HEROS4 = { maelle:'forge', gorm:'cor', aldric:'benir', pip:'lianes', oria:'vue', zephine:'souffle' };

// ---------------------------------------------------------------- les héros (passif + Ultime, simplifiés pour l'essai)
const HEROS4 = {
  maelle:{ passif:'Métal chaud : tes canons 💣, tes tours de foudre ⚡ et tes grandes tours 🗼 tirent +20 %.', ultime:{ n:'Le Grand Martelage', d:'Un coup énorme sur le monstre le plus avancé, et toutes tes tours tirent deux fois ce tour.' } },
  gorm:{ passif:'Écho du cor : chaque montée de niveau ou fusion donne +25 % aux tours voisines ce tour.', ultime:{ n:'Le Grand Souffle', d:'Un gros coup sur la tête de chaque chemin, et toutes tes tours tirent +30 % ce tour.' } },
  aldric:{ passif:'Rempart béni : la porte a +2 PV.', ultime:{ n:'Jugement', d:'Un coup sur chaque monstre, et la porte reprend 1 PV.' } },
  pip:{ passif:'Forêt amie : tes nuages toxiques ☁ durent un tour de plus et rongent 50 % de plus.', ultime:{ n:'Forêt vivante', d:'Tous les monstres prennent un coup ; ceux qui ne sont ni élites ni boss restent sur place un tour.' } },
  oria:{ passif:'Longue-vue : tes tours de la dernière rangée (contre la porte) tirent +25 %.', ultime:{ n:'Pluie d’étoiles', d:'Un gros coup sur les deux monstres les plus avancés, et +2 PC.' } },
  zephine:{ passif:'Vent glacé : tes tours de givre ❄, de poison ☠ et d’archers 🏹 tirent +15 %.', ultime:{ n:'Tempête de neige', d:'Tous les monstres prennent un coup et du givre ; ceux qui ne sont ni élites ni boss reculent d’une case.' } } };

// ---------------------------------------------------------------- LOT B : reliques (1 sur 3 au chef de vague et à chaque boss) et cartes
const RELIQUES4 = {
  eclatGivre:{ e:'❄', n:'Givre éclatant', d:'Un monstre gelé qui tombe éclate : ses voisins de case prennent du givre.' },
  vapeurLarge:{ e:'♨', n:'Chaudière', d:'La Vapeur fait ×1,5 et touche les 3 chemins de sa rangée.' },
  conducteur:{ e:'🔌', n:'Conducteur', d:'L’électrocution saute sur 2 monstres de plus.' },
  nuageTenace:{ e:'☁', n:'Brume tenace', d:'Les nuages toxiques durent 2 tours de plus.' },
  cristalPur:{ e:'💎', n:'Cristal pur', d:'Les Cristaux font deux fois plus mal.' },
  roueFolle:{ e:'🎡', n:'Roue folle', d:'Chaque réaction donne +1 PC (2 par tour au plus).' },
  echo:{ e:'🔁', n:'Écho de la roue', d:'La chaîne monte deux fois plus vite (+40 % par réaction au lieu de +20 %).' },
  flecheGivre:{ e:'🏹', n:'Flèches de glace', d:'Les archers mettent du givre sur leur cible (après avoir brisé la glace).' },
  poudre:{ e:'🧨', n:'Poudre noire', d:'Le feu sur un monstre Mouillé fait aussi de la Vapeur.' },
  paratonnerre:{ e:'🗲', n:'Paratonnerre', d:'La foudre sur un monstre Gelé fait éclater des Cristaux.' },
  coeur:{ e:'🚪', n:'Cœur de la Guilde', d:'La porte gagne 5 PV de plus (maximum compris).' },
  rapide:{ e:'⏱', n:'Mécanique huilée', d:'Les pouvoirs des tours se rechargent en 2 tours au lieu de 3.' } };
const CARTES4 = {
  pluie:{ e:'🌧', n:'Pluie soudaine', d:'Tous les monstres deviennent Mouillés 💧 (sauf les gelés).' },
  hiver:{ e:'🧊', n:'Coup d’hiver', col:true, d:'Tout un chemin prend du givre.' },
  forge:{ e:'⚒', n:'Forge', tour:true, d:'Une tour monte d’un niveau.' },
  tresor:{ e:'💰', n:'Trésor', d:'+3 PC.' },
  orage:{ e:'⛈', n:'Orage', d:'La foudre frappe une fois chaque monstre (électrocution sur les mouillés).' },
  muraille:{ e:'🧱', n:'Muraille', d:'La porte reprend 4 PV.' } };

// ---------------------------------------------------------------- LOT C : le terrain (une tuile de chemin parmi 3 entre deux vagues)
const TUILES4 = {
  marais:{ e:'🟦', i:'💧', n:'Marais', d:'Chaque monstre qui s’y trouve devient Mouillé 💧, à chaque tour, dès qu’il n’a pas d’autre état (le marais n’efface jamais le tien : un monstre gelé reste gelé). Les volants passent au-dessus.', groupe:{ n:'Tourbière', d:'3 marais qui se touchent : en plus, ils ralentissent (un pas de moins).' } },
  lac:{ e:'🧊', i:'❄', n:'Allée gelée', d:'Le monstre qui entre dans l’allée gelée prend du givre (gel… ou cristaux), une fois.', groupe:{ n:'Glacier', d:'3 lacs qui se touchent : le gel dure un tour de plus.' } },
  foret:{ e:'🌲', i:'🌲', n:'Forêt', d:'Le feu qui touche un monstre dans la forêt l’embrase : toute la case prend feu, +50 %.', groupe:{ n:'Forêt ancienne', d:'3 forêts qui se touchent : l’incendie fait deux fois plus mal.' } },
  lacet:{ vieux:true, e:'🌀', i:'🌀', n:'Lacet', d:'Le chemin fait une boucle sur cette case. Un monstre qui y ARRIVE s’arrête net et tourne en rond pendant TOUT le tour suivant (un tour de marche perdu = un tour de tirs de plus). Posé sous un monstre : il tourne dès le prochain tour. Deux lacets au plus par monstre ; les boss et le Fléau passent.', groupe:{ n:'Labyrinthe', d:'3 lacets qui se touchent : il y tourne un tour de plus.' } },
  pont:{ vieux:true, e:'🌉', i:'↔', n:'Passerelle', dir:true, d:'Le monstre qui y entre (ou qui se trouve dessus quand tu la poses) passe sur le chemin voisin (tu choisis le côté) : amène-les sur tes meilleures tours. Les boss et les volants (chauve-souris) ne la prennent pas.', groupe:null },
  autel:{ e:'⛩', i:'✨', n:'Allée sacrée', d:'Les tours de ce chemin tirent +20 %.', groupe:{ n:'Sanctuaire', d:'3 autels qui se touchent : +40 %.' } } };
const cleT4 = (r, col) => r + ',' + col;

// ---------------------------------------------------------------- IDÉES DE CLAUDE (à valider) : la météo de la vague, les élites élémentaires
const METEO4 = {
  clair:{ e:'☀', n:'Temps clair', d:'Aucun effet : les monstres arrivent sans état.' },
  pluie:{ e:'🌧', n:'Pluie', d:'Les monstres de cette vague ARRIVENT Mouillés 💧 (la pluie ne touche pas ceux qui sont déjà là, ni les états que tu poses) : la foudre ⚡ va s’amuser.', etat:'mouille' },
  froid:{ e:'🥶', n:'Grand froid', d:'Les monstres de cette vague ARRIVENT Gelés ❄ (ceux qui sont déjà là ne changent pas) : prépare le feu 🔥.', etat:'gele' },
  canicule:{ e:'🌞', n:'Canicule', d:'Les monstres de cette vague ARRIVENT Fumants 🔥 (ceux qui sont déjà là ne changent pas) : le poison ☠ fera des nuages.', etat:'fumant' } };

// ---------------------------------------------------------------- la partie
let DID4 = 0;
function melange4(a, rng) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
const tire4 = (D, a) => a[Math.floor(D.rng() * a.length)];
// opts (lot A) : { savoir:{ degats, fleau, porte, pc } } = le crochet du SAVOIR DE LA GARDE (lot C, bonus permanents) ; { mon } = × la vie des monstres (le palier)
function nouvelleDefense4(heros, rng, sansFin, opts) {
  rng = rng || Math.random; opts = opts || {};
  const D = { v4:true, heros: HEROS4[heros] ? heros : 'maelle', rng, sansFin:!!sansFin, porte:DEF4.porte, porteMax:DEF4.porte, pc:DEF4.pcDepart, des:[], relance:0, lanceT:0,
    rempart:Array(9).fill(null), monstres:[], vague:0, pas:0, tour:0, jauge:0, kills:0, killsPC:0, log:[], fx:[], fini:null,
    terrain:{}, nuages:{}, reliques:[], cartes:[], ordres:[], ordre:null, chaine:0, roue:[], file:[], meteo:'clair', parades:0, serie:0,
    deplace:false, stats:{ reactions:{ vapeur:0, electro:0, nuage:0, cristaux:0 }, chaineMax:0, roues:0, parades:0, rates:0, feuCroise:0, series:0, pouvoirs:0, ordres:0, specs:0, tuiles:0 } };
  if (D.heros === 'aldric') { D.porte += 2; D.porteMax += 2; }
  D.boss3 = tire4(D, ['colosse', 'roios', 'roihiver']);                       // le boss de la vague 3 (le Titan garde la vague 6)
  D.savoir = Object.assign({ degats:1, fleau:1, porte:0, pc:0 }, opts.savoir || {});
  if (D.savoir.porte) { D.porte += D.savoir.porte; D.porteMax += D.savoir.porte; } if (D.savoir.pc) D.pc += D.savoir.pc;
  D.mon = opts.mon || 1;                                                       // le palier : × la vie des monstres
  savoirDebut4(D, opts);
  apparitions4(D); debutTour4(D); return D;
}
// =============================================================================================== 📚 LE SAVOIR DE LA GARDE (lot C, 30/11) : les effets dans la Défense
// D.savoir = SAVOIR.effets('defense') (savoir-garde.js) ; vide dans les modes à chances égales. Rien ici ne change une partie sans Savoir.
const sv4 = (D, k) => (D.savoir && D.savoir[k]) || 0;
// les cases dorées du « Chantier en plus » : 9, 10, 11 = une case de plus DEVANT le rempart sur le chemin 0, 1, 2
const caseOk4 = (D, c) => c < 9 || ((D.orCols || []).includes(c - 9) && c !== D.geanteCase);
function savoirDebut4(D, opts) {
  const S = D.savoir; if (!S || !S.actif) return;
  if (!D.sansFin && S.aguerri > 1) { D.mon *= S.aguerri; log4(D, `📚 Garde aguerrie : ton Savoir est grand, les monstres aussi (+${Math.round((S.aguerri - 1) * 100)} % de vie).`); }
  if (S.chantier) { D.orCols = typeof SAVOIR !== 'undefined' ? SAVOIR.chemins(S.chantier, 3) : [[], [1], [0, 2], [0, 1, 2]][S.chantier]; while (D.rempart.length < 12) D.rempart.push(null); }
  D.deplLibres = S.deplLibres || 0; D.relB = S.relances || 0; D.faces = S.faces || 0; D.veteransA = S.veterans || 0;
  // un DÉPART AVANCÉ (vague 10, 20, 30) : on saute les vagues, avec un budget à placer soi-même (D.prep) avant que la vague parte
  if (opts.depart && D.sansFin) { const B = opts.budget || {}; D.vague = opts.depart - 1; D.vDepart = opts.depart - 1; D.xpDes = opts.depart - 1;
    D.prep = { tours:B.tours || 8, niveaux:B.niveaux || 40 }; D.pc = Math.min(DEF4.pcMax, B.pc || D.pc); if (B.porte) { D.porte = Math.min(D.porte, B.porte + (S.porte || 0)); }
    log4(D, `🚩 Départ à la vague ${opts.depart} : ${D.prep.tours} tours et ${D.prep.niveaux} niveaux à placer comme tu veux, puis « Lancer la vague ».`); }
}
// les tours de VÉTÉRANS : une tour niveau 2 offerte (sans dé ni PC), posée où le joueur veut
function poseVeteran4(D, v, c) { if (!(D.veteransA > 0)) return 'Plus de tour de vétérans.'; if (!SORTES4[v]) return 'Choisis une sorte.'; if (D.rempart[c] || !caseOk4(D, c)) return 'Choisis une case libre.';
  D.veteransA--; const nv = 1; D.rempart[c] = { id:++DID4, v, niv:nv, tmp:0, et:0 }; log4(D, `🎖 Tour de vétérans : ${SORTES4[v].n} niveau ${nv}.`); fx4(D, { t:'batit', c }); }
// le DÉPART AVANCÉ : bâtir (1 tour du budget) et monter (1 niveau du budget) sans dé ni PC, puis lancer
function prepBatir4(D, v, c) { const P = D.prep; if (!P) return 'Pas de préparation.'; if (D.rempart[c] || !caseOk4(D, c)) return 'Choisis une case libre.'; if (P.tours <= 0) return 'Plus de tour à poser : monte les tiennes.'; if (P.niveaux <= 0) return 'Plus de niveau à placer.';
  P.tours--; P.niveaux--; D.rempart[c] = { id:++DID4, v, niv:1, tmp:0, et:0 }; fx4(D, { t:'batit', c }); }
function prepMonte4(D, c, n) { const P = D.prep, t = D.rempart[c]; if (!P || !t) return 'Choisis une tour.'; n = Math.min(n || 1, P.niveaux); if (n <= 0) return 'Plus de niveau à placer.'; P.niveaux -= n; monte4(D, c, n); }
function prepFin4(D) { if (!D.prep) return; const r = D.prep; D.prep = null; log4(D, `🚩 Le rempart est prêt${r.niveaux ? ` (${r.niveaux} niveau${r.niveaux > 1 ? 'x' : ''} non placé${r.niveaux > 1 ? 's' : ''})` : ''} : la vague ${D.vague + 1} part !`); }
// FACE AU CHOIX : changer la face d'un dé libre (n fois par partie)
function choisirFace4(D, d, v) { if (!(D.faces > 0)) return 'Plus de face au choix.'; if (!okDe4(D, d)) return 'Choisis un dé libre.'; if (!(v >= 1 && v <= 6)) return 'Choisis une face.'; D.faces--; d.v = v; log4(D, `🎯 Face au choix : le dé devient un ${v}.`); }
// MÉTÉO APPRIVOISÉE : la météo de la vague suivante, choisie parmi 2, 3 ou toutes
function choisirMeteo4(D, k) { const f = D.file[0]; if (!f || f.type !== 'meteo') return 'Pas de météo à choisir.'; if (!f.opts.includes(k)) return 'Choisis une des météos proposées.'; D.file.shift(); D.meteoSuiv = k; log4(D, `🌦 Météo apprivoisée : la prochaine vague sera ${METEO4[k].e} ${METEO4[k].n}.`); }
// PARI DE MOUSTACHE : « aucun monstre ne touche la porte pendant cette vague »
function parier4(D, oui) { const f = D.file[0]; if (!f || f.type !== 'pari') return 'Pas de pari.'; D.file.shift(); if (oui) { D.pari = { v:D.vague, rate:false }; log4(D, '🐱 Pari de Moustache : aucun monstre ne touchera la porte pendant cette vague !'); } }
function resoutPari4(D) { const p = D.pari; if (!p) return; D.pari = null; if (p.rate) { log4(D, '🐱 Pari perdu : un monstre a touché la porte.'); fx4(D, { t:'pari', ok:false }); return; }
  const g = sv4(D, 'pariGain'); gainPC4(D, g, '🐱 pari gagné'); D.stats.paris = (D.stats.paris || 0) + 1; log4(D, `🐱 Pari gagné : +${g} PC !`); fx4(D, { t:'pari', ok:true, n:g }); }
// LA TOUR GÉANTE (sommet du Bâtisseur) : deux tours voisines de niveau 8 ou plus, une fois par partie
const GEANTE_NIV4 = 8;
function geantePossible4(D, a, b) { if (!sv4(D, 'geante') || D.geanteFaite) return false; const ta = D.rempart[a], tb = D.rempart[b];
  return !!(ta && tb && a !== b && ta.niv >= GEANTE_NIV4 && tb.niv >= GEANTE_NIV4 && voisins4(a).includes(b)); }
function geantesDe4(D, a) { return D.rempart.map((t, b) => geantePossible4(D, a, b) ? b : -1).filter(b => b >= 0); }
function geante4(D, a, b) { if (!geantePossible4(D, a, b)) return `Il faut deux tours voisines de niveau ${GEANTE_NIV4} ou plus (une fois par partie).`;
  const ta = D.rempart[a], tb = D.rempart[b]; ta.geante = true; ta.niv = Math.max(ta.niv, tb.niv) + 2; ta.et = Math.max(ta.et || 0, tb.et || 0); ta.spec = ta.spec || tb.spec;
  D.rempart[b] = null; D.geanteCase = b; D.geanteDe = a; D.geanteFaite = true; D.stats.geante = 1;
  log4(D, `🏰 LA TOUR GÉANTE se dresse sur deux cases (niveau ${ta.niv}) : elle tire sur les 3 chemins !`); fx4(D, { t:'geante', c:a, b }); }
// le coup de pied de la géante : un tour sur trois, le monstre le plus avancé (ordinaire : il tombe ; boss : 15 % de sa vie)
function piedGeante4(D) { const c = D.rempart.findIndex(t => t && t.geante); if (c < 0 || D.tour % 3) return;
  const m = avances4(D)[0]; if (!m) return; const M = MONSTRES4[m.t]; fx4(D, { t:'pied', c, id:m.id });
  log4(D, `🦶 La tour géante écrase ${M.n} d’un coup de pied !`); blesse4(D, m, M.boss ? Math.round(m.pvMax * (M.fleau ? .03 : .06)) : m.elite ? Math.round(m.pvMax * .3) : m.pv + 1, true, { pied:true }); }
// LE DÉ FOU (sommet du Joueur de dés) : une fois par vague ; face 1 à 6 (voir SAVOIR.DE_FOU)
const deFouPret4 = D => !!sv4(D, 'deFou') && !D.fini && !D.prep && D.deFouV !== D.vague;
function deFou4(D, face) {
  if (!deFouPret4(D)) return 'Le dé fou attend la prochaine vague.'; D.deFouV = D.vague; face = face || 1 + Math.floor(D.rng() * 6); D.mod = D.mod || {}; D.stats.deFou = (D.stats.deFou || 0) + 1;
  const pm = puissanceMoy4(D), vivants = () => D.monstres.filter(m => !m.sous);
  if (face === 1) { D.mod.danse = true; log4(D, '💃 Dé fou : les monstres dansent tout ce tour au lieu d’avancer !'); }
  else if (face === 2) { for (let i = 0; i < 6; i++) { const L = vivants(); if (!L.length) break; const m = tire4(D, L); fx4(D, { t:'mini', id:m.id }); blesse4(D, m, pm, false, { mini:true }); } log4(D, '🏹 Dé fou : une pluie de mini-tours tire 6 fois, puis s’envole.'); }
  else if (face === 3) { const m = vivants().sort((a, b) => b.pv - a.pv)[0]; if (m) { fx4(D, { t:'boulet', id:m.id }); blesse4(D, m, Math.round(.3 * Math.min(m.pvMax, 3 * pvStd4(D))) + 2 * pm, true, { boulet:true }); } log4(D, '🐱 Dé fou : Moustache en boulet de canon !'); }
  else if (face === 4) { vivants().filter(m => !MONSTRES4[m.t].boss).sort((a, b) => b.row - a.row).slice(0, 3).forEach(m => { m.envers = 2; m.intent = null; fx4(D, { t:'envers', id:m.id }); }); log4(D, '🔄 Dé fou : trois monstres changent de camp et repartent à l’envers !'); }
  else if (face === 5) { D.trampo = 1; log4(D, '🤸 Dé fou : la porte devient un trampoline pour le prochain monstre.'); }
  else { D.mod.x2 = true; log4(D, '✨ Dé fou : tous tes dégâts ×2 pendant ce tour !'); }
  fx4(D, { t:'defou', face }); return face;
}
const log4 = (D, t) => { D.log.unshift(t); if (D.log.length > 150) D.log.length = 150; (D.jc = D.jc || []).push(t); if (D.jc.length > 4000) D.jc.splice(0, D.jc.length - 4000); }; // 30/11 : D.jc = journal complet, dans l'ordre, pour le carnet
const fx4 = (D, e) => { D.fx.push(e); };
const col4 = c => c % 3, rang4 = c => Math.floor(c / 3);
const voisins4 = c => c >= 9 ? [c - 9] : [c - 3, c + 3, col4(c) > 0 ? c - 1 : -1, col4(c) < 2 ? c + 1 : -1].filter(x => x >= 0 && x < 9).concat(c < 3 ? [c + 9] : []); // lot C : 9-11 = les cases dorées, devant la rangée 0
const libres4 = D => D.des.filter(d => !d.pose);
const tete4 = (D, col, sauf) => D.monstres.filter(m => m.col === col && m !== sauf && !m.sous).sort((a, b) => b.row - a.row || a.id - b.id)[0];
// un coup « en % de la vie d'un monstre ordinaire » de la vague (Ultime, cartes) : il suit l'échelle, comme tout le reste
const dgU4 = (D, pct) => Math.max(1, Math.round(pct / 100 * pvStd4(D)));
// la part « en % de la vie » d'une réaction (plafonnée à 3 monstres ordinaires : un boss ne fond pas en 5 vapeurs)
const pctVie4 = (D, m, pct) => Math.round(pct * Math.min(m.pvMax, 3 * pvStd4(D)));
// ◆ LES PC, LISIBLES (30/11, l'utilisateur : « jamais corrects ») : chaque gain et chaque dépense est noté avec sa raison et s'affiche à l'écran
function gainPC4(D, n, raison) { if (!n) return 0; const av = D.pc; D.pc = Math.max(0, n > 0 ? Math.min(DEF4.pcMax, D.pc + n) : D.pc + n); const g = D.pc - av;
  (D.pcT = D.pcT || []).push({ n:g, voulu:n, r:raison }); if (g || n > 0) fx4(D, { t:'pc', n:g, plein:n > 0 && g < n, r:raison }); return g; }
const pcDe4 = n => n === 1 ? 'PC' : 'PC';
const recharge4 = D => D.reliques.includes('rapide') ? 2 : DEF4.recharge;

function debutTour4(D) {
  // le RELEVÉ des PC du tour qui finit, dans le journal (d'où ils viennent, où ils sont partis)
  if (D.pcT && D.pcT.length) { const g = D.pcT.filter(x => x.n > 0), p = D.pcT.filter(x => x.n < 0), perdu = D.pcT.filter(x => x.voulu > x.n && x.voulu > 0).reduce((a, x) => a + x.voulu - x.n, 0);
    log4(D, `◆ PC du tour ${D.tour} : ${[...g.map(x => `+${x.n} ${x.r}`), ...p.map(x => `${x.n} ${x.r}`)].join(' · ') || 'rien'}${perdu ? ` · ${perdu} perdu${perdu > 1 ? 's' : ''} (${DEF4.pcMax} au plus)` : ''} → il t’en reste ${D.pc}.`); }
  D.pcAvant = D.pcT || []; D.pcT = [];
  D.tour++; D.chaine = 0; D.reactT = 0; D.roueGain = 0;
  if (D.tour > 1) gainPC4(D, DEF4.pcTour, 'nouveau tour');
  D.des = Array.from({ length:5 }, (_, i) => ({ i, v:1 + Math.floor(D.rng() * 6), pose:false }));
  if (D.doreV != null && D.doreV === D.vague && D.doreFait !== D.vague) { D.doreFait = D.vague; D.des[0].dore = true; log4(D, '🌟 Dé doré : un de tes dés compte pour 2 niveaux ce tour.'); }
  D.relance = DEF4.relances; D.deplace = false; D.ordre = null; D.mod = {};
  D.rempart.forEach(t => { if (t) t.tmp = 0; });
  if (D.monstres.some(m => MONSTRES4[m.t].blizzard)) { const d = D.des[Math.floor(D.rng() * 5)]; d.gele = true; log4(D, '🧊 Le blizzard du Roi de l’Hiver gèle un de tes dés (il ne sert plus qu’à être vendu, ou dégelé pour 1 PC).'); }
  // les ordres : tous les ordres communs (1 PC) + celui du héros quand il est rechargé (gratuit, un tour sur trois)
  const oh = (D.ordreH || 0) <= D.tour; D.ordres = [...(oh ? [ORDRE_HEROS4[D.heros]] : []), ...ORDRES_COMMUNS4];
  intentions4(D);
  log4(D, `— Tour ${D.tour}`);
}
// 🎲 le lancer est montré à l'écran : les dés sont tirés en début de tour, mais cachés tant que le joueur n'a pas lancé
function lancer4(D) { if (D.lanceT === D.tour) return 'Déjà lancés.'; D.lanceT = D.tour; log4(D, `🎲 ${D.des.map(d => d.v).join(' · ')}`); }
const lances4 = D => D.lanceT === D.tour;

// ---------------------------------------------------------------- les coups annoncés
function intentions4(D) {
  for (const m of D.monstres) {
    const M = MONSTRES4[m.t]; m.intent = null; if (m.sous) continue;
    const tours = [0, 1, 2].map(r => r * 3 + m.col).concat(D.orCols ? [9 + m.col] : []).filter(c => D.rempart[c]);
    let k = null;
    if (M.titan) k = 'fond';
    else if (M.releve) k = D.tour % 2 === 0 ? 'renfort' : (tours.length ? 'frappe' : null);
    else if (M.boss) k = tours.length ? 'frappe' : null;
    else if (m.elite || m.chef) k = tire4(D, [...(tours.length ? ['frappe', 'frappe'] : []), 'saut', 'fonce', ...(M.renfort ? ['renfort'] : [])]);
    else if (M.frappeur && tours.length && D.rng() < .5) k = 'frappe';
    else if (M.renfort && D.rng() < .35) k = 'renfort';
    else if (M.charge && D.rng() < .3) k = 'fonce';
    if (!k) continue;
    m.intent = { k };
    if (k === 'frappe' || k === 'fond') { if (!tours.length) { m.intent = null; continue; } const c = tours.sort((a, b) => D.rempart[b].niv - D.rempart[a].niv || rang4(a) - rang4(b))[0]; m.intent.c = c; m.intent.tid = D.rempart[c].id; }
  }
}
// un coup est paré si le monstre est gelé, électrocuté ce tour (étourdi), ou si la tour visée n'est plus là
function pare4(D, m) {
  if (!m.intent) return null;
  if (m.etat === 'gele' && !MONSTRES4[m.t].boss) return '❄ gelé';
  if (m.electrise === D.tour) return '⚡ étourdi';
  if ((m.intent.k === 'frappe' || m.intent.k === 'fond') && !(D.rempart[m.intent.c] && D.rempart[m.intent.c].id === m.intent.tid)) {
    // la tour a été déplacée : si elle est encore sur son chemin, il la poursuit ; sinon, il frappe dans le vide
    const c = D.rempart.findIndex(t => t && t.id === m.intent.tid);
    if (c >= 0 && col4(c) === m.col) { m.intent.c = c; return null; }
    return '🧭 tour déplacée';
  }
  return null;
}
function resoutIntentions4(D) {
  for (const m of [...D.monstres]) {
    if (!m.intent || !D.monstres.includes(m)) continue;
    const I = INTENTS4[m.intent.k], M = MONSTRES4[m.t], p = pare4(D, m);
    if (p) { D.parades++; D.serie++; D.stats.parades++; gainPC4(D, 1, '🛡 parade'); gagneJauge4(D, 1);
      log4(D, `🛡 Parade ! ${M.n} rate « ${I.n} » (${p}) : +1 PC.`); fx4(D, { t:'parade', id:m.id, raison:p });
      if (D.serie >= 3) { D.serie = 0; D.stats.series++; gainPC4(D, 2, '🛡🛡🛡 série de parades'); gagneJauge4(D, 2); log4(D, '🛡🛡🛡 Série de parades : +2 PC et +2 à la jauge !'); fx4(D, { t:'serie' }); }
      m.intent = null; continue; }
    D.serie = 0; D.stats.rates++;
    if (m.intent.k === 'frappe' || m.intent.k === 'fond') { const t = D.rempart[m.intent.c]; const n = m.intent.k === 'fond' ? 2 : 1;
      t.niv -= n; log4(D, `${I.e} ${M.n} frappe ${SORTES4[t.v].n.toLowerCase()} : −${n} niveau${n > 1 ? 'x' : ''}${t.niv <= 0 ? ' (détruite)' : ''}.`); fx4(D, { t:'frappeTour', id:m.id, c:m.intent.c });
      if (t.niv <= 0) D.rempart[m.intent.c] = null; }
    else if (m.intent.k === 'renfort') { const n = M.boss ? 2 : 1, cols = M.releve ? [0, 1, 2].filter(c => c !== m.col) : [m.col];
      for (let i = 0; i < n; i++) { const t = M.releve ? 'squelette' : 'gobelin'; ajouteMonstre4(D, t, cols[i % cols.length], false); }
      log4(D, `📯 ${M.n} appelle des renforts.`); fx4(D, { t:'renfort', id:m.id }); }
    else if (m.intent.k === 'saut') { m.bonusPas = 2; log4(D, `🦘 ${M.n} bondit.`); }
    else if (m.intent.k === 'fonce') { m.bonusPas = 2; m.fonce = true; log4(D, `💨 ${M.n} fonce vers la porte !`); }
    m.intent = null;
  }
}

// ---------------------------------------------------------------- la puissance d'une tour
function puissance4(D, c, t) {
  const n = baseNiv4(t.niv);
  let mul = SORTES4[t.v].mul * (1 + DEF4.etoile * (t.et || 0)) * (1 + (t.tmp || 0)) * Math.pow(EVEIL4, eveilDe4(t)) * ((D.savoir && D.savoir.degats) || 1);
  // les passifs des héros : en POURCENTAGE (ils suivent l'échelle, comme tout le reste)
  if (D.heros === 'maelle' && t.v >= 4) mul *= 1.2;
  if (D.heros === 'oria' && rang4(c) === 2) mul *= 1.25;
  if (D.heros === 'zephine' && t.v <= 3) mul *= 1.15;
  const col = col4(c), md = D.mod || {};
  if (md.concentre === col) mul *= 1.5;
  if (md.cor) mul *= 1.5; if (md.cri) mul *= 1.3; if (md.x2) mul *= 2;
  if (md.vue && rang4(c) === 2) mul *= 1.8;
  const aut = autel4(D, col); if (aut) mul *= aut;
  return Math.max(1, Math.round(n * mul * ech4(D)));
}
// les autels d'un chemin (+15 % chacun, Sanctuaire : +40 %)
function autel4(D, col) { const T0 = D.terrain[cleT4(0, col)]; if (T0 && T0.allee) return T0.k === 'autel' ? DEF4.autelAllee : 0; let m = 1; for (let r = 0; r < DEF4.chemin; r++) { const T = D.terrain[cleT4(r, col)]; if (T && T.k === 'autel') m *= groupe4(D, r, col) ? 1.4 : 1.15; } return m > 1 ? m : 0; }

// ---------------------------------------------------------------- les dégâts
function gagneJauge4(D, n) { D.jauge = Math.min(DEF4.jaugeMax + 4, D.jauge + n); }
function blesse4(D, m, n, perce, src) {
  if (!m || !D.monstres.includes(m) || n <= 0) return 0;
  const M = MONSTRES4[m.t];
  
  if (D.mod && D.mod.benir && (M.boss || m.elite) && src && src.tour) n *= 1.4;
  let r = Math.round(n * ((M.armure || m.capa === 'blinde') && !perce ? 1 - DEF4.armure : 1));
  if (r < 1) r = 1;
  m.pv -= r; fx4(D, { t:'touche', id:m.id, n:r, fort:r >= m.pvMax * .3 || !!(src && src.reac), reac:!!(src && src.reac), x2:!!(D.mod && D.mod.x2) });
  if (M.fleau && !m.brise && sv4(D, 'brise')) { m.brise = true; fx4(D, { t:'brise4', id:m.id }); log4(D, '💥 Brise-Fléau : le Fléau n’est plus immunisé aux états !'); }
  if (src && src.tour && !src.pouv && !src.reac && D.statsTir) { D.statsTir.n++; D.statsTir.s += r; }
  if (src && src.tid) { m.tireurs = m.tireurs || []; if (!m.tireurs.includes(src.tid)) m.tireurs.push(src.tid); }
  if (src && src.grace && m.pv > 0 && m.pv < m.pvMax * .2 && !M.boss) { m.pv = 0; fx4(D, { t:'grace', id:m.id }); }
  if (m.pv > 0 && M.fuit && !m.fuite && r > 0) { const vs = [m.col - 1, m.col + 1].filter(c => c >= 0 && c <= 2); if (vs.length) { m.col = tire4(D, vs); m.fuite = true; fx4(D, { t:'fuit', id:m.id }); } }
  if (m.pv <= 0) meurt4(D, m);
  return r;
}
function meurt4(D, m) {
  const M = MONSTRES4[m.t];
  D.monstres = D.monstres.filter(x => x !== m); D.kills++; gagneJauge4(D, 1);
  if (++D.killsPC >= DEF4.killsPC) { D.killsPC = 0; gainPC4(D, 1, `${DEF4.killsPC} monstres abattus`); }
  fx4(D, { t:'mort', id:m.id, boss:!!M.boss, mt:m.t });
  // ✖ FEU CROISÉ : trois tours différentes ont touché le même monstre ce tour
  if ((m.tireurs || []).length >= 3 && m.tirT === D.tour) { D.stats.feuCroise++; gagneJauge4(D, 1); log4(D, `✖ Feu croisé sur ${M.n} (${m.tireurs.length} tours) : +1 à la jauge.`); fx4(D, { t:'feuCroise', id:m.id, n:m.tireurs.length }); }
  if (m.etat === 'gele' && D.reliques.includes('eclatGivre')) D.monstres.filter(x => x.col === m.col && Math.abs(x.row - m.row) <= 1).forEach(x => element4(D, x, 'givre', 0, null, 3));
  if (m.etat === 'empoisonne' && aSpec4(D, 'peste')) { const o = D.monstres.filter(x => !MONSTRES4[x.t].antiPoison).sort((a, b) => (Math.abs(a.row - m.row) + Math.abs(a.col - m.col)) - (Math.abs(b.row - m.row) + Math.abs(b.col - m.col)))[0];
    if (o) { element4(D, o, 'poison', m.dotP || 5, null, 3); fx4(D, { t:'peste', de:m.id, id:o.id }); } }
  log4(D, `${M.e} ${M.n} tombe.`);
  if (M.boss && !M.fleau) D.stats.boss = (D.stats.boss || 0) + 1;
  if (M.boss && D.sansFin && !M.fleau) D.pointSauv = D.vague + (D.pas ? 1 : 0);
  if (M.fleau) { D.stats.fleaux = (D.stats.fleaux || 0) + 1; log4(D, '☄ LE FLÉAU EST ABATTU !'); fx4(D, { t:'fleauTombe', id:m.id }); }
  if ((M.boss && !M.fleau) || m.chef) { const o = tirageReliques4(D); log4(D, M.boss ? `🏆 ${M.n} est vaincu !` : '👑 Le chef de vague tombe !');
    if (o.length) D.file.push({ type:'relique', opts:o, carte:true, boss:M.boss ? m.t : null, chef:!M.boss }); else if (D.cartes.length < 3) D.cartes.push(tire4(D, Object.keys(CARTES4))); }
  verifieFin4(D);
}
// applique un ÉLÉMENT à un monstre : une réaction de la roue, sinon son état
function element4(D, m, el, pw, src, prof) {
  if (!m || !D.monstres.includes(m) || !el) return;
  const M = MONSTRES4[m.t]; prof = prof || 0;
  if (m.immun === el || (M.fleau && !(sv4(D, 'brise') && m.brise))) { fx4(D, { t:'resiste', id:m.id, e:M.fleau ? '🚫' : ELEMS4[el].e }); return; }
  if (el === 'poison' && M.antiPoison) { fx4(D, { t:'resiste', id:m.id, e:'🚫☠' }); return; }
  let k = reactionDe4(m.etat, el);
  if (!k && el === 'feu' && m.etat === 'mouille' && D.reliques.includes('poudre')) k = 'vapeur';
  if (!k && el === 'foudre' && m.etat === 'gele' && D.reliques.includes('paratonnerre')) k = 'cristaux';
  // la forêt s'embrase au contact du feu
  if (el === 'feu') { const T = D.terrain[cleT4(m.row, m.col)]; if (T && T.k === 'foret' && !m.vol && prof < 2) incendie4(D, m.row, m.col, pw, prof, m); }
  if (k && prof < 6) return reagit4(D, m, k, pw, src, prof);
  if (el === 'givre') {
    if (M.titan) { m.etat = 'mouille'; m.etatT = DEF4.etatT; fx4(D, { t:'etat', id:m.id, e:'mouille' }); return; }
    if (M.boss) return;
    if (M.nonGel) { if (!m.reculeG) { m.row = Math.max(0, m.row - 1); m.reculeG = true; fx4(D, { t:'recule', id:m.id }); } return; }
  }
  const e = ELEMS4[el].etat; if (!e) return;
  if (m.etat !== e) fx4(D, { t:'etat', id:m.id, e });
  m.etat = e; m.etatT = DEF4.etatT + (e === 'gele' && glacier4(D, m) ? 1 : 0);
  if (e === 'fumant') m.dotF = Math.max(m.dotF || 0, Math.round(pw * .3));
  if (e === 'empoisonne') m.dotP = Math.max(m.dotP || 0, Math.round(pw * .5));
}
const glacier4 = (D, m) => { const T = D.terrain[cleT4(m.row, m.col)]; return T && T.k === 'lac' && groupe4(D, m.row, m.col); };
function incendie4(D, r, col, pw, prof, sauf) {
  const f = groupe4(D, r, col) ? 2 : 1; fx4(D, { t:'incendie', r, col });
  D.monstres.filter(x => x.row === r && x.col === col && !x.vol && !x.sous).forEach(x => { blesse4(D, x, Math.round(pw * .5 * f), false); if (x !== sauf && D.monstres.includes(x) && x.etat !== 'gele') element4(D, x, 'feu', pw, null, (prof || 0) + 2); });
}
// une RÉACTION de la roue : gros effet, compteur de chaîne, l'état qui prépare la suivante
function reagit4(D, m, k, pw, src, prof) {
  const R = REACT4[k], M = MONSTRES4[m.t], row = m.row, col = m.col;
  const deb = !!(src && src.deborde); // lot C : la réaction du chaudron ne compte ni pour la chaîne ni pour la roue
  if (!deb) D.chaine++; D.reactT = (D.reactT || 0) + 1; D.stats.reactions[k]++; D.stats.chaineMax = Math.max(D.stats.chaineMax, D.chaine);
  const pas = D.reliques.includes('echo') ? .4 : DEF4.chaine;
  let mul = Math.max(1 + sv4(D, 'chaineDep'), 1 + pas * Math.min(D.chaine - 1, DEF4.chaineMax)) * (m.faible === k ? 2 : 1) * (sv4(D, 'reacMul') || 1) * ((src && src.deborde) || 1); // la chaîne plafonne (×2 à la 6e réaction ; ×3 avec l'Écho) ; lot C : Chaîne courte, Flacons ouverts, Chaudron
  if (!deb && !D.roue.includes(k)) D.roue.push(k);
  fx4(D, { t:'reaction', k, id:m.id, row, col, chaine:D.chaine, faible:m.faible === k });
  log4(D, `${R.e} ${R.n} sur ${M.n}${D.chaine > 1 ? ` · chaîne ×${D.chaine}` : ''}${m.faible === k ? ' · point faible !' : ''}`);
  if (!deb && D.reliques.includes('roueFolle') && (D.roueGain || 0) < 2) { D.roueGain = (D.roueGain || 0) + 1; gainPC4(D, 1, '🎡 Roue folle'); }
  const laisse = x => { if (!D.monstres.includes(x)) return; const e = R.laisse; const XM = MONSTRES4[x.t];
    if (e === 'gele' && (XM.boss || XM.nonGel)) { x.etat = null; return; }
    x.etat = e; x.etatT = DEF4.etatT; if (e === 'fumant') x.dotF = Math.max(x.dotF || 0, Math.round(pw * .3)); if (e === 'empoisonne') x.dotP = Math.max(x.dotP || 0, Math.round(pw * .5)); };
  const specT = src && src.spec;
  if (k === 'vapeur') {
    const large = specT === 'mortier' || D.reliques.includes('vapeurLarge'), f = D.reliques.includes('vapeurLarge') ? 1.5 : 1;
    m.etat = null; blesse4(D, m, Math.round((pw * R.mul + pctVie4(D, m, R.pct)) * mul * f), false, { ...(src || {}), reac:true }); laisse(m);
    D.monstres.filter(x => x !== m && ((x.col === col && Math.abs(x.row - row) <= 1) || (x.row === row && (large || Math.abs(x.col - col) === 1)))).forEach(x => { blesse4(D, x, Math.round((pw * R.eclat + pctVie4(D, x, R.pctE)) * mul * f), false, { reac:true }); laisse(x); });
  } else if (k === 'electro') {
    m.etat = null; m.electrise = D.tour; blesse4(D, m, Math.round((pw * R.mul + pctVie4(D, m, R.pct)) * mul), false, { ...(src || {}), reac:true }); laisse(m);
    const deja = new Set([m.id]); let n = R.sauts + (specT === 'chaine' || aSpec4(D, 'chaine') ? 2 : 0) + (D.reliques.includes('conducteur') ? 2 : 0);
    let de = { row, col, id:m.id };
    while (n-- > 0) {
      const cands = D.monstres.filter(x => !deja.has(x.id) && !x.sous && Math.abs(x.row - de.row) + Math.abs(x.col - de.col) <= 2)
        .sort((a, b) => (b.etat === 'mouille') - (a.etat === 'mouille') || (Math.abs(a.row - de.row) + Math.abs(a.col - de.col)) - (Math.abs(b.row - de.row) + Math.abs(b.col - de.col)));
      const o = cands[0]; if (!o) break; deja.add(o.id); fx4(D, { t:'arc', de:de.id, id:o.id });
      o.electrise = D.tour; const mouille = o.etat === 'mouille';
      blesse4(D, o, Math.round((pw * R.saut + pctVie4(D, o, R.pctE)) * mul), false, { reac:true });
      if (D.monstres.includes(o)) { if (mouille && prof < 5) reagit4(D, o, 'electro', pw, null, prof + 1); else laisse(o); }
      de = { row:o.row, col:o.col, id:o.id };
    }
  } else if (k === 'nuage') {
    m.etat = null; const key = cleT4(row, col), tours = R.tours + (D.heros === 'pip' ? 1 : 0) + (D.reliques.includes('nuageTenace') ? 2 : 0);
    const dg = Math.round(pw * R.nuage * mul * (D.heros === 'pip' ? 1.5 : 1));
    D.nuages[key] = { t:Math.max(tours, (D.nuages[key] || {}).t || 0), pw:Math.max(dg, (D.nuages[key] || {}).pw || 0) };
    blesse4(D, m, Math.round((pw * R.mul + pctVie4(D, m, R.pct)) * mul), true, { ...(src || {}), reac:true }); laisse(m);
    D.monstres.filter(x => x !== m && x.row === row && x.col === col).forEach(x => { blesse4(D, x, dg, true); laisse(x); });
  } else if (k === 'cristaux') {
    const f = (D.reliques.includes('cristalPur') ? 2 : 1) * (specT === 'tranchante' ? 2 : 1);
    m.etat = null; blesse4(D, m, Math.round((pw * R.mul + pctVie4(D, m, R.pct)) * mul * f), true, { ...(src || {}), reac:true }); laisse(m);
    D.monstres.filter(x => x !== m && x.col === col && Math.abs(x.row - row) <= 1).forEach(x => { blesse4(D, x, Math.round((pw * R.eclat + pctVie4(D, x, R.pctE)) * mul * f), true, { reac:true }); laisse(x); });
  }
  // 🎡 la roue complète : les 4 réactions dans la même série de tours
  if (ROUE4.every(x => D.roue.includes(x))) { D.roue = []; D.stats.roues++; gainPC4(D, 2, '🎡 la roue a tourné'); gagneJauge4(D, 2); log4(D, '🎡 La roue a tourné : les 4 réactions ! +2 PC et +2 à la jauge.'); fx4(D, { t:'roue' }); }
  // 🫕 LE CHAUDRON QUI DÉBORDE (sommet de l'Alchimiste) : chaque réaction en déclenche une 2e, au hasard, à 70 % (jamais une 3e)
  if (sv4(D, 'chaudron') && !(src && src.deborde) && !D.deborde) { const cible = D.monstres.includes(m) ? m : D.monstres.filter(x => x.col === col && !x.sous)[0];
    if (cible) { const k2 = tire4(D, ROUE4.filter(x => x !== k)); D.deborde = true; D.stats.debords = (D.stats.debords || 0) + 1; fx4(D, { t:'deborde', id:cible.id, k:k2 });
      log4(D, `⚗ Ça déborde ! ${REACT4[k].e} → ${REACT4[k2].e} ${REACT4[k2].n}`); reagit4(D, cible, k2, pw, { ...(src || {}), deborde:.3 }, (prof || 0) + 1); D.deborde = false; } }
}
// un tir de tour (ou de pouvoir) sur un monstre
function frappe4(D, c, t, m, pw, opts) {
  opts = opts || {}; if (!m || !D.monstres.includes(m)) return;
  const S = SORTES4[t.v], spec = t.spec, src = { tour:true, tid:t.id, spec, grace:spec === 'grace', pouv:!!opts.pouv };
  m.tirT = D.tour; fx4(D, { t:'tir', c, id:m.id, v:t.v, pouv:!!opts.pouv });
  let mul = opts.mul || 1;
  // les tours neutres consomment un état
  if (S.neutre === 'archers' && m.etat === 'gele') { mul *= spec === 'elite' ? 3 : 2; m.etat = null; fx4(D, { t:'brise', id:m.id }); }
  else if (S.neutre === 'grande' && (m.etat === 'fumant' || m.etat === 'empoisonne')) { mul *= spec === 'grace' ? 2.5 : 1.6; m.etat = null; fx4(D, { t:'graceE', id:m.id }); }
  if (spec === 'tranchante' && m.etat === 'gele') mul *= 2;
  if (spec === 'elite') mul *= 1.5;
  const row = m.row, col = m.col;
  // l'élément d'abord (la réaction part avec l'état d'avant le tir), puis le tir
  const el = S.el || (S.neutre === 'archers' && D.reliques.includes('flecheGivre') ? 'givre' : null);
  const reagira = el && (reactionDe4(m.etat, el) || (el === 'feu' && m.etat === 'mouille' && D.reliques.includes('poudre')) || (el === 'foudre' && m.etat === 'gele' && D.reliques.includes('paratonnerre')));
  if (el && reagira) element4(D, m, el, pw * mul, src);
  blesse4(D, m, Math.round(pw * mul), !!S.perce, src);
  if (el && !reagira && D.monstres.includes(m)) element4(D, m, el, pw * mul, src);
  if (opts.pouv) return;
  // les effets de la sorte
  if (t.v === 1 && spec === 'hiver') D.monstres.filter(x => x !== m && x.col === col && (x.row === row || x.row === row - 1)).forEach(x => element4(D, x, 'givre', pw * .5, src));
  if (t.v === 2 && spec === 'nuee') { const key = cleT4(row, col); if (!D.nuages[key]) D.nuages[key] = { t:1, pw:Math.round(pw * .3) }; }
  if (t.v === 4) { const ec = spec === 'mortier' ? 1 : S.eclats; D.monstres.filter(x => x !== m && x.col === col && Math.abs(x.row - row) <= 1).forEach(x => { blesse4(D, x, Math.round(pw * ec), false); if (spec === 'flammes') element4(D, x, 'feu', pw, src); }); }
  if (t.v === 5) { const os = [col - 1, col + 1].filter(x => x >= 0 && x <= 2).map(x => tete4(D, x)).filter(Boolean).sort((a, b) => b.row - a.row).slice(0, spec === 'orage' ? 2 : 1);
    os.forEach(o => { fx4(D, { t:'tir', c, id:o.id, v:5, de:m.id }); const r = reactionDe4(o.etat, 'foudre'); if (r) element4(D, o, 'foudre', pw * (spec === 'orage' ? 1 : S.saut), src); blesse4(D, o, Math.round(pw * (spec === 'orage' ? 1 : S.saut)), false, src); if (!r) element4(D, o, 'foudre', pw, src); }); }
  if (t.v === 6 && spec === 'perce') D.monstres.filter(x => x !== m && x.col === col && x.row < row && !x.sous).forEach(x => { fx4(D, { t:'tir', c, id:x.id, v:6 }); blesse4(D, x, Math.round(pw * .5), true, src); });
}
// le tir normal d'UNE tour
function tireTour4(D, c, colG) {
  const t = D.rempart[c]; if (!t || D.fini) return; if (t.geante && colG == null) { [0, 1, 2].forEach(k => tireTour4(D, c, k)); return; } // la tour géante : les 3 chemins
  const col = colG != null ? colG : col4(c);
  const devant = [9 + col, 0, 1, 2].map((r, i) => i ? r * 3 + col : r).find(x => D.rempart[x]);
  const vu = x => x.col === col && !x.sous && !(x.inv && t.v !== 5) && !(MONSTRES4[x.t].vol && devant === c && t.v !== 3);
  const cible = () => { const vs = D.monstres.filter(vu); if (!vs.length) return null;
    if (t.v === 3 && t.spec === 'elite') return vs.sort((a, b) => b.pv - a.pv)[0];
    return (t.v === 3 && vs.find(x => MONSTRES4[x.t].soigne)) || vs.sort((a, b) => b.row - a.row || a.id - b.id)[0]; };
  const pw = puissance4(D, c, t);
  let n = (t.v === 3 ? (t.spec === 'pluie' ? 4 : 2) : 1) * (t.surchT === D.tour ? 3 : 1) * (D.mod && D.mod.double ? 2 : 1);
  const pwT = t.v === 3 && t.spec === 'pluie' ? Math.round(pw * .6) : pw;
  for (let k = 0; k < n; k++) {
    let m = cible(); if (!m || D.fini) break;
    if (t.v === 3 && t.spec === 'pluie') { const vs = D.monstres.filter(vu); m = vs[k % vs.length]; }
    frappe4(D, c, t, m, pwT);
  }
}
// LOT A (30/11, décision de l'utilisateur) : LA SALVE. Les pouvoirs ne partent plus tout seuls : un toucher sur « ✨ Salve (N) » lance
// tous les pouvoirs PRÊTS (tour au niveau 4 ou plus, rechargée), chacun sur sa meilleure cible ; ceux mis en réserve 🔒 attendent ;
// un pouvoir sans cible ne part pas (il reste prêt).
const aCible4 = (D, c, t) => { const col = col4(c), du = D.monstres.filter(m => m.col === col && !m.sous).length; return t.v === 4 ? D.monstres.length > 0 : t.v === 5 ? D.monstres.some(m => !m.sous) : du > 0; };
const pouvoirPret4 = (D, t) => !!t && t.niv >= DEF4.nivVoie && (t.pretT || 0) <= D.tour;
const salvePrets4 = D => D.fini ? [] : D.rempart.map((t, c) => pouvoirPret4(D, t) && !t.garde && !D.gardeTout && aCible4(D, c, t) ? c : -1).filter(c => c >= 0);
function tirePouvoir4(D, c) {
    const t = D.rempart[c]; if (!t || D.fini) return false;
    const col = col4(c), pw = puissance4(D, c, t), duChemin = D.monstres.filter(m => m.col === col && !m.sous);
    let fait = false;
    if (t.v === 1 && duChemin.length) { duChemin.forEach(m => frappe4(D, c, t, m, pw, { pouv:true })); fait = true; }
    else if (t.v === 2 && duChemin.length) { const rs = [0, 1, 2, 3].map(r => [r, duChemin.filter(m => m.row === r).length]).sort((a, b) => b[1] - a[1])[0];
      const key = cleT4(rs[0], col); D.nuages[key] = { t:3 + (D.heros === 'pip' ? 1 : 0), pw:Math.round(pw * .6 * (D.heros === 'pip' ? 1.5 : 1)) }; fx4(D, { t:'nappe', r:rs[0], col }); fait = true; }
    else if (t.v === 3 && duChemin.length) { duChemin.forEach(m => { for (let i = 0; i < 3; i++) frappe4(D, c, t, m, pw, { pouv:true }); }); fait = true; }
    else if (t.v === 4 && D.monstres.length) { let best = null, bn = 0; for (let r = 0; r < DEF4.chemin; r++) for (let k = 0; k < 3; k++) { const n = D.monstres.filter(m => m.col === k && Math.abs(m.row - r) <= 1).reduce((a, m) => a + 1 + (m.etat === 'gele' ? 1 : 0) + (MONSTRES4[m.t].boss ? 2 : 0), 0); if (n > bn) { bn = n; best = [r, k]; } }
      if (best) { fx4(D, { t:'bombe', r:best[0], col:best[1] }); D.monstres.filter(m => m.col === best[1] && Math.abs(m.row - best[0]) <= 1).forEach(m => frappe4(D, c, t, m, pw * 2, { pouv:true })); fait = true; } }
    else if (t.v === 5 && D.monstres.some(m => !m.sous)) { fx4(D, { t:'tempete' }); [...D.monstres].filter(m => !m.sous).forEach(m => frappe4(D, c, t, m, pw, { pouv:true })); fait = true; }
    else if (t.v === 6 && duChemin.length) { duChemin.forEach(m => frappe4(D, c, t, m, pw * 2.5, { pouv:true })); fait = true; }
    if (fait) { t.pretT = D.tour + recharge4(D); D.stats.pouvoirs++; fx4(D, { t:'pouvoir', c, v:t.v }); log4(D, `✨ Pouvoir de ${SORTES4[t.v].n.toLowerCase()} : ${POUV4[t.v].n}.`); }
    return fait;
}
// 30/11 soir (l'utilisateur : menu en demi-cercle sur la tour) : lancer UN seul pouvoir, même s'il est en réserve 🔒
function pouvoirSeul4(D, c) { const t = D.rempart[c]; if (D.fini) return 'Partie finie.'; if (!t) return 'Pas de tour ici.';
  if (!pouvoirPret4(D, t)) return t.niv < DEF4.nivVoie ? 'Une tour gagne son pouvoir au niveau 4.' : `Pouvoir en recharge : encore ${t.pretT - D.tour} tour(s).`;
  if (!aCible4(D, c, t)) return 'Pas de cible pour ce pouvoir maintenant : il attend.';
  fx4(D, { t:'salve', n:1 }); if (!tirePouvoir4(D, c)) return 'Pas de cible pour ce pouvoir maintenant : il attend.'; }
// ce qui peut faire MONTER une tour maintenant (la flèche verte ⬆) : un dé de sa face, une paire, une fusion, une voie à choisir
function ameliorations4(D, c) { const t = D.rempart[c], r = { de:null, paire:null, fusion:-1, voie:false }; if (!t || D.fini) return r;
  r.voie = D.file.some(f => f.type === 'spec' && f.tid === t.id);
  if (lances4(D)) { r.de = libres4(D).find(d => !d.gele && d.v === t.v && D.pc >= coutNiv4(t)) || null;
    const P = paires4(D).find(x => x.v === t.v); if (P && D.pc >= coutNiv4(t)) r.paire = P; }
  r.fusion = D.rempart.findIndex((x, k) => x && k !== c && x.v === t.v && x.niv === t.niv);
  r.ok = !!(r.de || r.paire || r.fusion >= 0 || r.voie); return r; }
function salve4(D) {
  if (D.fini) return 'Partie finie.'; const L = salvePrets4(D); if (!L.length) return 'Aucun pouvoir prêt avec une cible.';
  fx4(D, { t:'salve', n:L.length }); let n = 0; for (const c of L) { if (D.fini) break; if (tirePouvoir4(D, c)) n++; }
  D.stats.salves = (D.stats.salves || 0) + 1; log4(D, `✨ Salve : ${n} pouvoir${n > 1 ? 's' : ''}.`);
}
function tirsTours4(D) {
  D.monstres.forEach(m => { m.reculeG = false; m.fuite = false; m.tireurs = []; });
  for (const r of [0, 1, 2]) for (const col of [0, 1, 2]) { if (D.fini) return; tireTour4(D, r * 3 + col); }
  for (let c = 9; c < D.rempart.length; c++) { if (D.fini) return; tireTour4(D, c); }
  if (!D.fini) piedGeante4(D);
}
function tirs4(D) {
  tirsTours4(D); if (D.fini) return;
  // brûlure, poison, nuages
  [...D.monstres].forEach(m => { if (m.etat === 'fumant' && m.dotF) { fx4(D, { t:'brule', id:m.id }); blesse4(D, m, m.dotF, true); }
    if (D.monstres.includes(m) && m.etat === 'empoisonne' && m.dotP) { fx4(D, { t:'poison', id:m.id }); blesse4(D, m, m.dotP, true); } });
  nuages4(D); if (D.fini) return;
  soins4(D);
}
function nuages4(D) {
  for (const key of Object.keys(D.nuages)) { const N = D.nuages[key], [r, col] = key.split(',').map(Number);
    D.monstres.filter(m => m.row === r && m.col === col && !m.sous).forEach(m => { fx4(D, { t:'nuageT', id:m.id }); const k = reactionDe4(m.etat, 'poison'); if (k) element4(D, m, 'poison', N.pw / .6, null, 4); blesse4(D, m, N.pw + pctVie4(D, m, REACT4.nuage.pctE), true); if (!k) element4(D, m, 'poison', N.pw / .6, null, 4); }); }
}
function soins4(D) {
  const soin = (m, n) => { n = Math.min(Math.round(n), m.pvMax - m.pv); if (n > 0) { m.pv += n; fx4(D, { t:'soin', id:m.id, n }); } };
  D.monstres.forEach(m => { const M = MONSTRES4[m.t], r = M.regen || M.racines || (m.capa === 'regen' ? .06 : 0); if (r && m.etat !== 'empoisonne') soin(m, m.pvMax * r); });
  D.monstres.filter(m => MONSTRES4[m.t].soigne && !m.sous).forEach(ch => D.monstres.filter(x => x !== ch && x.col === ch.col && !MONSTRES4[x.t].boss && x.etat !== 'empoisonne').forEach(x => soin(x, x.pvMax * MONSTRES4[ch.t].soigne)));
}

// ---------------------------------------------------------------- les monstres avancent
const dgM4 = m => m.dg || MONSTRES4[m.t].dg;
function frappePorte4(D, m) {
  const M = MONSTRES4[m.t];
  if (D.trampo && !M.boss) { D.trampo = 0; m.row = 0; m.envers = 0; fx4(D, { t:'trampo', id:m.id }); log4(D, `🤸 Boing ! ${M.n} rebondit sur la porte jusqu’au départ.`); return; }
  if (D.pari) D.pari.rate = true; D.porteTouchee = true; let dg = Math.round(dgM4(m) * (m.fonce ? 1.5 : 1)); if (D.mod && D.mod.porte) dg = Math.ceil(dg / 2); if (M.boss) dg = 999;
  D.monstres = D.monstres.filter(x => x !== m); D.porte -= dg; log4(D, `🚪 ${M.e} ${M.n} frappe la porte : −${M.boss ? 'tout' : dg} PV.`); fx4(D, { t:'porte', n:dg }); verifieFin4(D);
}
function pas4(D, m) { // un pas ; renvoie true s'il s'arrête
  const M = MONSTRES4[m.t]; m.row++;
  if (m.sous && m.row >= 2) { m.sous = false; fx4(D, { t:'surgit', id:m.id }); return true; }
  if (m.row >= DEF4.chemin) { frappePorte4(D, m); return true; }
  if (m.sous) return false;
  if (M.vol) { if (D.terrain[cleT4(m.row, m.col)]) fx4(D, { t:'pasReac', id:m.id, txt:'🦇 vole au-dessus de la tuile' }); return false; }
  const T = D.terrain[cleT4(m.row, m.col)]; if (!T) return false;
  const g = groupe4(D, m.row, m.col);
  if (T.k === 'marais') { if (!m.etat && m.immun !== 'eau') { m.etat = 'mouille'; m.etatT = DEF4.etatT; fx4(D, { t:'etat', id:m.id, e:'mouille' }); } if (g) return true; }
  else if (T.k === 'lac') { if (!T.allee || m.lacCol !== m.col) { m.lacCol = m.col; element4(D, m, 'givre', puissanceMoy4(D), null, 2); } } // 02/12 : l'allée gelée, une fois en y entrant
  else if (T.k === 'lacet' && !M.boss && (m.lacetN || 0) < 2) { m.lacetN = (m.lacetN || 0) + 1; m.lacet = 1 + (g ? 1 : 0); fx4(D, { t:'lacet', id:m.id }); return true; }
  else if (T.k === 'pont' && !M.boss) { const nc = m.col + (T.dir || 1); if (nc >= 0 && nc <= 2 && m.pontT !== D.tour) { m.col = nc; m.pontT = D.tour; fx4(D, { t:'pont', id:m.id }); } }
  return false;
}
// la force moyenne des tours (au moins celle d'une tour niveau 1 : un ordre fait toujours des dégâts, même sans tour)
const puissanceMoy4 = D => { const ts = D.rempart.map((t, c) => t ? puissance4(D, c, t) : 0).filter(Boolean); return Math.max(tirRef4(D, 1), ts.length ? Math.round(ts.reduce((a, b) => a + b, 0) / ts.length) : 0); };
function avance4(D) {
  if (D.mod && D.mod.danse) { D.monstres.forEach(m => { if (!MONSTRES4[m.t].fleau) m.intent = null; fx4(D, { t:'danse', id:m.id }); }); }
  resoutIntentions4(D); if (D.fini) return;
  for (const m of [...D.monstres]) {
    if (!D.monstres.includes(m)) continue; const M = MONSTRES4[m.t];
    if (m.envers > 0) { m.envers--; m.row--; fx4(D, { t:'envers', id:m.id }); if (m.row < 0 || !m.envers) { log4(D, `🔄 ${M.n} part pour de bon.`); meurt4(D, m); } continue; }
    if (D.mod && D.mod.danse && !M.fleau) continue;
    if (M.spectre) m.inv = !m.inv;
    if (M.blizzard) D.monstres.filter(x => x.col === m.col && x !== m).forEach(x => element4(D, x, 'givre', puissanceMoy4(D), null, 3));
    if (M.fleau) { m.colle = 0; m.lacet = 0; }
    if (M.lent) { m.attente = (m.attente || 0) + 1; if (m.attente < M.lent) { m.bonusPas = 0; continue; } m.attente = 0; }
    if (m.colle > 0) { m.colle--; m.bonusPas = 0; continue; }
    if (m.lacet > 0) { m.lacet--; fx4(D, { t:'lacet', id:m.id }); continue; }
    const press = D.monstres.some(x => x !== m && x.col === m.col && x.row > m.row && MONSTRES4[x.t].etendard) ? 1 : 0;
    const T = D.terrain[cleT4(m.row, m.col)], tourbe = T && T.k === 'marais' && groupe4(D, m.row, m.col) ? 1 : 0;
    const gel = m.etat === 'gele' && m.ralentiT !== D.tour - 1; if (gel) m.ralentiT = D.tour; // le gel retire un pas, mais jamais deux tours de suite (sinon un monstre lent ne bougerait plus)
    const vit = M.fleau ? 1 : Math.max(0, M.vit + press + (m.bonusPas || 0) + (m.capa === 'rapide' ? 1 : 0) - (gel ? 1 : 0) - tourbe); m.bonusPas = 0;
    for (let p = 0; p < vit && D.monstres.includes(m) && !D.fini; p++) if (pas4(D, m)) break;
    if (D.fini) return; m.fonce = false;
  }
  // les états s'usent
  D.monstres.forEach(m => { if (m.etat) { m.etatT = (m.etatT || 1) - 1; if (m.etatT <= 0) { m.etat = null; m.dotF = 0; m.dotP = 0; } } });
  // 30/11 (l'utilisateur : « l'état mouillé ne marche pas, j'ai des monstres sur les marais ») : le marais mouille À CHAQUE TOUR tout monstre
  // qui se tient dessus (même arrêté, gelé au pas, pris dans un lacet), dès qu'il n'a plus d'état ; sinon on DIT pourquoi il ne prend pas
  D.monstres.forEach(m => { const T = D.terrain[cleT4(m.row, m.col)]; if (!T || T.k !== 'marais' || m.sous || MONSTRES4[m.t].vol || MONSTRES4[m.t].fleau) return;
    if (m.immun === 'eau') return fx4(D, { t:'pasReac', id:m.id, txt:'💧 immunisé à l’eau' });
    if (!m.etat) { m.etat = 'mouille'; m.etatT = DEF4.etatT; fx4(D, { t:'etat', id:m.id, e:'mouille' }); }
    else if (m.etat !== 'mouille') fx4(D, { t:'pasReac', id:m.id, txt:`💧 le marais ne prend pas : déjà ${ETATS4[m.etat].e} ${ETATS4[m.etat].n}` }); });
  for (const k of Object.keys(D.nuages)) if (--D.nuages[k].t <= 0) delete D.nuages[k];
}

// ---------------------------------------------------------------- les vagues
const bossSF4 = v => BOSS_SF4[Math.floor(v / DEF4.sfBoss) % BOSS_SF4.length];
function vagueSansFin4(D) {
  D.vaguesSF = D.vaguesSF || {};
  if (!D.vaguesSF[D.vague]) {
    const v = D.vague, ks = Object.keys(POOL_SF4), tot = ks.reduce((a, k) => a + POOL_SF4[k], 0);
    const tirage = () => { let x = D.rng() * tot; for (const k of ks) { x -= POOL_SF4[k]; if (x < 0) return k; } return ks[0]; };
    const pElite = Math.min(.2, .06 + .01 * (v - 6)), nb = () => 1 + (D.rng() < Math.min(.9, .5 + .04 * (v - 6)) ? 1 : 0) + (D.rng() < Math.min(.6, .03 * (v - 6)) ? 1 : 0) + (v >= 16 && D.rng() < .3 ? 1 : 0); // monte en douceur après la 6e vague
    const plus = v >= DEF4.sfDur - 1 ? 1 : 0; // vague 20 et plus : un monstre de plus à chaque arrivée
    const base = [0, 1, 2, 3].map(() => Array.from({ length:nb() + plus }, () => tirage() + (D.rng() < pElite ? '*' : '')));
    if ((v + 1) % DEF4.sfBoss === 0) base[0] = [bossSF4(v), ...base[0].slice(0, 2)];   // LOT A : un boss à mécanique toutes les 3 vagues
    if (v >= DEF4.sfFleau - 1) base[1] = ['fleau', ...base[1]];                          // vague 25 et plus : le Fléau
    D.vaguesSF[v] = base;
  }
  return D.vaguesSF[D.vague];
}
function ajouteMonstre4(D, t, col, elite, chef) {
  const M = MONSTRES4[t];
  // la vie : facteur du monstre × le tableau de référence (un boss = 3 à 4 monstres ordinaires)
  const pv = Math.round(M.pv / 10 * pvStd4(D) * (D.mon || 1) * (M.boss ? (DEF4.bossMul || 1) : 1) * (elite || chef ? ELITE4.pv : 1) * (M.fleau ? fleauMul4(D) : 1));
  const m = { id:++DID4, t, pv:Math.max(1, pv), pvMax:Math.max(1, pv), col, row:0, etat:null, etatT:0 };
  if (M.sous) m.sous = true;
  if (elite || chef) { m.elite = true; m.dg = Math.round(M.dg * ELITE4.dg);
    // IDÉE DE CLAUDE : l'élite est IMMUNISÉE à un élément (son effet, jamais les dégâts) et FAIBLE à une réaction (×2)
    m.immun = tire4(D, ['givre', 'feu', 'foudre', 'poison'].filter(e => !(e === 'givre' && M.nonGel) && !(e === 'poison' && M.antiPoison)));
    m.faible = tire4(D, ROUE4.filter(k => REACT4[k].par !== m.immun && REACT4[k].de !== ELEMS4[m.immun].etat)); }
  if (chef) m.chef = true;
  if (D.sansFin && D.vague >= DEF4.sfDur - 1 && !M.boss && !m.elite) { m.capa = tire4(D, Object.keys(CAPAS4)); if (m.capa === 'immun') m.immun = tire4(D, ['givre', 'feu', 'foudre', 'poison']); }
  const me = METEO4[D.meteo]; if (me && me.etat && !M.boss && !(me.etat === 'gele' && M.nonGel)) { m.etat = me.etat; m.etatT = DEF4.etatT + 1; }
  D.monstres.push(m); return m;
}
function apparitions4(D) {
  if (D.vague >= VAGUES4.length && !D.sansFin) return;
  const V = D.vague < VAGUES4.length ? VAGUES4[D.vague] : vagueSansFin4(D);
  if (D.pas === 0) {
    // IDÉE DE CLAUDE : la météo de la vague (à partir de la 2e)
    D.meteo = D.vague === 0 ? 'clair' : D.meteoSuiv || tire4(D, ['clair', 'clair', 'pluie', 'froid', 'canicule']);
    D.meteoSuiv = tire4(D, ['clair', 'clair', 'pluie', 'froid', 'canicule']); // la météo de la vague SUIVANTE, annoncée d'avance
    // lot C : le Savoir. Le pari de la vague d'avant se règle ; Météo apprivoisée : choisir la météo de la suivante ; Pari de Moustache ; dé doré
    resoutPari4(D);
    if (sv4(D, 'meteo')) { const T = ['clair', 'pluie', 'froid', 'canicule'], n = sv4(D, 'meteo') >= 3 ? 4 : sv4(D, 'meteo') + 1, o = [D.meteoSuiv, ...melange4(T.filter(x => x !== D.meteoSuiv), D.rng)].slice(0, n); D.file.push({ type:'meteo', opts:o }); }
    if (sv4(D, 'pari') && !D.prep) D.file.push({ type:'pari' });
    if (sv4(D, 'dore') && (D.vague + 1) % sv4(D, 'dore') === 0) D.doreV = D.vague;
    const b = V.flat().map(x => typeV4(x, D)).find(t => MONSTRES4[t].boss);
    log4(D, `🌊 Vague ${D.vague + 1}${D.sansFin ? '' : ` sur ${VAGUES4.length}`}${b ? ` : ${MONSTRES4[b].n} !` : ''} · ${METEO4[D.meteo].e} ${METEO4[D.meteo].n}`);
    fx4(D, { t:'vague', n:D.vague + 1, boss:b || null, meteo:D.meteo });
  }
  const cols = melange4([0, 1, 2], D.rng);
  (V[D.pas] || []).forEach((x, i) => { const t = typeV4(x, D); ajouteMonstre4(D, t, cols[i % 3], String(x).endsWith('*') && !MONSTRES4[t].boss, String(x).endsWith('!')); });
  D.pas++;
  if (D.pas >= V.length) { D.vague++; D.pas = 0; vagueTenue4(D); if (D.sansFin && D.vague > VAGUES4.length) D.porte = Math.min(D.porteMax, D.porte + DEF4.sfPorte); /* sans fin : la porte reprend un peu à chaque vague (la fin vient de la vie des monstres, pas de l'usure) */ if (D.vague < VAGUES4.length || D.sansFin) D.file.push({ type:'tuile', opts:tirageTuiles4(D) }); }
}
// une vague entièrement arrivée = une « vague tenue » pour les quêtes, le bingo et le calendrier (rang.js), × le palier (paliers.js)
function vagueTenue4(D) {
  if (D.entr || typeof guildeEvt !== 'function' || D.vague <= (D.xpDes || 0)) return; D.xpDes = D.vague;
  try { guildeEvt('defense_vague', 1, Object.assign({ heros:D.av || D.heros, voie:D.heros }, D.gain && typeof Paliers !== 'undefined' ? Paliers.info(D.gain, false) : {})); } catch (e) {}
}
function verifieFin4(D) {
  if (D.fini) return;
  if (D.porte <= 0) { D.porte = 0; D.fini = 'perdu'; log4(D, '💥 La porte est tombée…'); return; }
  if (!D.sansFin && D.vague >= VAGUES4.length && !D.monstres.length) { resoutPari4(D); D.fini = 'gagne'; log4(D, '🏆 La porte a tenu !'); }
}
function finTour4(D) {
  if (D.fini) return 'Partie finie.'; if (D.prep) prepFin4(D);
  if (!lances4(D)) lancer4(D);
  const reste = libres4(D); if (reste.length) { gainPC4(D, reste.length, `${reste.length} dé${reste.length > 1 ? 's' : ''} pas utilisé${reste.length > 1 ? 's' : ''}, vendu${reste.length > 1 ? 's' : ''}`); reste.forEach(d => { d.pose = true; }); }
  D.fx = [];
  tirs4(D); if (D.fini) return;
  avance4(D); if (D.fini) return;
  if (!D.reactT) D.roue = []; // la série de la roue se casse sur un tour sans réaction
  D.maxTours = Math.max(D.maxTours || 0, D.rempart.filter(Boolean).length);
  apparitions4(D); verifieFin4(D); if (D.fini) return;
  debutTour4(D);
}

// ---------------------------------------------------------------- les actions du joueur (renvoient un message d'erreur, ou rien si c'est fait)
const okDe4 = (D, d) => !D.fini && lances4(D) && d && !d.pose && !d.gele;
function batir4(D, d, c) {
  if (!okDe4(D, d)) return d && d.gele ? 'Ce dé est gelé : vends-le (+1 PC) ou dégèle-le (🔥, 1 PC).' : 'Choisis un dé.';
  const t = D.rempart[c]; if (!t && !caseOk4(D, c)) return c === D.geanteCase ? 'La tour géante occupe cette case.' : 'Pas de case ici.';
  if (t && t.v !== d.v) return `Cette ${SORTES4[t.v].n.toLowerCase()} monte avec un dé de ${t.v}.`;
  const cout = t ? coutNiv4(t) : DEF4.coutBatir;
  if (D.pc < cout) return `${t ? 'Monter' : 'Bâtir'} coûte ${cout} PC (vends un dé).`;
  gainPC4(D, -cout, t ? `monter ${SORTES4[t.v].n.toLowerCase()}` : `bâtir ${SORTES4[d.v].n.toLowerCase()}`); d.pose = true;
  if (!t) { D.rempart[c] = { id:++DID4, v:d.v, niv:d.dore ? 2 : 1, tmp:0, et:0 }; log4(D, `${SORTES4[d.v].e} ${SORTES4[d.v].n} bâtie${d.dore ? ' au niveau 2 (🌟 dé doré)' : ''}.`); fx4(D, { t:'batit', c }); return; }
  monte4(D, c, d.dore ? 2 : 1);
}
// une tour monte d'un niveau (sans plafond) ; au niveau 4 : sa voie et son pouvoir ; aux niveaux 10, 15, 20… : un ÉVEIL (moment fort)
function monte4(D, c, n) { const t = D.rempart[c]; if (!t) return false; n = n || 1; const e0 = eveilDe4(t); t.niv += n;
  log4(D, `${SORTES4[t.v].e} ${SORTES4[t.v].n} : niveau ${t.niv}.`); fx4(D, { t:'monte', c, n });
  if (D.heros === 'gorm') voisins4(c).forEach(x => { if (D.rempart[x]) D.rempart[x].tmp += .25; });
  if (t.niv >= DEF4.nivVoie && !t.spec && !D.file.some(f => f.type === 'spec' && f.tid === t.id)) { D.file.unshift({ type:'spec', c, tid:t.id }); if (!t.pretT) t.pretT = D.tour + 1; }
  if (eveilDe4(t) > e0) { log4(D, `🌟 ${SORTES4[t.v].n} s’éveille (niveau ${t.niv}) : +25 % de dégâts, cumulés.`); fx4(D, { t:'eveil', c, n:eveilDe4(t) }); }
  return true; }
// un dé de sa face sur une tour au niveau 4 ou plus peut AUSSI faire une SURCHARGE (3 tirs ce tour, puis 3 tours de recharge) ou une ÉTOILE (2 au plus, +25 % chacune)
function maxi4(D, d, c, k) {
  if (!okDe4(D, d)) return 'Choisis un dé.'; const t = D.rempart[c];
  if (!t || t.v !== d.v || t.niv < DEF4.nivVoie) return 'Il faut une tour au niveau 4 (ou plus) de la même face.';
  if (D.pc < DEF4.coutBatir) return `Il faut ${DEF4.coutBatir} PC.`;
  if (k === 'surcharge') { if ((t.surchP || 0) > D.tour) return `Surcharge en recharge (encore ${t.surchP - D.tour} tour${t.surchP - D.tour > 1 ? 's' : ''}).`; t.surchT = D.tour; t.surchP = D.tour + DEF4.surcharge + 1; log4(D, `⚡ Surcharge : ${SORTES4[t.v].n.toLowerCase()} tire trois fois ce tour.`); }
  else if (k === 'etoile') { if ((t.et || 0) >= DEF4.etoilesMax) return 'Deux étoiles au plus.'; t.et = (t.et || 0) + 1; log4(D, `★ ${SORTES4[t.v].n} : étoile ${t.et}.`); }
  else return 'Choix inconnu.';
  gainPC4(D, -DEF4.coutBatir, k === 'surcharge' ? 'Surcharge' : 'étoile'); d.pose = true; fx4(D, { t:'monte', c });
}
// LOT A (30/11, l'utilisateur : « la paire de dés n'est pas claire, cachée ») : LA PAIRE, SIMPLE : deux dés pareils = +2 niveaux d'un coup
// sur une tour de leur face, pour le prix d'UN niveau. À l'écran, les deux dés brillent ensemble et les tours qu'ils peuvent monter s'allument.
const EVEIL4 = 1.25;
const paireOk4 = (D, ds, t) => !!t && ds.length === 2 && ds[0] !== ds[1] && ds.every(d => okDe4(D, d) && d.v === t.v);
// les paires de la main : { v, des:[d, d] } (deux dés libres, pas gelés, de la même face)
function paires4(D) { if (!lances4(D)) return []; const par = {}; libres4(D).filter(d => !d.gele).forEach(d => { (par[d.v] = par[d.v] || []).push(d); });
  return Object.keys(par).filter(v => par[v].length >= 2).map(v => ({ v:+v, des:par[v].slice(0, 2) })); }
function paire4(D, ds, c) {
  const t = D.rempart[c]; if (!t) return 'Choisis une tour.';
  if (!paireOk4(D, ds, t)) return `Il faut deux dés de ${t.v} (une paire).`;
  const cout = coutNiv4(t); if (D.pc < cout) return `La paire coûte ${cout} PC (un seul niveau payé pour deux) : tu en as ${D.pc}.`;
  gainPC4(D, -cout, `paire sur ${SORTES4[t.v].n.toLowerCase()}`); ds.forEach(d => { d.pose = true; }); D.stats.paires = (D.stats.paires || 0) + 1;
  const dor = ds.some(d => d.dore) ? 1 : 0; log4(D, `🎲🎲 Paire de ${t.v} : ${SORTES4[t.v].n.toLowerCase()} monte de ${2 + dor} niveaux.`); fx4(D, { t:'paire', c }); monte4(D, c, 2 + dor);
}
// 30/11 (l'utilisateur : « la vague est en canicule, la prochaine sera du froid : je voudrais convertir mes tours poison ») :
// CONVERTIR une tour en une autre sorte : elle garde son NIVEAU (au plus 4), perd sa voie et ses étoiles ; coût DEF4.coutConv PC
function convertir4(D, c, v) { const t = D.rempart[c], cout = DEF4.coutConv || 2;
  if (!t || D.fini) return 'Pas de tour ici.'; if (t.geante) return 'La tour géante ne se convertit pas.'; if (!SORTES4[v] || v === t.v) return 'Choisis une autre sorte.'; if (D.pc < cout) return `Convertir coûte ${cout} PC.`;
  D.pc -= cout; const avant = SORTES4[t.v].n; t.v = v; t.niv = Math.min(t.niv, 4); t.spec = null; t.et = 0; t.pretT = 0; t.surchP = 0;
  log4(D, `🔄 ${avant} convertie en ${SORTES4[v].n} niveau ${t.niv} (−${cout} PC).`); fx4(D, { t:'batit', c }); }
function demolir4(D, c) { const t = D.rempart[c]; if (!t || D.fini) return 'Pas de tour ici.'; D.rempart[c] = null; if (t.geante) { D.geanteCase = null; D.geanteDe = null; } const g = 1 + sv4(D, 'macon'); gainPC4(D, g, 'tour démolie'); log4(D, `🔨 ${SORTES4[t.v].n} démolie (+${g} PC).`); fx4(D, { t:'batit', c }); }
const surchargePrete4 = (D, t) => !!t && t.niv >= DEF4.nivVoie && (t.surchP || 0) <= D.tour;
// 03/12 (choix de l'utilisateur) : un dé gelé par le blizzard peut être DÉGELÉ pour 1 PC (sinon il ne sert qu'à être vendu)
function degeler4(D, d) { if (!d || !d.gele || d.pose || !lances4(D)) return 'Choisis un dé gelé.'; if (D.pc < 1) return 'Il faut 1 PC pour le dégeler.'; D.pc -= 1; d.gele = false; log4(D, `🔥 Tu dégèles ton dé de ${d.v} (−1 PC) : il sert de nouveau.`); }
function vendre4(D, ds) { if (!ds.length || ds.some(d => d.pose) || !lances4(D)) return 'Choisis des dés.'; ds.forEach(d => { d.pose = true; }); const g = gainPC4(D, ds.length, `${ds.length} dé${ds.length > 1 ? 's' : ''} vendu${ds.length > 1 ? 's' : ''}`); log4(D, `◆ Vente : +${g} PC${g < ds.length ? ` (${DEF4.pcMax} au plus)` : ''}.`); }
function relancer4(D, ds) { if (!D.relance && !(D.relB > 0)) return 'Plus de relance ce tour.'; if (!ds.length || ds.some(d => d.pose || d.gele)) return 'Choisis des dés libres (pas gelés).'; ds.forEach(d => { d.v = 1 + Math.floor(D.rng() * 6); }); if (D.relance) D.relance--; else { D.relB--; log4(D, `🔥 Main chaude : relance en plus (il en reste ${D.relB}).`); } }
// LOT A (30/11, l'utilisateur) : la FUSION de deux tours pareilles du même niveau, PAS FORCÉMENT VOISINES (gratuit) : celle qu'on lâche disparaît, l'autre monte d'un niveau
function fusion4(D, a, b) {
  const ta = D.rempart[a], tb = D.rempart[b];
  if (!ta || !tb || a === b || ta.v !== tb.v || ta.niv !== tb.niv) return 'Il faut deux tours pareilles, du même niveau.'; if (ta.geante || tb.geante) return 'La tour géante ne fusionne plus.';
  D.rempart[a] = null; tb.et = Math.max(ta.et || 0, tb.et || 0); if (!tb.spec && ta.spec) tb.spec = ta.spec; D.stats.fusions = (D.stats.fusions || 0) + 1;
  fx4(D, { t:'fusion', c:b, de:a }); monte4(D, b);
}
const coutDeplace0_4 = D => D.deplace === false || (D.mod && D.mod.manoeuvre) ? 0 : DEF4.coutDeplace;
const coutDeplace4 = D => coutDeplace0_4(D) && D.deplLibres > 0 ? 0 : coutDeplace0_4(D); // lot C : Maçon pressé (déplacements gratuits)
function deplacer4(D, a, b) {
  if (D.fini) return 'Partie finie.'; if (!D.rempart[a] || a === b) return 'Choisis une tour.';
  if (D.rempart[a].geante || (D.rempart[b] && D.rempart[b].geante)) return 'La tour géante est bien trop lourde à déplacer.'; if (!caseOk4(D, b)) return 'Pas de case ici.';
  const cout = coutDeplace4(D); if (D.pc < cout) return `Déplacer coûte ${cout} PC.`; if (!cout && coutDeplace0_4(D)) { D.deplLibres--; log4(D, `🔨 Maçon pressé : déplacement gratuit (il en reste ${D.deplLibres}).`); }
  if (cout) gainPC4(D, -cout, 'déplacer une tour'); D.deplace = true; const x = D.rempart[b]; D.rempart[b] = D.rempart[a]; D.rempart[a] = x;
  log4(D, `🧭 Tour déplacée${x ? ' (échange)' : ''}${cout ? ` : −${cout} PC` : ''}.`); fx4(D, { t:'deplace', a, b });
}
// un ORDRE du héros (un seul par tour)
function ordre4(D, k, cible) {
  if (D.fini) return 'Partie finie.'; if (D.ordre) return 'Un seul ordre par tour.'; if (!D.ordres.includes(k)) return 'Cet ordre n’est pas proposé ce tour.';
  const O = ORDRES4[k];
  if (O.col && !(cible >= 0 && cible <= 2)) return 'Choisis un chemin.';
  if (O.tour && !D.rempart[cible]) return 'Choisis une tour.';
  const inu = inutileOrdre4(D, k, O.col ? cible : null); if (inu) return `${O.n} ne servirait à rien : ${inu}.`;
  const cout = coutOrdre4(D, k); if (D.pc < cout) return `Un ordre coûte ${cout} PC : tu en as ${D.pc}.`;
  if (cout) gainPC4(D, -cout, `ordre ${O.n}`);
  D.ordre = k; D.stats.ordres++; D.mod = D.mod || {}; if (O.heros) D.ordreH = D.tour + DEF4.ordreH;
  const pm = puissanceMoy4(D), duChemin = D.monstres.filter(m => m.col === cible && !m.sous);
  // un ordre offensif fait TOUJOURS des dégâts de base, puis son élément ; s'il ne réagit pas, on le dit
  const offensif = (el, part) => duChemin.forEach(m => { const reac = !!reactionDe4(m.etat, el) || (el === 'feu' && m.etat === 'mouille' && D.reliques.includes('poudre'));
    if (reac) element4(D, m, el, pm); if (!D.monstres.includes(m)) return; blesse4(D, m, Math.round(pm * part), false, { ordre:true });
    if (!reac && D.monstres.includes(m)) { if (m.etat && m.etat !== ELEMS4[el].etat) fx4(D, { t:'pasReac', id:m.id, txt:`pas de réaction (${ETATS4[m.etat].e} + ${ELEMS4[el].e})` }); element4(D, m, el, pm); } });
  if (k === 'concentre') D.mod.concentre = cible;
  else if (k === 'gel') offensif('givre', .5);
  else if (k === 'averse') D.monstres.forEach(m => { if (!m.etat && m.immun !== 'eau' && !m.sous && !MONSTRES4[m.t].fleau) { m.etat = 'mouille'; m.etatT = DEF4.etatT; fx4(D, { t:'etat', id:m.id, e:'mouille' }); } });
  else if (k === 'braises') offensif('feu', .6);
  else if (k === 'miasme') offensif('poison', .4);
  else if (k === 'orage') offensif('foudre', .5);
  else if (k === 'porte') { D.mod.porte = true; D.porte = Math.min(D.porteMax, D.porte + 2); }
  else if (k === 'relance') D.relance += 2;
  else if (k === 'manoeuvre') D.mod.manoeuvre = true;
  else if (k === 'forge') monte4(D, cible);
  else if (k === 'cor') D.mod.cor = true;
  else if (k === 'benir') { D.porte = Math.min(D.porteMax, D.porte + 1); D.mod.benir = true; }
  else if (k === 'lianes') duChemin.filter(m => !MONSTRES4[m.t].boss && !m.elite).forEach(m => { m.colle = 1; });
  else if (k === 'vue') D.mod.vue = true;
  else if (k === 'souffle') duChemin.filter(m => !MONSTRES4[m.t].boss && !m.elite).forEach(m => { m.row = Math.max(0, m.row - 1); fx4(D, { t:'recule', id:m.id }); });
  log4(D, `${O.e} Ordre : ${O.n}${cout ? ` (−${cout} PC)` : ''}.`); fx4(D, { t:'ordre', k, cible });
}
// l'ULTIME (jauge pleine, d'un toucher) : la cible est choisie seule (le monstre le plus avancé)
const ultimePret4 = D => !D.fini && D.jauge >= DEF4.jaugeMax;
const avances4 = D => [...D.monstres].filter(m => !m.sous).sort((a, b) => (MONSTRES4[b.t].boss ? 9 : 0) + b.row - (MONSTRES4[a.t].boss ? 9 : 0) - a.row || b.pv - a.pv);
function ultime4(D) {
  if (!ultimePret4(D)) return 'La jauge n’est pas pleine.'; D.jauge -= DEF4.jaugeMax; D.stats.ultimes = (D.stats.ultimes || 0) + 1; D.mod = D.mod || {};
  const h = D.heros, nonBoss = D.monstres.filter(m => !MONSTRES4[m.t].boss && !m.sous);
  if (h === 'maelle') { const m = avances4(D)[0]; if (m) blesse4(D, m, dgU4(D, 160)); D.mod.double = true; }
  else if (h === 'gorm') { [0, 1, 2].map(c => tete4(D, c)).filter(Boolean).forEach(m => blesse4(D, m, dgU4(D, 70))); D.mod.cri = true; }
  else if (h === 'aldric') { [...D.monstres].forEach(m => blesse4(D, m, dgU4(D, 14))); D.porte = Math.min(D.porteMax, D.porte + 1); }
  else if (h === 'pip') nonBoss.forEach(m => { if (!m.elite) m.colle = 1; blesse4(D, m, dgU4(D, 25)); });
  else if (h === 'oria') { avances4(D).slice(0, 2).forEach(m => blesse4(D, m, dgU4(D, 100))); gainPC4(D, 2, 'Pluie d’étoiles'); }
  else if (h === 'zephine') nonBoss.forEach(m => { if (!m.elite) m.row = Math.max(0, m.row - 1); blesse4(D, m, dgU4(D, 25)); element4(D, m, 'givre', puissanceMoy4(D)); });
  log4(D, `🌟 Ultime : ${HEROS4[h].ultime.n} !`); fx4(D, { t:'ultime', h });
}
// une CARTE de la main (gagnée au chef et aux boss)
function carte4(D, i, cible) {
  const k = D.cartes[i]; if (!k || D.fini) return 'Pas de carte ici.'; const C = CARTES4[k], pm = puissanceMoy4(D);
  if (C.col && !(cible >= 0 && cible <= 2)) return 'Choisis un chemin.';
  if (C.tour && !D.rempart[cible]) return 'Choisis une tour.';
  D.cartes.splice(i, 1);
  if (k === 'pluie') D.monstres.forEach(m => { if (m.etat !== 'gele') { m.etat = 'mouille'; m.etatT = DEF4.etatT; fx4(D, { t:'etat', id:m.id, e:'mouille' }); } });
  else if (k === 'hiver') D.monstres.filter(m => m.col === cible).forEach(m => element4(D, m, 'givre', pm));
  else if (k === 'forge') monte4(D, cible);
  else if (k === 'tresor') gainPC4(D, 3, '💰 carte Trésor');
  else if (k === 'orage') { D.chaine = D.chaine || 0; [...D.monstres].filter(m => !m.sous).forEach(m => { const r = reactionDe4(m.etat, 'foudre'); if (r) element4(D, m, 'foudre', pm); blesse4(D, m, pm); if (!r) element4(D, m, 'foudre', pm); }); }
  else if (k === 'muraille') D.porte = Math.min(D.porteMax, D.porte + 4);
  log4(D, `🃏 Carte : ${C.n}.`); fx4(D, { t:'carte', k });
}
// ---- les choix en attente (spécialisation, tuile, relique) : D.file[0]
function tirageReliques4(D) { if (D.reliques.length >= DEF4.reliquesMax) return []; return melange4(Object.keys(RELIQUES4).filter(k => !D.reliques.includes(k)), D.rng).slice(0, 3); }
function tirageTuiles4(D) { return melange4(Object.keys(TUILES4).filter(k => !TUILES4[k].vieux), D.rng).slice(0, 3); } // 02/12 : 4 terrains d'allée, 3 au choix
function choisirSpec4(D, voie) { const f = D.file[0]; if (!f || f.type !== 'spec') return 'Pas de spécialisation à choisir.'; const t = D.rempart[f.c];
  D.file.shift(); if (!t || t.id !== f.tid) return; const S = SPECS4[t.v][voie]; if (!S) return 'Voie inconnue.'; t.spec = S.k; D.stats.specs++; log4(D, `🔱 ${SORTES4[t.v].n} : ${S.n}.`); fx4(D, { t:'spec', c:f.c }); }
function choisirRelique4(D, k) { const f = D.file[0]; if (!f || f.type !== 'relique') return 'Pas de relique à choisir.'; if (!f.opts.includes(k)) return 'Choisis une des trois.';
  D.file.shift(); D.reliques.push(k); if (k === 'coeur') { D.porteMax += 5; D.porte += 5; }
  if (f.carte && D.cartes.length < 3) D.cartes.push(tire4(D, Object.keys(CARTES4)));
  log4(D, `${RELIQUES4[k].e} Relique : ${RELIQUES4[k].n}.`); fx4(D, { t:'relique', k }); }
// une tuile se raccorde : sur la 1re rangée (l'entrée des chemins), ou contre une tuile déjà posée
const caseLibre4 = (D, r, col) => r >= 0 && r < DEF4.chemin && col >= 0 && col <= 2 && !D.terrain[cleT4(r, col)];
const raccord4 = (D, r, col) => r === 0 || [[r - 1, col], [r + 1, col], [r, col - 1], [r, col + 1]].some(([a, b]) => D.terrain[cleT4(a, b)]);
const placeTuileOk4 = (D, r, col) => caseLibre4(D, r, col) && raccord4(D, r, col);
function poserTuile4(D, k, r, col, dir) {
  const f = D.file[0]; if (!f || f.type !== 'tuile') return 'Pas de tuile à poser.'; if (!f.opts.includes(k)) return 'Choisis une des trois tuiles.';
  if (!placeTuileOk4(D, r, col)) return 'Une tuile se pose sur la 1re rangée, ou contre une tuile déjà posée, sur une case vide.';
  D.file.shift(); D.terrain[cleT4(r, col)] = { k, dir:TUILES4[k].dir ? (dir === -1 ? -1 : 1) : 0 }; D.stats.tuiles++;
  const g = groupe4(D, r, col); log4(D, `${TUILES4[k].e} ${TUILES4[k].n} posé${g ? ` : ${TUILES4[k].groupe.n} !` : ''}.`); fx4(D, { t:'tuile', r, col, groupe:!!g });
  // posée SOUS des monstres : le lacet les fait tourner dès le prochain tour, le marais les mouille (sans effacer un état)
  D.monstres.filter(m => m.row === r && m.col === col && !m.sous && !MONSTRES4[m.t].vol).forEach(m => { const M = MONSTRES4[m.t];
    if (k === 'lacet' && !M.boss && (m.lacetN || 0) < 2) { m.lacetN = (m.lacetN || 0) + 1; m.lacet = 1 + (g ? 1 : 0); fx4(D, { t:'lacet', id:m.id }); }
    if (k === 'marais' && !m.etat && m.immun !== 'eau' && !M.fleau) { m.etat = 'mouille'; m.etatT = DEF4.etatT; fx4(D, { t:'etat', id:m.id, e:'mouille' }); }
    if (k === 'pont' && !M.boss) { const T = D.terrain[cleT4(r, col)], nc = m.col + ((T && T.dir) || 1); if (nc >= 0 && nc <= 2) { m.col = nc; m.pontT = D.tour; fx4(D, { t:'pont', id:m.id }); } } });
  D.monstres.filter(m => m.row === r && m.col === col && MONSTRES4[m.t].vol).forEach(m => fx4(D, { t:'pasReac', id:m.id, txt:'🦇 vole au-dessus des tuiles' }));
}
// 02/12 (l'utilisateur : « que ça fasse un chemin entier… un énorme rayon qui gèle toute l'allée ») : entre deux vagues, un terrain parmi 3,
// lancé GRATUITEMENT sur une allée entière (les 4 cases du chemin) ; on peut recouvrir une allée déjà transformée.
const ALLEE_OK4 = col => col >= 0 && col <= 2;
function rayonAllee4(D, k, col) {
  const f = D.file[0]; if (!f || f.type !== 'tuile') return 'Pas de terrain à lancer.'; if (!f.opts.includes(k)) return 'Choisis un des trois terrains.'; if (!ALLEE_OK4(col)) return 'Choisis une allée.';
  D.file.shift(); for (let r = 0; r < DEF4.chemin; r++) D.terrain[cleT4(r, col)] = { k, dir:0, allee:1 }; D.stats.tuiles++;
  log4(D, `${TUILES4[k].e} Rayon sur l’allée ${col + 1} : ${TUILES4[k].n.toLowerCase()}.`); fx4(D, { t:'rayon', k, col });
  D.monstres.filter(m => m.col === col && m.row >= 0 && !m.sous && !MONSTRES4[m.t].vol && !MONSTRES4[m.t].fleau).forEach(m => {
    if (k === 'marais' && !m.etat && m.immun !== 'eau') { m.etat = 'mouille'; m.etatT = DEF4.etatT; fx4(D, { t:'etat', id:m.id, e:'mouille' }); }
    if (k === 'lac' && m.lacCol !== col) { m.lacCol = col; element4(D, m, 'givre', puissanceMoy4(D), null, 2); } });
}
function passerTuile4(D) { const f = D.file[0]; if (f && f.type === 'tuile') D.file.shift(); }
// 3 tuiles pareilles qui se touchent = un groupe (bonus)
function groupe4(D, r, col) {
  const T = D.terrain[cleT4(r, col)]; if (!T || T.allee || !TUILES4[T.k].groupe) return false; // 02/12 : les allées n'ont plus de bonus de groupe
  const vu = new Set([cleT4(r, col)]), pile = [[r, col]];
  while (pile.length) { const [a, b] = pile.pop(); for (const [x, y] of [[a - 1, b], [a + 1, b], [a, b - 1], [a, b + 1]]) { const k = cleT4(x, y); const U = D.terrain[k]; if (U && U.k === T.k && !vu.has(k)) { vu.add(k); pile.push([x, y]); } } }
  return vu.size >= 3;
}
// la prochaine vague, pour l'écran
function prochaines4(D) {
  if (D.vague >= VAGUES4.length && !D.sansFin) return { tour:[], reste:[], vague:VAGUES4.length };
  const V = D.vague < VAGUES4.length ? VAGUES4[D.vague] : vagueSansFin4(D);
  return { tour:V[D.pas] || [], reste:V.slice(D.pas + 1).flat(), vague:D.vague + 1 };
}
// une COPIE légère de la partie pour prévoir (sans le journal, qui peut être long)
function copie4(D) { const { rng, fx, jc, log, file, ...r } = D; const E = JSON.parse(JSON.stringify(r)); E.rng = () => .5; E.fx = []; E.log = []; E.file = []; E.fini = null; E.pcT = []; return E; }
// LOT A : la PRÉDICTION DES PARADES : on joue la fin du tour (tirs, brûlure, poison, nuages) sur une copie, puis on regarde chaque coup annoncé :
// { id → { tombe:true } | { pare:'⚡ étourdi' } | { frappe:true } }
function predParades4(D) {
  const res = {}, ms = D.monstres.filter(m => m.intent); if (!ms.length) return res; const id0 = DID4;
  try { const E = copie4(D); tirs4(E); const par = {}; E.monstres.forEach(m => { par[m.id] = m; });
    ms.forEach(m => { const x = par[m.id]; if (!x) { res[m.id] = { tombe:true }; return; } const p = pare4(E, x); res[m.id] = p ? { pare:p } : { frappe:true }; }); } catch (e) {}
  DID4 = id0; return res;
}
// ⚔ / ❤ AU PIED DE CHAQUE CHEMIN (repris de la Défense actuelle) : la force des tours du chemin au prochain tir (tous bonus, réactions comprises)
// et la vie des monstres du chemin. Calculé sur des copies de la partie : l'une normale (qui tombe ?), l'autre où les monstres ne tombent jamais (la force entière).
function prevision4(D) {
  const copie = pv => { const E = copie4(D); E.rng = () => .5; E.fx = []; E.log = []; E.file = []; E.fini = null; E.pcT = []; if (pv) E.monstres.forEach(m => { m.pv = pv; }); return E; }; // la vie maximale reste la vraie : les réactions en % de la vie restent justes
  const res = [0, 1, 2].map(col => { const ms = D.monstres.filter(m => m.col === col); const t = tete4(D, col);
    return { n:ms.length, pv:ms.reduce((a, m) => a + Math.max(0, m.pv), 0), dg:0, force:0, tete:false, tombent:0, teteId:t ? t.id : null }; });
  const id0 = DID4;
  try { const E = copie(); tirs4(E); const apres = {}; E.monstres.forEach(m => { apres[m.id] = m; });
    D.monstres.forEach(m => { const r = res[m.col], x = apres[m.id]; r.dg += Math.max(0, m.pv - (x ? Math.max(0, x.pv) : 0)); if (!x) { r.tombent++; if (m.id === r.teteId) r.tete = true; } }); } catch (e) {}
  try { const F = copie(1e15), col = {}; F.monstres.forEach(m => { col[m.id] = m.col; }); tirs4(F); F.fx.forEach(x => { if (x.t === 'touche' && col[x.id] != null) res[col[x.id]].force += x.n || 0; }); } catch (e) {}
  // sans monstre sur le chemin : la force « à vide » de ses tours
  res.forEach((r, col) => { if (!r.n) r.force = [0, 1, 2].map(k => k * 3 + col).reduce((a, c) => a + (D.rempart[c] ? puissance4(D, c, D.rempart[c]) * (D.rempart[c].v === 3 ? 2 : 1) : 0), 0); else r.force = Math.max(r.force, r.dg); });
  DID4 = id0; return res;
}
// les tours d'un chemin qui NE VOIENT AUCUN monstre de ce chemin (même règle que tireTour4) : chauve-souris, spectre invisible, mineur sous terre
function aveugles4(D, col) {
  const ms = D.monstres.filter(m => m.col === col); if (!ms.length) return [];
  const devant = [0, 1, 2].map(r => r * 3 + col).find(x => D.rempart[x]), L = [];
  [0, 1, 2].map(r => r * 3 + col).forEach(c => { const t = D.rempart[c]; if (!t) return;
    const vu = x => !x.sous && !(x.inv && t.v !== 5) && !(MONSTRES4[x.t].vol && devant === c && t.v !== 3);
    if (ms.some(vu)) return;
    const pq = ms.some(x => MONSTRES4[x.t].vol) && devant === c ? 'elle est devant et ne voit pas la chauve-souris 🦇 (seuls les archers 🏹 la voient ; une tour placée derrière, oui)' : ms.some(x => x.inv) ? 'le spectre est invisible ce tour-ci (seule la foudre ⚡ le voit)' : 'le monstre est sous terre (seuls les éclats du canon le touchent)';
    L.push(`Ta ${SORTES4[t.v].n.toLowerCase()} ne tire pas ce tour-ci : ${pq}. Elle ne compte donc pas dans la force de ce chemin.`); });
  return L;
}
const score4 = D => D.porte * 10 + D.kills + D.stats.parades * 5 + D.stats.roues * 20 + D.stats.chaineMax * 3;

// ---------------------------------------------------------------- LOT A : LE DÉFI DU JOUR (le même pour tout le monde ce jour-là : graine de la date)
// ★ la victoire · ★ la porte à 15 PV ou plus · ★ le défi du jour. (Liste recopiée dans menu-envie.js, ENV_DEFIS_D : même ordre, même calcul.)
const DEFIS4 = [
  { id:'parades', n:'Faire 5 parades', ok:D => D.stats.parades >= 5 },
  { id:'roue', n:'Faire tourner la roue des éléments une fois', ok:D => D.stats.roues >= 1 },
  { id:'chaine', n:'4 réactions dans le MÊME tour (chaîne ×4)', ok:D => D.stats.chaineMax >= 4 },
  { id:'tours5', n:'Gagner avec 5 tours au plus en même temps', ok:D => (D.maxTours || 0) <= 5 },
  { id:'salves', n:'Lancer au moins 3 Salves', ok:D => (D.stats.salves || 0) >= 3 } ];
function defiDuJour4(date) { const d = date || new Date(), j = Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5); return DEFIS4[j % DEFIS4.length]; }
function etoiles4(D, date) { if (D.fini !== 'gagne') return [false, false, false]; return [true, D.porte >= 15, defiDuJour4(date).ok(D)]; }
// un tirage qui se garde dans la partie (H = { s } est sauvegardé avec elle : la reprise continue le même tirage)
function rngJour4(H) { return () => { let t = (H.s = (H.s + 0x6D2B79F5) | 0); t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function graineJour4(j) { let h = 2166136261; for (const c of 'defense4-' + j) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h | 0; }
