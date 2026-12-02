// =============================================================================================== LES EXPÉDITIONS v4 — l'écran (17/11 nuit, copie de expedition-ecran.js, la v3 reste intacte)
// Ajouts v4 en fin de fichier : choix des mers, carte à embranchements, escales sans combat, mécaniques des boss, voyage du jour.
// Le port : plateau en deux rangées + la cale + le recruteur ; toucher une recrue puis une place = la déplacer (ou échanger).
// Le combat : le moteur (expedition-moteur.js) calcule tout, l'écran rejoue les événements avec les animations.
const log = () => {}, degats = () => {}, soin = () => {}, altere = () => {}, invoque = () => {}, adv = () => ({}), fin = () => {};
const CLE = 'guilde-expedition4';
let X = null, sel = null, vitesse = 1, enCours = false, tiroir = true;
const sauve = () => localStorage.setItem(CLE, JSON.stringify(X));
const lire = () => { try { const x = JSON.parse(localStorage.getItem(CLE) || 'null'); if (x && x.v === 4) synchroRoute(x); return x && x.v === 4 ? x : null; } catch (e) { return null; } };
const fenetre = html => { document.getElementById('fen').innerHTML = `<div class="fenetre"><div>${html}</div></div>`; };
const fermer = () => { document.getElementById('fen').innerHTML = ''; };
const dodo = ms => new Promise(ok => setTimeout(ok, ms / vitesse));
const app = () => document.getElementById('app');

// ----------------------------------------------------------------------------------------------- 15/11 soir : LES HÉROS D'AVENTURE
// Un héros d'aventure (heros-aventure.js) peut être capitaine : le navire joue sa VOIE (X.heros : pouvoir de capitaine, dés),
// X.av garde son id (éclats et progression), son nom et son portrait sont les siens (le capitaine porte u.av).
const avX = () => X && X.av && typeof haInfo === 'function' ? haInfo('av:' + X.av) : null;
const nomX = () => avX() ? haEsc(avX().nom) : HEROS[X.heros].nom;
const progX = () => avX() ? X.av : X.heros;
const capArt = u => { const i = u.av && typeof haInfo === 'function' ? haInfo('av:' + u.av) : null; return i ? i.img : IMG(u.hid); };
// une image de fond avec, pour un héros d'aventure, le portrait de sa voie dessous (si la galerie n'a pas encore son image)
const bgU = (u, art) => `url('${art}')${u.key === 'capitaine' && art !== IMG(u.hid) ? `, url('${IMG(u.hid)}')` : ''}`;
const capitainesAventure = () => haListe().map(a => haInfo('av:' + a.id)).map(i => i.voie === 'zephine' && localStorage.getItem('guilde-tuto') !== 'fait'
  ? `<button disabled style="opacity:.5">${haImg(i, 'filter:grayscale(1)')}🔒 ${haEsc(i.nom)}</button>`
  : `<button onclick="choixCapitaine('${i.cle}')">${haImg(i, `box-shadow:0 0 0 2px ${i.couleur}`)}${haEsc(i.nom)}<small class="ha-t">⚔ ${haEsc(i.titre)}</small><small style="color:var(--or)">${CAPITAINES[i.voie].n}</small><br><small class="prise ${PRISE_EXP[i.voie]}">${PRISE_TXT[PRISE_EXP[i.voie]]}</small></button>`).join('');
// ----------------------------------------------------------------------------------------------- accueil
function accueil() {
  const e = lire(); if (e && !e.fini) { X = e; port(); return; }
  app().innerHTML = `<h1>⛵ Les Expéditions</h1>
  <p class="doux" style="text-align:center">Le navire volant de la Guilde part pour six escales. Au port, tu recrutes et tu places ton équipage sur deux rangées ; à chaque escale, il combat tout seul aux dés. Trois cœurs : trois défaites et c’est fini.</p>
  <h2>Ton capitaine</h2><div class="heros6">${ORDRE.map(id => id === 'zephine' && localStorage.getItem('guilde-tuto') !== 'fait'
    ? `<button disabled style="opacity:.5"><img src="${IMG(id)}" alt="" style="filter:grayscale(1)">🔒 ${HEROS[id].nom}</button>`
    : `<button onclick="choixCapitaine('${id}')"><img src="${IMG(id)}" alt="">${HEROS[id].nom}<br><small style="color:var(--or)">${CAPITAINES[id].n}</small><br><small class="prise ${PRISE_EXP[id]}">${PRISE_TXT[PRISE_EXP[id]]}</small></button>`).join('')}${capitainesAventure()}</div>
  <button class="go" style="margin:8px 0" onclick="location.href='expedition-duel.html'">⚔ Nouveau mode : le Duel d’équipages contre l’ordinateur</button><div class="choixh"><button onclick="location.href='expeditions-v4-proposition.html'">📖 Les règles</button><button onclick="records()">🏆 Mes expéditions</button><button onclick="location.href='menu.html'">⌂ Menu</button></div>`;
}
function choixCapitaine(id) {
  const v = haVoie(id), i = haInfo(id); // 15/11 soir : un héros d'aventure → sa voie
  fenetre(`<div style="text-align:center">${i ? haImg(i, 'width:90px;height:90px;border-radius:50%;object-fit:cover;box-shadow:0 0 0 3px var(--or)') : `<img src="${IMG(v)}" alt="" style="width:90px;height:90px;border-radius:50%;object-fit:cover;box-shadow:0 0 0 3px var(--or)">`}<h2>${i ? haEsc(i.nom) : HEROS[v].nom}, capitaine</h2>${i ? `<p class="doux" style="margin:0">⚔ ${haEsc(i.titre)} · la voie de ${HEROS[v].nom}</p>` : ''}
    <p><b style="color:var(--or)">${CAPITAINES[v].n}</b> : ${CAPITAINES[v].d}</p><p class="prise ${PRISE_EXP[v]}">${PRISE_TXT[PRISE_EXP[v]]} · ${PRISE_DIT[PRISE_EXP[v]]}</p></div>
    <p style="text-align:center;margin:.6em 0 .2em"><b>Difficulté</b></p>
    <div class="diffs">${Object.entries(DIFF_EXP).map(([k, d]) => `<button class="${diffChoisie === k ? 'sel' : ''}" onclick="diffChoisie='${k}';localStorage.setItem('guilde-exp-diff','${k}');choixCapitaine('${id}')">${d.e} ${d.n}<br><small>${k === 'facile' ? 'ennemis moins solides · points ×0,7' : k === 'difficile' ? 'ennemis plus solides · points ×1,5' : 'l’équilibre prévu'}</small></button>`).join('')}</div>
    <div class="choixh"><button onclick="fermer()">Autre capitaine</button><button class="or" onclick="fermer();depart('${id}')">⛵ Larguer les amarres</button></div>`);
}
let diffChoisie = localStorage.getItem('guilde-exp-diff') || 'normal';
const PRISE_TXT = { simple:'🟢 Prise en main simple', moyenne:'🟡 Prise en main moyenne', technique:'🔴 Prise en main technique' };
const PRISE_DIT = { simple:'son pouvoir marche tout seul', moyenne:'il faut miser sur ses Tireurs', technique:'il faut bien construire son équipage' };
function depart(id) { const i = haInfo(id); X = nouvelleExpedition(haVoie(id)); X.diff = diffChoisie;
  if (i) { X.av = i.id; const cap = X.plateau.av[1]; if (cap && cap.key === 'capitaine') { cap.n = i.nom; cap.av = i.id; } X.journal[0] = `Le navire de ${i.nom} quitte la Guilde.`; } // 15/11 soir : héros d'aventure capitaine
  sel = null; sauve(); chroniqueEscale(() => port()); }
// la page de l'escale qui vient (texte seulement : les choix de la v1 jouaient sur l'ancien or)
function chroniqueEscale(apres) {
  const esc = ESCALES2[X.escale]; X.lu = X.lu || {};
  if (!esc || X.lu[X.escale] || typeof CHRON_EXP === 'undefined' || !CHRON_EXP[esc.cle]) { apres(); return; }
  X.lu[X.escale] = true; sauve();
  const p = { ...CHRON_EXP[esc.cle], choix:(CHOIX_EXP2[esc.cle] || []).map(c => ({ t:c.t, d:c.d, f:() => { c.f(X); X.journal.push(`🧭 ${c.t}.`); sauve(); } })) };
  if (esc.type === 'fantome') p.texte = [...p.texte, 'Mais à l’horizon, une autre voile de la Guilde : un capitaine rival veut la même route. Il faudra passer par son équipage.'];
  chronique([p], apres);
}

// ----------------------------------------------------------------------------------------------- le port
// 14/11 (l'utilisateur : « je ne peux pas cliquer sur les créatures, ni sur les étiquettes ; plus sympa que des cases jaunes ; sur une page ») :
// de vraies cartes (illustration en fond, ce que fait la carte en un mot), une FICHE au toucher, tout l'écran du port sans défilement.
const ART_EXP = { chien:'chien-garde' }; // illustrations : cartes/<clé>.webp (même nom que la carte du Duel, sauf exceptions)
if (typeof RECRUES_V4 !== 'undefined') Object.keys(RECRUES_V4).forEach(k => { ART_EXP[k] = RECRUES_V4[k].art; }); // 25/11 : les images des recrues de la v4 (Pirate abordeur…) se perdaient : ce fichier est chargé après expedition-v4.js
const ROLE_COURT = { rempart:'🛡 garde', lame:'⚔ mêlée', tireur:'🏹 tire', soutien:'✚ aide + frappe', capitaine:'🎲 3 dés' };
const ROLE_LONG = {
  rempart:'🛡 <b>Rempart</b> : a Barrière, les ennemis le frappent en premier, où qu’il soit. Il attaque aussi, au corps à corps.',
  lame:'⚔ <b>Lame</b> : attaque au corps à corps depuis le DEVANT. Placée DERRIÈRE, elle frappe quand même, mais à <b>moitié</b> de son attaque (et elle avance si tout le devant tombe).',
  tireur:'🏹 <b>Tireur</b> : tire de loin, DERRIÈRE (ou devant). Il frappe chaque round, même protégé par le devant.',
  soutien:'✚ <b>Soutien</b> : depuis DERRIÈRE, il aide l’équipage (bonus, soins) ET frappe avec sa petite attaque. Les bonus d’attaque du Clan et des Tambours sont pour les autres (sauf le Clan à 4).',
  capitaine:'🎲 <b>Capitaine</b> : lance 3 dés à chaque round et frappe avec le meilleur. S’il tombe, le combat continue sans lui.' };
const ETIQ = { 'Totem':'Tant qu’il est debout, le chef (le boss, ou le chef de l’élite) prend MOITIÉ moins de dégâts. À abattre en premier !', 'Étendard':'Tant qu’il est debout, tous les autres de son camp ont +1 attaque.', 'Invocateur':'Tous les 2 rounds, il relève le dernier allié tombé (à moitié vie).', 'Barrière':'Les ennemis doivent le frapper avant les autres.', 'Charge':'Frappe en premier, avant tout le monde.', 'Poison':'Sa cible perd 1 PV à chaque round.',
  'Soin':'Soigne l’allié le plus blessé à chaque round (2 chez le Faon, 3 chez les soigneurs ennemis).', 'Soin à tous':'Soigne de 1 tout l’équipage à chaque round.', '+1 atq':'Tous les autres membres de l’équipage ont +1 attaque (plusieurs Tambours ne s’additionnent pas).',
  'Épines':'Qui le frappe perd 1 PV.' };
function etiquettes(u) { const r = RECRUES[u.key] || {};
  return [u.key === 'capitaine' && X && X.capAmelio && X.capAmelio.length ? `🎖 ${X.capAmelio.length}` : '', u.key === 'capitaine' && X && X.capMaitre ? `🎯 +${X.capMaitre}` : '', u.barriere || r.barriere ? 'Barrière' : '', r.charge || u.charge ? 'Charge' : '', r.poison ? 'Poison' : '', r.soigneur || u.soigneur ? 'Soin' : '', u.totem ? 'Totem' : '', u.etendard ? 'Étendard' : '', u.invoque ? 'Invocateur' : '', r.soinTous ? 'Soin à tous' : '', r.tambour ? '+1 atq' : '', r.epines ? 'Épines' : ''].filter(Boolean); }
function uniteHTML(u, opt) {
  if (!u) return '';
  const cap = u.key === 'capitaine', fam = u.fam && FAMILLES[u.fam] ? FAMILLES[u.fam].e : '', tags = etiquettes(u);
  const a = u.a + (u.bonusA || 0), v = u.v + (u.bonusV || 0), ennemi = opt && opt.ennemi;
  const art = cap ? capArt(u) : u.key === 'm' ? '' : `cartes/${ART_EXP[u.key] || u.key}.webp?v=2`;
  const clic = opt && opt.clic ? `onclick="toucheUnite('${u.id}', event)"` : `onclick="ficheUnite('${u.id}', event)"`;
  return `<div class="u carte ${cap ? 'capitaine' : ''} ${ennemi ? 'ennemi' : ''} ${u.role === 'soutien' ? 'soutien' : ''} ${sel === u.id ? 'sel' : ''}" data-id="${u.id}" ${clic} style="${art ? `background-image:${bgU(u, art)}` : ''}">
    ${art ? '' : `<span class="sansart">${ennemi ? '👹' : '❔'}</span>`}<span class="nm">${u.n}${u.star ? ` <span class="st">${'★'.repeat(u.star)}${u.star && u.star < 3 && copies(u) > COP_ETOILE[u.star] ? `<small>${copies(u)}/${COP_ETOILE[u.star + 1]}</small>` : ''}</span>` : ''}</span>${fam ? `<span class="fm">${fam}</span>` : ''}
    <span class="rl">${ROLE_COURT[u.role] || ''}${tags.length ? '<br>' + tags.join(' · ') : ''}</span>
    <div class="av"><span>⚔ ${a}</span><span>❤ ${v}</span></div></div>`;
}
// la fiche d'une unité (au port, en combat, chez le recruteur)
function ficheHTML(u, r) {
  const cap = u.key === 'capitaine', tags = etiquettes(u), art = cap ? capArt(u) : u.key === 'm' ? '' : `cartes/${ART_EXP[u.key] || u.key}.webp?v=2`;
  return `<div class="fiche">${art ? `<img src="${art}"${cap ? ` onerror="this.onerror=null;this.src='${IMG(u.hid)}'"` : ''} alt="">` : ''}<div><h2>${u.n}${u.star ? ` <span class="st">${'★'.repeat(u.star)}</span>` : ''}</h2>
    <p class="doux">${u.fam && FAMILLES[u.fam] ? `${FAMILLES[u.fam].e} ${FAMILLES[u.fam].n} · ` : ''}⚔ ${u.a + (u.bonusA || 0)} · ❤ ${u.v + (u.bonusV || 0)}</p></div></div>
    <p>${ROLE_LONG[u.role] || (u.tireur ? ROLE_LONG.tireur : ROLE_LONG.lame)}</p>
    ${cap && CAPITAINES[u.hid] ? `<p>🧭 <b>${CAPITAINES[u.hid].n}</b> : ${CAPITAINES[u.hid].d}</p>` : ''}
    ${tags.map(t => `<p>🏷 <b>${t}</b> : ${ETIQ[t] || ''}</p>`).join('')}${r && r.d && !tags.length ? `<p>${r.d}</p>` : ''}
    ${u.star ? `<p class="doux">${u.star === 3 ? '★★★ = neuf recrues pareilles fondues : attaque et vie ×6.' : u.star === 2 ? `★★ = six recrues pareilles fondues : attaque et vie ×4. Elle avale chaque nouvelle copie : ${copies(u)}/9 vers la ★★★ (×6).` : `★ = trois recrues pareilles fusionnées : attaque et vie ×2. Elle avale chaque nouvelle copie : ${copies(u)}/6 vers la ★★ (×4).`}${pouvoirsEtoile(u.key, u.star).l.length ? ` Pouvoirs renforcés : ${pouvoirsEtoile(u.key, u.star).l.join(', ')}.` : ''}</p>` : (RECRUES[u.key] && pouvoirsEtoile(u.key, 1).l.length ? `<p class="doux">En ★ : ${pouvoirsEtoile(u.key, 1).l.join(', ')}. En ★★ : ${pouvoirsEtoile(u.key, 2).l.join(', ')}.</p>` : '')}`;
}
let ficheDe = {};
function ficheUnite(id, e) { if (e) e.stopPropagation(); const u = ficheDe[id] || (X && toutes(X).find(x => x.id === id)); if (!u) return;
  fenetre(`${ficheHTML(u, RECRUES[u.key])}<div class="choixh"><button onclick="fermer()">Fermer</button></div>`); }
function famillesHTML(P) {
  const c = compteFamilles(X, P || X.plateau);
  return `<div class="fams">${Object.keys(FAMILLES).map(f => { const n = c[f] || 0, p = palier(n); return `<span class="p${p}" onclick="infoFam('${f}')">${FAMILLES[f].e} ${n}/${p >= 1 ? 4 : 2} ⓘ</span>`; }).join('')}</div>`;
}
function infoFam(f) { const F = FAMILLES[f], n = compteFamilles(X, X.plateau)[f] || 0;
  fenetre(`<h2>${F.e} ${F.n}</h2><p>Sur le plateau : <b>${n}</b> (la cale ne compte pas).</p><p>${n >= 2 ? '✅' : '⬜'} <b>À 2</b> : ${F.d2}</p><p>${n >= 4 ? '✅' : '⬜'} <b>À 4</b> : ${F.d4}</p>
  <p class="doux">Recrues : ${Object.keys(RECRUES).filter(k => RECRUES[k].fam === f).map(k => RECRUES[k].n).join(', ')}.</p><div class="choixh"><button onclick="fermer()">Fermer</button></div>`); }
function slotHTML(r, i) {
  const u = r === 'cale' ? X.cale[i] : X.plateau[r][i];
  const attend = r === 'ar' && u && (u.role === 'lame' || u.role === 'rempart');
  return `<div class="slot ${sel && !u ? 'cible-ok' : ''} ${attend ? 'attend' : ''}" onclick="toucheSlot('${r}', ${i})">${uniteHTML(u, { clic:true })}${attend ? '<span class="attente">½ attaque d’ici</span>' : ''}</div>`;
}
function port() {
  if (!X) { accueil(); return; }
  const esc = ESCALES2[X.escale], selU = sel && aEn(X, ouEst(X, sel) || { r:'cale', i:9 });
  const paires = k => toutes(X).filter(u => u.key === k && u.star === 0).length >= 2 || toutes(X).some(u => u.key === k && (u.star === 1 || u.star === 2));
  app().innerHTML = `
  <div class="entete">${avX() ? haImg(avX()) : `<img src="${IMG(X.heros)}" alt="">`}<div><b>${nomX()}</b>, capitaine · <span class="p">💰 ${X.or}</span> <span class="p coeurs">${'❤'.repeat(X.coeurs)}${'🖤'.repeat(Math.max(0, (X.coeursMax || 3) - X.coeurs))}</span><br><span class="doux">${CAPITAINES[X.heros].n}</span></div><span class="ic" onclick="journalExp()">📜</span><span class="ic" onclick="quitter()">⏏</span></div>
  <div class="route">${ESCALES2.map((x, i) => `<div class="esc ${i < X.escale ? 'faite' : i === X.escale ? 'ici' : ''}" onclick="carteVoyage()"><b>${x.type === 'fantome' ? '👻' : x.e}</b>${i + 1}</div>`).join('')}</div>
  <p class="regle4" onclick="infoRegle()">${REGLES_V4[X.regle].e} <b>${REGLES_V4[X.regle].n}</b> · ${MERS[X.mer].e} ${MERS[X.mer].n}${X.asc ? ' · ⛰ ' + X.asc : ''}${X.jour ? ' · 🗓️ voyage du jour' : ''} · boss : ${BOSS_V4[X.boss].e} <u>${BOSS_V4[X.boss].n}</u></p>
  <p class="prochain">Prochaine escale : <b>${esc.e} ${esc.n}</b> · ${esc.type === 'fantome' ? '👻 un navire rival (un autre capitaine)' : esc.type === 'boss' ? '👑 le boss : ' + BOSS_V4[X.boss].d : esc.type === 'elite' ? '💀 une élite : ' + MERS[X.mer].elites[esc.el || 0].d : '⚔ des monstres'}</p>
  ${famillesHTML()}
  <div class="champ">
    <div class="etiq">DEVANT · frappent au corps à corps</div><div class="rangee">${[0, 1, 2].map(i => slotHTML('av', i)).join('')}</div>
    <div class="etiq">DERRIÈRE · 🏹 tirent, ✚ aident et frappent un peu</div><div class="rangee">${[0, 1, 2].map(i => slotHTML('ar', i)).join('')}</div>
  </div>
  <div class="etiq">LA CALE · ne combat pas</div><div class="cale">${[0, 1, 2].map(i => slotHTML('cale', i)).join('')}</div>
  ${selU ? `<div class="feuille">${ficheHTML(selU, RECRUES[selU.key])}<p class="ok">👉 Touche une place pour la déplacer.</p></div><div class="actions">${selU.key !== 'capitaine' ? `<button onclick="vendre()">💰 Vendre (+${selU.star ? 1 + copies(selU) : 1})</button>` : ''}${X.heros === 'zephine' && X.transmuOk && selU.key !== 'capitaine' ? '<button onclick="transmuter()">⚗ Transmuter</button>' : ''}<button onclick="sel=null;port()">Annuler</button></div>` : ''}
  <div class="tiroir ${tiroir ? '' : 'ferme'}"><div class="poignee" onclick="tiroir=!tiroir;port()">🧭 LE RECRUTEUR · 3 💰 · 3 pareilles = ★ · 6 = ★★ · 9 = ★★★ <b>${tiroir ? '▼' : '▲'}</b></div>
  <div class="contenu"><div class="boutique ${X.offre.length > 4 ? 'cinq' : ''}">${X.offre.map((k, i) => { if (!k) return '<div class="offre vide"></div>'; const r = RECRUES[k];
    return `<div class="offre carte ${paires(k) ? 'paire' : ''} ${r.role === 'soutien' ? 'soutien' : ''}" onclick="voirRecrue(${i})" style="background-image:url('cartes/${ART_EXP[k] || k}.webp?v=2')"><span class="prix">${prixRecrue(k)}</span><span class="nm">${r.n}</span><span class="fm">${FAMILLES[r.fam].e}</span><span class="rl">${ROLE_COURT[r.role]}</span><div class="av"><span>⚔ ${r.a}</span><span>❤ ${r.v}</span></div></div>`; }).join('')}</div>
  <div class="actions"><button onclick="relancer()" ${X.or >= 1 ? '' : 'disabled'}>🔄 Relancer (1)</button><button class="${X.gel ? 'on' : ''}" onclick="X.gel=!X.gel;sauve();port()">❄ ${X.gel ? 'Offre gelée' : 'Geler l’offre'}</button><button onclick="aideExp()">❓ Aide</button></div></div>
  <button class="go" onclick="partirOk()">⚔ Partir pour l’escale ${X.escale + 1}</button></div>`;
  if (!localStorage.getItem('guilde-exp-guide')) guidePort(false);
  document.body.style.setProperty('--decor', `url('decor/escale-${fondDe(esc)}.webp?v=1')`);
}
function voirRecrue(i) {
  const k = X.offre[i]; if (!k) return; const r = RECRUES[k], n = toutes(X).filter(u => u.key === k && u.star === 0).length, et = toutes(X).filter(u => u.key === k && (u.star === 1 || u.star === 2)).sort((a, b) => (b.star - a.star) || (copies(b) - copies(a)))[0];
  fenetre(`${ficheHTML({ key:k, n:r.n, fam:r.fam, role:r.role, a:r.a, v:r.v, star:0 }, r)}
    ${et ? (() => { const mx = COP_ETOILE[et.star + 1], st = '★'.repeat(et.star), st2 = '★'.repeat(et.star + 1); return `<p style="color:var(--ok)">Ta recrue ${st} (${r.n}) l’avale : ${Math.min(mx, copies(et) + 1)}/${mx}${copies(et) + 1 >= mx ? ` : elle devient ${st2} (×${MUL_ETOILE[et.star + 1]}) !` : ` vers la ${st2}.`}</p>`; })() : n ? `<p style="color:var(--ok)">Tu en as déjà ${n} : ${n === 2 ? 'en l’achetant, les trois fusionnent en une recrue ★ !' : 'encore deux pour une ★.'}</p>` : ''}
    <div class="choixh"><button onclick="fermer()">Fermer</button><button class="or" ${X.or >= prixRecrue(k) ? '' : 'disabled'} onclick="acheter(${i})">Recruter (${prixRecrue(k)} 💰)</button></div>`);
}
function acheter(i) { const r = achete(X, i); fermer(); if (!r.ok) { fenetre(`<p>${r.raison}</p><div class="choixh"><button onclick="fermer()">OK</button></div>`); return; } sauve(); port(); if (r.fusion) { const el = document.querySelector(`[data-id="${r.fusion.id}"]`); if (el) el.animate([{ transform:'scale(1.6)', filter:'brightness(2)' }, { transform:'scale(1)', filter:'none' }], { duration:700 }); } }
function relancer() { if (relance(X)) { sauve(); port(); } }
function toucheUnite(id, e) { e.stopPropagation(); if (sel && sel !== id) { const p = ouEst(X, id); deplace(X, sel, p); sel = null; sauve(); port(); return; } sel = sel === id ? null : id; port(); }
function toucheSlot(r, i) { if (!sel) return; const p = { r, i }; if (r === 'cale' && sel === surPlateau(X).find(u => u.key === 'capitaine').id) return; deplace(X, sel, p); sel = null; sauve(); port(); }
function vendre() { if (sel && vend(X, sel)) { sel = null; sauve(); port(); } }
function transmuter() { const n = transmute(X, sel); sel = null; sauve(); port(); if (n) fenetre(`<h2>⚗ Transmutation</h2><p>Ta recrue devient <b>${n.n}</b>.</p><div class="choixh"><button onclick="fermer()">OK</button></div>`); }
function aideExp() { fenetre(`<h2>❓ Le port</h2><ul style="padding-left:1.1em">
  <li><b>Recruter</b> : touche une recrue du recruteur. 3 pareilles fusionnent en une ★ (×2, pouvoir renforcé) ; la ★ avale ensuite chaque copie, et à 6 recrues (une ★ + 3 copies, ou deux ★) c’est une ★★ (×4). Le recruteur montre plus souvent les recrues que tu as déjà.</li>
  <li><b>🎲 Le calcul d’un coup</b> : chaque recrue lance un dé : 1 = raté, 2 à 5 = toute son attaque, 6 = critique (×2). Le chiffre ne s’ajoute pas. Une Lame ou un Rempart placé derrière frappe à moitié. Le capitaine lance 3 dés : brelan = chiffre + 3, paire = chiffre de la paire, suite = 4, sinon le plus fort − 2 (au moins 1), plus son bonus d’attaque.</li>
  <li><b>🎯 La cible du capitaine</b> : pendant un combat, maintiens ton doigt sur un ennemi : une cible apparaît dessus et tout l’équipage le vise en priorité, tout de suite (dès le coup suivant). Les 🏹 Tireurs visent d’eux-mêmes la rangée de derrière, les autres la rangée de devant.</li>
  <li><b>Placer</b> : touche une recrue puis une place. Devant : Remparts (Barrière) et Lames. Derrière : Tireurs (ils frappent de loin) et Soutiens (ils aident et frappent un peu). Une Lame derrière attend que le devant tombe.</li>
  <li><b>Les familles</b> (en haut) : 2 ou 4 recrues de la même famille sur le plateau donnent un bonus. Touche-les pour le voir.</li>
  <li><b>L’or</b> : +8 après chaque escale, +1 par tranche de 5 gardées (3 au plus). Relancer : 1. Geler : garder la même offre.</li>
  <li><b>Les cœurs</b> : perdre un combat coûte un cœur, et on le <b>rejoue</b> (on ne passe jamais un combat sans l’avoir gagné, boss compris). Plus de cœur : le voyage s’arrête.</li></ul><div class="choixh"><button onclick="fermer();guidePort(true)">🐱 Revoir le guide</button><button class="or" onclick="fermer()">OK</button></div>`); }

// ----------------------------------------------------------------------------------------------- le combat rejoué
// 14/11 (décision de l'utilisateur) : le combat se regarde de haut en bas sur le décor de l'escale (Gemini) : les ennemis sur le lieu, l'équipage
// sur la proue ; chaque unité est un médaillon (la fiche complète s'ouvre au toucher).
const PORTRAIT_M = { 'Gobelin':'m-gobelin', 'Gobelin chef':'m-chefgobelin', 'Gobelin lanceur':'m-gobelin', 'Loup de braise':'m-loup', 'Louveteau':'m-loup', 'Salamandre':'m-salamandre',
  'Élémentaire de lave':'m-elementaire', 'Golem de scories':'m-golem', 'Drake de cendre':'m-drake', 'Flammèche':'m-salamandre', 'Le Titan de feu':'m-titan', 'Cultiste du feu':'m-cultiste' };
const artU = u => u.key === 'capitaine' ? capArt(u) : u.key === 'm' ? (PORTRAIT_M[u.n] ? `portraits/${PORTRAIT_M[u.n]}.webp` : '') : `cartes/${ART_EXP[u.key] || u.key}.webp?v=2`;
// où se tiennent les ennemis sur chaque décor (en % de l'écran : haut de la rangée du fond, haut de la rangée de devant, décalage horizontal)
// 14/11 : les plateaux vus du dessus (s'il y en a un pour l'escale, il remplace le décor en perspective) : [rangée du fond, rangée de devant] des ennemis, puis de l'équipage
const PLATEAUX_EXP = { crique:{ enn:[10, 26], equ:[62, 78] }, falaises:{ enn:[11, 26], equ:[63, 79] }, port:{ enn:[13, 29], equ:[63, 79] }, foret:{ enn:[11, 26], equ:[64, 80] }, cratere:{ enn:[10, 26], equ:[63, 79] }, nid:{ enn:[13, 29], equ:[65, 81] } };
const fondEscale = cle => PLATEAUX_EXP[cle] ? `decor/plateau-${cle}.webp?v=1` : `decor/escale-${cle}.webp?v=1`;
// 22/11 : les décors peints des nouvelles mers (images Gemini reçues) ; une escale qui en a un le prend, sinon son décor d'avant
const FOND_V4 = { 'La Banquise des pingouins-guerriers':'banquise', 'La Forêt pétrifiée':'banquise', 'Le Col des loups blancs':'fjord', 'Le Fjord des trolls':'fjord', 'Le Yéti ancien':'fjord',
  'La Faille de cristal':'faille', 'La Reine des neiges':'faille', 'Les Récifs des harpies':'recifs', 'La Crique des naufrageurs':'recifs', 'Le Capitaine Barbe-Grise':'recifs',
  'L’Œil du cyclone':'cyclone', 'Le Cimetière des navires':'cimetiere', 'La Sirène noire':'cimetiere' };
const fondDe = esc => (esc && FOND_V4[esc.n]) || (esc && esc.cle);
const LIEU_ENN = { crique:[29, 41, 0], falaises:[27, 39, 14], port:[28, 39, 0], foret:[20, 31, 4], cratere:[25, 36, 0], nid:[18, 29, 0] };
function medHTML(u, ennemi) {
  if (!u) return '<div class="med vide"></div>';
  const art = artU(u), a = u.a + (u.bonusA || 0), v = u.v + (u.bonusV || 0);
  return `<div class="u med ${ennemi ? 'ennemi' : ''} ${u.key === 'capitaine' ? 'capitaine' : ''} ${u.boss ? 'boss' : ''}" data-id="${u.id}" onclick="ficheUnite('${u.id}', event)">
    <div class="rond" style="${art ? `background-image:${bgU(u, art)}` : ''}">${art ? '' : '👹'}</div>${u.sbire ? `<span class="sbire" title="${{ soigne:'Soigneur', totem:'Totem', etendard:'Étendard', invoque:'Invocateur' }[u.sbire]}">${{ soigne:'✚', totem:'🗿', etendard:'🚩', invoque:'💀' }[u.sbire]}</span>` : ''}<div class="pvb" data-max="${v}"><i style="width:100%"></i></div><span class="nm">${u.n}${u.star ? ' ' + '★'.repeat(u.star) : ''}</span><div class="av ${(String(a) + v).length >= 5 ? 'tl' : (String(a) + v).length >= 4 ? 'l' : ''}"><span>⚔${a}</span><span>❤${v}</span></div></div>`; // 29/11 soir : pastilles qui restent dans le médaillon, même à 3 chiffres
}
function ligneMed(P, r, ennemi, top, dx) { return `<div class="lignemed" style="top:${top}%;left:${dx}%">${[0, 1, 2].map(i => medHTML(P[r][i], ennemi)).join('')}</div>`; }
const elU = id => document.querySelector(`[data-id="${id}"]`);
function flotteU(id, txt, cls) { const el = elU(id); if (!el) return; const d = document.createElement('div'); d.className = cls || 'dg'; d.textContent = txt; el.appendChild(d); setTimeout(() => d.remove(), 900 / vitesse); }
function vieU(id, v) { const el = elU(id); if (!el) return; const s = el.querySelector('.av span:last-child'); if (s) s.textContent = '❤' + Math.max(0, v);
  const b = el.querySelector('.pvb'); if (b) { const m = +b.dataset.max || 1, i = b.querySelector('i'); i.style.width = Math.max(0, Math.min(100, v / m * 100)) + '%'; i.style.background = v / m > .5 ? '#3fd06a' : v / m > .25 ? '#f0b429' : '#e5452e'; } }
// 14/11 (l'utilisateur : « pas d'animation, pas de griffure, pas de perte de vie, des pions qui tremblent sans bruit ») : les effets du combat
const centre = el => { const r = el.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.width / 2]; };
function fxPose(x, y, img, taille, ms, cls) {
  const d = document.createElement('img'); d.src = 'effets/' + img + '.webp'; d.className = 'fxe ' + (cls || ''); d.style.cssText = `left:${x}px;top:${y}px;width:${taille}px;height:${taille}px;animation-duration:${ms / vitesse}ms`;
  document.body.appendChild(d); setTimeout(() => d.remove(), ms / vitesse + 50);
}
async function coupFx(e) {
  const a = elU(e.src), c = elU(e.id); if (!a || !c) return;
  const u = ficheDe[e.src] || {}, tireur = u.role === 'tireur' || u.tireur, [ax, ay] = centre(a), [cx, cy] = centre(c);
  if (tireur) { // la flèche file vers la cible
    GM.son('tir'); const f = document.createElement('img'); f.src = 'effets/fleche.webp'; f.className = 'fxe fleche';
    const ang = Math.atan2(cy - ay, cx - ax) * 180 / Math.PI; f.style.cssText = `left:${ax}px;top:${ay}px;width:56px;height:56px;transform:translate(-50%,-50%) rotate(${ang + 45}deg)`;
    document.body.appendChild(f); a.animate([{ transform:'scale(1)' }, { transform:'scale(1.12)' }, { transform:'scale(1)' }], { duration:300 / vitesse });
    f.animate([{ left:ax + 'px', top:ay + 'px' }, { left:cx + 'px', top:cy + 'px' }], { duration:320 / vitesse, easing:'ease-in', fill:'forwards' });
    await dodo(320); f.remove();
  } else { // l'attaquant bondit vers sa cible
    const dx = (cx - ax) * .55, dy = (cy - ay) * .55;
    a.style.zIndex = 5; a.animate([{ transform:'none' }, { transform:`translate(${dx}px,${dy}px) scale(1.15)`, offset:.55 }, { transform:'none' }], { duration:420 / vitesse, easing:'ease-in-out' });
    await dodo(230); setTimeout(() => { a.style.zIndex = ''; }, 300 / vitesse);
  }
  if (e.dg > 0) {
    const gros = e.dg >= 6; GM.son(tireur ? 'monstre-touche' : gros ? 'gros' : 'griffe');
    fxPose(cx, cy, tireur ? 'impact' : 'griffe' + (1 + Math.floor(Math.random() * 3)), gros ? 120 : 92, 520);
    const r = c.querySelector('.rond'); if (r) r.animate([{ filter:'none' }, { filter:'brightness(1.8) sepia(1) hue-rotate(-40deg) saturate(5)' }, { filter:'none' }], { duration:380 / vitesse });
    c.animate([{ transform:'none' }, { transform:'translateX(-7px) rotate(-4deg)' }, { transform:'translateX(7px) rotate(4deg)' }, { transform:'none' }], { duration:320 / vitesse });
    vieU(e.id, e.v); flotteU(e.id, '−' + e.dg, 'dg' + (gros ? ' gros' : ''));
  } else { GM.son('bouclier'); flotteU(e.id, 'raté', 'dg rate'); }
}

// 14/11 : le dé lancé par l'attaquant se voit vraiment (il roule, puis montre sa face) ; capitaine = ses 3 dés de héros, recrues et monstres = un dé à points
const PIPS = { 1:[[50,50]], 2:[[28,28],[72,72]], 3:[[25,25],[50,50],[75,75]], 4:[[28,28],[72,28],[28,72],[72,72]], 5:[[25,25],[75,25],[50,50],[25,75],[75,75]], 6:[[28,22],[72,22],[28,50],[72,50],[28,78],[72,78]] };
const deSVG = (n, rouge) => `<svg viewBox="0 0 100 100"><rect x="4" y="4" width="92" height="92" rx="18" fill="${rouge ? '#ffe3dc' : '#fff8e6'}" stroke="#2b1d0a" stroke-width="6"/>${PIPS[n].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="9" fill="${n === 6 ? '#c2410c' : '#2b1d0a'}"/>`).join('')}</svg>`;
async function deU(id, de) {
  const el = elU(id); if (!el) return; el.querySelectorAll('.lance').forEach(x => x.remove());
  const u = ficheDe[id] || {}, ds = Array.isArray(de) ? de : [de], cap = u.key === 'capitaine';
  const face = v => cap ? `<img src="faces-${u.hid}/face-${v}.webp" alt="${v}">` : deSVG(v, !!u.key && u.key === 'm');
  const d = document.createElement('div'); d.className = 'lance'; el.appendChild(d); GM.son('relance');
  for (let t = 0; t < 7; t++) { d.innerHTML = ds.map(() => face(1 + Math.floor(Math.random() * 6))).join(''); d.classList.toggle('roule', t % 2 === 0); await dodo(90); }
  d.classList.remove('roule'); d.innerHTML = ds.map(face).join('');
  if (!cap && de === 6) d.insertAdjacentHTML('beforeend', '<b class="crit">critique !</b>'); if (!cap && de === 1) d.insertAdjacentHTML('beforeend', '<b class="crit rate">raté</b>');
  GM.son('poser'); await dodo(550); setTimeout(() => d.remove(), 1200 / vitesse);
}
async function anim(id, cls, ms) { const el = elU(id); if (!el) return; el.classList.add(cls); await dodo(ms || 300); el.classList.remove(cls); }
// 14/11 (choix de l'utilisateur, « A · Ordres du capitaine ») : avant chaque escale, le capitaine lance ses 3 dés (2 relances)
// et pose chaque dé sur une recrue : 1-2 = +3 PV, 3-4 = +2 attaque, 5-6 = coup sûr (son premier coup est un critique).
// Paire = tout l'équipage +1 attaque, brelan = +2 attaque, suite = +3 PV à tous.
let OD = null;
const BONUS_DE = v => v <= 2 ? { v:3, t:'+3 ❤', n:'Armure' } : v <= 4 ? { a:2, t:'+2 ⚔', n:'Rage' } : { sur:true, t:'coup sûr', n:'Coup sûr' };
function comboOrdres(ds) { const s = [...ds].sort((a, b) => a - b);
  if (s[0] === s[2]) return { a:2, t:'Brelan : tout l’équipage +2 ⚔' };
  if (s[0] === s[1] || s[1] === s[2]) return { a:1, t:'Paire : tout l’équipage +1 ⚔' };
  if (s[1] === s[0] + 1 && s[2] === s[1] + 1) return { v:3, t:'Suite : tout l’équipage +3 ❤' };
  return null; }
function ordres() { OD = { des:[0, 0, 0], sur:[null, null, null], sel:null, relances:2 + (X.capOeil || 0), lance:false }; /* 02/12 : Œil du capitaine */ dessineOrdres(); }
async function lancerOrdres() {
  const quoi = OD.lance ? OD.des.map((v, i) => OD.sel === i || (OD.sel === null && OD.sur[i] === null) ? i : -1).filter(i => i >= 0) : [0, 1, 2];
  if (OD.lance) { if (!OD.relances || !quoi.length) return; OD.relances--; }
  OD.lance = true; GM.son('relance');
  for (let t = 0; t < 6; t++) { quoi.forEach(i => { OD.des[i] = 1 + Math.floor(Math.random() * 6); }); dessineOrdres(true); await new Promise(r => setTimeout(r, 70)); }
  OD.sel = null; GM.son('poser'); dessineOrdres();
}
function toucheDeOrdre(i) { if (!OD.lance) return; OD.sel = OD.sel === i ? null : i; GM.son('choisir'); dessineOrdres(); }
function toucheRecrueOrdre(id) { if (OD.sel === null) return; OD.sur[OD.sel] = id; OD.sel = null; GM.son('poser'); dessineOrdres(); }
function dessineOrdres(roule) {
  const H = X.heros, crew = surPlateau(X), combo = OD.lance ? comboOrdres(OD.des) : null, poses = OD.sur.filter(Boolean).length;
  const de = i => `<div class="dord ${OD.sel === i ? 'sel' : ''} ${OD.sur[i] ? 'pose' : ''} ${roule ? 'roule' : ''}" onclick="toucheDeOrdre(${i})">${OD.lance ? `<img src="faces-${H}/face-${OD.des[i]}.webp" alt="${OD.des[i]}"><small>${BONUS_DE(OD.des[i]).t}</small>` : '<span>?</span>'}</div>`;
  const carteO = u => { const idx = OD.sur.map((x, i) => x === u.id ? i : -1).filter(i => i >= 0);
    return `<div class="rord ${OD.sel !== null ? 'cible' : ''}" onclick="toucheRecrueOrdre('${u.id}')"><div class="rond" style="background-image:url('${artU(u)}')"></div><b>${u.n}</b><span>⚔ ${u.a + (u.bonusA || 0)} · ❤ ${u.v + (u.bonusV || 0)}</span>${idx.map(i => `<img class="mini" src="faces-${H}/face-${OD.des[i]}.webp" alt="">`).join('')}${idx.length ? `<em>${idx.map(i => BONUS_DE(OD.des[i]).t).join(' · ')}</em>` : ''}</div>`; };
  app().innerHTML = `<div class="ordres">
    <h2>🎲 Les ordres du capitaine</h2>
    <p class="doux">${!OD.lance ? 'Lance tes 3 dés, puis pose chacun sur une recrue : il lui donne un bonus pour ce combat.' : OD.sel !== null ? '👉 Touche la recrue qui reçoit ce dé.' : poses < 3 ? 'Touche un dé, puis une recrue. Tu peux aussi relancer les dés pas encore posés.' : 'Tous tes ordres sont donnés !'}</p>
    <div class="dords">${[0, 1, 2].map(de).join('')}</div>
    <div class="legord"><span>⚀⚁ 1-2 : <b>+3 ❤</b></span><span>⚂⚃ 3-4 : <b>+2 ⚔</b></span><span>⚄⚅ 5-6 : <b>coup sûr</b> (1er coup critique)</span></div>
    ${combo ? `<p class="combo">✨ ${combo.t}${poses < 3 ? '<br><small>seulement si tu poses tes 3 dés</small>' : ' ✔'}</p>` : OD.lance ? '<p class="doux" style="text-align:center;font-size:.8em">Une paire, un brelan ou une suite donnent un bonus à tout l’équipage, si tu poses tes 3 dés.</p>' : ''}
    <div class="rords">${crew.map(carteO).join('')}</div>
    <div class="choixh">${!OD.lance ? '<button class="or" onclick="lancerOrdres()">🎲 Lancer les dés</button>' : `<button ${OD.relances && (OD.sel !== null || poses < 3) ? '' : 'disabled'} onclick="lancerOrdres()">🔄 Relancer ${OD.sel !== null ? 'ce dé' : 'les dés libres'} (${OD.relances})</button><button class="or" onclick="valideOrdres()">⚔ Au combat !</button>`}</div>
  </div>`;
}
function valideOrdres() {
  const poses = OD.sur.filter(Boolean).length;
  if (poses < 3 && !confirm(`Il te reste ${3 - poses} dé${poses === 2 ? '' : 's'} pas posé${poses === 2 ? '' : 's'} : ${poses === 2 ? 'il sera perdu' : 'ils seront perdus'}. Partir quand même ?`)) return;
  const u = {}; OD.sur.forEach((id, i) => { if (!id) return; const b = BONUS_DE(OD.des[i]), o = u[id] || (u[id] = {}); if (b.a) o.a = (o.a || 0) + b.a; if (b.v) o.v = (o.v || 0) + b.v; if (b.sur) o.sur = true; });
  const c = poses === 3 ? comboOrdres(OD.des) : null; X.ordres = { u, tous:c ? { a:c.a || 0, v:c.v || 0 } : null };
  X.journal.push(`🎲 Ordres du capitaine : ${OD.des.join(' · ')}${c ? ' (' + c.t + ')' : ''}.`); sauve(); OD = null; partir();
}
function partirOk() {
  const esc = ESCALES2[X.escale], n = surPlateau(X).length;
  fenetre(`<h2>⚔ Partir pour ${esc.e} ${esc.n} ?</h2><p>Ton équipage : <b>${n} recrue${n > 1 ? 's' : ''}</b> sur le pont${X.or ? ` · il te reste <b>${X.or} 💰</b>` : ''}.</p>${X.or ? '<p class="doux">Ton or est gardé pour la prochaine escale, et il rapporte : +1 💰 par tranche de 5 pièces gardées (3 au plus), en plus des 8 💰 gagnées après chaque escale.</p>' : ''}${esc.type === 'boss' ? '<p class="boss1">👑 <b>Une seule chance</b> : contre le boss, perdre arrête le voyage (les cœurs qui restent ne permettent pas de le rejouer). Prépare bien ton équipage !</p>' : ''}<p class="doux">Une fois parti, le combat se joue tout seul.</p><div class="choixh"><button onclick="fermer()">Pas encore</button><button class="or" onclick="fermer();ordres()">⚔ On y va !</button></div>`);
}
async function partir() {
  if (enCours) return; enCours = true; sel = null;
  // 18/11 : l'adversaire est préparé AVANT (même combat rejouable) : le joueur peut désigner une cible pendant le combat (doigt maintenu sur un ennemi)
  if (!X.advPret) X.advPret = adversaire(X);
  const esc = ESCALES2[X.escale], avant = JSON.parse(JSON.stringify(X));
  let res = joueEscale(X, hasardX(X)); sauve(); CIBLE = { id:null, att:null };
  // les unités du combat portent les mêmes identifiants que celles du plateau : on dessine l'état d'avant
  const A = res.adv.camp.plateau, noms = {}; [...avant.plateau.av, ...avant.plateau.ar, ...A.av, ...A.ar].filter(Boolean).forEach(u => { noms[u.id] = u.n; });
  ficheDe = {}; [...avant.plateau.av, ...avant.plateau.ar, ...A.av, ...A.ar].filter(Boolean).forEach(u => { ficheDe[u.id] = u; });
  const FK = fondDe(esc), PL = PLATEAUX_EXP[FK], L = PL ? [PL.enn[0], PL.enn[1], 0] : (LIEU_ENN[FK] || [25, 36, 0]), Q = PL ? PL.equ : [63, 77];
  app().innerHTML = `<div class="scene ${PL ? 'plat' : ''}" id="scene" style="background-image:url('${fondEscale(FK)}')">
    <div class="haut"><b>${esc.e} ${res.adv.nom}</b>${res.adv.mecaTxt ? `<br><span class="doux">${res.adv.mecaTxt}</span>` : ''}${res.adv.fantome ? `<br><span class="doux">capitaine rival : ${HEROS[res.adv.fantome].nom} · ${CAPITAINES[res.adv.fantome].n}</span>` : ''}
    <div class="vitesse">${[1, 2, 4].map(v => `<button class="${vitesse === v ? 'sel' : ''}" onclick="vitesse=${v};document.querySelectorAll('.vitesse button').forEach(b=>b.classList.toggle('sel', b.textContent==='×${v}'))">×${v}</button>`).join('')}</div></div>
    ${ligneMed(A, 'ar', true, L[0], L[2])}${ligneMed(A, 'av', true, L[1], L[2])}
    ${ligneMed(avant.plateau, 'av', false, Q[0], 0)}${ligneMed(avant.plateau, 'ar', false, Q[1], 0)}
    <div class="journal" id="jc"></div></div>`;
  const J = []; const jl = t => { J.unshift(t); const j = document.getElementById('jc'); if (j) j.innerHTML = J.slice(0, 2).map(x => `<div>${x}</div>`).join(''); };
  await dodo(500);
  ciblesTouch(A); if (!localStorage.getItem('guilde-exp-cible')) { localStorage.setItem('guilde-exp-cible', '1'); jl('🎯 Astuce : maintiens ton doigt sur un ennemi pour en faire la cible de tout l’équipage.'); await dodo(1800); }
  let EV = res.ev;
  for (let k = 0; k < EV.length; k++) { const e = EV[k];
    while (typeof window.PAUSE_EXP === 'function' && window.PAUSE_EXP(e)) await new Promise(r => setTimeout(r, 150)); // 18/11 : l'entraînement attend que le joueur pose la cible
    // 19/11 (l'utilisateur : « je perds un tour entier ») : une cible désignée compte TOUT DE SUITE : on rejoue le même combat avec elle
    // à partir du prochain coup du round en cours (tout ce qui a déjà été montré reste identique : mêmes dés, même ordre)
    if (CIBLE.att && CIBLE.att !== CIBLE.id) {
      let n = 1, c = 0; for (let i = k - 1; i >= 0; i--) { const x = EV[i]; if (x.t === 'round') { n = x.n; break; } if (x.t === 'coup' || x.t === 'esquive') c++; }
      if (e.t === 'round') { n = e.n; c = 0; }
      const pr = { id:CIBLE.att, round:n, coup:c }, Xr = JSON.parse(JSON.stringify(avant)); Xr.ciblePrio = [...(CIBLE.liste || []), pr];
      const r2 = joueEscale(Xr, hasardX(Xr)), pareil = r2.ev.length > k && r2.ev.slice(0, k).every((x, i) => x.t === EV[i].t && x.id === EV[i].id);
      if (pareil) { X = Xr; X.ciblePrio = null; sauve(); res = r2; EV = r2.ev; CIBLE.liste = [...(CIBLE.liste || []), pr]; CIBLE.id = CIBLE.att; jl(`🎯 Cible du capitaine : ${noms[CIBLE.id]} !`); k--; CIBLE.att = null; continue; }
      CIBLE.att = null; }
    if (e.t === 'depart') { e.l.forEach(x => { const el = elU(x.id); if (!el) return; const sp = el.querySelectorAll('.av span'), b = el.querySelector('.pvb');
      const a0 = +(sp[0] && sp[0].textContent.replace(/\D/g, '')), v0 = +(sp[1] && sp[1].textContent.replace(/\D/g, ''));
      if (sp[0]) { sp[0].textContent = '⚔ ' + x.a; if (x.a > a0) sp[0].classList.add('monte'); } if (sp[1]) { sp[1].textContent = '❤ ' + x.v; if (x.v > v0) sp[1].classList.add('monte'); }
      if (b) b.dataset.max = x.v; if (x.o || x.sur) el.insertAdjacentHTML('beforeend', `<span class="ordre">🎲${x.sur ? ' coup sûr' : ''}</span>`); }); await dodo(500); continue; }
    if (e.t === 'round') { jl(`— Round ${e.n}`); await dodo(250); continue; }
    if (e.t === 'coup') { if (e.de) await deU(e.src, e.de); if (/coup de maître/.test(e.txt || '')) { const m = /\+(\d+)\)/.exec(e.txt.split('coup de maître')[1] || ''); flotteU(e.src, `🎯 Coup de maître${m ? ' +' + m[1] : ''} !`, 'sv'); GM.son('choisir'); await dodo(700); } /* 30/11 : on ne voyait pas le Coup de maître */ await coupFx(e); await dodo(260); jl(`${noms[e.src]} 🎲${Array.isArray(e.de) ? e.de.join('·') : e.de} → ${noms[e.id]} : ${e.dg > 0 ? e.dg : 'raté'}${e.txt ? ' (' + e.txt + ')' : Array.isArray(e.de) ? '' : ' (coup normal)'}`); await dodo(150); continue; }
    if (e.t === 'esquive') { if (e.de) await deU(e.src, e.de); await anim(e.src, 'frappe', 220); await anim(e.id, 'esq', 300); jl(`${noms[e.id]} esquive (Ombre).`); continue; }
    if (e.t === 'soin') { flotteU(e.id, '+' + e.n, 'sv'); GM.son('soin'); const el = elU(e.id); if (el) { fxPose(...centre(el), 'soin', 80, 600); const s = el.querySelector('.av span:last-child'); if (s) vieU(e.id, Math.max(0, +s.textContent.replace(/\D/g, '')) + e.n); } await dodo(220); continue; }
    if (e.t === 'epines') { vieU(e.id, e.v); flotteU(e.id, '−' + e.n); jl(`${noms[e.id]} se pique aux Épines (−${e.n}).`); await dodo(150); continue; }
    if (e.t === 'poison') { vieU(e.id, e.v); flotteU(e.id, '−' + e.n, 'dg poison'); GM.son('poison'); { const el = elU(e.id); if (el) fxPose(...centre(el), 'poison-tic', 70, 500); } jl(`${noms[e.id]} : Poison −${e.n}.`); await dodo(150); continue; }
    if (e.t === 'mort') { const el = elU(e.id); if (el) { fxPose(...centre(el), 'mort', 90, 800); el.classList.add('mort'); const v = el.querySelector('.viseur'); if (v) v.remove(); } GM.son('tombe'); jl(`💀 ${noms[e.id]} tombe.`); await dodo(450); continue; }
    if (e.t === 'serment') { flotteU(e.id, '🛡 Serment', 'sv'); jl(`🛡 Serment d’Aldric : ${noms[e.id]} reste debout à 1 PV !`); await dodo(400); continue; }
    if (e.t === 'meca') { flotteU(e.id, e.txt, 'sv'); jl(e.txt); GM.son('choisir'); await dodo(500); continue; }
    if (e.t === 'releve') { const el = elU(e.id); if (el) el.classList.remove('mort'); vieU(e.id, e.v); flotteU(e.id, '🦑', 'sv'); jl(e.txt); await dodo(450); continue; }
    if (e.t === 'avance') { jl(`${noms[e.id]} avance au premier rang.`); continue; }
  }
  enCours = false;
  const g = res.gagne; if (g) typeof guildeEvt === 'function' && guildeEvt('escale', 1, Object.assign({ heros:progX(), voie:X.heros }, X.gain && typeof Paliers !== 'undefined' ? Paliers.info(X.gain, false) : {})); // 29/11 (lot 3b) : × le palier
  const lignes = [g ? '🏆 <b>Victoire !</b>' : '💔 <b>Défaite</b> : un cœur de moins.', res.forge ? `⚒ Forge : ${res.forge}.` : '', res.maelle ? `⚒ La forge du bord : ${res.maelle}.` : '', res.louve ? '🐺 La Louve rejoint l’équipage !' : '', res.elite ? `💀 ${res.elite}` : '', !X.fini && res.gain ? `💰 +${res.gain} pièces${res.interet ? ` (dont ${res.interet} d’intérêts)` : ''}.` : ''].filter(Boolean).map(t => `<p>${t}</p>`).join('');
  if (X.fini) { setTimeout(() => finExp(), 600 / vitesse); return; }
  fenetre(`<h2>${g ? '🏆' : '💔'} ${esc.n}</h2>${lignes}<p class="doux">Les recrues tombées se relèvent au port : chaque combat commence à pleine vie.</p><div class="choixh"><button class="or" onclick="fermer();${X.capChoix ? 'capitaineMonte()' : 'voyage()'}">${X.capChoix ? '🎖 Le capitaine progresse ▶' : '⛵ Lever l’ancre'}</button></div>`);
}
// 27/11 soir (décision de l'utilisateur) : après chaque combat gagné, le capitaine choisit 1 amélioration parmi 3 ; ses chiffres montent sur sa carte
function capitaineMonte() {
  const c = capitaineDe(X); if (!X.capChoix || !c) { voyage(); return; }
  fenetre(`<h2>🎖 ${c.n} progresse</h2><p class="doux">Une victoire de plus : choisis ce que ton capitaine apprend. C’est pour tout le voyage.</p>
  <div style="display:flex;align-items:center;gap:10px;margin:.4em 0"><img src="${capArt(c)}" alt="" style="width:64px;height:64px;border-radius:50%;object-fit:cover;box-shadow:0 0 0 3px var(--or);flex:none"><div>⚔ <b>${c.a + c.bonusA}</b> attaque · ❤ <b>${c.v + c.bonusV}</b> vie${X.capMaitre ? `<br>🎯 Coup de maître +${X.capMaitre}` : ''}${X.capCri ? `<br>📣 Cri de ralliement +${X.capCri}` : ''}</div></div>
  <div class="choixv">${X.capChoix.map((k, i) => { const a = AMELIO_CAP[k]; return `<button onclick="capChoisi(${i})" style="display:block;width:100%;margin:.3em 0;text-align:left">${a.e} <b>${a.n}</b> : ${a.d}</button>`; }).join('')}</div>`);
  const f = document.querySelector('#fen .fenetre'); if (f) f.onclick = null; // on choisit, on ne ferme pas à côté
}
function capChoisi(i) { const k = choisitCapitaine(X, i); sauve(); fermer(); const c = capitaineDe(X);
  fenetre(`<h2>${AMELIO_CAP[k].e} ${AMELIO_CAP[k].n}</h2><p>${c.n} : ⚔ <b>${c.a + c.bonusA}</b> · ❤ <b>${c.v + c.bonusV}</b>.</p><div class="choixh"><button class="or" onclick="fermer();voyage()">⛵ Lever l’ancre</button></div>`); }

// 18/11 (l'utilisateur, « comme dans les jeux ») : LA CIBLE DU CAPITAINE : doigt maintenu sur un ennemi pendant le combat → 🎯 dessus, tout l'équipage le vise
// en priorité dès le coup suivant (19/11 ; le moteur rejoue le même combat avec cette cible, voir partir()). Un simple toucher ouvre toujours sa fiche.
let CIBLE = { id:null, att:null };
function ciblesTouch(P) {
  [...P.av, ...P.ar].filter(Boolean).forEach(u => { const el = elU(u.id); if (!el) return; let t = null, long = false;
    const pose = () => { if (el.classList.contains('mort')) return; long = true; CIBLE.att = u.id; document.querySelectorAll('.viseur').forEach(v => v.remove());
      el.insertAdjacentHTML('beforeend', '<span class="viseur">🎯</span>'); flotteU(u.id, '🎯 Cible !', 'sv'); try { navigator.vibrate && navigator.vibrate(40); } catch (e) {} GM.son('choisir'); };
    el.addEventListener('pointerdown', () => { long = false; clearTimeout(t); t = setTimeout(pose, 450); });
    ['pointerup', 'pointerleave', 'pointercancel'].forEach(ev => el.addEventListener(ev, () => clearTimeout(t)));
    el.addEventListener('click', e => { if (long) { e.stopPropagation(); e.preventDefault(); long = false; } }, true);
    el.addEventListener('contextmenu', e => e.preventDefault()); });
}
// 14/11 : le voyage entre deux escales : le décor glisse vers le bas, les nuages passent, l'escale suivante descend du haut
async function voyage() {
  const sc = document.getElementById('scene'), suiv = ESCALES2[X.escale];
  if (!sc || !suiv) { chroniqueEscale(() => port()); return; }
  const pause = ms => new Promise(r => setTimeout(r, ms));
  sc.querySelectorAll('.lignemed, .journal, .haut').forEach(e => e.classList.add('part'));
  sc.insertAdjacentHTML('beforeend', `<div class="brouillard"></div><div class="cap">⛵ En route vers <b>${suiv.e} ${suiv.n}</b>…</div>`);
  new Image().src = fondEscale(fondDe(suiv));
  await pause(350); sc.classList.add('avance'); sc.querySelector('.brouillard').classList.add('monte');
  // on reste dans la brume jusqu'à la page de récit : le décor de l'escale suivante ne se découvre qu'au combat (pas de surprise gâchée)
  await pause(2200); chroniqueEscale(() => port());
}
// 14/11 (l'utilisateur : « il faut expliquer quoi faire quand on lance l'expédition ») : Moustache guide le premier passage au port,
// une zone à la fois (le reste de l'écran est assombri). Revoir : bouton « Aide ».
const GUIDE_PORT = [
  [null, 'Bienvenue à bord, capitaine ! Ton but : traverser la carte jusqu’au boss du voyage (en haut de l’écran, avec la règle du voyage). <b>4 points de choix</b> (sans combat) et, entre eux, des <b>suites de combats obligatoires</b> qui finissent par une élite. Tes <b>cœurs ❤</b> sont en haut de l’écran (3, ou plus selon la mer et la règle du voyage) : chaque combat perdu en coûte un. Un combat perdu coûte un cœur et se rejoue, boss compris. Touche la route pour revoir la carte.'],
  ['.tiroir', 'Ici, <b>le recruteur</b>. Touche une recrue pour lire sa fiche, puis « Recruter » (3 💰). Elle monte toute seule sur le pont. Tu gagnes des pièces après chaque escale.'],
  ['.champ', 'Ton <b>équipage</b> se tient sur ces 6 places. <b>DEVANT</b> : ceux qui frappent au corps à corps. <b>DERRIÈRE</b> : ceux qui tirent ou soignent. Les ennemis frappent au hasard, devant ou derrière : seuls les Remparts (Barrière) attirent les coups. Tu places qui tu veux où tu veux : une Lame derrière frappe à moitié, un tireur devant prend les coups. Pour déplacer une recrue : touche-la, puis touche une place.'],
  ['.cale', '<b>La cale</b>, c’est la réserve : ces recrues ne combattent pas, mais tu les gardes pour plus tard.'],
  ['.fams', '<b>Les familles</b> : 2 ou 4 recrues de la même famille donnent un bonus. Touche une pastille pour le voir. Et 3 recrues pareilles fusionnent en une ★, 6 en une ★★ !'],
  ['.go', 'Quand ton équipage est prêt : <b>Partir</b> ! Le combat se joue tout seul, aux dés. Tes 🏹 Tireurs visent la rangée de derrière, les autres celle de devant. Et toi, <b>maintiens ton doigt sur un ennemi</b> : une 🎯 cible apparaît, tout l’équipage le vise en priorité ! Bonne traversée, miaou !'],
];
function guidePort(force) {
  if (!tiroir) { tiroir = true; port(); }
  Guide.lance('expedition', GUIDE_PORT, force !== false, () => localStorage.setItem('guilde-exp-guide', '1'));
}
// ----------------------------------------------------------------------------------------------- fin, journal, records
function finExp() {
  if (!X.journalEnvoye && typeof guildeJournal === 'function') { X.journalEnvoye = true; guildeJournal('expedition', { heros:X.heros + (X.av ? ' (aventure)' : ''), resultat:X.fini, journal:X.journal || [], resume:{ escales:X.victoires, coeurs:X.coeurs, or:X.or, diff:X.diff } }); } // 15/11 soir : carnet des parties
  const gagne = X.fini === 'gagne', parfait = gagne && X.coeurs === 3, score = Math.round((X.victoires * 100 + X.coeurs * 100 + X.or + (gagne ? 300 : 0) + (parfait ? 200 : 0)) * ((DIFF_EXP[X.diff] || DIFF_EXP.normal).pts));
  const l = lireRec(); l.unshift({ quand:new Date().toISOString(), heros:X.heros, av:X.av || null, nom:avX() ? avX().nom : null, diff:X.diff || 'normal', gagne, parfait, score, escales:X.victoires, coeurs:X.coeurs, duree:Math.round((Date.now() - X.debut) / 60000) });
  localStorage.setItem(CLE + '-records', JSON.stringify(l.slice(0, 50))); localStorage.removeItem(CLE); if (gagne) typeof guildeEvt === 'function' && guildeEvt('titan', 1, { heros:progX(), voie:X.heros, egal:!!(X.jour || X.flash) });
  const h = nomX(); X = null;
  fenetre(`<h2>${parfait ? '🌟 Traversée parfaite !' : gagne ? '🏆 Le Titan est tombé !' : '💀 Le navire rentre au port'}</h2><p>${gagne ? `L’équipage de ${h} a vaincu le Nid du Titan${parfait ? ' sans perdre un seul cœur' : ''}.` : `Plus de cœurs : l’équipage de ${h} rentre à la Guilde.`}</p>
  <p style="font-size:1.5em;color:var(--or);text-align:center">${score} points</p><div class="choixh"><button class="or" onclick="fermer();accueil()">⛵ Nouvelle expédition</button><button onclick="location.href='menu.html'">⌂ Menu</button></div>`);
}
function journalExp() { fenetre(`<h2>📜 Journal de bord</h2><div class="journal">${[...X.journal].reverse().map(t => `<div>${t}</div>`).join('')}</div><div class="choixh"><button onclick="fermer()">Fermer</button></div>`); }
function quitter() { fenetre('<h2>⏏ Quitter</h2><p>L’expédition est gardée sur ce téléphone. Ou on l’abandonne (comptée perdue).</p><div class="choixh"><button onclick="location.href=\'menu.html\'">⌂ Menu, je reprendrai</button><button onclick="X.fini=\'perdu\';X.coeurs=0;fermer();finExp()">Abandonner</button><button class="or" onclick="localStorage.removeItem(CLE);X=null;fermer();accueil()">🔄 Recommencer (sans la compter)</button></div>'); }
const lireRec = () => { try { return JSON.parse(localStorage.getItem(CLE + '-records') || '[]'); } catch (e) { return []; } };
function records() { const l = lireRec(); fenetre(`<h2>🏆 Mes expéditions (${l.length})</h2>${l.length ? `<table>${l.map(r => `<tr><td>${r.parfait ? '🌟' : r.gagne ? '🏆' : '💀'} ${new Date(r.quand).toLocaleDateString('fr-FR')} · ${r.nom ? haEsc(r.nom) : HEROS[r.heros].nom}${r.diff && r.diff !== 'normal' ? ' · ' + DIFF_EXP[r.diff].e + ' ' + DIFF_EXP[r.diff].n : ''} · ${r.escales} victoire${r.escales > 1 ? 's' : ''}</td><td>${r.score}</td></tr>`).join('')}</table>` : '<p>Aucune encore.</p>'}<div class="choixh"><button onclick="fermer()">Fermer</button></div>`); }

// =============================================================================================== v4 : l'accueil (mers, ascension, voyage du jour)
let merChoisie = localStorage.getItem('guilde-exp4-mer') || 'nuages', ascChoisi = 0, jourChoisi = false, palChoisi = 0; // 29/11 (lot 3b) : palChoisi = le palier du voyage
const _choixCap = choixCapitaine;
accueil = function () {
  const e = lire(); if (e && !e.fini) { X = e; reprendre(); return; }
  const m = lireMeta4(); if (!merOuverte(m, merChoisie)) merChoisie = 'nuages'; ascChoisi = Math.min(ascChoisi, ascMax4(m, merChoisie));
  const j = new Date().toISOString().slice(0, 10), mj = m.jour && m.jour.j === j ? m.jour : null;
  app().innerHTML = `<h1>⛵ Les Expéditions <small style="font-size:.5em;color:var(--or)">v4</small></h1>
  <p class="doux" style="text-align:center">Chaque voyage est différent : tu choisis ta route sur une carte, une règle du voyage est tirée au départ, et le boss final change. Gagne une mer pour ouvrir la suivante.</p>
  <h2>La mer</h2><div class="mers4">${ORDRE_MERS.map(k => { const M = MERS[k], ok = merOuverte(m, k);
    return `<button class="${merChoisie === k ? 'sel' : ''}" ${ok ? `onclick="merChoisie='${k}';localStorage.setItem('guilde-exp4-mer','${k}');ascChoisi=0;accueil()"` : 'disabled'}><b>${ok ? M.e : '🔒'} ${M.n}</b><small>${ok ? M.d : 'Gagne ' + MERS[M.ouvre].n + ' pour l’ouvrir.'}</small>${m.mers[k] ? `<small style="color:var(--ok)">🏆 ${m.mers[k]} voyage${m.mers[k] > 1 ? 's' : ''} gagné${m.mers[k] > 1 ? 's' : ''}</small>` : ''}</button>`; }).join('')}</div>
  <h2>⛰ Ascension</h2><div class="asc4">${Array.from({ length:11 }, (_, i) => `<button class="${ascChoisi === i ? 'sel' : ''}" ${i <= ascMax4(m, merChoisie) ? `onclick="ascChoisi=${i};accueil()"` : 'disabled'}>${i <= ascMax4(m, merChoisie) ? i : '🔒'}</button>`).join('')}</div>
  <p class="doux" style="text-align:center;margin:2px 0 8px">${ascChoisi ? `Cran ${ascChoisi} : ${ASC_V4.slice(1, ascChoisi + 1).join(' · ')}.` : 'De base. Gagne pour ouvrir le cran suivant.'}</p>
  <label class="jour4"><input type="checkbox" ${jourChoisi ? 'checked' : ''} onchange="jourChoisi=this.checked;accueil()"> 🗓️ <b>Le voyage du jour</b> : la même carte, la même règle et le même boss pour tout le monde aujourd’hui (Mer des nuages, sans ascension).${mj ? ` Ton meilleur score du jour : <b>${mj.best}</b> (${mj.essais} essai${mj.essais > 1 ? 's' : ''}).` : ''}</label>
  <h2>Ton capitaine</h2><div class="heros6">${ORDRE.map(id => id === 'zephine' && localStorage.getItem('guilde-tuto') !== 'fait'
    ? `<button disabled style="opacity:.5"><img src="${IMG(id)}" alt="" style="filter:grayscale(1)">🔒 ${HEROS[id].nom}</button>`
    : `<button onclick="choixCapitaine('${id}')"><img src="${IMG(id)}" alt="">${HEROS[id].nom}<br><small style="color:var(--or)">${CAPITAINES[id].n}</small><br><small class="prise ${PRISE_EXP[id]}">${PRISE_TXT[PRISE_EXP[id]]}</small></button>`).join('')}${capitainesAventure()}</div>
  <div class="choixh"><button onclick="location.href='expeditions-v4-proposition.html'">📖 Comment ça marche</button><button onclick="records()">🏆 Mes voyages</button></div>`; // 22/11 : « ⛵ Les Expéditions » et « ⌂ Menu » du bas retirés (retour en haut à gauche)
};
depart = function (id) { GM.retour(null); /* 22/11 : le voyage commence */ const i = haInfo(id); X = nouveauVoyage(haVoie(id), typeof flashChoisi !== 'undefined' && flashChoisi ? { mer:'nuages', asc:0, flash:true } : jourChoisi ? { mer:'nuages', asc:0, jour:true } : { mer:merChoisie, asc:ascChoisi, palierK:typeof palChoisi !== 'undefined' ? palChoisi : 0 }); if (X.palK && typeof Paliers !== 'undefined') X.gain = Paliers.debut('expeditions', X.palK); /* 29/11 (lot 3b) */ if (X.flash) { const fm = lireMeta4().flash || {}; X.flashLibre = !!fm[new Date().toISOString().slice(0, 10)]; } // le voyage du jour : le même pour tous (Mer des nuages, sans ascension) X.diff = diffChoisie;
  if (i) { X.av = i.id; const cap = X.plateau.av[1]; if (cap && cap.key === 'capitaine') { cap.n = i.nom; cap.av = i.id; } }
  // 27/11 soir (l'utilisateur : « les modes ne devaient-ils pas s'ajuster à mon personnage ? ») : le héros monté compte aussi en Expédition
  // 29/11 (lot 2 du plan des modes, famille 1) : le flash du jour est ÉQUITABLE : capitaine aux stats de base, monstres sans suivi
  try { if (!X.flash && !X.jour /* 29/11 lot 2b : le voyage du jour est équitable */ && typeof bonusHerosPvE === 'function' && typeof forceSuiveuse === 'function') { const hid = X.av || X.heros; appliqueHerosExp(X, bonusHerosPvE(hid), forceSuiveuse(hid)); } } catch (e) { console.warn(e); }
  sel = null; sauve(); introVoyage(); };
function introVoyage() { const R = REGLES_V4[X.regle], B = BOSS_V4[X.boss];
  fenetre(`<h2>⛵ ${MERS[X.mer].e} ${MERS[X.mer].n}</h2><p class="doux">${MERS[X.mer].d}</p>
  <div class="carte4 r"><b>${R.e} Règle du voyage : ${R.n}</b><br>${R.d}</div>
  <div class="carte4 b"><b>${B.e} Au bout de la route : ${B.n}</b><br>${B.d}</div>
  ${X.flash ? '<p class="doux">⚡ <b>Le flash du jour</b> : 3 combats à la suite, sans escale entre eux : ⚔ des monstres, 💀 une élite, puis 👑 le boss. 2 cœurs : un combat perdu coûte un cœur et se rejoue. Recrute bien avec tes 12 💰 !</p>' : `<p class="doux">🧭 4 points de choix : ❔ événements, 💎 trésors et 🏝 ports francs, sans combat. Entre eux, ⚔ une suite de 2 ou 3 combats obligatoires, finie par une 💀 élite (plus dure, +4 💰). 👑 Au bout, le boss : <b>une seule chance</b>.</p>`}
  <div class="choixh"><button class="or" onclick="fermer();reprendre()">🗺 Voir la carte</button></div>`); }
// reprendre : choisir la route si besoin, sinon le port (ou l'escale sans combat)
function reprendre() { synchroRoute(X); if (doitChoisir(X)) return carteVoyage(true); const esc = X.route[X.escale]; if (esc && !ESCALE_COMBAT(esc.type)) return escaleCalme(); port(); }
// la carte à embranchements : les étapes faites, l'étape en cours (choix), les suivantes (brouillard, sauf carte ancienne)
// 26/11 : les jetons peints de la carte (ui/voyage/jeton-<sorte>.webp) à la place des émojis, et le parchemin marin en fond
const JET4 = { monstres:'monstres', elite:'elite', fantome:'rival', evenement:'evenement', tresor:'tresor', port:'port', boss:'boss', choix:'choix', brume:'brume' };
const jet4 = (t, e) => JET4[t] ? `<img class="jet4" src="ui/voyage/jeton-${JET4[t]}.webp?v=1" alt="${e || ''}">` : (e || '');
function carteVoyage(choisir) {
  const ici = X.escale, peut = choisir && doitChoisir(X);
  const type = { monstres:'⚔ monstres', elite:'💀 élite', fantome:'👻 navire rival', evenement:'❔ événement', tresor:'💎 trésor', port:'🏝 port franc', forge:'⚒ améliorer le capitaine', boss:'👑 boss' }; // 30/11 : la forge affichait « undefined »
  if (!X.carte4b) { // voyage commencé avant le 19/11 : l'ancienne carte (6 étapes au choix)
    fenetre(`<h2>🗺 La carte du voyage</h2><div class="carte4l">${X.carte.map((opts, k) => {
      const fait = X.route[k], vue = k <= ici + 1 || X.carteVue || k === X.carte.length - 1;
      return `<div class="etape4 ${k < ici ? 'passe' : k === ici ? 'ici' : ''}"><span class="num">${k + 1}</span>${opts.map((o, i) => {
        const pris = fait && fait === o || (fait && fait.n === o.n && fait.type === o.type), clic = peut && k === ici;
        return `<button class="esc4 ${pris ? 'pris' : ''} ${fait && !pris ? 'non' : ''}" ${clic ? `onclick="fermer();choisitEscale(X, ${i});sauve();reprendre()"` : 'disabled'}><b>${vue ? jet4(o.type, o.e) : jet4('brume', '❔')}</b><small>${vue ? o.n : 'dans la brume'}</small><i>${vue ? type[o.type] : ''}</i>${vue ? `<em class="desc4">${descEsc4(o)}</em>` : ''}</button>`; }).join('')}</div>`; }).join('')}</div>
    ${peut ? '<p class="doux" style="text-align:center">👆 Touche ta prochaine escale.</p>' : '<div class="choixh"><button onclick="fermer()">Fermer</button></div>'}`); return; }
  // 19/11 : la nouvelle carte. Un POINT DE CHOIX = une rangée d'escales sans combat (au choix) ; une SUITE = une rangée de combats enchaînés
  // (obligatoires, toujours visibles) ; le boss au bout. La brume garde le mystère des points de choix après le prochain.
  const blocs = []; X.carte.forEach((opts, k) => { if (estChoix4(opts) || opts[0].type === 'boss') blocs.push({ k:[k], choix:estChoix4(opts) }); else { const d = blocs[blocs.length - 1]; if (d && !d.choix && !d.boss && d.suite) d.k.push(k); else blocs.push({ k:[k], suite:true }); } });
  const prochainChoix = X.carte.findIndex((o, k) => k >= ici && estChoix4(o));
  const html = blocs.map(B => {
    if (B.suite) { const fin = B.k[B.k.length - 1];
      return `<div class="etape4 suite4 ${fin < ici ? 'passe' : B.k.includes(ici) ? 'ici' : ''}"><span class="num">${jet4('monstres', '⚔')}</span><div class="enchaine">${B.k.map((k, n) => { const o = X.carte[k][0];
        return `${n ? '<span class="fleche">➜</span>' : ''}<div class="esc4 combat ${k < ici ? 'pris' : k === ici ? 'maintenant' : ''}"><b>${jet4(o.type, o.e)}</b><small>${o.n}</small><i>${k < ici ? '✔ fait' : type[o.type]}</i></div>`; }).join('')}</div></div>`; }
    const k = B.k[0], opts = X.carte[k], fait = X.route[k];
    if (!B.choix) return `<div class="etape4 boss4 ${k === ici ? 'ici' : ''}"><span class="num">${jet4('boss', '👑')}</span><div class="esc4 combat ${k === ici ? 'maintenant' : ''}"><b>${jet4('boss', opts[0].e)}</b><small>${opts[0].n}</small><i>👑 boss · une seule chance</i></div></div>`;
    const vue = k <= prochainChoix || X.carteVue || k < ici;
    return `<div class="etape4 ${k < ici ? 'passe' : k === ici ? 'ici' : ''}"><span class="num">${jet4('choix', '🧭')}</span>${opts.map((o, i) => {
      const pris = fait && (fait === o || (fait.n === o.n && fait.type === o.type)), clic = peut && k === ici;
      return `<button class="esc4 ${pris ? 'pris' : ''} ${fait && !pris ? 'non' : ''}" ${clic ? `onclick="fermer();choisitEscale(X, ${i});sauve();reprendre()"` : 'disabled'}><b>${vue ? jet4(o.type, o.e) : jet4('brume', '❔')}</b><small>${vue ? o.n : 'dans la brume'}</small><i>${vue ? type[o.type] : ''}</i>${vue ? `<em class="desc4">${descEsc4(o)}</em>` : ''}</button>`; }).join('')}</div>`; }).join('');
  fenetre(`<h2>🗺 La carte du voyage</h2><p class="doux" style="text-align:center;margin:0 0 6px">🧭 point de choix (sans combat) · ⚔ suite de combats obligatoire, finie par une 💀 élite · 👑 le boss</p><div class="carte4l">${html}</div>
  ${peut ? '<p class="doux" style="text-align:center">👆 Touche ta prochaine escale.</p>' : '<div class="choixh"><button onclick="fermer()">Fermer</button></div>'}`); }
// 30/11 (l'utilisateur : « une petite description avant de cliquer sur un évènement ») : ce qu'on trouvera à l'escale, sur la carte
function descEsc4(o) {
  if (o.type === 'evenement') { const ev = EVENEMENTS_V4[o.ev]; return ev ? ev.choix.map(c => c.t).join(' ou ') : ''; }
  return { tresor:'Le coffre doré, la caisse d’armes ou la carte ancienne', port:'Réparer la coque ou recruter à la taverne', forge:'Lame ou armure pour ton capitaine (contre de l’or)' }[o.type] || '';
}
function infoRegle() { fenetre(`<h2>${REGLES_V4[X.regle].e} ${REGLES_V4[X.regle].n}</h2><p>${REGLES_V4[X.regle].d}</p><h2>${BOSS_V4[X.boss].e} ${BOSS_V4[X.boss].n}</h2><p>${BOSS_V4[X.boss].d}</p>${X.asc ? `<p class="doux">⛰ Ascension ${X.asc} : ${ASC_V4.slice(1, X.asc + 1).join(' · ')}.</p>` : ''}<div class="choixh"><button onclick="fermer()">OK</button></div>`); }
// les escales sans combat : une page de récit à choix
function escaleCalme() { const s = escaleSansCombat(X);
  chronique([{ sur:`Expédition · escale ${X.escale + 1} sur ${X.carte.length}`, titre:s.titre.replace(/^\S+\s/, ''), illu:{ cle:X.route[X.escale].cle, fond:'mer', sym:s.titre.split(' ')[0] }, texte:[s.texte],
    choix:s.choix.map((c, i) => ({ t:c.t, d:c.d, ok:c.possible, f:() => { const r = resoutChoix(X, i); sauve(); return { texte:r ? r.texte + ` Et la paie de l’escale : +${r.gain} 💰 de plus.` : 'Le navire passe son chemin.' }; } })) }], () => { sauve(); reprendre(); }); }
chroniqueEscale = function (apres) { apres(); }; // les pages de récit de la v3 parlent des 6 escales fixes : la v4 a les siennes (escales sans combat)
const _voyage3 = voyage; voyage = async function () { if (X && X.fini) return; await _voyage3(); }; // _voyage3 finit par chroniqueEscale → port
port = (function (p3) { return function () { if (X && X.v === 4 && doitChoisir(X)) return carteVoyage(true); if (X && X.v === 4 && X.route[X.escale] && !ESCALE_COMBAT(X.route[X.escale].type)) return escaleCalme(); return p3(); }; })(port);
finExp = function () {
  if (!X.journalEnvoye && typeof guildeJournal === 'function') { X.journalEnvoye = true; guildeJournal('expedition', { heros:X.heros + ' (v4)', resultat:X.fini, journal:X.journal || [], resume:{ mer:X.mer, regle:X.regle, boss:X.boss, asc:X.asc, jour:X.jour, escales:X.victoires, coeurs:X.coeurs } }); }
  const gagne = X.fini === 'gagne', parfait = gagne && X.coeurs === X.coeursMax, score = scoreV4(X), apport = finVoyageMeta(X);
  const l = lireRec(); l.unshift({ quand:new Date().toISOString(), heros:X.heros, nom:avX() ? avX().nom : null, mer:X.mer, asc:X.asc, boss:X.boss, regle:X.regle, jour:X.jour, gagne, parfait, score, escales:X.victoires });
  localStorage.setItem(CLE + '-records', JSON.stringify(l.slice(0, 50))); localStorage.removeItem(CLE); const GI = X.gain && typeof Paliers !== 'undefined' ? Paliers.info(X.gain, gagne) : {}, GT = X.gain && typeof Paliers !== 'undefined' ? Paliers.texteFin(X.gain) : ''; // 29/11 (lot 3b) : × le palier, coffre du jour
  if (gagne) typeof guildeEvt === 'function' && guildeEvt('titan', 1, Object.assign({ heros:progX(), voie:X.heros, egal:!!(X.jour || X.flash) }, GI));
  const h = nomX(), B = BOSS_V4[X.boss], perduBoss = !!X.perduBoss, jourV = X.jour, graineV = X.graine; X = null; // 30/11 : X est vidé ici, l'écran de fin ne doit plus le lire (il plantait : « bloqué après le combat »)
  fenetre(`<h2>${parfait ? '🌟 Traversée parfaite !' : gagne ? `🏆 Victoire sur ${B.n} !` : '💀 Le navire rentre au port'}</h2><p>${gagne ? `L’équipage de ${h} a vaincu ${B.n}.` : perduBoss ? `${B.n} a eu raison de l’équipage de ${h} : une seule chance contre le boss, le voyage s’arrête là.` : `Plus de cœurs : l’équipage de ${h} rentre à la Guilde.`}</p>
  ${GT}${apport.map(t => `<p class="ok">${t}</p>`).join('')}<p style="font-size:1.5em;color:var(--or);text-align:center">${score} points</p>${jourV && typeof amisJourListe === 'function' ? amisJourListe('voyage', String(graineV || '').slice(5, 15)) : ''}<div class="choixh"><button class="or" onclick="fermer();accueil()">⛵ Nouveau voyage</button><button onclick="location.href='menu.html'">⌂ Menu</button></div>`);
};
records = function () { const l = lireRec(); fenetre(`<h2>🏆 Mes voyages (${l.length})</h2>${l.length ? `<table>${l.map(r => `<tr><td>${r.parfait ? '🌟' : r.gagne ? '🏆' : '💀'} ${new Date(r.quand).toLocaleDateString('fr-FR')} · ${r.nom ? haEsc(r.nom) : HEROS[r.heros].nom} · ${MERS[r.mer] ? MERS[r.mer].e : ''}${r.asc ? ' ⛰' + r.asc : ''}${r.jour ? ' 🗓️' : ''} · ${BOSS_V4[r.boss] ? BOSS_V4[r.boss].e : ''}</td><td>${r.score}</td></tr>`).join('')}</table>` : '<p>Aucun encore.</p>'}<div class="choixh"><button onclick="fermer()">Fermer</button></div>`); };
// les monstres des nouvelles mers prennent un portrait déjà peint quand il y en a un proche (les autres gardent la pastille simple, en attendant les images)
// 25/11 (l'utilisateur : « manque une image ») : des portraits déjà peints pour les ennemis qui n'en avaient pas ; les autres ont leur prompt (section expeditions-ennemis-25-11)
Object.assign(PORTRAIT_M, { 'Chaman de braise':'m21-chaman-cendres', 'Épouvantail de braise':'m-brasero', 'Invocateur de cendre':'m-cultiste', 'Totem de la meute':'m21-totem-rage', 'Nécromant des glaces':'m21-necromancienne-neiges', 'Nécromancien noyé':'m-necro', 'Prêtresse du dragon':'m-cultiste', 'Sirène du Kraken':'el-sirene', 'Héraut du Roi':'m-heraut' });
Object.assign(PORTRAIT_M, { 'Pillard':'d-gobelin', 'Frondeur':'m-gobelin', 'Chien de pillard':'m-loup', 'Corbeau ardent':'m-phenix', 'Chef de guerre':'el-chefguerre', 'Tambour gobelin':'m-gobelin',
  'Matriarche de braise':'el-matriarche', 'Lanceur de glaçons':'m-givrelin', 'Loup blanc':'m-loupblanc', 'Chaman du givre':'m-chaman', 'Ent de givre':'m-golemglace', 'Feu follet bleu':'m-esprit',
  'Archer des neiges':'m-givrelin', 'Troll des glaces':'m-golemglace', 'Golem de cristal':'m-golemglace', 'Sorcière du blizzard':'m-reinefrimas', 'Éclat vivant':'m-givrelin', 'Yéti ancien':'el-yeti',
  'Petit yéti':'m-yeti', 'Garde de glace':'m-golemglace', 'La Reine des neiges':'el-reine', 'La Vouivre':'m-vouivre', 'Stalagmite vivante':'m-golemglace', 'Givrelin':'m-givrelin',
  'Harpie':'m-harpie', 'Harpie tireuse':'m-harpie', 'Élémentaire d’orage':'m-esprit', 'Nuée électrique':'m-esprit', 'Matelot noyé':'m-osclaque', 'Capitaine noyé':'m-liche', 'Mouette spectrale':'m-esprit',
  'Canonnier fantôme':'m-osclaque', 'Tentacule':'u-tentacule', 'Le Kraken':'m-kraken', 'Le Roi sans visage':'m-roi', 'Reflet':'m-miroir', 'Ignaros':'m-ignaros', 'Dragonnet':'u-dragonnet', 'Sorcier des vents':'m-chaman', 'Barbe-Grise':'el-barbegrise', 'La Sirène noire':'el-sirene' });
// 26/11 : les portraits peints des ennemis qui n'en avaient pas (m22-*)
Object.assign(PORTRAIT_M, { 'Porte-étendard gobelin':'m22-etendard-gobelin', 'Porte-étendard de cendre':'m22-etendard-cendre', 'Étendard de glace':'m22-etendard-glace', 'Porte-drapeau pirate':'m22-drapeau-pirate', 'Pingouin-guerrier':'m22-pingouin', 'Totem de givre':'m22-totem-givre', 'Totem des abysses':'m22-totem-abysses', 'Totem de lave':'m22-totem-lave', 'Naufrageur':'m22-naufrageur', 'Pistolier':'m22-pistolier', 'Quartier-maître':'m22-quartier-maitre', 'Pirate':'m22-pirate', 'Canonnier pirate':'m22-canonnier-pirate', 'Matelot charmé':'m22-matelot-charme' });
if (document.getElementById('app') && !globalThis.CFG_EXP) accueil(); // 22/11 : expedition-config.js (le configurateur) ouvre l'accueil lui-même

// 21/11 (l'utilisateur : « le voyage du jour, un portail directement ; et le retour en haut à gauche, par habitude ») :
// · arrivé par le portail « Le voyage du jour » (?jour=1) : pas de choix de mer ni d'Ascension, le voyage du jour est imposé ;
// · arrivé par « L'Expédition » : plus de case « voyage du jour » (il a son portail) ;
// · un bouton « ‹ Retour » en haut à gauche ramène aux portes des Expéditions.
const JOUR4 = new URLSearchParams(location.search).get('jour') === '1';
if (JOUR4) jourChoisi = true;
const _accueil4 = accueil;
accueil = function () {
  _accueil4();
  const a = app(); if (!a || !a.querySelector('.heros6')) return; // une partie en cours : rien à changer
  if (JOUR4) {
    jourChoisi = true;
    a.querySelectorAll('.mers4, .asc4').forEach(e => { const h = e.previousElementSibling; if (h && h.tagName === 'H2') h.remove(); const p = e.nextElementSibling; if (e.classList.contains('asc4') && p && p.tagName === 'P') p.remove(); e.remove(); });
    const l = a.querySelector('.jour4'); if (l) l.outerHTML = '<p class="jour4" style="text-align:center">🗓️ <b>Le voyage du jour</b> : la même carte, la même règle du voyage et le même boss pour tout le monde aujourd’hui, sur la Mer des nuages, sans Ascension. Un score à comparer !</p>';
    const h1 = a.querySelector('h1'); if (h1) h1.innerHTML = '🗓️ Le voyage du jour';
  } else { jourChoisi = false; const l = a.querySelector('label.jour4'); if (l) l.remove(); const h1 = a.querySelector('h1'); if (h1) h1.innerHTML = '⛵ L’Expédition'; }
  // 22/11 : le bouton commun de musique.js (GM.retour) ; il s'en va tout seul dès que l'écran d'accueil est remplacé (le voyage commence)
  GM.retour('menu.html#expeditions');
  if (!a.dataset.gmRetour) { a.dataset.gmRetour = '1'; new MutationObserver(() => { if (!a.querySelector('.heros6')) GM.retour(null); }).observe(a, { childList:true }); }
};
// l'accueil a déjà été affiché au chargement : on le refait avec les changements ci-dessus
setTimeout(() => { const a = app(); if (a && a.querySelector('.heros6')) accueil(); }, 0);
