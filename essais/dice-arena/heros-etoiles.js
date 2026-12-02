// =============================================================================================== LE SYSTÈME DES HÉROS (unifié le 15/11 ~17 h 30)
// Demande de l'utilisateur : « fais l'unification, je veux un vrai système de héros » (façon AFK Arena / AFK Journey).
// UN SEUL système pour TOUS les héros : les 6 héros de la Guilde ET les héros d'aventure de la Forge.
//   • NIVEAU (1 → plafond du rang) : acheté avec de l'OR 🪙 et de la POUSSIÈRE DE RUNE 🔹 (gagnées dans tous les modes + la récolte du campement).
//   • RANG (Commun → Rare → Élite → Légendaire → Mythique → Ascendant → Ascendant ★★★★★) : monté avec les ÉCLATS du héros (ses « doubles »),
//     gagnés en jouant avec lui ; les éclats de Guilde 💠 vont sur le héros de son choix. Chaque rang relève le plafond de niveau et donne un bonus.
//   • ÉQUIPEMENT : 6 cases (arme, casque, anneau, armure, bottes, talisman), 5 raretés ; on AMÉLIORE une pièce avec de l'or ;
//     3 pièces de la même case et de la même rareté FUSIONNENT en une pièce de la rareté au-dessus. Un seul coffre pour tous les héros.
//   • RELIQUES (l'ancienne armurerie de l'Odyssée, fusion ★ → ★★★) : 3 cases, gardées telles quelles.
// La puissance gagnée ne joue QUE contre les monstres : le Duel de l'Arène reste équitable. Tout reste sur le téléphone.
const ETOILES_CLE = 'guilde-etoiles';
const RANGS = [
  { n:'Commun', c:'#a8a2c8', max:20 }, { n:'Rare', c:'#4f8bff', max:40 }, { n:'Rare +', c:'#4f8bff', max:60 },
  { n:'Élite', c:'#c084fc', max:80 }, { n:'Élite +', c:'#c084fc', max:100 }, { n:'Légendaire', c:'#f3c96b', max:120 },
  { n:'Légendaire +', c:'#f3c96b', max:140 }, { n:'Mythique', c:'#ff5a5a', max:160 }, { n:'Mythique +', c:'#ff5a5a', max:180 },
  { n:'Ascendant', c:'#ffffff', max:200 }, { n:'Ascendant ★', c:'#ffffff', max:210 }, { n:'Ascendant ★★', c:'#ffffff', max:220 },
  { n:'Ascendant ★★★', c:'#ffffff', max:230 }, { n:'Ascendant ★★★★', c:'#ffffff', max:240 }, { n:'Ascendant ★★★★★', c:'#ffffff', max:250 } ];
const RANGH_MAX = RANGS.length - 1;
const NIVEAUX_H = RANGS.map(r => r.n);  // (ancien nom, gardé pour les modes qui l'affichent)
const COUT_NIV = [10, 15, 20, 25, 30, 40, 50, 60, 70, 80, 100, 120, 150, 180]; // éclats pour passer du rang r au rang r+1
// les bonus de rang (cumulés) : [rang, icône, texte]
const BONUS_RANG = [[1, '❤', '+6 PV'], [3, '🛡', 'Bouclier 2 au début de chaque combat'], [5, '◆', '+1 PC au début de chaque combat'],
  [7, '❤', '+10 PV de plus'], [9, '🎲', 'une relance gratuite de plus à chaque tour'], [12, '🂠', 'une carte (ou un dé) de plus au début de chaque combat'],
  [14, '⚔', '+1 Attaque et bouclier +2']];
const BONUS_NIVH = [null].concat(BONUS_RANG.map(b => [b[1], b[2]])); // (ancien nom)
// ce que rapporte chaque moment fort (appelé par guildeEvt de rang.js) : éclats au héros joué, or et poussière pour tous
// 29/11 (lot 1 du plan des modes) : des éclats aussi en Défense (1 par vague tenue, comme une escale), au Rempart (3 par niveau gagné),
// à la Chasse au boss (2 par essai, 2 essais par jour), à l'Invasion (3 à chacun des 2 héros, duel.html) et à la fin d'une aventure en scènes (5 par héros, chroniques-aventures.js)
const ECLATS_EVT = { duel_gagne:2, elite:2, boss:5, escale:1, titan:5, etage:3, tour_etage:2, defense_vague:1, rempart:3, chasse:2 };
const ECLATS_INVASION = 3, ECLATS_AVENTURE = 5;
const GAINS_EVT = { duel_gagne:[15, 8], elite:[20, 10], boss:[50, 25], escale:[8, 4], titan:[50, 25], etage:[25, 12], tour_etage:[20, 10], salle:[4, 2], defense_vague:[5, 3] };
const ECLATS_QUETE = { jour:3, semaine:10 }, ECLATS_RANG = 5;
// la force des reliques selon leur niveau (★, ★★, ★★★)
const EQUIP_VAL = { hache:[2, 3, 4], lame:[10, 15, 20], arc:[5, 8, 11], marteau:[1, 1, 2], cuir:[4, 6, 8], cape:[6, 9, 12], cotte:[7, 10, 13], heaume:[12, 18, 24], trefle:[1, 1, 2], bourse:[12, 18, 24], griffe:[4, 6, 8], anneau:[1, 1, 2] };

// 26/11 : la médaille peinte du rang (ui/heros/rang-<clé>.webp), d'après le nom du rang (Commun, Rare, Élite, Légendaire, Mythique, Ascendant…)
const RANG_MED = { Commun:'commun', Rare:'rare', 'Élite':'elite', 'Légendaire':'legendaire', Mythique:'mythique', Ascendant:'ascendant' };
function rangMedaille(R, px = 26) { // 27/11 : version 2 reçue
  const k = RANG_MED[(R && R.n || '').split(' ')[0]], plus = / \+$/.test(R && R.n || ''); // 29/11 : les rangs « + » ont leur médaille (ui/heros/rang-<k>-plus.webp), la médaille de base en attendant
  return k ? `<img src="ui/heros/rang-${k}${plus ? '-plus' : ''}.webp?v=2" alt="" style="width:${px}px;height:${px}px;object-fit:contain;vertical-align:middle;margin-right:3px"${plus ? ` onerror="this.onerror=null;this.src='ui/heros/rang-${k}.webp?v=2'"` : ''}>` : ''; }
function lireEtoiles() { let d; try { d = Object.assign({ heros:{}, libres:0, armurerie:{}, equip:{}, poussiere:0 }, JSON.parse(localStorage.getItem(ETOILES_CLE) || '{}')); } catch (e) { d = { heros:{}, libres:0, armurerie:{}, equip:{}, poussiere:0 }; }
  if (!d.v2) migreV2(d); return d; }
function ecrireEtoiles(d) { localStorage.setItem(ETOILES_CLE, JSON.stringify(d)); }
const etatHerosE = (d, id) => { const h = d.heros[id] = d.heros[id] || { e:0, n:0 }; if (h.rang == null) h.rang = 0; if (!h.niv) h.niv = 1; if (!h.gear) h.gear = {}; return h; };
// une seule fois : les anciennes étoiles (0-6) deviennent des rangs ; l'équipement des héros d'aventure passe dans le système commun
function migreV2(d) {
  Object.values(d.heros).forEach(h => { if (h.rang == null) h.rang = [0, 2, 4, 6, 7, 8, 9][h.n || 0] || 0; if (!h.niv) h.niv = 1; if (!h.gear) h.gear = {}; });
  try { (JSON.parse(localStorage.getItem('guilde-aventuriers') || '[]')).forEach(a => { const h = etatHerosE(d, a.id); if (a.equip) Object.entries(a.equip).forEach(([k, v]) => { if (v && !h.gear[k]) h.gear[k] = v; }); }); } catch (e) {}
  d.v2 = 1; try { localStorage.setItem(ETOILES_CLE, JSON.stringify(d)); } catch (e) {}
}
const etatH = id => { if (typeof localStorage === 'undefined') return { e:0, rang:0, niv:1, gear:{} }; const h = lireEtoiles().heros[id] || {}; return { e:h.e || 0, rang:h.rang || 0, niv:h.niv || 1, gear:h.gear || {} }; };
const niveauHeros = id => etatH(id).rang;               // (ancien nom : le RANG du héros)
const niveauH = id => etatH(id).niv;
const etoilesTxt = r => r <= 0 ? '' : RANGS[r].n;
const herosConnu = id => (typeof HEROS !== 'undefined' && HEROS[id] && !HEROS[id].monstre) || String(id).startsWith('av');
const nomHeros = id => { if (typeof HEROS !== 'undefined' && HEROS[id]) return HEROS[id].nom; if (typeof avTrouve === 'function') { const a = avTrouve(id); if (a) return a.nom; } return id; };
function donneEclats(id, n, silence) {
  if (typeof localStorage === 'undefined' || !n || !herosConnu(id)) return;
  const d = lireEtoiles(); etatHerosE(d, id).e += n; ecrireEtoiles(d);
  if (!silence && typeof annonceRang === 'function') annonceRang(`✨ +${n} éclat${n > 1 ? 's' : ''} de ${nomHeros(id)}`);
}
function donneLibres(n) { if (typeof localStorage === 'undefined' || !n) return; const d = lireEtoiles(); d.libres += n; ecrireEtoiles(d); if (typeof annonceRang === 'function') annonceRang(`💠 +${n} éclats de Guilde`); }
function verseLibres(id, n) { const d = lireEtoiles(); n = Math.min(n, d.libres); if (n <= 0) return false; d.libres -= n; etatHerosE(d, id).e += n; ecrireEtoiles(d); return true; }
// le rang
// 15/11 soir (l'utilisateur : « caper le rang en fonction du niveau, sinon je peux être Ascendant et niveau 1 ») : chaque rang demande un NIVEAU minimum
// (index = le rang visé). Rare 10, Rare + 20, Élite 30, Élite + 40, Légendaire 60, Légendaire + 80, Mythique 100, Mythique + 120, Ascendant 140, puis 160, 180, 200, 215, 230.
// Un héros déjà plus haut garde son rang (rien n'est retiré) ; il ne monte plus tant qu'il n'a pas le niveau.
const NIV_RANG = [0, 10, 20, 30, 40, 60, 80, 100, 120, 140, 160, 180, 200, 215, 230];
const nivPourRang = r => NIV_RANG[Math.min(r, NIV_RANG.length - 1)] || 0;
function peutPromouvoir(id) { const h = etatH(id); return h.rang < RANGH_MAX && h.e >= COUT_NIV[h.rang] && (h.niv || 1) >= nivPourRang(h.rang + 1); }
function promouvoir(id) { const d = lireEtoiles(), h = etatHerosE(d, id); if (h.rang >= RANGH_MAX || h.e < COUT_NIV[h.rang] || (h.niv || 1) < nivPourRang(h.rang + 1)) return false; h.e -= COUT_NIV[h.rang]; h.rang++; h.n = Math.min(6, (h.n || 0) + 1); ecrireEtoiles(d); return true; }
// 21/11 (décision de l'utilisateur : « les rangs montent trop vite, les niveaux trop lentement ; la conversion, j'aime bien ») :
// les éclats EN TROP (au-delà de ce que demande le prochain rang) se changent en poussière de rune, 1 éclat = 2 poussière
const ECLAT_POU = 2;
const eclatsEnTrop = id => { const h = etatH(id); return h.rang >= RANGH_MAX ? h.e : Math.max(0, h.e - COUT_NIV[h.rang]); };
function convertitEclats(id, n) { const d = lireEtoiles(), h = etatHerosE(d, id); n = Math.min(n || eclatsEnTrop(id), eclatsEnTrop(id)); if (n <= 0) return 0;
  h.e -= n; d.poussiere = (d.poussiere || 0) + n * ECLAT_POU; ecrireEtoiles(d); return n * ECLAT_POU; }
// l'or (commun à tous, même coffre que la Forge) et la poussière de rune
const AV_SAC_CLE = 'guilde-aventuriers-sac';
function avSac() { try { return Object.assign({ or:0, pieces:[] }, JSON.parse(localStorage.getItem(AV_SAC_CLE) || '{}')); } catch (e) { return { or:0, pieces:[] }; } }
function avSacEcrire(s) { try { localStorage.setItem(AV_SAC_CLE, JSON.stringify(s)); } catch (e) {} }
const poussiereH = () => lireEtoiles().poussiere || 0;
function donneRessources(or, pou, silence) {
  if (typeof localStorage === 'undefined' || (!or && !pou)) return;
  if (or) { const s = avSac(); s.or += or; avSacEcrire(s); }
  if (pou) { const d = lireEtoiles(); d.poussiere = (d.poussiere || 0) + pou; ecrireEtoiles(d); }
  if (!silence && typeof annonceRang === 'function') annonceRang(`${or ? `🪙 +${or}` : ''}${or && pou ? ' · ' : ''}${pou ? `🔹 +${pou}` : ''}`);
}
// le niveau : coût pour passer de n à n+1
const coutNiveau = n => ({ or:10 + 6 * n, pou:5 + 3 * n });
function peutMonterNiveau(id) { const h = etatH(id); if (h.niv >= RANGS[h.rang].max) return 'plafond'; const c = coutNiveau(h.niv); return avSac().or >= c.or && poussiereH() >= c.pou ? 'ok' : 'cher'; }
function monteNiveau(id, fois = 1) {
  let fait = 0;
  for (let k = 0; k < fois; k++) {
    const d = lireEtoiles(), h = etatHerosE(d, id); if (h.niv >= RANGS[h.rang].max) break;
    const c = coutNiveau(h.niv), s = avSac(); if (s.or < c.or || (d.poussiere || 0) < c.pou) break;
    s.or -= c.or; avSacEcrire(s); d.poussiere -= c.pou; h.niv++; ecrireEtoiles(d); fait++;
  }
  return fait;
}
// la récolte du campement (comme les jeux de héros : elle s'accumule pendant qu'on n'est pas là, 12 h au plus)
// 19/11 : la récolte est fondue dans le BUTIN DU CAMPEMENT du menu (rang.js) : un seul compteur, un seul endroit
function recolteDispo() { const g = typeof butinCalcule === 'function' ? butinCalcule() : { h:0, or:0, pou:0 }; return { h:g.h, or:g.or, pou:g.pou }; }
function recolter() { return typeof butinRamasse === 'function' ? butinRamasse() : { or:0, pou:0 }; }

// ----------------------------------------------------------------------------------------------- l'équipement (6 cases, 5 raretés, amélioration, fusion)
const EQ_CASES = [
  { k:'arme', e:'🗡', n:'Arme', st:'att', noms:['Épée courte', 'Hache de guerre', 'Bâton noueux', 'Arc de frêne', 'Dague rapide', 'Masse d’armes'] },
  { k:'tete', e:'⛑', n:'Casque', st:'def', noms:['Casque de cuir', 'Heaume de fer', 'Capuche du rôdeur', 'Couronne de lierre'] },
  { k:'anneau', e:'💍', n:'Anneau', st:'att', niv:10, noms:['Anneau de cuivre', 'Bague du chasseur', 'Anneau des braises'] },
  { k:'torse', e:'🥋', n:'Armure', st:'pv', noms:['Gilet matelassé', 'Cotte de mailles', 'Cuirasse runique', 'Manteau du voyageur'] },
  { k:'pieds', e:'🥾', n:'Bottes', st:'agi', noms:['Bottes de marche', 'Bottes de vent', 'Sandales du pèlerin'] },
  { k:'talisman', e:'🧿', n:'Talisman', st:'pv', niv:25, noms:['Talisman de pierre', 'Amulette de la lune', 'Œil de la Guilde'] },
];
const EQ_RARE = [{ n:'commune', c:'#c9c1ea' }, { n:'rare', c:'#4f8bff' }, { n:'épique', c:'#c084fc' }, { n:'légendaire', c:'#f3c96b' }, { n:'mythique', c:'#ff5a5a' }];
const EQ_ST = { pv:['❤', 'PV'], att:['⚔', 'Attaque'], def:['🛡', 'Défense'], agi:['🥾', 'Agilité'], des:['🎲', 'dé de plus'] };
const eqNivMax = p => 5 * ((p.r || 0) + 1);
const EQ_NIV_MAX = 25;
// 29/11 (lot 4, partie 1 : décidé section 9 du plan des modes) : LE PLAFOND DU PALIER. Butin, Forgeron, améliorations : jamais au-dessus du +N
// que permet le palier le plus haut ouvert sur le compte (paliers.js plafondNiv : I +5, II +10, III +15, IV +20, V +25). Les pièces déjà possédées gardent leur +N.
const eqPlafond = () => (typeof Paliers !== 'undefined' && Paliers.plafondNiv) ? Paliers.plafondNiv() : EQ_NIV_MAX;
// 01/12 (tout sur la case) : p = une pièce PORTÉE (niv = celui de la case) ; jusqu'où la case peut monter aujourd'hui avec elle
const eqNivMaxC = p => Math.min(eqNivMax(p), Math.max(p.niv || 1, eqPlafond()));
const eqPlafondBloque = p => eqPlafond() < eqNivMax(p) && (p.niv || 1) >= eqPlafond(); // bloquée par le palier (et pas par sa rareté)
function eqPlafondTexte() { if (typeof Paliers === 'undefined') return ''; const k = Paliers.plafondK(), s = Paliers.TABLE[k];
  return `Plafond de ton palier le plus haut (${Paliers.nom(k)}) : +${eqPlafond()}.${s ? ` Ouvre le palier ${s.n} (Puissance ${puissTxt(s.req)}) pour monter jusqu’à +${Paliers.nivMax(s)}.` : ''}`; }
function eqValeur(st, r, niv) {
  if (st === 'pv') return 2 + 2 * niv + 3 * r;
  if (st === 'def') return 1 + Math.floor((niv - 1) / 4) + (r >= 2 ? 1 : 0) + (r >= 4 ? 1 : 0);
  if (st === 'att') return 1 + (niv >= 6 ? 1 : 0) + (niv >= 16 ? 1 : 0) + (r >= 2 ? 1 : 0) + (r >= 4 ? 1 : 0);
  if (st === 'agi') return 1 + (niv >= 10 ? 1 : 0) + (r >= 3 ? 1 : 0);
  if (st === 'des') return 1;
  return 0;
}
function eqStats(p) {
  const C = EQ_CASES.find(c => c.k === p.slot), s = {}; if (!C) return s;
  s[C.st] = eqValeur(C.st, p.r, p.niv);
  if (p.slot === 'talisman' && p.r >= 2) s.des = 1;
  if (p.r >= 1 && C.st !== 'pv') s.pv = (s.pv || 0) + 2 * p.r + Math.floor(p.niv / 3);
  return s;
}
const eqTexte = p => Object.entries(eqStats(p)).map(([k, v]) => `${EQ_ST[k][0]} ${k === 'des' ? '+1 dé' : '+' + v + ' ' + EQ_ST[k][1]}`).join(' · ');
// 01/12 (décision de l'utilisateur, « tout sur la case », comme AFK Journey) : LE PRIX POUR MONTER UNE CASE de +n à +n+1.
// Il ne dépend que du niveau : c'est l'ancien prix d'amélioration (12 × n × (1 + rareté)) avec la PLUS PETITE rareté qui permet ce niveau
// (+1 à +5 : commune, +6 à +10 : rare…). Donc jamais plus cher qu'avant.
const prixCase = n => 12 * n * (1 + Math.floor(n / 5));
// ce qu'a coûté une case (ou un +N) de +1 jusqu'à +N
const coutCase = N => { let t = 0; for (let k = 1; k < (N | 0); k++) t += prixCase(k); return t; };
const eqPrixAmelio = p => prixCase(p.niv || 1); // p = la pièce portée (niv = celui de la case)
// 01/12 : une pièce n'a plus de +N : son prix de vente et de recyclage ne dépend que de sa rareté
const eqPrixVente = p => 8 * (1 + p.r); // 21/11 : 5 → 8 (« on ne gagne pas assez d'or »)
const eqPoussiereRecyclage = p => 5 * (1 + p.r); // 21/11 : recycler une pièce = de la poussière de rune
function eqNouvelle(slot, r) {
  const C = slot ? EQ_CASES.find(c => c.k === slot) : EQ_CASES[Math.floor(Math.random() * EQ_CASES.length)];
  if (r == null) { const x = Math.random(); r = x < .1 ? 2 : x < .4 ? 1 : 0; }
  return { id:'eq' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), slot:C.k, nom:C.noms[Math.floor(Math.random() * C.noms.length)], r, niv:1 };
}
// gagner de l'or et des pièces (fin de scénario, fouille, boss) ; renvoie les pièces gagnées
// 29/11 (lot 4) : palier = le palier de la partie (récolte). 01/12 : il ne donne plus de +N, il relève la RARETÉ (eqRarePalier)
// 01/12 (tout sur la case) : les pièces n'ont plus de +N. Un bon palier donne une MEILLEURE RARETÉ (choix à valider) :
// palier III : au moins rare · IV : au moins épique · V et Runes noires : au moins légendaire. Le niveau, lui, se monte sur la case
// (et la case reste plafonnée par le palier le plus haut ouvert : eqPlafond, et par la rareté de la pièce portée).
const eqRarePalier = (r, palier) => { const k = palier && typeof palier === 'object' ? palier.k : palier | 0; return k >= 3 ? Math.max(r | 0, Math.min(3, k - 2)) : r | 0; };
function avGagne(or, n, meilleure, palier) {
  const s = avSac(), gains = [];
  s.or += or || 0;
  for (let i = 0; i < (n || 0); i++) { const x = Math.random(), p = eqNouvelle(null, meilleure ? (x < .2 ? 2 : x < .6 ? 1 : 0) : null);
    if (palier) p.r = eqRarePalier(p.r, palier);
    s.pieces.push(p); gains.push(p); }
  avSacEcrire(s); return gains;
}
// qui porte une pièce ?
function porteurDe(pid) { const d = lireEtoiles(); return Object.keys(d.heros).find(id => Object.values(d.heros[id].gear || {}).includes(pid)) || null; }
// 16/11 soir (choix de l'utilisateur, comme AFK Journey) : l'amélioration reste sur la CASE du héros.
// 01/12 (décision de l'utilisateur, « tout sur la case ») : les pièces n'ont PLUS de +N propre. Le niveau qui compte d'une pièce portée =
// le niveau de la CASE, au plus le maximum de sa rareté. p.niv n'est plus lu pour la force (gardé pour la migration, remis à 1).
// Une case se monte seulement en payant (monteCase) ; équiper, retirer, fusionner, vendre ne la change jamais (plus de faille du 29/11).
const lvCase = (id, k) => { try { const h = lireEtoiles().heros[id]; return (h && h.lv && h.lv[k]) || 0; } catch (e) { return 0; } };
const caseNiv = (id, k) => Math.max(1, lvCase(id, k));
const nivPorte = (id, p) => Math.min(eqNivMax(p), caseNiv(id, p.slot));
function equipementDe(id) { const s = avSac(), g = etatH(id).gear, E = {}; EQ_CASES.forEach(c => { const p = g[c.k] ? s.pieces.find(x => x.id === g[c.k]) || null : null; E[c.k] = p ? Object.assign({}, p, { niv:nivPorte(id, p) }) : null; }); return E; }
function equipePiece(id, pid) {
  const s = avSac(), p = s.pieces.find(x => x.id === pid); if (!p) return 'Pièce introuvable.';
  const C = EQ_CASES.find(c => c.k === p.slot); if (C.niv && niveauH(id) < C.niv) return `Cette case s’ouvre au niveau ${C.niv}.`;
  const d = lireEtoiles(); Object.keys(d.heros).forEach(hid => { const h = d.heros[hid]; if (h.gear) Object.keys(h.gear).forEach(k => { if (h.gear[k] === pid) h.gear[k] = null; }); });
  etatHerosE(d, id).gear[p.slot] = pid; ecrireEtoiles(d); return 'ok';
}
function retirePiece(id, slot) { const d = lireEtoiles(); etatHerosE(d, id).gear[slot] = null; ecrireEtoiles(d); }
// pourquoi une case ne peut pas monter ('' = elle peut) ; le prix est prixCase(caseNiv)
function caseBloque(id, k) {
  const C = EQ_CASES.find(c => c.k === k); if (!C) return 'Case inconnue.'; if (C.niv && niveauH(id) < C.niv) return `Cette case s’ouvre au niveau ${C.niv}.`;
  const p = equipementDe(id)[k], n = caseNiv(id, k);
  if (!p) return 'Pose d’abord une pièce sur cette case : c’est sa rareté qui dit jusqu’où la case peut monter.';
  if (n >= eqNivMax(p)) return `La case est au maximum d’une pièce ${EQ_RARE[p.r].n} (+${eqNivMax(p)}) : porte une pièce plus rare (la Forge) pour monter plus haut.`;
  if (n >= eqPlafond()) return '🏔 ' + eqPlafondTexte();
  return '';
}
// MONTER UNE CASE d'un cran (le seul moyen : on paie)
function monteCase(id, k) {
  const b = caseBloque(id, k); if (b) return b;
  const s = avSac(), n = caseNiv(id, k), c = prixCase(n); if (s.or < c) return `Il faut ${c} pièces d’or.`;
  s.or -= c; avSacEcrire(s); const d = lireEtoiles(), h = etatHerosE(d, id); h.lv = h.lv || {}; h.lv[k] = n + 1; ecrireEtoiles(d);
  return 'ok';
}
// (ancien nom, gardé pour aventuriers.js) : améliorer une pièce = monter la case de celui qui la porte
function amelioPiece(pid) { const qui = porteurDe(pid), p = avSac().pieces.find(x => x.id === pid); if (!p) return 'Pièce introuvable.';
  return qui ? monteCase(qui, p.slot) : 'Équipe-la d’abord : le niveau se monte sur la case du héros.'; }
function recyclePiece(pid) {
  const s = avSac(), i = s.pieces.findIndex(x => x.id === pid); if (i < 0) return 0; const p = s.pieces[i];
  const d = lireEtoiles(), v = eqPoussiereRecyclage(p); Object.keys(d.heros).forEach(hid => { const h = d.heros[hid]; if (h.gear && h.gear[p.slot] === pid) { h.gear[p.slot] = null; } });
  s.pieces.splice(i, 1); d.poussiere = (d.poussiere || 0) + v; avSacEcrire(s); ecrireEtoiles(d); return v;
}
function vendPiece(pid) {
  const s = avSac(), i = s.pieces.findIndex(x => x.id === pid); if (i < 0) return; const p = s.pieces[i];
  const d = lireEtoiles(), v = eqPrixVente(p); Object.keys(d.heros).forEach(hid => { const h = d.heros[hid]; if (h.gear && h.gear[p.slot] === pid) { h.gear[p.slot] = null; } }); // vendre une pièce portée : la case garde son niveau (01/12 : toujours)
  s.or += v; s.pieces.splice(s.pieces.indexOf(p), 1); avSacEcrire(s); ecrireEtoiles(d);
}
// la FUSION : 3 pièces de la même case et de la même rareté → 1 pièce de la rareté au-dessus (elle garde le meilleur niveau ; le porteur la garde)
function groupesFusion() { const G = {}; avSac().pieces.forEach(p => { if (p.r >= EQ_RARE.length - 1) return; const k = p.slot + ':' + p.r; (G[k] = G[k] || []).push(p); }); return Object.values(G).filter(g => g.length >= 3); }
function fusionnePiece(slot, r) {
  const s = avSac(), g = s.pieces.filter(p => p.slot === slot && p.r === r).sort((a, b) => !!porteurDe(a.id) - !!porteurDe(b.id)).slice(0, 3); if (g.length < 3 || r >= EQ_RARE.length - 1) return null; // 01/12 : les pièces non portées d'abord (plus de +N à comparer)
  const d = lireEtoiles(), porteur = Object.keys(d.heros).find(id => g.some(p => (d.heros[id].gear || {})[slot] === p.id));
  const n = { id:'eq' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), slot, nom:g[0].nom, r:r + 1, niv:1, fu:1 }; /* 02/12 : la pièce dit qu'elle vient d'une fusion (pour un rattrapage futur) */ /* 01/12 : plus de +N à garder, il est sur la case */ { const pp = g.find(p => p.pan); if (pp) { n.pan = pp.pan; n.nom = pp.nom; } } // 29/11 (lot 4) : la fusion est permise, la pièce reste de sa panoplie
  /* 01/12 : cet appel était resté collé derrière un commentaire (jamais lancé) */ if (typeof guildeEvt === 'function') guildeEvt('forge_fusion'); else if (typeof succesCompte === 'function') succesCompte('forge_fusion'); // 27/11 : compte aussi pour la quête de la semaine // 22/11 : succès « Forgeron »
  s.pieces = s.pieces.filter(p => !g.includes(p)); s.pieces.push(n); avSacEcrire(s);
  Object.values(d.heros).forEach(h => { if (h.gear && g.some(p => h.gear[slot] === p.id)) h.gear[slot] = null; });
  // 22/11 (l'utilisateur : « au lieu de l'équiper directement, une validation : voulez-vous l'équiper maintenant ? ») : on garde le niveau de la case,
  // mais la nouvelle pièce n'est PAS équipée ; l'écran le propose à l'ancien porteur (n.porteur)
  if (porteur) { n.porteur = porteur; } /* 29/11 : la fusion ne monte plus la case */ ecrireEtoiles(d); return n;
}
// le forgeron : 3 pièces par jour.
// 15/11 soir (l'utilisateur : « le forgeron donne en fonction du niveau ? à Élite + et niveau 50, des équipements en fonction ? ») :
// ses pièces SUIVENT LE HÉROS dont on ouvre la fiche : la rareté avec son RANG, le niveau de la pièce avec son NIVEAU, le prix avec les deux.
//   rang Commun à Rare + → commune, rare, rare (ou épique) ; Élite / Élite + → rare, épique, épique (ou légendaire) ; Légendaire → épique… ; Mythique et plus → légendaire…
//   niveau de la pièce = niveau du héros ÷ 5 (au plus le maximum de sa rareté) : un héros niveau 50 trouve des pièces niveau 10.
const FORGE_PRIX = [25, 60, 110, 200, 350];
// 29/11 soir (décision de l'utilisateur) : RENOUVELER LA BOUTIQUE contre 150 🪙, une fois par semaine, en plus du renouvellement de chaque jour
// (clé guilde-forgeron-renouv = { sem, jour } : la semaine du dernier renouvellement, et le jour où la boutique renouvelée vaut)
const FORGE_RENOUV_PRIX = 150, FORGE_RENOUV_CLE = 'guilde-forgeron-renouv';
const forgeSemaine = (d = new Date()) => { const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())), j = t.getUTCDay() || 7; t.setUTCDate(t.getUTCDate() + 4 - j); const a = new Date(Date.UTC(t.getUTCFullYear(), 0, 1)); return t.getUTCFullYear() + '-S' + Math.ceil(((t - a) / 864e5 + 1) / 7); };
const forgeRenouvLit = () => { try { return JSON.parse(localStorage.getItem(FORGE_RENOUV_CLE) || '{}') || {}; } catch (e) { return {}; } };
const forgeRenouvPossible = () => forgeRenouvLit().sem !== forgeSemaine();
function forgeronRenouvelle() {
  if (!forgeRenouvPossible()) return 'Déjà renouvelée cette semaine : la prochaine fois, lundi.'; const s = avSac(); if (s.or < FORGE_RENOUV_PRIX) return `Il faut ${FORGE_RENOUV_PRIX} pièces d’or.`;
  s.or -= FORGE_RENOUV_PRIX; avSacEcrire(s); try { localStorage.setItem(FORGE_RENOUV_CLE, JSON.stringify({ sem:forgeSemaine(), jour:new Date().toISOString().slice(0, 10) })); } catch (e) {} return 'ok';
}
function forgeronStock(hid) {
  const H = hid ? etatH(hid) : { rang:0, niv:1 }, base = H.rang >= 7 ? 3 : H.rang >= 5 ? 2 : H.rang >= 3 ? 1 : 0;
  const j0 = new Date().toISOString().slice(0, 10), j = forgeRenouvLit().jour === j0 ? j0 + 'R' : j0; let h = 0; for (const ch of j + (hid || '')) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  const R = () => { h = (Math.imul(h, 1103515245) + 12345) >>> 0; return h / 4294967296; };
  const cases = EQ_CASES.map(c => [R(), c]).sort((a, b) => a[0] - b[0]).map(x => x[1]); // 23/11 (testeurs : « deux fois la même bague ») : 3 cases différentes
  return [0, 1, 2].map(i => { const C = cases[i % cases.length], r = Math.min(EQ_RARE.length - 1, i === 2 ? base + (R() < .35 ? 2 : 1) : base + i); // 1re : sa rareté, 2e : celle au-dessus, 3e : au-dessus ou deux au-dessus
    // 01/12 (tout sur la case) : pièces +0 (le niveau est sur la case), donc moins chères : plus de supplément pour le +N
    return { id:'f' + j + (hid || '') + i, slot:C.k, nom:C.noms[Math.floor(R() * C.noms.length)], r, niv:1, prix:FORGE_PRIX[r] }; });
}
function forgeronAchete(i, hid) {
  const s = avSac(), x = forgeronStock(hid)[i]; let deja = {}; try { deja = JSON.parse(localStorage.getItem('guilde-forgeron-achats') || '{}'); } catch (e) {}
  if (!x || deja[x.id]) return 'Déjà acheté.'; if (s.or < x.prix) return `Il faut ${x.prix} pièces d’or.`;
  s.or -= x.prix; const p = Object.assign({}, x, { id:'eq' + Date.now().toString(36) + i }); delete p.prix; s.pieces.push(p); avSacEcrire(s);
  deja[x.id] = 1; try { localStorage.setItem('guilde-forgeron-achats', JSON.stringify(deja)); } catch (e) {} if (typeof guildeEvt === 'function') guildeEvt('forge_achat'); return 'ok'; // 27/11 : quête de la semaine
}

// ----------------------------------------------------------------------------------------------- LES PANOPLIES DES PALIERS ET LES MARQUES (29/11, lot 4 partie 2)
// Cahier des charges : panoplies-proposition.html (validée le 29/11 ~19 h 25, les 6 réponses comme recommandé).
//   • une panoplie par palier (I Lanternes, II Forge de Bran, III Sève, IV Granit, V Rouages ; Runes noires saison 1 = Givre, préparée mais pas obtenable avant le lot 5)
//   • 6 pièces = les 6 cases d'équipement ; une pièce = une vraie pièce (rareté du palier, +N, amélioration sous le plafond), avec p.pan = la clé de sa panoplie
//   • bonus à 2 et 4 pièces : des stats (statsHeros) et deux petits effets de combat ; le pouvoir à 6 pièces : en AVENTURE seulement (duel.html, S.ody sans épreuve)
//   • les modes équitables ignorent tout l'équipement, donc les panoplies (ils ne lisent pas statsHeros)
//   • les MARQUES DU PALIER (clé guilde-marques = { 1:n, 2:n, … 5:n, noire:n }) : 2 par victoire d'aventure, 15 au 1er Gardien battu (+ une pièce sûre),
//     4 ensuite, 1 au coffre du jour d'un mode de récolte, 6 par pièce en double ; une pièce = 20 marques (onglet « 🛡 Panoplies » du Forgeron)
// Les marques ne s'échangent pas (sinon la panoplie V s'achèterait avec des marques du palier I).
const PAN_CLE_M = 'guilde-marques', PAN_CLE_G = 'guilde-gardiens', PAN_PRIX = 20, PAN_CHANCE = 0.2;
const PAN_GAIN = { victoire:2, gardien1:15, gardien:4, coffre:1, doublon:6 };
const PANOPLIES = [
  { k:'lanternes', p:1, r:0, nom:'Le Pacte des Lanternes', c:'#f3c96b',
    h:'Les caravanes de la vallée l’offrent à chaque nouvelle recrue de la Guilde : du cuir chaud, des lanternes de papier, et la promesse qu’on ne marche jamais seul la nuit.',
    s2:{ pv:4 }, s4:{ relance1:1 }, t2:'+4 PV', t4:'+1 relance au premier tour de chaque combat', n6:'Feu de camp',
    t6:'après chaque combat gagné, tu reprends 10&nbsp;% de ta vie', meca:'pas de mécanique : c’est la panoplie de départ, simple, qui apprend le principe',
    noms:{ arme:'Bâton-lanterne', tete:'Capuche de la veillée', anneau:'Anneau de mèche', torse:'Manteau de caravane', pieds:'Bottes de la route', talisman:'Lanterne de papier' } },
  { k:'bran', p:2, r:1, nom:'La Forge de Bran', c:'#ff9a3c',
    h:'Les armes que Bran, le père de Maëlle, forgeait avant l’avalanche. Maëlle les a retrouvées dans l’atelier sous la glace : elles chantent quand elles frappent, et aucune armure ne leur résiste longtemps.',
    s2:{ att:1 }, s4:{ briseB:25 }, t2:'+1 attaque', t4:'+25&nbsp;% de dégâts contre un ennemi qui a du bouclier', n6:'Brise-garde',
    t6:'une fois par tour, quand tu frappes avec une paire (deux dés pareils), ton coup casse d’abord tout le bouclier de l’ennemi, puis frappe normalement', meca:'le Gardien II se protège sous la moitié de sa vie',
    noms:{ arme:'Marteau chantant', tete:'Heaume de forgeron', anneau:'Anneau de l’enclume', torse:'Tablier de cuir trempé', pieds:'Bottes de suie', talisman:'Poinçon de Bran' } },
  { k:'seve', p:3, r:2, nom:'La Sève de l’Arbre-Monde', c:'#7dffb0',
    h:'Tissée avec l’écorce du grand arbre que les Primordiaux voulaient abattre. Pip dit que l’arbre ne se met jamais en colère : il attend, et il repousse.',
    s2:{ pv:6 }, s4:{ soinPct:20 }, t2:'+6 PV', t4:'tes soins rendent 20&nbsp;% de plus', n6:'Racines patientes',
    t6:'tant qu’un ennemi est enragé, tu gagnes au début de chaque tour un bouclier d’écorce de 4&nbsp;% de ta vie maximum ; et un brelan (trois dés pareils) le calme pour un tour', meca:'le Gardien III est enragé après 3 tours',
    noms:{ arme:'Bâton d’écorce', tete:'Couronne de bourgeons', anneau:'Anneau de racine', torse:'Tunique de sève', pieds:'Sandales de mousse', talisman:'Graine de l’Arbre-Monde' } },
  { k:'granit', p:4, r:3, nom:'Le Granit du Veilleur', c:'#a8c4e8',
    h:'Taillée dans la pierre du clocher du monastère, pour les Veilleurs qui tenaient le col seuls face à des vagues entières de loups des neiges. Aubin en garde encore un morceau dans sa poche.',
    s2:{ bouclier:3 }, s4:{ def:1 }, t2:'bouclier 3 au début de chaque combat', t4:'+1 défense', n6:'Rempart vivant',
    t6:'chaque renfort qui entre te donne 3 de bouclier, et une suite de 3 dés (par exemple 3-4-5) frappe aussi tous les renforts pour la moitié des dégâts', meca:'le Gardien IV appelle des renforts',
    noms:{ arme:'Masse du clocher', tete:'Heaume de granit', anneau:'Anneau de pierre grise', torse:'Cuirasse du Veilleur', pieds:'Grèves du col', talisman:'Éclat du clocher' } },
  { k:'rouages', p:5, r:4, nom:'Les Rouages de l’Horloger', c:'#e2ccff',
    h:'Les derniers rouages de l’Horloger endormi, remontés par Zéphine. Celui qui les porte peut, une seule fois, faire reculer l’aiguille de quelques secondes.',
    s2:{ pc:1 }, s4:{ relance:1 }, t2:'+1 PC au premier tour', t4:'+1 relance à chaque tour', n6:'Le temps rattrapé',
    t6:'quand le Gardien se relève (second souffle), l’horloge recule : il revient avec 20&nbsp;% de sa vie au lieu de 30&nbsp;%, et tu rejoues ton tour aussitôt', meca:'le Gardien V se relève une fois',
    noms:{ arme:'Aiguille de l’Horloger', tete:'Monocle à rouages', anneau:'Anneau d’échappement', torse:'Gilet à ressorts', pieds:'Bottes du balancier', talisman:'Cœur de l’horloge' } },
  { k:'givre', p:6, r:4, nom:'Le Givre du Roi brisé', c:'#8fe3ff', noire:true, saison:1, pasEncore:true,
    h:'Le Roi de l’Hiver a laissé derrière lui sa couronne fendue ; la glace qui en coule ne fond jamais, mais elle obéit à qui l’a vaincu.',
    s2:{ pv:8 }, s4:{ att:1 }, t2:'+8 PV', t4:'+1 attaque', n6:'Le cœur qui ne gèle pas',
    t6:'tes dés ne gèlent plus, et chaque 1 que tu lances gèle l’ennemi : −2 à son prochain coup', meca:'Runes noires : toutes les mécaniques II à V, plus la rune de la saison (saison 1 : le froid)',
    noms:{ arme:'Lame de givre', tete:'Couronne fendue', anneau:'Anneau du Roi brisé', torse:'Manteau de glace éternelle', pieds:'Bottes de la banquise', talisman:'Larme qui ne fond pas' } },
];
const panDe = k => PANOPLIES.find(p => p.k === k) || null;
const panDuPalier = k => (k | 0) >= 6 ? PANOPLIES.find(p => p.noire) : PANOPLIES.find(p => p.p === (k | 0)) || null;
const marqueCle = k => (k | 0) >= 6 ? 'noire' : String(Math.max(1, k | 0));
const panImg = (k, slot) => `ui/panoplies/${k}-${slot}.webp?v=1`;
// l'icône d'une marque du palier (ui/panoplies/marque-N.webp quand elle sera reçue ; en attendant la médaille du palier, puis 🏅)
function marqueIco(k, t = 1.2) { const c = marqueCle(k), alt = typeof Paliers !== 'undefined' ? Paliers.img((k | 0) >= 6 ? 6 : k | 0 || 1) : '';
  return `<img src="ui/panoplies/marque-${c}.webp?v=1" alt="" style="width:${t}em;height:${t}em;object-fit:contain;vertical-align:-.25em" onerror="this.onerror=${alt ? `function(){this.outerHTML='🏅'}` : 'null'};${alt ? `this.src='${alt}'` : `this.outerHTML='🏅'`}">`; }
function lireMarques() { try { return Object.assign({}, JSON.parse(localStorage.getItem(PAN_CLE_M) || '{}')); } catch (e) { return {}; } }
const marquesDe = k => lireMarques()[marqueCle(k)] | 0;
function donneMarques(k, n) { if (typeof localStorage === 'undefined' || !n) return 0; const M = lireMarques(), c = marqueCle(k); M[c] = Math.max(0, (M[c] | 0) + n); try { localStorage.setItem(PAN_CLE_M, JSON.stringify(M)); } catch (e) {} return n; }
// combien de pièces d'une panoplie : possédées (le coffre) et portées par un héros
const panPossede = (k, slot) => avSac().pieces.some(p => p.pan === k && (!slot || p.slot === slot));
const panPossedees = k => EQ_CASES.filter(c => panPossede(k, c.k)).map(c => c.k);
function panCompte(id) { const n = {}; try { Object.values(equipementDe(id)).forEach(p => { if (p && p.pan) n[p.pan] = (n[p.pan] || 0) + 1; }); } catch (e) {} return n; }
// les bonus de panoplie qui agissent pour CE héros : ajoutés à statsHeros (S) ; S.pan = { clé:nombre porté }, S.pan6 = [panoplies complètes]
function panStats(id, S) {
  const N = panCompte(id); S.pan = N; S.pan6 = [];
  Object.keys(N).forEach(k => { const P = panDe(k); if (!P) return; const n = N[k];
    if (n >= 2) Object.entries(P.s2).forEach(([x, v]) => { S[x] = (S[x] || 0) + v; });
    if (n >= 4) Object.entries(P.s4).forEach(([x, v]) => { S[x] = (S[x] || 0) + v; });
    if (n >= 6) S.pan6.push(k); });
  return S;
}
// une pièce de panoplie neuve : rareté du palier, +N du palier (comme tout le butin depuis le plafond), jamais au-dessus du plafond du compte
function panNouvelle(k, slot, nivFixe) {
  const P = panDe(k), C = EQ_CASES.find(c => c.k === slot); if (!P || !C) return null;
  const p = { id:'eq' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), slot, nom:P.noms[slot], r:P.r, niv:1, pan:k };
  return p; // 01/12 (tout sur la case) : plus de +N sur la pièce ; sa rareté est celle du palier
}
// donner une pièce (slot : une case précise, sinon au hasard parmi les 6) ; déjà possédée : elle se change toute seule en 6 marques
function panDonne(k, slot) {
  const P = panDe(k); if (!P || P.pasEncore) return null; slot = slot || EQ_CASES[Math.floor(Math.random() * EQ_CASES.length)].k;
  if (panPossede(k, slot)) { donneMarques(P.p, PAN_GAIN.doublon); return { doublon:true, k, slot, marques:PAN_GAIN.doublon }; }
  const p = panNouvelle(k, slot); const s = avSac(); s.pieces.push(p); avSacEcrire(s); return { piece:p, k, slot };
}
// le Gardien d'un palier, déjà battu dans ce mode ? (guilde-gardiens = { <mode>: { <palier>: date } })
function gardiensBattus() { try { return JSON.parse(localStorage.getItem(PAN_CLE_G) || '{}') || {}; } catch (e) { return {}; } }
const gardienBattu = (mode, k) => !!(gardiensBattus()[mode] || {})[k];
// le palier le plus haut ouvert par un Gardien, tous modes d'aventure confondus (l'onglet Panoplies : une panoplie s'ouvre quand son palier est ouvert)
function panPalierOuvert() { let k = 1; try { const o = JSON.parse(localStorage.getItem('guilde-paliers') || '{}'); Object.values(o).forEach(v => { k = Math.max(k, v | 0); }); } catch (e) {} return k; }
const panOuverte = P => !P.pasEncore && P.p <= panPalierOuvert();
// UNE VICTOIRE D'AVENTURE au palier k dans un mode. gardien : le boss de fin du mode est tombé (il ouvre le palier suivant la 1re fois).
// Renvoie le bilan pour l'écran de fin : { k, marques, pieces:[…], doublons, ouvert (le palier qui vient de s'ouvrir), premier }
function panVictoire(mode, k, opts = {}) {
  if (typeof localStorage === 'undefined') return null; k = Math.max(1, k | 0); const P = panDuPalier(k), B = { k, mode, marques:0, pieces:[], doublons:0, ouvert:null, premier:false };
  const prend = r => { if (!r) return; if (r.doublon) { B.doublons++; B.marques += r.marques; } else B.pieces.push(r.piece); };
  B.marques += donneMarques(k, PAN_GAIN.victoire);
  if (opts.gardien) {
    const G = gardiensBattus(); G[mode] = G[mode] || {};
    if (!G[mode][k]) { G[mode][k] = Date.now(); try { localStorage.setItem(PAN_CLE_G, JSON.stringify(G)); } catch (e) {} B.premier = true; B.marques += donneMarques(k, PAN_GAIN.gardien1);
      if (P && !P.pasEncore) { const manque = EQ_CASES.map(c => c.k).filter(s => !panPossede(P.k, s)); prend(panDonne(P.k, manque.length ? manque[Math.floor(Math.random() * manque.length)] : null)); } // la pièce sûre du coffre de conquête
      if (typeof Paliers !== 'undefined' && k >= Paliers.ouvertMode(mode) && k < Paliers.TABLE.length) { Paliers.ouvrirSuivant(mode, k); B.ouvert = Paliers.ouvertMode(mode); } }
    else B.marques += donneMarques(k, PAN_GAIN.gardien);
  }
  if (P && !P.pasEncore && Math.random() < (opts.chance != null ? opts.chance : PAN_CHANCE)) prend(panDonne(P.k));
  return B;
}
// 02/12 : RATTRAPAGE DES GARDIENS, une seule fois (règle du 30/11 : ce qui a été fait avant compte). Avant le 29/11, chaque Odyssée
// gagnée battait déjà le boss de fin du palier I (le Gardien I n'a pas de mécanique en plus) : on ouvre le palier II et on donne
// ce qu'aurait donné le 1er Gardien battu (15 marques du palier I + une pièce sûre de la panoplie I), pour l'Odyssée et la Route du Titan.
// 02/12 (soir, Gardiens des Chroniques et de l'Invasion) : même chose pour les Chroniques (succès « scenarios ») et l'Invasion (succès « invasions »),
// avec une AUTRE clé (guilde-gardiens-rattrapage-2) : la première a déjà tourné chez l'utilisateur pour l'Odyssée, on ne la redonne pas.
const GARD_RATTRAPAGES = [
  ['guilde-gardiens-rattrapage', [['odyssee', 'odys', 'l’Odyssée'], ['odyssee-route', 'route', 'la Route du Titan']]],
  ['guilde-gardiens-rattrapage-2', [['chroniques', 'scenarios', 'les Chroniques'], ['invasion', 'invasions', 'l’Invasion']]],
];
function gardiensRattrapage() {
  if (typeof localStorage === 'undefined' || typeof succesValeur !== 'function' || typeof SUCCES === 'undefined') return null; let tous = [];
  GARD_RATTRAPAGES.forEach(([CLE, MODES]) => { if (localStorage.getItem(CLE)) return;
    const G = gardiensBattus(), P = panDuPalier(1), faits = [];
    MODES.forEach(([mode, id, nom]) => {
      let n = 0; try { const s = SUCCES.find(x => x[0] === id); if (s) n = succesValeur(s) | 0; } catch (e) {}
      if (!n || (G[mode] || {})[1]) return;
      G[mode] = G[mode] || {}; G[mode][1] = Date.now(); const B = { mode, nom, n, marques:donneMarques(1, PAN_GAIN.gardien1), piece:null };
      if (P && !P.pasEncore) { const manque = EQ_CASES.map(c => c.k).filter(s => !panPossede(P.k, s)); const r = panDonne(P.k, manque.length ? manque[Math.floor(Math.random() * manque.length)] : null); if (r) { if (r.doublon) B.marques += r.marques; else B.piece = r.piece; } }
      if (typeof Paliers !== 'undefined' && Paliers.ouvertMode(mode) < 2) Paliers.ouvrirSuivant(mode, 1);
      faits.push(B); });
    try { localStorage.setItem(PAN_CLE_G, JSON.stringify(G)); localStorage.setItem(CLE, JSON.stringify({ quand:new Date().toISOString(), faits:faits.map(b => ({ mode:b.mode, n:b.n, marques:b.marques, piece:b.piece ? 1 : 0 })) })); } catch (e) {}
    tous = tous.concat(faits); });
  return tous.length ? tous : null;
}
// le message de la Forge, une seule fois par rattrapage (le rattrapage tourne tout seul au chargement de chaque page, voir plus bas)
function gardiensRattrapageMessage() {
  const NOMS = { odyssee:'l’Odyssée', 'odyssee-route':'la Route du Titan', chroniques:'les Chroniques', invasion:'l’Invasion' }; let l = [];
  GARD_RATTRAPAGES.forEach(([CLE]) => { try { const o = JSON.parse(localStorage.getItem(CLE) || 'null'); if (!o || o.vu || !(o.faits || []).length) return;
    o.vu = 1; localStorage.setItem(CLE, JSON.stringify(o)); l = l.concat(o.faits.map(f => ({ nom:NOMS[f.mode] || f.mode, n:f.n, marques:f.marques, piece:f.piece | 0 }))); } catch (e) {} });
  return l.length ? l : null;
}
if (typeof window !== 'undefined' && typeof document !== 'undefined') window.addEventListener('DOMContentLoaded', () => { try { gardiensRattrapage(); } catch (e) {} });
// le petit bloc de l'écran de fin (marques, pièces, palier ouvert)
function panTexteFin(B) {
  if (!B) return ''; const P = panDuPalier(B.k), nom = typeof Paliers !== 'undefined' ? Paliers.nom(B.k) : B.k;
  return `<div style="margin:8px 0;padding:8px 10px;border-radius:12px;background:#2a2416;border:1px solid #7a6a3a;text-align:center;font-size:.92em">`
    + (B.ouvert ? `<p style="margin:0 0 6px;font-size:1.15em;color:#7dffb0;font-weight:bold">${typeof Paliers !== 'undefined' ? Paliers.ico(B.ouvert, 2) : ''}Palier ${typeof Paliers !== 'undefined' ? Paliers.par(B.ouvert).n : B.ouvert} ouvert dans ce mode&nbsp;!</p><p style="margin:0 0 6px;color:#c9c1ea">Tu as battu le Gardien du palier ${nom}.</p>` : B.premier ? `<p style="margin:0 0 6px;color:#7dffb0;font-weight:bold">🏆 Gardien du palier ${nom} battu pour la première fois&nbsp;!</p>` : '')
    + `<p style="margin:0;color:#f3c96b">${marqueIco(B.k, 1.4)} <b>+${B.marques}</b> marque${B.marques > 1 ? 's' : ''} du palier ${nom} · tu en as ${marquesDe(B.k)}</p>`
    + B.pieces.map(p => `<p style="margin:6px 0 0"><img src="${panImg(p.pan, p.slot)}" alt="" style="width:2em;height:2em;object-fit:contain;vertical-align:middle" onerror="this.remove()"> <b style="color:${(panDe(p.pan) || {}).c || '#f3c96b'}">${p.nom}</b> · ${P ? P.nom : ''} (${panPossedees(p.pan).length}/6)</p>`).join('')
    + (B.doublons ? `<p style="margin:4px 0 0;color:#c9c1ea">${B.doublons} pièce${B.doublons > 1 ? 's' : ''} déjà possédée${B.doublons > 1 ? 's' : ''} : changée${B.doublons > 1 ? 's' : ''} en marques.</p>` : '')
    + `<p style="margin:4px 0 0;font-size:.85em;color:#c9c1ea">Les marques achètent les pièces qui manquent chez le Forgeron, onglet 🛡 Panoplies.</p></div>`;
}
// acheter une pièce à l'onglet « 🛡 Panoplies » (toute action qui coûte est confirmée par l'écran avant)
function panAchete(k, slot) {
  const P = panDe(k); if (!P) return 'Panoplie inconnue.'; if (!panOuverte(P)) return `Bats d’abord le Gardien du palier ${P.p > 1 && typeof Paliers !== 'undefined' ? Paliers.par(P.p - 1).n : ''}.`;
  if (panPossede(k, slot)) return 'Tu as déjà cette pièce.'; if (marquesDe(P.p) < PAN_PRIX) return `Il faut ${PAN_PRIX} marques du palier.`;
  donneMarques(P.p, -PAN_PRIX); const p = panNouvelle(k, slot, P.p > 1 && typeof Paliers !== 'undefined' ? Paliers.nivMax(P.p - 1) - 4 : 1); const s = avSac(); s.pieces.push(p); avSacEcrire(s); return 'ok';
}
// pour les combats (aventure.js equipeCombat) : les effets des panoplies portées par le héros. aventure = un mode d'aventure (le pouvoir à 6 pièces y agit)
function panCombat(id) { const S = statsHeros(id); return { pan:S.pan || {}, pan6:S.pan6 || [], relance1:S.relance1 || 0, briseB:S.briseB || 0, soinPct:S.soinPct || 0 }; }

// ----------------------------------------------------------------------------------------------- les caractéristiques et la puissance
// tout ce que le héros gagne (niveau + rang + équipement), contre les monstres
function statsHeros(id) {
  const h = etatH(id), r = h.rang, n = h.niv, S = { niv:n, rang:r, pv:0, att:0, def:0, agi:0, des:0, bouclier:0, pc:0, relance:0, main:0 };
  S.pv += Math.floor(n / 10);                       // niveau : +1 PV tous les 10 niveaux
  S.att += (n >= 100 ? 1 : 0) + (n >= 200 ? 1 : 0); S.def += (n >= 50 ? 1 : 0) + (n >= 150 ? 1 : 0) + (n >= 250 ? 1 : 0); S.agi += n >= 120 ? 1 : 0;
  if (r >= 1) S.pv += 6; if (r >= 3) S.bouclier += 2; if (r >= 5) S.pc += 1; if (r >= 7) S.pv += 10; if (r >= 9) S.relance += 1; if (r >= 12) S.main += 1; if (r >= 14) { S.att += 1; S.bouclier += 2; }
  if (typeof localStorage !== 'undefined') Object.values(equipementDe(id)).filter(Boolean).forEach(p => Object.entries(eqStats(p)).forEach(([k, v]) => { S[k] += v; }));
  panStats(id, S); // 29/11 (lot 4 partie 2) : les bonus à 2 et 4 pièces des panoplies (S.pan, S.pan6 pour le pouvoir à 6 pièces)
  const PB = parangonBonus(id); Object.keys(PB).forEach(k => { S[k] += PB[k]; }); // 29/11 : le Parangon (pas dans le Duel : le Duel ne lit jamais statsHeros)
  return S;
}
// ----------------------------------------------------------------------------------------------- LE PARANGON (29/11, inspiration Diablo 3 et 4)
// Quand les 4 emplacements de pouvoirs sont au rang 10 (pouvoirs-heros.js), les points de niveau en trop vont dans le Parangon, sans fin.
// 4 lignes ; 1 point = 1 cran. Rendements doux : les 20 premiers crans d'une ligne comptent en entier, du 21e au 60e à moitié, au-delà au quart.
// Chaque ligne donne un vrai bonus entier (ce que les combats savent lire), au fil des paliers ; la barre de la ligne montre l'avance vers le prochain.
// Stockage (29/11 soir : commun au compte) : guilde-etoiles → par = { vie, force, garde, elan } ; heros[id].pw.parPlus (points reçus aux Échanges), pw.parMoins (points donnés).
const PAR_LIGNES = [
  { k:'vie', e:'❤', n:'Vie', pas:1, d:'+1 % de tes PV de départ par étoile (au moins +1 PV dès la 1re)' },
  { k:'force', e:'⚔', n:'Force', pas:8, d:'+1 aux dégâts toutes les 8 étoiles' },
  { k:'garde', e:'🛡', n:'Garde', pas:5, d:'+1 de bouclier au début de chaque combat toutes les 5 étoiles' },
  { k:'elan', e:'✨', n:'Élan', pas:12, d:'toutes les 12 étoiles : +1 relance, puis +1 PC au début du combat, à tour de rôle' },
];
const parEffectif = c => Math.min(c, 20) + Math.min(Math.max(c - 20, 0), 40) / 2 + Math.max(c - 60, 0) / 4;
// 29/11 soir : LE PARANGON EST COMMUN AU COMPTE (guilde-etoiles → par = { vie, force, garde, elan }). Les crans posés avant sur un héros
// (heros[id].pw.par) y passent tout seuls, une fois (parMigre). Les points qui le remplissent : pouvoirs-heros.js (parGagnes, parLibres).
function parMigre(d) {
  let bouge = false; d.par = d.par || {};
  Object.values(d.heros || {}).forEach(h => { if (h && h.pw && h.pw.par) { Object.entries(h.pw.par).forEach(([k, v]) => { if (v | 0) d.par[k] = (d.par[k] || 0) + (v | 0); }); delete h.pw.par; bouge = true; } });
  return bouge;
}
const parCrans = () => { if (typeof localStorage === 'undefined') return {}; try { const d = lireEtoiles(); if (parMigre(d)) ecrireEtoiles(d); return d.par || {}; } catch (e) { return {}; } };
const parTotal = () => Object.values(parCrans()).reduce((t, v) => t + (v | 0), 0);
function parEcrit(f) { const d = lireEtoiles(); parMigre(d); f(d.par); ecrireEtoiles(d); }
const pvBaseDe = id => { if (PV_BASE[id]) return PV_BASE[id]; try { const a = typeof avTrouve === 'function' ? avTrouve(id) : null; if (a && PV_BASE[a.voie]) return PV_BASE[a.voie]; } catch (e) {} return 44; };
// le bonus d'une ligne pour un nombre de crans : { pv, att, bouclier, relance, pc } + l'avance vers le prochain palier (0 à 1)
function parLigneBonus(k, c, id) {
  const E = parEffectif(c | 0), L = PAR_LIGNES.find(x => x.k === k), B = {};
  // 29/11 soir (retour de l'utilisateur : « 1 étoile de Vie = pas encore de bonus ») : 1 % de 44 PV = 0,44 → arrondi à 0 ; la 1re étoile donne maintenant au moins +1 PV
  if (k === 'vie') { B.pv = E > 0 ? Math.max(1, Math.round(pvBaseDe(id) * E / 100)) : 0; return { B, avance:(pvBaseDe(id) * E / 100) % 1 }; }
  const n = Math.floor(E / L.pas), avance = (E % L.pas) / L.pas;
  if (k === 'force') B.att = n; else if (k === 'garde') B.bouclier = n; else if (k === 'elan') { B.relance = Math.ceil(n / 2); B.pc = Math.floor(n / 2); }
  return { B, avance };
}
function parangonBonus(id) {
  const C = parCrans(), T = {}; // les crans du compte, avec les PV de départ de CE héros pour la Vie
  PAR_LIGNES.forEach(L => { if (!C[L.k]) return; const { B } = parLigneBonus(L.k, C[L.k], id); Object.keys(B).forEach(x => { if (B[x]) T[x] = (T[x] || 0) + B[x]; }); });
  return T;
}
// 29/11 soir : LA CONSTELLATION (ex-Parangon) dessinée en SEGMENTS : une case par étoile entre le dernier bonus et le prochain
// { faits, total } = les étoiles déjà posées dans ce tronçon / les étoiles du tronçon (rendements doux compris)
function parSegments(k, c, id) {
  const val = n => JSON.stringify(parLigneBonus(k, n, id).B); let a = c, b = c + 1;
  while (a > 0 && val(a - 1) === val(c)) a--; while (b < c + 400 && val(b) === val(c)) b++;
  return { faits:c - a, total:b - a, prochain:parLigneBonus(k, b, id).B };
}
const parTexteBonus = B => [B.pv && `❤ +${B.pv} PV`, B.att && `⚔ +${B.att} dégât${B.att > 1 ? 's' : ''}`, B.bouclier && `🛡 +${B.bouclier} bouclier`, B.relance && `🎲 +${B.relance} relance${B.relance > 1 ? 's' : ''}`, B.pc && `◆ +${B.pc} PC`].filter(Boolean).join(' · ');
// 29/11 soir : l'icône peinte de la Puissance (ui/paliers/puissance.webp), à la place de ⚡ ; taille en em (suit le texte)
const icoPuiss = (t = 1.25) => `<img src="ui/paliers/puissance.webp?v=1" alt="⚡" style="width:${t}em;height:${t}em;object-fit:contain;vertical-align:-.28em" onerror="this.outerHTML='⚡'">`;
const PV_BASE = { maelle:44, aldric:47, pip:35, oria:44, gorm:47, zephine:44 };
// 29/11 (lot 1 du plan des modes, Architecture-des-modes-29-11.md) : LA PUISSANCE = UN seul nombre lisible, commun à tous les modes.
// Calculée avec ce que gainHeros mesure déjà (niveau, rang, équipement, faces forgées, Parangon), SANS diviser par les PV de base du héros :
// deux héros pareillement montés ont la même Puissance. + les crans effectifs du Parangon (rendements doux compris), pour que chaque cran se voie
// (les bonus du Parangon sont des paliers entiers : sans ça, 7 crans de Force ne montreraient rien).
// Repères (outils/profils-heros.mjs, mesurés le 29/11) : débutant 0, moyen ≈ 110, Fez ≈ 350, Fez + Parangon 40 ≈ 540. Sert aux paliers (paliers.js).
// pvBase : ancien paramètre, ignoré (gardé pour les appels existants).
const puissanceBrute = id => { const S = statsHeros(id); return S.pv + 1.5 * S.bouclier + 3 * S.def + 4 * S.att + 2 * S.agi + 8 * (S.des + S.main) + 5 * S.relance + 5 * S.pc + 1.5 * forgeHeros(id); };
// l'écriture d'une Puissance : espace insécable pour les milliers (3 450)
const puissTxt = n => String(Math.round(n) | 0).replace(/\B(?=(\d{3})+(?!\d))/g, '\u00a0');
function puissanceHeros(id) {
  try { const C = parCrans(), par = PAR_LIGNES.reduce((t, L) => t + parEffectif(C[L.k] | 0), 0); return 10 * Math.max(0, Math.round(1.5 * puissanceBrute(id) + par)); /* 29/11 ~19 h 15 (décision de l'utilisateur) : ×10, « gros chiffres » ; seuils de paliers.js ×10 aussi */ } catch (e) { return 0; }
}
// 15/11 soir (choix de l'utilisateur : « les ennemis qui suivent ») : LE FACTEUR DE FORCE. Contre les monstres, les ennemis prennent de la force
// selon ce que le héros a VRAIMENT gagné (PV, bouclier, défense, attaque, dés, relances, PC), ramené à ses PV de base. Ils rattrapent
// SUIVI = 70 % de ce gain : monter son héros reste utile (il garde 30 % d'avance), mais un héros très monté n'écrase plus tout.
// État vérifié le 29/11 (Releve-stats-par-mode-29-11.md) : ACTIF dans la Crypte, la Descente, la Fosse, l'Odyssée (et sa famille : Grande aventure,
// sans fin, Route, Tour des épreuves), les Expéditions v4, les Chroniques et le Rempart, chacun avec SON taux. La Défense a sa propre formule
// (suiviDefense, defense-moteur.js), sans forceSuiveuse. Jamais en Duel. Le lot 3 du plan des modes la remplacera par les paliers (paliers.js).
const SUIVI = 0.7;
// 22/11 (l'utilisateur : « le mode se met au niveau de l'aventurier choisi ») : les faces FORGÉES du dé (héros d'aventure) comptent aussi, 1,5 par point
const forgeHeros = id => { try { const a = typeof avTrouve === 'function' ? avTrouve(id) : null; return a && a.bonus ? a.bonus.reduce((t, v) => t + (v | 0), 0) : 0; } catch (e) { return 0; } };
function gainHeros(id) { return Math.max(0, puissanceBrute(id) / (PV_BASE[id] || 44)); }
function forceSuiveuse(id) { if (typeof localStorage === 'undefined') return 1; try { return Math.round((1 + SUIVI * gainHeros(id)) * 100) / 100; } catch (e) { return 1; } }
// (ancien nom) les bonus contre les monstres, utilisés par l'Odyssée, la Grande aventure, les épreuves…
function bonusHerosPvE(id) { const S = statsHeros(id); return { pv:S.pv, bouclier:S.bouclier + S.def, pc:S.pc, relance:S.relance, main:S.main + S.des, att:S.att, agi:S.agi, des:S.des }; }

// ----------------------------------------------------------------------------------------------- l'armurerie
const niveauEquip = k => { if (typeof localStorage === 'undefined') return 1; const c = lireEtoiles().armurerie[k] || 0; return c >= 5 ? 3 : c >= 3 ? 2 : 1; };
const valEquip = (k, niv) => (EQUIP_VAL[k] || [0, 0, 0])[(niv || niveauEquip(k)) - 1];
// la phrase d'un objet à son niveau (les chiffres changent avec les étoiles)
function descEquip(k, niv) {
  const v = valEquip(k, niv);
  return { hache:`+${v} PC au premier tour de chaque combat.`, lame:`L’ennemi commence chaque combat avec ${v} % de vie en moins.`, arc:`${v} dégâts à l’ennemi avant le premier tour.`,
    marteau:`${v} carte${v > 1 ? 's' : ''} de plus en main au début de chaque combat.`, cuir:`Bouclier ${v} au début de chaque combat.`, cape:`+${v} huile en arrivant sur chaque île.`,
    cotte:`Bouclier ${v} au début de chaque combat.`, heaume:`+${v} PV max tant que tu le portes.`, trefle:`${v} relance${v > 1 ? 's' : ''} gratuite${v > 1 ? 's' : ''} de plus à chaque tour.`,
    bourse:`+${v} or à chaque combat gagné.`, griffe:`Rend ${v} PV après chaque combat gagné.`, anneau:`+${v} PC au début de chaque combat.` }[k] || '';
}
// 29/11 (lot 4) : palier = le palier de la partie : une relique déjà au maximum de ce palier (paliers.js relMax) ne gagne pas d'exemplaire :
// à la place, 10 poussières de rune. Renvoie 'plafond' dans ce cas.
const REL_PLAFOND_POU = 10;
function armurerieAjoute(k, silence, palier) {
  if (typeof localStorage === 'undefined' || !EQUIP[k]) return; const d = lireEtoiles(), avant = niveauEquip(k);
  if (palier && typeof Paliers !== 'undefined' && (d.armurerie[k] || 0) >= Paliers.relMax(palier)) { d.poussiere = (d.poussiere || 0) + REL_PLAFOND_POU; ecrireEtoiles(d);
    if (!silence && typeof annonceRang === 'function') annonceRang(`🏔 ${EQUIP[k][2]} : déjà au maximum du palier ${Paliers.par(palier).n} · +${REL_PLAFOND_POU} 🔹 à la place`); return 'plafond'; } d.armurerie[k] = (d.armurerie[k] || 0) + 1; ecrireEtoiles(d);
  const apres = niveauEquip(k); if (!silence && typeof annonceRang === 'function') annonceRang(apres > avant ? `⚒ ${EQUIP[k][2]} fusionne : ${'★'.repeat(apres)} !` : `🎒 ${EQUIP[k][2]} rejoint ton armurerie`, apres > avant);
}
const RELIQUES_PL = { arme:'Relique d’arme', armure:'Relique d’armure', talisman:'Relique-talisman' };
const equipHeros = id => Object.assign({ arme:null, armure:null, talisman:null }, lireEtoiles().equip[id] || {});
function equipeHeros(id, pl, k) { const d = lireEtoiles(); if (k && !d.armurerie[k]) return false; d.equip[id] = Object.assign({ arme:null, armure:null, talisman:null }, d.equip[id] || {}); d.equip[id][pl] = k || null; ecrireEtoiles(d); return true; }
// prochain exemplaire pour la fusion : « 2 / 3 »
function fusionTxt(k) { const c = lireEtoiles().armurerie[k] || 0; return c >= 5 ? '★★★ (au maximum)' : c >= 3 ? `★★ · ${c} / 5 pour ★★★` : `★ · ${c} / 3 pour ★★`; }

// =============================================================================================== 19/11 (décision de l'utilisateur) : REMETTRE UN HÉROS À ZÉRO (comme le « Repos des héros » d'AFK Arena)
// Gratuit, une fois par jour (tous héros confondus). Rendu : 100 % de l'or et de la poussière dépensés en niveaux (calculés exactement avec coutNiveau),
// les éclats dépensés pour les rangs (COUT_NIV) en éclats de Guilde 💠, l'équipement porté au coffre AVEC son niveau (la case ne le garde plus : pas de double),
// les points de pouvoirs (rangs effacés) et de forge du dé. Le héros repart niveau 1, rang Commun. Ce qui ne bouge PAS : les reliques, les éclats
// pas encore dépensés du héros, les trophées, l'XP du rang de la Guilde. Un héros d'aventure garde son nom, son apparence et son histoire ; son Passif repasse à choisir.
const ZERO_CLE = 'guilde-zero-jour';
const jourZero = () => { const d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); };
const zeroDispo = () => { try { return localStorage.getItem(ZERO_CLE) !== jourZero(); } catch (e) { return false; } };
function bilanZero(id) {
  const d = lireEtoiles(), h = etatHerosE(JSON.parse(JSON.stringify(d)), id), s = avSac(); let or = 0, pou = 0, ec = 0;
  for (let n = 1; n < (h.niv || 1); n++) { const c = coutNiveau(n); or += c.or; pou += c.pou; }
  for (let r = 0; r < (h.rang || 0); r++) ec += COUT_NIV[r] || 0;
  const pieces = EQ_CASES.map(c => { const pid = (h.gear || {})[c.k]; return pid && s.pieces.find(x => x.id === pid); }).filter(Boolean);
  // 01/12 (tout sur la case) : les niveaux des cases sont rendus en or (ce qu'ils ont coûté)
  const cases = EQ_CASES.map(c => ({ k:c.k, n:((h.lv || {})[c.k]) | 0 })).filter(x => x.n > 1), orCases = cases.reduce((t, x) => t + coutCase(x.n), 0);
  const rangsPw = h.pw && h.pw.rangs ? Object.values(h.pw.rangs).reduce((t, v) => t + (v || 0), 0) : 0;
  const a = typeof avTrouve === 'function' ? avTrouve(id) : null, forge = a && a.bonus ? a.bonus.reduce((t, v) => t + v, 0) : 0;
  return { or, pou, ec, pieces, cases, orCases, rangsPw, forge, niv:h.niv || 1, rang:h.rang || 0, rien:!or && !pou && !ec && !pieces.length && !cases.length && !rangsPw && !forge };
}
function remetAZero(id) {
  if (!zeroDispo()) return 'Déjà utilisé aujourd’hui : reviens demain.';
  const B = bilanZero(id); if (B.rien) return 'Ce héros est déjà au départ : rien à rendre.';
  const d = lireEtoiles(), h = etatHerosE(d, id), s = avSac();
  // l'équipement porté retourne au coffre ; 01/12 : les cases repartent à +1 et leur prix est rendu en or (B.orCases)
  EQ_CASES.forEach(c => { h.gear[c.k] = null; }); h.lv = {};
  s.or += B.or + B.orCases; d.poussiere = (d.poussiere || 0) + B.pou; d.libres = (d.libres || 0) + B.ec;
  h.niv = 1; h.rang = 0; h.n = 0;
  if (h.pw) { h.pw.rangs = {}; if (typeof avTrouve === 'function' && avTrouve(id)) { ['groupe', 'solo'].forEach(k => { if (h.pw[k]) delete h.pw[k].passif; }); h.pw.repriseT = 1; } }
  avSacEcrire(s); ecrireEtoiles(d);
  if (typeof avMaj === 'function' && typeof avTrouve === 'function' && avTrouve(id)) avMaj(id, a => { a.bonus = [0, 0, 0, 0, 0, 0]; a.talents = {}; });
  try { localStorage.setItem(ZERO_CLE, jourZero()); } catch (e) {}
  return 'ok';
}

// ----------------------------------------------------------------------------------------------- LES ÉCHANGES DU FORGERON (29/11, demande de l'utilisateur)
// « Dans beaucoup de jeux, chaque ressource contre une autre. » Une valeur par ressource, en pièces d'or (déduite des coûts du jeu),
// on reçoit 70 % de ce qu'on donne (la perte empêche de tricher en faisant tourner), et chaque échange a une limite par jour (remise à zéro à minuit).
//   🪙 or = 1 · 🔹 poussière = 2 (on en gagne deux fois moins que d'or, et un niveau en demande deux fois moins : coutNiveau)
//   ✨ éclat d'un héros = 5 (le Forgeron les change déjà 1 → 2 poussière, soit 80 %) · 💠 éclat de Guilde = 8 (il va sur le héros de son choix)
//   ⬆ point de compétence (Parangon) : se DONNE seulement en trop (tout au rang 10), vaut 140 ; se REÇOIT au prix du prochain niveau du héros (or + 2 × poussière), ÷ 0,7
const ECH_TAUX = 0.7, ECH_POINT_DON = 140, ECH_CLE = 'guilde-echanges';
const ECH_RESS = [
  { k:'or', e:'🪙', ico:'ress-or', n:'Or', v:1, lot:100 },
  { k:'pou', e:'🔹', ico:'ress-poussiere', n:'Poussière de rune', v:2, lot:50 },
  { k:'eclat', e:'✨', ico:'ress-eclat-heros', n:'Éclats du héros', v:5, lot:20, heros:true },
  { k:'guilde', e:'💠', ico:'ress-eclats', n:'Éclats de Guilde', v:8, lot:10 },
  { k:'point', e:'⬆', ico:'ress-point', n:'Point de compétence', v:ECH_POINT_DON, lot:1, heros:true },
];
const ECH_MAX = (de, vers) => vers === 'point' ? 1 : de === 'point' ? 3 : 5; // fois par jour
const echJour = () => { const d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); };
function echCompte() { let o; try { o = JSON.parse(localStorage.getItem(ECH_CLE) || '{}'); } catch (e) { o = {}; } if (o.j !== echJour()) o = { j:echJour(), n:{} }; return o; }
const echFaits = (de, vers) => echCompte().n[de + '>' + vers] || 0;
function echStock(k, hid) {
  if (k === 'or') return avSac().or; const d = lireEtoiles();
  if (k === 'pou') return d.poussiere || 0; if (k === 'guilde') return d.libres || 0;
  if (k === 'eclat') return hid ? etatH(hid).e || 0 : 0;
  if (k === 'point') return hid && typeof toutAuMax === 'function' && toutAuMax(hid) ? Math.min(parEnTrop(hid), parLibres()) : 0; // 29/11 soir : pris sur ce héros et libre dans le Parangon commun
  return 0;
}
// l'offre : combien on donne pour un échange, combien on reçoit
function echOffre(de, vers, hid) {
  const A = ECH_RESS.find(r => r.k === de), B = ECH_RESS.find(r => r.k === vers); if (!A || !B || de === vers) return null;
  if ((A.heros || B.heros) && !hid) return null;
  let donne, recoit;
  if (vers === 'point') { const c = coutNiveau(Math.max(1, niveauH(hid) || 1)), V = c.or + 2 * c.pou; recoit = 1; donne = Math.ceil(V / ECH_TAUX / A.v); }
  else { donne = A.lot; recoit = Math.floor(donne * A.v * ECH_TAUX / B.v); }
  const faits = echFaits(de, vers), max = ECH_MAX(de, vers), stock = echStock(de, hid);
  return { A, B, donne, recoit, faits, max, reste:max - faits, stock, possible:Math.min(max - faits, Math.floor(stock / donne)) };
}
function echFaire(de, vers, hid, fois = 1) {
  const O = echOffre(de, vers, hid); if (!O) return 'Échange impossible.';
  if (de === 'point' && !(typeof toutAuMax === 'function' && toutAuMax(hid))) return 'Seuls les points en trop se changent : mets d’abord les 4 pouvoirs au rang 10.';
  fois = Math.min(fois | 0, O.possible); if (fois <= 0) return O.reste <= 0 ? 'Limite du jour atteinte : reviens demain.' : 'Pas assez à donner.';
  const tot = O.donne * fois, gain = O.recoit * fois, mod = (k, n) => {
    if (k === 'or') { const s = avSac(); s.or = Math.max(0, s.or + n); avSacEcrire(s); return; }
    if (k === 'point') { for (let i = 0; i < Math.abs(n); i++) n < 0 ? parDonnePoint(hid) : parRecoitPoint(hid); return; }
    const d = lireEtoiles();
    if (k === 'pou') d.poussiere = Math.max(0, (d.poussiere || 0) + n); else if (k === 'guilde') d.libres = Math.max(0, (d.libres || 0) + n); else if (k === 'eclat') { const h = etatHerosE(d, hid); h.e = Math.max(0, (h.e || 0) + n); }
    ecrireEtoiles(d); };
  mod(de, -tot); mod(vers, gain);
  const C = echCompte(); C.n[de + '>' + vers] = (C.n[de + '>' + vers] || 0) + fois; try { localStorage.setItem(ECH_CLE, JSON.stringify(C)); } catch (e) {}
  return 'ok';
}

// =============================================================================================== 01/12 : TOUT SUR LA CASE, LA MIGRATION (une seule fois)
// Décision de l'utilisateur (comme AFK Journey) : les pièces n'ont plus de +N, tout est sur la CASE du héros. AUCUNE PERTE :
//   • pièce PORTÉE : sa case monte à son +N si elle était plus bas (case = max(case, +N de la pièce)) ;
//     si la case ET la pièce avaient toutes deux été montées, la plus petite des deux est rendue en or (sinon elle serait payée deux fois) ;
//   • pièce du COFFRE (non portée) avec un +N : ce +N est rendu en or, au prix de la case (coutCase), puis la pièce repasse à +1 ;
//   • toutes les pièces repassent à niv 1 (le champ reste, il ne compte plus).
// Clé guilde-case-migre (sauvegardée sur le compte comme toutes les clés guilde-) = le bilan, pour la fenêtre du 1er passage (vu:1 une fois lue).
const CASE_MIG_CLE = 'guilde-case-migre';
function caseMigreInfo() { try { return JSON.parse(localStorage.getItem(CASE_MIG_CLE) || 'null'); } catch (e) { return null; } }
function caseMigre() {
  if (typeof localStorage === 'undefined') return null;
  try { if (localStorage.getItem(CASE_MIG_CLE)) return null; } catch (e) { return null; }
  const d = lireEtoiles(), s = avSac(), porte = {}; let or = 0; const cases = [], pieces = [];
  Object.keys(d.heros || {}).forEach(hid => Object.entries(d.heros[hid].gear || {}).forEach(([k, pid]) => { if (pid) porte[pid] = [hid, k]; }));
  (s.pieces || []).forEach(p => { const n = Math.min(p.niv | 0, eqNivMax(p)), w = porte[p.id];
    if (w && d.heros[w[0]]) { const h = d.heros[w[0]]; h.lv = h.lv || {}; const av = h.lv[w[1]] | 0, nv = Math.max(av, n);
      if (nv > Math.max(1, av)) cases.push({ h:w[0], k:w[1], de:Math.max(1, av), a:nv });
      if (Math.min(av, n) > 1) { const c = coutCase(Math.min(av, n)); or += c; pieces.push({ nom:p.nom, r:p.r, niv:Math.min(av, n), or:c, porte:1 }); }
      if (nv > 1) h.lv[w[1]] = nv; }
    else if (n > 1) { const c = coutCase(n); or += c; pieces.push({ nom:p.nom, r:p.r, niv:n, or:c }); }
    p.niv = 1; });
  s.or = (s.or || 0) + or; avSacEcrire(s); ecrireEtoiles(d);
  const B = { j:new Date().toISOString().slice(0, 10), or, cases, pieces, vu:(cases.length || or) ? 0 : 1 };
  try { localStorage.setItem(CASE_MIG_CLE, JSON.stringify(B)); } catch (e) {}
  return B;
}
try { caseMigre(); } catch (e) { console.error(e); }
