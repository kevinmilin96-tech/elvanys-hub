// =============================================================================================== LE SAVOIR DE LA GARDE (30/11, validé par l'utilisateur)
// Un ARBRE commun à la Défense de la porte et au Rempart des runes, commun au compte (tous les héros).
// Proposition validée : ~/perso/dice-arena/Savoir-de-la-Garde-proposition.md (3 branches × 4 compétences à 3 rangs, coût 1 / 2 / 3 points ;
// un SOMMET de 10 points ouvert après 15 points dépensés dans sa branche ; 6 compétences CACHÉES révélées par des succès de vague).
// On gagne des points de savoir en jouant (vagues tenues, boss, Fléau, victoire, record). Un rattrapage une seule fois lit le passé.
// ÉQUITÉ : aucun effet et aucun point dans les modes à chances égales (défi du jour, entraînement).
// Ce fichier : les données, la sauvegarde (clé guilde-savoir, sauvegardée sur le compte comme toutes les clés guilde-), les points,
// le rattrapage, les révélations, savoirEffets() lu par les deux moteurs, et quelques fenêtres communes (choix, dé fou, fin de partie).
(function () {
const CLE = 'guilde-savoir';
const nb = s => String(s).replace(/ ([:;!?»])/g, ' $1').replace(/« /g, '« ');
const JS = (k, d) => { try { return JSON.parse(localStorage.getItem(k) || 'null') || d; } catch (e) { return d; } };

// ------------------------------------------------------------------ l'arbre
const COUT_RANG = [1, 2, 3], SOMMET_COUT = 10, SOMMET_SEUIL = 15;
const BRANCHES = [
  { k:'bat', e:'🏗', n:'Le Bâtisseur', c:'#f3c96b', d:'Les tours et les cases.',
    comps:[
      { k:'fond', e:'🧱', n:'Fondations', r:['+1 PC au départ (Rempart : +4 ◆)', '+2 PC au départ (Rempart : +8 ◆)', '+3 PC au départ (Rempart : +12 ◆)'] },
      { k:'macon', e:'🔨', n:'Maçon pressé', r:['Démolir rend +1 de plus ; 1 déplacement gratuit par partie', 'Démolir rend +2 de plus ; 2 déplacements gratuits', 'Démolir rend +3 de plus ; 3 déplacements gratuits'] },
      { k:'chantier', e:'🟨', n:'Chantier en plus', r:['Une case de tour dorée en plus (chemin du milieu)', 'Deux cases dorées (les deux chemins du bord)', 'Trois cases dorées (un par chemin)'],
        rem:'Défense : une case de plus devant le rempart. Rempart (25 cases, de la place partout) : la case dorée est gratuite à bâtir et sa tour frappe 20 % plus fort.' },
      { k:'veterans', e:'🎖', n:'Tours de vétérans', r:['1 tour offerte au début (sans dé ni PC), posée où tu veux', '2 tours offertes', '3 tours offertes'] } ],
    sommet:{ k:'geante', e:'🏰', n:'La tour géante', d:'Une fois par partie, deux tours voisines de niveau 8 ou plus fusionnent en une TOUR GÉANTE sur 2 cases : elle tire sur 3 chemins à la fois et, de temps en temps, écrase un monstre d’un grand coup de pied (un monstre ordinaire tombe d’un coup, une élite perd 30 % de sa vie, un boss 6 %, le Fléau 3 %).' } },
  { k:'alc', e:'⚗', n:'L’Alchimiste', c:'#7dffb0', d:'Les éléments et les réactions.',
    comps:[
      { k:'flacons', e:'🧪', n:'Flacons ouverts', r:['Réactions +10 %', 'Réactions +20 %', 'Réactions +30 %'] },
      { k:'chaine', e:'🔗', n:'Chaîne courte', r:['La chaîne de réactions commence à ×1,25 (au lieu de ×1)', '… à ×1,5', '… à ×1,75'] },
      { k:'meteo', e:'🌦', n:'Météo apprivoisée', r:['Avant chaque vague, choisir la météo parmi 2', '… parmi 3', '… parmi toutes'] },
      { k:'fleau', e:'☄', n:'Fléau dissous', r:['Le Fléau perd 10 % de vie', '… 20 %', '… 30 %'] } ],
    sommet:{ k:'chaudron', e:'🫕', n:'Le chaudron qui déborde', d:'Chaque réaction en déclenche une 2e au hasard (à 30 %) sur le même monstre : de la vapeur qui électrocute un nuage qui gèle… Bulle « ⚗ Ça déborde ! » et des chiffres partout.' } },
  { k:'des', e:'🎲', n:'Le Joueur de dés', c:'#b98cff', d:'La chance et le jeu.',
    comps:[
      { k:'main', e:'🔥', n:'Main chaude', r:['+1 relance par partie', '+2 relances par partie', '+3 relances par partie'], rem:'Rempart : des relances du choix des cartes.' },
      { k:'dore', e:'🌟', n:'Dé doré', r:['Une vague sur 3 : un dé doré (compte pour 2 niveaux)', 'Une vague sur 2', 'Chaque vague'] },
      { k:'face', e:'🎯', n:'Face au choix', r:['1 fois par partie, choisir la face d’un dé', '2 fois par partie', '3 fois par partie'] },
      { k:'pari', e:'🐱', n:'Pari de Moustache', r:['Parier « aucun monstre ne touche la porte » avant une vague : gagné +3 PC (Rempart +6 ◆)', 'Gagné : +4 PC (Rempart +8 ◆)', 'Gagné : +5 PC (Rempart +10 ◆)'] } ],
    sommet:{ k:'defou', e:'🤪', n:'Le dé fou', d:'Une fois par vague, lance le dé fou : ① les monstres dansent · ② pluie de mini-tours · ③ Moustache en boulet de canon · ④ des monstres changent de camp · ⑤ la porte devient un trampoline · ⑥ tous les dégâts ×2.' } } ];
// les compétences CACHÉES : [clé, émoji, nom, effet, indice, coût]
const CACHEES = [
  { k:'dep10', e:'🚩', n:'Départ à la vague 10', d:'En sans fin, commencer directement à la vague 10 avec un budget (tours, niveaux, PC) que tu places toi-même avant que la vague parte. Les vagues sautées ne rapportent pas de savoir.', i:'Tiens jusqu’à la vague 10 en sans fin…', cout:8 },
  { k:'dep20', e:'🚩', n:'Départ à la vague 20', d:'Pareil, à la vague 20, avec un budget plus gros.', i:'Tiens jusqu’à la vague 20 en sans fin…', cout:10 },
  { k:'dep30', e:'🚩', n:'Départ à la vague 30', d:'Pareil, à la vague 30.', i:'Tiens jusqu’à la vague 30 en sans fin…', cout:12 },
  { k:'brise', e:'💥', n:'Brise-Fléau', d:'Le Fléau n’est plus immunisé aux états après le premier coup qu’il reçoit (gel, brûlure, poison…).', i:'Abats le Fléau une première fois…', cout:8 },
  { k:'echo', e:'🔔', n:'L’Écho du Rempart', d:'Au Rempart, les pouvoirs des tours (la Salve) se rechargent 25 % plus vite.', i:'Trois étoiles sur les 5 niveaux du premier monde du Rempart…', cout:6 },
  { k:'auto', e:'🤖', n:'La Garde automatique', d:'Dans la Défense de la porte : tu poses ton rempart de départ, puis un pilote joue les vagues à ta place, en accéléré (×4), sous tes yeux. Il te rend la main devant un boss ou si la porte passe sous la moitié, et tu peux la reprendre quand tu veux. Les points de savoir des vagues qu’il joue sont divisés par 2.', i:'Tiens jusqu’à la vague 25 sans que la porte perde un seul PV…', cout:10 } ];
// les DÉPARTS AVANCÉS : le budget = ce qu'un bon joueur a normalement à cette vague (mesuré au simulateur le 30/11, voir le compte rendu)
const DEPARTS = {
  defense:{ 10:{ tours:9, niveaux:130, pc:5, porte:15 }, 20:{ tours:9, niveaux:230, pc:8, porte:17 }, 30:{ tours:9, niveaux:330, pc:8, porte:18 } }, // bon joueur mesuré : 9 tours, 123 / 211 / 284 niveaux, +10 % pour les reliques qu'on n'a pas
  rempart:{ 10:{ tours:14, niveaux:50, energie:15, rempart:20 }, 20:{ tours:15, niveaux:66, energie:20, rempart:20 }, 30:{ tours:15, niveaux:76, energie:25, rempart:17 } } }; // bon joueur mesuré : 14 / 15 / 14 tours, 45 / 60 / 68 niveaux, +10 % et de l'énergie pour les puits, reliques et cartes qu'on n'a pas
// le barème des points
const BAREME = { vague:1, boss:3, fleau:5, victoire:5, record:2 };
const AGUERRI = { defense:.01, rempart:(typeof process !== 'undefined' && process.env && process.env.AGUERRI_R != null) ? +process.env.AGUERRI_R : .0025 }; // réglé au simulateur (30/11)

const COMPS = {}; BRANCHES.forEach(B => { B.comps.forEach((C, i) => { COMPS[C.k] = Object.assign({ b:B.k, etage:i + 1 }, C); }); COMPS[B.sommet.k] = Object.assign({ b:B.k, sommet:true }, B.sommet); });
CACHEES.forEach(C => { COMPS[C.k] = Object.assign({ cachee:true }, C); });

// ------------------------------------------------------------------ la sauvegarde
function lire() { return Object.assign({ gagne:0, rangs:{}, sommets:{}, caches:{}, reveles:{}, vus:{}, rec:{ defense:0, rempart:0 }, hist:[], rattrape:null }, JS(CLE, {})); }
function ecrire(d) { try { localStorage.setItem(CLE, JSON.stringify(d)); } catch (e) {} }
const coutRangs = n => COUT_RANG.slice(0, n).reduce((a, b) => a + b, 0);
function depenseBranche(d, b) { const B = BRANCHES.find(x => x.k === b); return B.comps.reduce((t, C) => t + coutRangs(d.rangs[C.k] | 0), 0) + (d.sommets[B.sommet.k] ? SOMMET_COUT : 0); }
function depense(d) { d = d || lire(); return BRANCHES.reduce((t, B) => t + depenseBranche(d, B.k), 0) + CACHEES.reduce((t, C) => t + (d.caches[C.k] ? C.cout : 0), 0); }
const libres = d => { d = d || lire(); return Math.max(0, d.gagne - depense(d)); };

// ------------------------------------------------------------------ les records et succès lus (rattrapage, révélations)
function passe() {
  const def = JS('guilde-defense', []), sfD = (JS('guilde-defense-sansfin', {}).vague | 0), R = JS('guilde-rempart', {}), suc = JS('guilde-succes', { c:{}, max:{} });
  // 02/12 : les parties de la v4 quand elle était une page d'essai à part (avant le 30/11) ne sont que dans guilde-defense-v4 ; depuis la fusion,
  // chaque partie s'écrit aussi dans guilde-defense avec v4:true → on ne compte que la différence (le record sans fin d'alors : guilde-defense-v4-sansfin)
  const r4 = JS('guilde-defense-v4', []), v4avant = Math.max(0, r4.filter(x => x.gagne).length - def.filter(x => x.gagne && x.v4).length);
  const sf4 = Math.max(JS('guilde-defense-v4-sansfin', {}).vague | 0, 0, ...r4.filter(x => x.sf).map(x => x.vague | 0));
  const victD = Math.max(def.filter(x => x.gagne).length + v4avant, (suc.max && suc.max.defense) | 0);
  const et = R.et || {}, nivR = Object.keys(et).filter(n => et[n] > 0).length, sfR = Math.max(0, ...Object.values(R.sf || {}).map(Number).filter(n => !isNaN(n)));
  const et3 = [1, 2, 3, 4, 5].filter(n => (et[n] | 0) >= 3).length;
  return { victD, sfD:Math.max(sfD, sf4, (suc.max && suc.max.vagues) | 0), nivR, sfR, et3, fleaux:(suc.c && suc.c.fleau) | 0, intacte:(suc.c && suc.c.vague25_intacte) | 0 };
}
// le RATTRAPAGE (une seule fois, règle de l'utilisateur) : chaque victoire passée ≈ ce qu'elle aurait rapporté, plafonné à 100 points (les 2/3 de l'arbre)
const RATTRAPE_MAX = 100;
const rattrapeCalcul = P => Math.min(RATTRAPE_MAX, P.victD * 12 + P.nivR * 12 + P.sfD * 2 + P.sfR * 2);
function rattrapage() {
  const d = lire(); if (d.rattrape) return complementV4(d); const P = passe();
  const n = rattrapeCalcul(P);
  d.rattrape = { quand:new Date().toISOString(), n, victD:P.victD, nivR:P.nivR, sfD:P.sfD, sfR:P.sfR };
  d.rec.defense = Math.max(d.rec.defense | 0, P.sfD); d.rec.rempart = Math.max(d.rec.rempart | 0, P.sfR);
  d.gagne += n; if (n) d.hist.unshift({ q:Date.now(), m:'rattrapage', n, t:'Tes parties d’avant' }); ecrire(d); return n ? d.rattrape : null;
}
// 02/12 : le COMPLÉMENT, une seule fois, pour ceux dont le rattrapage a tourné sans lire les parties de la v4 d'essai : seulement la différence, toujours plafonné
function complementV4(d) {
  if (d.rattrape.v4) return null; const P = passe(), n = Math.max(0, rattrapeCalcul(P) - (d.rattrape.n | 0));
  d.rattrape.v4 = { quand:new Date().toISOString(), n }; d.rattrape.n = (d.rattrape.n | 0) + n;
  d.rec.defense = Math.max(d.rec.defense | 0, P.sfD); d.gagne += n; if (n) d.hist.unshift({ q:Date.now(), m:'rattrapage', n, t:'Tes parties de la Défense d’essai (v4)' }); ecrire(d);
  return n ? { complement:true, n } : null;
}
// les révélations : les compétences cachées dont le succès de vague est atteint
function conditions() { const P = passe(), d = lire(), sf = Math.max(P.sfD, P.sfR, d.rec.defense | 0, d.rec.rempart | 0);
  return { dep10:sf >= 10, dep20:sf >= 20, dep30:sf >= 30, brise:P.fleaux >= 1 || sf >= 26, echo:P.et3 >= 5, auto:P.intacte >= 1, _sf:sf, _et3:P.et3 }; }
function revele() { const C = conditions(), d = lire(), nouv = []; CACHEES.forEach(x => { if (C[x.k] && !d.reveles[x.k]) { d.reveles[x.k] = new Date().toISOString(); nouv.push(x.k); } }); if (nouv.length) ecrire(d); return nouv; }
function marqueVu(k) { const d = lire(); d.vus[k] = 1; ecrire(d); }

// ------------------------------------------------------------------ apprendre / remise à zéro
function etat(k) { const d = lire(), C = COMPS[k]; if (!C) return null;
  if (C.cachee) return { rang:d.caches[k] ? 1 : 0, max:1, revele:!!d.reveles[k], cout:C.cout, ouvert:!!d.reveles[k] && !C.bientot };
  if (C.sommet) { const dep = depenseBranche(d, C.b) - (d.sommets[k] ? SOMMET_COUT : 0); return { rang:d.sommets[k] ? 1 : 0, max:1, cout:SOMMET_COUT, ouvert:dep >= SOMMET_SEUIL, manque:Math.max(0, SOMMET_SEUIL - dep) }; }
  const r = d.rangs[k] | 0; return { rang:r, max:3, cout:r < 3 ? COUT_RANG[r] : 0, ouvert:true };
}
function apprendre(k) { const d = lire(), C = COMPS[k], E = etat(k); if (!C) return 'Compétence inconnue.';
  if (E.rang >= E.max) return 'Déjà au maximum.'; if (!E.ouvert) return C.cachee ? (C.bientot ? 'Bientôt !' : 'Encore cachée.') : `Il faut encore ${E.manque} point${E.manque > 1 ? 's' : ''} dépensés dans cette branche.`;
  if (libres(d) < E.cout) return `Il faut ${E.cout} point${E.cout > 1 ? 's' : ''} de savoir (tu en as ${libres(d)}).`;
  if (C.cachee) d.caches[k] = 1; else if (C.sommet) d.sommets[k] = 1; else d.rangs[k] = (d.rangs[k] | 0) + 1; ecrire(d); return 'ok'; }
function remiseAZero() { const d = lire(); d.rangs = {}; d.sommets = {}; d.caches = {}; ecrire(d); return 'ok'; }

// ------------------------------------------------------------------ les EFFETS, lus par les deux moteurs (null dans les modes à chances égales)
function effets(mode, egal) {
  if (egal) return null; const d = lire(), r = k => d.rangs[k] | 0, s = k => !!d.sommets[k], c = k => !!d.caches[k];
  const E = { actif:true, mode, degats:1,
    pc:r('fond'), energie:4 * r('fond'), porte:0, rempart:0,
    macon:r('macon'), deplLibres:r('macon'), chantier:r('chantier'), veterans:r('veterans'), geante:s('geante'),
    flacons:r('flacons'), reacMul:1 + .1 * r('flacons'), chaineDep:.25 * r('chaine'), meteo:r('meteo'), fleau:1 - .1 * r('fleau'), chaudron:s('chaudron'),
    relances:r('main'), dore:[0, 3, 2, 1][r('dore')], faces:r('face'), pari:r('pari'), pariGain:mode === 'rempart' ? [0, 6, 8, 10][r('pari')] : [0, 3, 4, 5][r('pari')], deFou:s('defou'),
    brise:c('brise'), echo:c('echo'), auto:c('auto'), departs:[10, 20, 30].filter(v => c('dep' + v)) };
  // 30/11 (réglage au simulateur) : LA GARDE AGUERRIE. Dans les parties à fin (6 vagues de la Défense, niveaux du Rempart), les monstres
  // grandissent de AGUERRI par point placé dans les 3 branches (l'arbre plein ≈ ×2,5) : le Savoir y apporte surtout des OUTILS drôles,
  // sans rendre la partie gagnée d'avance ; dans le SANS FIN, rien ne compense : c'est là que le Savoir fait aller plus loin.
  E.pts = BRANCHES.reduce((t, B) => t + depenseBranche(d, B.k), 0); E.aguerri = 1 + (AGUERRI[mode] || 0) * E.pts;
  E.vide = !Object.keys(d.rangs).some(k => d.rangs[k]) && !Object.keys(d.sommets).length && !Object.keys(d.caches).length;
  return E;
}
// les cases dorées du « Chantier en plus » : quels chemins (Défense : 3 chemins ; Rempart : 5)
function chemins(r, nc) { if (nc === 3) return [[], [1], [0, 2], [0, 1, 2]][r] || []; return [[], [2], [0, 4], [0, 2, 4]][r] || []; }

// ------------------------------------------------------------------ les POINTS d'une partie
// info : { mode, egal, vagues (tenues, sans compter les vagues sautées), boss (hors Fléau), fleaux, gagne, sansFin, vagueMax (sans fin), depart (vague de départ − 1), intacte25 }
function gain(info) {
  if (!info || info.egal) return null; rattrapage();
  const d = lire(), L = [], add = (t, n) => { if (n > 0) L.push([t, n]); };
  // 11/12 : les vagues jouées par la GARDE AUTOMATIQUE rapportent moitié moins (info.auto = leur nombre ; arrondi vers le bas)
  const au = Math.min(info.auto | 0, info.vagues | 0), moitie = n => Math.floor(n / 2);
  add(`${info.vagues} vague${info.vagues > 1 ? 's' : ''} tenue${info.vagues > 1 ? 's' : ''}${au ? ` (dont ${au} par la Garde automatique : moitié)` : ''}`, ((info.vagues | 0) - au) * BAREME.vague + moitie(au * BAREME.vague));
  add(`${info.boss} boss abattu${info.boss > 1 ? 's' : ''}`, (info.boss | 0) * BAREME.boss);
  add(`${info.fleaux} Fléau${info.fleaux > 1 ? 'x' : ''} abattu${info.fleaux > 1 ? 's' : ''}`, (info.fleaux | 0) * BAREME.fleau);
  if (info.gagne) add('Partie gagnée', BAREME.victoire);
  let record = false;
  // le record compte à partir de la vague de départ (un départ avancé ne paie pas les vagues sautées)
  if (info.sansFin && info.vagueMax) { const av = d.rec[info.mode] | 0, base = Math.max(av, info.depart | 0); if (info.vagueMax > av) { d.rec[info.mode] = info.vagueMax; record = true; if (info.vagueMax > base) { const nv = info.vagueMax - base, aR = Math.min(au, nv); add(`Nouveau record de vague (${av} → ${info.vagueMax})${aR ? ' (moitié pour les vagues de la Garde)' : ''}`, (nv - aR) * BAREME.record + moitie(aR * BAREME.record)); } } }
  const n = L.reduce((t, l) => t + l[1], 0); d.gagne += n;
  if (n) { d.hist.unshift({ q:Date.now(), m:info.mode, n, t:L.map(l => l[0]).join(' · ') }); d.hist = d.hist.slice(0, 20); }
  ecrire(d);
  try { if (info.fleaux && typeof succesCompte === 'function') succesCompte('fleau', info.fleaux); if (info.intacte25 && typeof succesCompte === 'function') succesCompte('vague25_intacte', 1); if (au && typeof succesCompte === 'function') succesCompte('garde_auto_vagues', au); } catch (e) {}
  return { n, lignes:L, libres:libres(), record, nouv:revele() };
}
// le bloc de l'écran de fin : « 📚 +N savoir · Dépenser mon savoir »
function finHTML(G, egal) {
  styles();
  if (egal) return `<div class="sg-fin sg-off">📚 Le Savoir de la Garde ne compte pas ici (mode à chances égales).</div>`;
  if (!G) return '';
  return nb(`<div class="sg-fin"><div class="sg-fin-h"><b>📚 +${G.n} savoir</b><span>${G.libres} à dépenser</span></div>
    ${G.lignes.length ? `<small>${G.lignes.map(l => `${l[0]} : +${l[1]}`).join(' · ')}</small>` : ''}
    ${G.nouv && G.nouv.length ? `<p class="sg-rev">❔ → ${G.nouv.map(k => COMPS[k].e + ' ' + COMPS[k].n).join(', ')} : une compétence cachée se révèle !</p>` : ''}
    <a class="sg-bt" href="constellation.html#savoir">📚 Dépenser mon savoir ›</a></div>`);
}

// ------------------------------------------------------------------ fenêtres communes (Défense et Rempart)
let css = false;
function styles() { if (css || typeof document === 'undefined') return; css = true; const s = document.createElement('style'); s.textContent = `
  .sg-voile { position:fixed; inset:0; z-index:9000; background:#0b0a1ccc; display:flex; align-items:center; justify-content:center; padding:14px; animation:sgIn .2s; }
  .sg-boite { width:min(400px, 96vw); max-height:88vh; overflow:auto; background:linear-gradient(160deg, #3a2a12, #1c1838); border:2px solid #f3c96b; border-radius:18px; padding:12px; color:#f1ecff; font:15px/1.4 Georgia, serif; box-shadow:0 10px 40px #000c; }
  .sg-boite h3 { margin:0 0 6px; color:#f3c96b; text-align:center; } .sg-boite p { margin:6px 0; font-size:.9em; }
  .sg-ops { display:grid; grid-template-columns:repeat(auto-fit, minmax(110px, 1fr)); gap:7px; margin-top:8px; }
  .sg-op { background:#14122a; border:2px solid #4b4580; border-radius:14px; padding:8px 4px; color:inherit; font:inherit; font-size:.82em; cursor:pointer; text-align:center; }
  .sg-op b { display:block; font-size:1.7em; line-height:1.1; } .sg-op small { display:block; color:#c9c1ea; font-size:.86em; } .sg-op:active { transform:scale(.96); border-color:#f3c96b; }
  .sg-non { display:block; width:100%; margin-top:9px; padding:9px; border-radius:12px; border:1px solid #6d6690; background:none; color:#c9c1ea; font:inherit; cursor:pointer; }
  .sg-de { width:120px; height:120px; margin:10px auto; border-radius:24px; background:radial-gradient(circle at 35% 30%, #fff6d6, #f3c96b 45%, #a8741f); box-shadow:0 0 30px #f3c96b, inset 0 -6px 12px #0006; display:flex; align-items:center; justify-content:center; font-size:62px; }
  .sg-de.roule { animation:sgRoule .14s linear infinite; } .sg-de.fini { animation:sgPop .5s ease-out; }
  .sg-bulle { position:fixed; left:50%; top:38%; z-index:9001; transform:translate(-50%, -50%); padding:10px 18px; border-radius:20px; background:#7dffb0; color:#10301e; font:bold 1.25em Georgia, serif; box-shadow:0 0 24px #7dffb0; pointer-events:none; animation:sgBulle 1.4s ease-out forwards; white-space:nowrap; }
  .sg-fin { margin:10px 0; padding:9px 11px; border-radius:14px; border:2px solid #f3c96b; background:linear-gradient(135deg, #3a2a12, #1c1838); text-align:left; }
  .sg-fin.sg-off { border-color:#4b4580; color:#c9c1ea; font-size:.85em; } .sg-fin-h { display:flex; justify-content:space-between; align-items:center; gap:8px; } .sg-fin-h b { color:#f3c96b; font-size:1.15em; } .sg-fin-h span { color:#7dffb0; font-size:.85em; }
  .sg-fin small { display:block; color:#c9c1ea; margin-top:3px; } .sg-rev { color:#7dffb0; margin:5px 0 0; font-size:.88em; }
  .sg-bt { display:block; margin-top:7px; padding:10px; border-radius:12px; background:#f3c96b; color:#2b1d0a; text-align:center; font-weight:bold; text-decoration:none; }
  .sg-bande { position:fixed; left:6px; right:6px; z-index:60; display:flex; gap:6px; align-items:center; flex-wrap:wrap; justify-content:center; padding:7px; border-radius:14px; background:#1c1838f2; border:2px solid #f3c96b; color:#f1ecff; font:14px Georgia, serif; box-shadow:0 6px 18px #000a; }
  .sg-bande button { font:bold .95em Georgia, serif; border:0; border-radius:10px; padding:7px 10px; background:#f3c96b; color:#2b1d0a; cursor:pointer; } .sg-bande button.v { background:#2a2346; color:#c9c1ea; border:1px solid #4b4580; }
  @keyframes sgIn { from { opacity:0 } } @keyframes sgRoule { 0% { transform:rotate(0) scale(1) } 50% { transform:rotate(180deg) scale(.9) } 100% { transform:rotate(360deg) scale(1) } }
  @keyframes sgPop { 0% { transform:scale(.4) rotate(-30deg) } 70% { transform:scale(1.25) } 100% { transform:scale(1) } }
  @keyframes sgBulle { 0% { opacity:0; transform:translate(-50%, -20%) scale(.6) } 15% { opacity:1; transform:translate(-50%, -50%) scale(1.1) } 80% { opacity:1 } 100% { opacity:0; transform:translate(-50%, -110%) scale(1) } }
  .sg-anim { position:fixed; z-index:8999; pointer-events:none; font-size:44px; }
  `; document.head.appendChild(s); }
function fermeChoix() { const v = document.getElementById('sg-voile'); if (v) v.remove(); }
// une fenêtre de choix : options [{ v, e, n, d }] ; cb(v) ; o.non = texte du bouton pour refuser (cb(null))
function choix(titre, texte, ops, cb, o) { styles(); o = o || {}; fermeChoix();
  const v = document.createElement('div'); v.id = 'sg-voile'; v.className = 'sg-voile';
  v.innerHTML = nb(`<div class="sg-boite"><h3>${titre}</h3>${texte ? `<p>${texte}</p>` : ''}<div class="sg-ops">${ops.map((x, i) => `<button class="sg-op" data-i="${i}">${x.img ? `<img src="${x.img}" alt="" style="width:46px;height:46px;object-fit:contain;display:block;margin:0 auto" onerror="this.outerHTML='<b>${x.e}</b>'">` : `<b>${x.e}</b>`}${x.n}${x.d ? `<small>${x.d}</small>` : ''}</button>`).join('')}</div>${o.non ? `<button class="sg-non">${o.non}</button>` : ''}</div>`);
  v.querySelectorAll('.sg-op').forEach(b => b.onclick = () => { fermeChoix(); cb(ops[+b.dataset.i].v); });
  const n = v.querySelector('.sg-non'); if (n) n.onclick = () => { fermeChoix(); cb(null); };
  document.body.appendChild(v); }
function bulle(t, coul) { styles(); const b = document.createElement('div'); b.className = 'sg-bulle'; if (coul) { b.style.background = coul; b.style.boxShadow = `0 0 24px ${coul}`; } b.textContent = nb(t); document.body.appendChild(b); setTimeout(() => b.remove(), 1500); }
// LE DÉ FOU : ses 6 faces (les effets sont dans chaque moteur : deFou4 / deFouR)
const DE_FOU = [null,
  { e:'💃', n:'Ils dansent !', d:'Tous les monstres dansent au lieu d’avancer (Défense : tout un tour ; Rempart : 4 secondes).' },
  { e:'🏹', n:'Pluie de mini-tours', d:'Trois mini-tours tombent du ciel, tirent 2 fois chacune, puis s’envolent.' },
  { e:'🐱', n:'Moustache boulet de canon', d:'Moustache arrive en boulet de canon sur le plus gros monstre : une énorme part de sa vie.' },
  { e:'🔄', n:'Ils changent de camp', d:'Trois monstres font demi-tour et marchent à l’envers… puis s’en vont pour de bon.' },
  { e:'🤸', n:'La porte trampoline', d:'Le prochain monstre qui touche la porte rebondit jusqu’au départ.' },
  { e:'✨', n:'Tout ×2', d:'Tous tes dégâts comptent double (Défense : ce tour ; Rempart : 6 secondes). Chiffres dorés !' } ];
function lanceDeFou(face, cb) { styles(); fermeChoix(); const F = DE_FOU[face];
  const v = document.createElement('div'); v.id = 'sg-voile'; v.className = 'sg-voile';
  v.innerHTML = `<div class="sg-boite" style="text-align:center"><h3>🤪 Le dé fou</h3><div class="sg-de roule" id="sg-de">🎲</div><p id="sg-defa" style="min-height:3.2em"></p></div>`;
  document.body.appendChild(v); const de = v.querySelector('#sg-de'); let n = 0;
  try { GM.son('relance'); } catch (e) {}
  const tm = setInterval(() => { de.innerHTML = `<img src="ui/savoir/defou-${1 + n % 6}.webp" alt="" style="width:90%;height:90%;object-fit:contain" onerror="this.outerHTML='${DE_FOU[1 + n % 6].e}'">`; if (++n >= 10) { clearInterval(tm);
    de.classList.remove('roule'); de.classList.add('fini'); de.innerHTML = `<img src="ui/savoir/defou-${face}.webp" alt="" style="width:90%;height:90%;object-fit:contain" onerror="this.outerHTML='${F.e}'">`;
    v.querySelector('#sg-defa').innerHTML = nb(`<b style="color:#f3c96b;font-size:1.2em">${face} · ${F.n}</b><br>${F.d}`); try { GM.son('victoire'); } catch (e) {}
    setTimeout(() => { fermeChoix(); cb(face); }, 1700); } }, 110); }
// une petite animation (émoji qui traverse l'écran) : de, a = {x, y} en pixels
function vole(emoji, de, a, ms, taille) { styles(); const e = document.createElement('div'); e.className = 'sg-anim'; e.textContent = emoji; if (taille) e.style.fontSize = taille + 'px';
  e.style.left = de.x + 'px'; e.style.top = de.y + 'px'; document.body.appendChild(e);
  e.animate([{ transform:'translate(-50%, -50%) rotate(0)' }, { transform:`translate(calc(${a.x - de.x}px - 50%), calc(${a.y - de.y}px - 50%)) rotate(720deg)` }], { duration:ms || 700, easing:'ease-in' }).onfinish = () => e.remove(); }

const API = { AGUERRI, CLE, BRANCHES, CACHEES, COMPS, DEPARTS, BAREME, COUT_RANG, SOMMET_COUT, SOMMET_SEUIL, DE_FOU, RATTRAPE_MAX, lire, ecrire, depense, depenseBranche, libres, passe, rattrapage, conditions, revele, marqueVu,
  etat, apprendre, remiseAZero, effets, chemins, gain, finHTML, choix, fermeChoix, bulle, lanceDeFou, vole, nb, styles };
if (typeof window !== 'undefined') window.SAVOIR = API; else if (typeof globalThis !== 'undefined') globalThis.SAVOIR = API;
})();
