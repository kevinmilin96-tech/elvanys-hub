// =============================================================================== LE PILOTE DE LA GARDE (11/12/2026, décision de l'utilisateur : choix A)
// C'est le « bon joueur » du simulateur (~/perso/dice-arena/outils/simuler-defense-v4.mjs), copié ici tel quel pour la Défense de la porte :
// il range ses tours pour faire tourner la roue, pare les coups annoncés, monte ses paires, choisit ses ordres, ses tuiles, ses reliques.
// Il ne fait QUE jouer les actions d'un tour (les dés sont déjà lancés par la page) ; la page décide quand il joue, quand il s'arrête
// (boss à l'écran ou à venir, porte sous la moitié, bouton « Reprendre la main ») et combien de points il rapporte (moitié).
// Si tu changes le simulateur, change ce fichier aussi (même logique, même réglage).
(function () {
const RANG_IDEAL = { 1:0, 4:1, 5:2, 2:1, 3:2, 6:2 };
const menaceCol = (D, col) => D.monstres.filter(m => m.col === col).reduce((a, m) => a + m.pv * (1 + m.row / 2) * (MONSTRES4[m.t].boss ? 2 : 1), 0);
const forceCol = (D, col) => [0, 1, 2].map(r => r * 3 + col).reduce((a, c) => a + (D.rempart[c] ? puissance4(D, c, D.rempart[c]) : 0), 0);
function choixFile(D) {
  let n = 0; while (D.file.length && n++ < 10) { const f = D.file[0];
    if (f.type === 'spec') choisirSpec4(D, ({ 1:'b', 2:'b', 3:'a', 4:'a', 5:'a', 6:'b' })[(D.rempart[f.c] || { v:1 }).v]);
    else if (f.type === 'relique') { const pref = ['echo', 'conducteur', 'vapeurLarge', 'cristalPur', 'rapide', 'roueFolle', 'poudre', 'paratonnerre', 'coeur', 'nuageTenace', 'eclatGivre', 'flecheGivre']; choisirRelique4(D, pref.find(k => f.opts.includes(k)) || f.opts[0]); }
    else if (f.type === 'meteo') { const has = v => D.rempart.some(t => t && t.v === v); const voulu = has(5) ? 'pluie' : has(4) ? 'froid' : has(2) ? 'canicule' : f.opts[0]; choisirMeteo4(D, f.opts.includes(voulu) ? voulu : f.opts[0]); }
    else if (f.type === 'pari') parier4(D, true);
    else if (f.type === 'tuile') { const best = [0, 1, 2].sort((a, b) => forceCol(D, b) - forceCol(D, a))[0], k = ['autel', 'lac', 'marais', 'foret'].find(x => f.opts.includes(x)) || f.opts[0];
      const col = k === 'autel' ? best : [0, 1, 2].filter(c => !(D.terrain['0,' + c] || {}).allee).sort((a, b) => forceCol(D, b) - forceCol(D, a))[0] ?? best; rayonAllee4(D, k, col); }
    else D.file.shift(); }
}
function pare(D) {
  for (const m of D.monstres) { if (!m.intent || !(m.intent.k === 'frappe' || m.intent.k === 'fond')) continue; if (coutDeplace4(D) > D.pc) break;
    const a = m.intent.c; if (!D.rempart[a]) continue;
    const libres = D.rempart.map((t, c) => t ? -1 : c).filter(c => c >= 0 && col4(c) !== m.col);
    const cible = libres.length ? libres[0] : D.rempart.map((t, c) => c).filter(c => col4(c) !== m.col && !D.monstres.some(x => x.intent && x.intent.c === c)).sort((x, y) => (D.rempart[x] ? D.rempart[x].niv : 0) - (D.rempart[y] ? D.rempart[y].niv : 0))[0];
    if (cible != null && D.rempart[a].niv >= 2) deplacer4(D, a, cible); }
}
function essaieOrdre(D, k, col) { const O = ORDRES4[k]; if (D.ordre || !D.ordres.includes(k)) return false; if (O.tour) { col = D.rempart.map((t, x) => t ? x : -1).filter(x => x >= 0).sort((a, b) => D.rempart[b].niv - D.rempart[a].niv)[0]; if (col == null) return false; }
  if (inutileOrdre4(D, k, O.col ? col : null)) return false; return !ordre4(D, k, col); }
function ordre(D) {
  const colM = [0, 1, 2].sort((a, b) => menaceCol(D, b) - menaceCol(D, a))[0], h = ORDRE_HEROS4[D.heros];
  if (essaieOrdre(D, h, colM)) return;
  if (D.pc < 1) return;
  const dangers = D.monstres.filter(m => m.intent && !MONSTRES4[m.t].boss);
  const has = v => D.rempart.some(t => t && t.v === v);
  if (dangers.length) { const c = [0, 1, 2].sort((a, b) => dangers.filter(m => m.col === b).length - dangers.filter(m => m.col === a).length)[0]; if (essaieOrdre(D, 'gel', c)) return; }
  if (has(5) && D.monstres.length >= 3 && essaieOrdre(D, 'averse')) return;
  const g = D.monstres.find(m => m.etat === 'gele'); if (g && essaieOrdre(D, 'braises', g.col)) return;
  if (D.porte <= D.porteMax / 2 && essaieOrdre(D, 'porte')) return;
  if (menaceCol(D, colM) > 0) essaieOrdre(D, 'concentre', colM);
}
function desPaires(D, choix) { for (const P of paires4(D)) { const ts = D.rempart.map((t, c) => t && t.v === P.v ? c : -1).filter(c => c >= 0); if (!ts.length) continue;
    const c = choix(ts); if (D.pc >= coutNiv4(D.rempart[c])) paire4(D, P.des, c); } }
function des(D) {
  desPaires(D, ts => ts.sort((a, b) => D.rempart[b].niv - D.rempart[a].niv)[0]);
  for (let k = 0; k < D.relance; k++) { const l = libres4(D).filter(d => !d.gele && !D.rempart.some(t => t && t.v === d.v) && D.rempart.filter(Boolean).length >= 7); if (!l.length) break; relancer4(D, l); }
  const ds = libres4(D).filter(d => !d.gele).sort((a, b) => b.v - a.v);
  for (const d of ds) {
    if (D.pc < 1 || d.pose) continue;
    const meme = D.rempart.map((t, c) => t && t.v === d.v ? c : -1).filter(c => c >= 0).sort((a, b) => D.rempart[a].niv - D.rempart[b].niv);
    if (meme.length) { const c = meme[0], t = D.rempart[c];
      if (t.niv >= 4 && surchargePrete4(D, t) && D.monstres.some(m => m.col === col4(c) && MONSTRES4[m.t].boss)) { maxi4(D, d, c, 'surcharge'); continue; }
      if (t.niv >= 4 && (t.et || 0) < 2 && D.pc < coutNiv4(t)) { maxi4(D, d, c, 'etoile'); continue; }
      if (D.pc >= coutNiv4(t)) { batir4(D, d, c); continue; } }
    const libres = D.rempart.map((t, c) => t ? -1 : c).filter(c => c >= 0 && caseOk4(D, c)); if (!libres.length) continue;
    const ri = RANG_IDEAL[d.v]; const c = libres.sort((a, b) => (rang4(a) === ri ? 0 : 1) - (rang4(b) === ri ? 0 : 1) || menaceCol(D, col4(b)) - menaceCol(D, col4(a)))[0];
    batir4(D, d, c);
  }
  if (D.rempart.filter(Boolean).length >= 8) for (let a = 0; a < 9; a++) for (let b = 0; b < 9; b++) { const ta = D.rempart[a], tb = D.rempart[b]; if (a !== b && ta && tb && ta.v === tb.v && ta.niv === tb.niv && ta.niv < 4 && rang4(b) === RANG_IDEAL[tb.v]) { fusion4(D, a, b); break; } }
}
function salve(D) { if (!salvePrets4(D).length) return; if (D.monstres.length >= 1) salve4(D); }
function savoirTour(D) {
  if (deFouPret4(D) && D.monstres.length >= 3) deFou4(D, 1 + Math.floor(Math.random() * 6));
  for (let a = 0; a < D.rempart.length; a++) { const L = geantesDe4(D, a); if (L.length) { geante4(D, a, L[0]); break; } }
  if (D.faces > 0 && lances4(D)) { const best = D.rempart.filter(Boolean).sort((a, b) => b.niv - a.niv)[0];
    if (best) { const l = libres4(D).filter(d => !d.gele), n = l.filter(d => d.v === best.v).length, autre = l.find(d => d.v !== best.v && !D.rempart.some(t => t && t.v === d.v)); if (n === 1 && autre) choisirFace4(D, autre, best.v); } }
}
// UN TOUR du pilote, dés déjà lancés (la page ne lui demande rien d'autre : elle fait la fin du tour elle-même, avec l'animation)
function jouerTour(D) {
  choixFile(D); if (D.fini) return;
  savoirTour(D); pare(D); des(D); ordre(D); salve(D); if (D.fini) return;
  if (ultimePret4(D) && (D.monstres.some(m => MONSTRES4[m.t].boss) || D.monstres.length >= 4)) ultime4(D);
  while (D.cartes.length) { const k = D.cartes[0], C = CARTES4[k]; let c = [0, 1, 2].sort((a, b) => menaceCol(D, b) - menaceCol(D, a))[0]; if (C.tour) { c = D.rempart.findIndex(Boolean); if (c < 0) { D.cartes.shift(); continue; } } if (carte4(D, 0, c)) D.cartes.shift(); }
  choixFile(D);
}
// pourquoi la Garde doit s'arrêter MAINTENANT (avant de jouer le tour) ; null = elle peut jouer
function raisonArret(D) {
  if (!D || D.fini) return 'fini';
  const boss = m => MONSTRES4[m.t].boss;
  if (D.monstres.some(boss)) return '👑 Un boss est là : à toi de jouer, la Garde ne le prend pas en charge.';
  let P = null; try { P = prochaines4(D); } catch (e) {}
  if (P && [].concat(P.tour || [], P.reste || []).some(x => (MONSTRES4[typeV4(x, D)] || {}).boss)) return '👑 Un boss arrive : à toi de jouer.';
  if (D.porte < D.porteMax / 2) return '🚪 La porte est sous la moitié de ses points : à toi de jouer.';
  return null;
}
window.GARDE_PILOTE = { jouerTour, choixFile, raisonArret };
})();
