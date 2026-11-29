// =============================================================================================== LA PROGRESSION DES HÉROS DANS LES NOUVEAUX MODES (15/11)
// Demande de l'utilisateur : « les personnages, les armures… pour que les gens reviennent ». La Crypte et la Fosse lisent ici
// ce que le héros a gagné ailleurs (étoiles et prestige de heros-etoiles.js, équipement de l'armurerie) et le traduisent en bonus simples.
// Et à la victoire (le boss, guildeEvt('boss')), la Crypte, la Descente et la Fosse donnent des éclats et parfois un objet pour l'armurerie ; les autres modes : ECLATS_EVT (heros-etoiles.js).
// Chargé APRÈS heros-etoiles.js. Si heros-etoiles.js manque, tout vaut zéro (les modes marchent quand même).
// Les noms des héros pour heros-etoiles.js (donneEclats en a besoin) quand donnees.js n'est pas chargé :
if (typeof HEROS === 'undefined') {
  window.HEROS = { maelle:{ nom:'Maëlle' }, aldric:{ nom:'Sire Aldric' }, pip:{ nom:'Pip' }, oria:{ nom:'Oria' }, gorm:{ nom:'Gorm' }, zephine:{ nom:'Zéphine' } };
}
const NOMS_EQUIP = { hache:'Hache', lame:'Lame', arc:'Arc', marteau:'Marteau', cuir:'Armure de cuir', cape:'Cape', cotte:'Cotte de mailles', heaume:'Heaume', trefle:'Trèfle', bourse:'Bourse', griffe:'Griffe', anneau:'Anneau' };
// le bonus d'un héros : { pv, bouclier, relance, des, lignes:[texte…] }
function bonusMode(id) {
  // 15/11 : le SYSTÈME DES HÉROS (heros-etoiles.js) : niveau, rang, équipement ; plus les reliques de l'Odyssée
  const B = { pv:0, bouclier:0, relance:0, des:0, lignes:[] };
  if (typeof bonusHerosPvE !== 'function') return B;
  try {
    const S = statsHeros(id), b = bonusHerosPvE(id);
    B.pv += b.pv; B.bouclier += b.bouclier; B.relance += b.relance; B.des += b.main;
    if (typeof forceSuiveuse === 'function') B.fs = forceSuiveuse(id); // 15/11 soir : les monstres suivent la force du héros
    B.lignes.push(`niveau ${S.niv}${S.rang ? ' · ' + RANGS[S.rang].n : ''}`);
    Object.values(equipHeros(id)).filter(Boolean).forEach(k => {
      const v = valEquip(k);
      if (k === 'heaume') { B.pv += v; B.lignes.push(`${NOMS_EQUIP[k]} +${v} PV`); }
      else if (k === 'cuir' || k === 'cotte') { B.bouclier += v; B.lignes.push(`${NOMS_EQUIP[k]} : bouclier ${v}`); }
      else if (k === 'trefle') { B.relance += v; B.lignes.push(`${NOMS_EQUIP[k]} : +${v} relance`); }
    });
  } catch (e) { console.error(e); }
  return B;
}
// 29/11 (lot 3a) : palier = vrai dans les modes de récolte branchés (crypte au hasard, Descente, Fosse) : les monstres ne suivent plus le héros,
// ils suivent le palier choisi. « +1 carte » (main) y devient un dé : c'est le « 🎲 bonus de départ » (bonusHerosPvE fusionne main et dés).
function texteBonus(id, palier) {
  const B = bonusMode(id);
  const p = [B.pv && `❤ +${B.pv}`, B.bouclier && `🛡 ${B.bouclier}`, B.relance && `🎲 +${B.relance} relance`, B.des && `🎲 +${B.des} dé (bonus de départ)`].filter(Boolean);
  if (palier) { if (p.length) p.push('🏔 les monstres suivent le palier choisi, pas ton héros'); }
  else if (B.fs > 1.05) p.push('👹 les monstres suivent ton héros (plus solides, coups plus forts)'); // 27/11 soir : plus un « × force » trompeur
  return p.length ? `Ta progression : ${p.join(' · ')}` : 'Fais monter ton héros (niveau, rang, équipement) dans « Mes héros » : il sera plus fort ici aussi.';
}
// une récompense d'armurerie à la victoire : sûre avec 3 étoiles, 1 chance sur 4 sinon. Renvoie le nom de l'objet ou null.
// 29/11 (lot 3a) : bonus = chance en plus donnée par le palier (paliers.js, butin). (Lot 4 : le plafond de niveau d'objet du palier se branchera ici et dans guildeEvt.)
// 29/11 (lot 4, partie 1) : palier = le palier de la partie : seules les reliques pas encore au maximum de ce palier peuvent tomber
// (paliers.js relMax : palier I ★, II ★★) ; si elles y sont toutes, 10 poussières de rune à la place (le texte le dit).
// la phrase de l'écran de fin (29/11, lot 4) : une relique, ou la poussière donnée à la place
const butinPhrase = o => String(o).startsWith('+') ? `<b>${o}</b>` : `🎒 <b>${o}</b> rejoint ton armurerie`;
function butinArmurerie(etoiles, graine, bonus, palier) {
  if (typeof lireEtoiles !== 'function' || typeof EQUIP_VAL === 'undefined') return null;
  const r = Math.abs(Math.sin(graine || Date.now())) % 1;
  if (etoiles < 3 && r > .25 + (bonus || 0)) return null;
  let cles = Object.keys(EQUIP_VAL);
  try { if (palier && typeof Paliers !== 'undefined') { const d = lireEtoiles(), m = Paliers.relMax(palier), ok = cles.filter(c => (d.armurerie[c] || 0) < m);
    if (!ok.length) { d.poussiere = (d.poussiere || 0) + 10; ecrireEtoiles(d); return `+10 🔹 poussière de rune (tes reliques sont au maximum du palier ${Paliers.par(palier).n})`; } cles = ok; } } catch (e) {}
  const k = cles[Math.floor((r * 997) % 1 * cles.length)];
  // armurerieAjoute() d'heros-etoiles.js a besoin d'aventure.js (EQUIP) : on écrit ici directement dans l'armurerie (même clé)
  try { const d = lireEtoiles(); d.armurerie[k] = (d.armurerie[k] || 0) + 1; ecrireEtoiles(d); } catch (e) { return null; }
  return NOMS_EQUIP[k] || k;
}
