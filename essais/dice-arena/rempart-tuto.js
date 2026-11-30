// =============================================================================================== LE REMPART DES RUNES · MOUSTACHE EXPLIQUE EN JOUANT + LE GLISSER-DÉPOSER (29/11)
// Demande de l'utilisateur (29/11) : « tu rajoutes toutes ces mécaniques au tuto ? ». Les nouveautés des 28-29/11 sont montrées LA PREMIÈRE FOIS
// qu'elles apparaissent, par une bulle courte de Moustache (fenêtre du jeu : le temps s'arrête pendant qu'on lit), une seule fois par joueur
// (lire().vus['b-<clé>'], sauvegardé avec le compte), jamais pendant une grosse vague ni pendant le choix des cartes (on attend l'accalmie).
// Et (demande du 29/11) : appui long ou glisser sur une tour → elle suit le doigt ; lâchée sur une case libre = DÉPLACER (1 ◆),
// sur une autre tour = ÉCHANGER (1 ◆, confirmation). Pas de fusion dans le Rempart. Le jeu continue de tourner pendant le geste.
(function () {
  const st = document.createElement('style'); st.textContent = `
    .case { touch-action:none; -webkit-user-select:none; user-select:none; }
    .case.dropDep { border:2px solid #6ab8ff !important; background:#6ab8ff40 !important; box-shadow:0 0 10px #6ab8ff; }
    .case.dropEch { border:2px solid #c084fc !important; background:#c084fc40 !important; box-shadow:0 0 10px #c084fc; }
    .case.dropFus { border:2px solid #7dffb0 !important; background:#3ddc8440 !important; box-shadow:0 0 10px #3ddc84; }
    .case.dropSur { transform:scale(1.08); } .case.glisseSrc { opacity:.4; }
    .fantomeR { position:fixed; z-index:60; pointer-events:none; transform:translate(-50%, -60%) scale(1.15); opacity:.85; filter:drop-shadow(0 6px 8px #000c); }
    .fantomeR .tour { position:relative; width:100% !important; height:100% !important; margin:0 !important; display:flex; align-items:center; justify-content:center; } .fantomeR img { max-width:100%; max-height:100%; width:100%; height:100%; object-fit:contain; } .fantomeR .runeT { width:70%; height:70%; } .fantomeR button, .fantomeR .so, .fantomeR .spe, .fantomeR .hb, .fantomeR span { display:none !important; }
    .bulleR { position:fixed; z-index:61; pointer-events:none; transform:translate(-50%, -100%); background:#120e22ee; border:1px solid #8a7ec4; color:#fff; font:bold 12px Georgia, serif; padding:2px 7px; border-radius:8px; white-space:nowrap; }
    .mous.bul p { margin:.2em 0; }`;
  document.head.appendChild(st);
})();

// ---------------------------------------------------------------- les bulles de Moustache
const vuB = k => !!(lire().vus || {})['b-' + k];
const marqueB = k => { const d = lire(); d.vus = d.vus || {}; d.vus['b-' + k] = 1; ecrire(d); };
const grosseR = () => !!S && (S.grosses || []).some(k => S.t >= S.vT[k] - 8 && !(S.vStat[k] && S.vStat[k].fait));
function bulleR(titre, html, bouton, action) {
  son('miaou');
  fenetre(`<h2>🐱 ${titre}</h2><div class="mous bul"><img src="ui/moustache.webp" alt=""><div>${nbsp(html)}</div></div><div class="bts"><button class="go" onclick="fermer();${action || ''}">${bouton || 'Compris !'}</button></div>`);
}
const tours = () => S.cases.filter(t => t && !t.puits && !t.rune);
const BULLES_R = [
  { k:'menuR', ok:() => S.cases.filter(t => t && t.v).length >= 1 && S.t > 6, t:'Touche une tour 👆', h:'<p>Toucher une tour ouvre un <b>demi-cercle d’icônes</b> : seulement ce qu’elle peut faire maintenant (monter, paire, fusion, pouvoir, déplacer…). Touche une icône : une bulle dit ce qu’elle fait et ce qu’elle coûte, puis <b>✔ Valider</b>.</p><p>Pendant que le menu est ouvert, le jeu passe au <b>🐢 ralenti</b> : prends ton temps. La fiche complète, c’est <b>ⓘ</b>.</p><p>Une <b>flèche verte ⬆</b> sur une tour = elle peut monter tout de suite : touche-la.</p>' },
  { k:'roue', ok:() => (S.reactions || 0) > 0 || S.monstres.some(m => m.etat), t:'La roue des éléments 🎡', h:'<p>Tes tours posent un <b>état</b> sur les monstres (la petite pastille) : ❄ givre → Gelé, 🔥 canon → Fumant, ☠ poison → Empoisonné.</p><p>Le bon élément sur le bon état = une <b>réaction</b> : ♨ vapeur (gelé + canon), ⚡ électrocution (mouillé + foudre, elle saute de monstre en monstre), ☁ nuage (fumant + poison), 💎 cristaux (empoisonné + givre). Chacune prépare la suivante : la roue tourne !</p><p class="doux">Touche 🎡 en haut à gauche pour tout revoir. En ouvrant le menu d’une tour, tu vois ce que ses tirs feraient sur chaque monstre.</p>' },
  { k:'salve', ok:() => S.cases.some(t => P.pouvoirPret(t)), t:'La Salve ✨', h:'<p>Tes tours ont un <b>pouvoir</b> (✨ sur la tour). Pas besoin de les lancer un par un : le bouton <b>✨ Salve</b>, en haut, les lance <b>tous d’un coup</b>, chacun sur sa meilleure cible, dans l’ordre qui fait tourner la roue (givre, canon, foudre, poison…).</p><p>Un pouvoir à garder pour plus tard ? Menu de la tour → <b>🔒 En réserve</b> : la Salve le laisse prêt.</p>' },
  { k:'paire', ok:() => P.paires(S).length > 0, t:'La paire 🎲🎲', h:'<p>Deux dés pareils dans ta réserve <b>brillent en violet</b>, et les tours de leur face s’allument : touche la flèche <b>⬆+2</b> d’une tour : elle monte de <b>deux niveaux</b> pour le prix d’un.</p><p class="doux">Il n’y a plus de niveau maximum : plus tu montes une tour, plus elle frappe fort. 🌟 Tous les 5 niveaux à partir du 10e, elle s’éveille.</p>' },
  { k:'fusion', ok:() => S.cases.some((t, i) => t && t.v && P.fusionsDe(S, i).length), t:'La fusion 🔗', h:'<p>Deux tours de la <b>même sorte et du même niveau</b>, même loin l’une de l’autre : fais glisser l’une sur l’autre (ou menu → 🔗). Elles deviennent <b>une seule tour, un niveau plus haut</b>, et une case se libère. Gratuit.</p>' },
  { k:'ordres', ok:() => S.t > 30 && S.energie >= 3, t:'Les ordres 📯', h:'<p>Le bouton <b>📯</b>, en haut : les <b>ordres</b>. Le premier est l’ordre de ton héros (son sort), <b>gratuit</b> quand il est rechargé. Les autres coûtent 3 ◆ (puis 15 s de recharge) : vent glacé, braises, miasme, orage sur un chemin, averse sur tous, feu concentré, renforcer le rempart.</p><p class="doux">Un ordre sur un chemin : choisis-le, touche le chemin, puis valide.</p>' },
  { k:'bonus', ok:() => !!S.bonus, t:'Le bonus de la vague 🎁', h:'<p>Après chaque petite vague, <b>trois bonus</b> en haut du plateau : touches-en un avant que la barre se vide (le jeu ne s’arrête pas). Après une grosse vague, ce sont les cartes d’amélioration.</p>' },
  { k:'relique', ok:() => !!(S.choix && S.choix.relique), t:'Une relique 🏺', h:'<p>Tu as abattu un <b>chef</b> : une des trois cartes est une <b>relique</b> dorée. Les reliques renforcent la roue des éléments (vapeur plus forte, électrocution qui saute plus loin…).</p>' },
  { k:'pile', ok:() => S.amelio.length > 0, t:'Ta pile de cartes', h:'<p>Ta carte est rangée dans la <b>pile 🃏</b>, en bas à droite du plateau : touche-la pour revoir toutes tes améliorations de la partie.</p><p>Et à l’accueil du Rempart, <b>📖 Mes cartes du Rempart</b> garde toutes les cartes déjà découvertes. Toutes découvertes : une médaille 🏅.</p>' },
  { k:'evo', ok:() => S.amelio.some(k => P.AMELIO[k].evo) || S.cases.some(t => t && t.evo), t:'Les évolutions ⭐', h:() => { const k = S.amelio.find(k => P.AMELIO[k].evo), v = k ? P.AMELIO[k].evo : (S.cases.find(t => t && t.evo) || {}).v;
      return `<p>Certaines cartes font <b>évoluer</b> une sorte de tour. Avec la carte, ta ${v ? P.SORTES[v].n.toLowerCase() : 'tour'} prend sa <b>forme évoluée</b> ⭐ quand elle arrive au <b>niveau 4</b>${v ? ` : <b>${P.EVOS[v].n}</b>` : ''}.</p><p class="doux">Sa fiche te dit tout ; une tour évoluée porte une petite étoile ⭐.</p>`; } },
  { k:'pouvoirV', ok:() => false, t:'Le pouvoir ✦ de tes tours', h:'<p>Dès le <b>niveau 2</b>, une tour a un pouvoir : le <b>✦</b> brille sur <b>toutes</b> les tours prêtes de cette sorte.</p><p>La recharge (20 s) est <b>partagée</b> par toutes les tours de la même sorte : touche le ✦ de la tour du <b>chemin où tu veux frapper</b>.</p>' },
  { k:'glisser', ok:() => S.cases.filter(Boolean).length >= 2, t:'Glisse tes tours', h:'<p>Une tour mal placée ? <b>Appuie longtemps</b> dessus (ou fais-la glisser) : elle suit ton doigt.</p><p>Lâchée sur une <b>case libre</b> (bleue) : elle y va. Sur une <b>autre tour</b> (violette) : les deux <b>échangent</b> leur place. Chaque fois <b>1 ◆</b>. Un simple toucher ouvre toujours sa fiche.</p>' },
  { k:'heros', ok:() => S.heros === 'aldric' ? tours().length > 0 : S.cases.some(t => t && P.bonusHeros(S, t)), t:'Ton héros renforce des tours', h:() => '<p>' + (S.heros === 'aldric' ? 'Aldric renforce <b>toutes</b> tes tours : +40 % contre les élites et le boss.' : 'Ton héros <b>renforce</b> certaines de tes tours : la fiche complète d’une tour (ⓘ) dit de combien.') + '</p><p>Au début de chaque niveau, mon <b>conseil</b> 🐱 te dit quels héros y sont le mieux placés.</p>' },
  { k:'appat', ok:() => S.besace.some(o => o && o.k === 'appat'), t:'L’appât 🥩', h:() => `<p>${P.OBJETS.appat.d}</p><p class="doux">Touche l’objet dans la besace, puis le chemin où tu veux les attirer.</p>` },
  { k:'adapt', ok:() => S.niveau >= 3 && Object.values(S.vStat || {}).some(v => v && v.fait), t:'Le Rempart s’adapte ⚖', h:'<p>À partir du niveau 3, le jeu regarde chaque vague : si tu écrases tout de loin, les suivantes sont un peu <b>plus solides</b> ; si ton rempart souffre, elles <b>s’adoucissent</b>.</p><p class="doux">Pour gagner de justesse, jamais écrasé. Le carnet de la partie note chaque réglage (une ligne ⚖).</p>' },
  { k:'decor', ok:() => S.decor.length > 0 && S.decor.some(x => !(x.cd > 0)), t:'Le piège du décor', h:() => `<p>${S.decor.map(x => `${P.DECOR[x.k].e} <b>${P.DECOR[x.k].n}</b> : ${P.DECOR[x.k].d}`).join('<br>')}</p><p class="doux">Son bouton est à droite du plateau ; après usage, il se recharge (les secondes s’affichent dessus).</p>` },
  { k:'sable', ok:() => !!S.L.sable, t:'Le sable mouillé', h:'<p>Sur le sable, tous les monstres (sauf le boss) avancent <b>un peu moins vite</b> : tes tours ont plus de temps pour tirer.</p>' },
  { k:'pontons', ok:() => (S.L.pontons || []).length > 0, t:'Les pontons 🌊', h:'<p>Les cases marquées 🌊 sont des <b>pontons sur l’eau</b> : impossible d’y bâtir ou d’y poser une tour.</p>' },
  { k:'maree', ok:() => !!S.L.maree, t:'La marée', h:'<p>Quand la mer monte, les cases du bas clignotent d’abord : les tours <b>noyées</b> 🌊 arrêtent de tirer un moment. Garde des tours plus haut sur ces chemins.</p>' },
  { k:'brume', ok:() => (S.L.brume || []).length > 0, t:'La brume', h:'<p>Dans la <b>brume</b> en haut de certains chemins, les monstres sont cachés : tes tours ne les voient qu’en sortant. Défends ces chemins plus bas.</p>' },
];
function prochaineBulle() {
  if (!S || S.fini || S.choix || pause || fen.innerHTML || document.getElementById('guide') || document.getElementById('visee') || document.hidden || S.t < 4 || grosseR() || glisseR) return;
  if (sel && sel.t !== 'achat') return;
  const b = BULLES_R.find(x => !vuB(x.k) && (() => { try { return x.ok(); } catch (e) { return false; } })()); if (!b) return;
  marqueB(b.k); bulleR(b.t, typeof b.h === 'function' ? b.h() : b.h);
}
setInterval(prochaineBulle, 700);
// le choix des cartes : la première fois, Moustache l'explique avant de montrer les trois cartes
{ const _mc = montreChoix; montreChoix = function () {
    if (S && S.choix && !vuB('choix')) { marqueB('choix');
      return bulleR('Choisis une amélioration 🃏', `<p>Après chaque grosse vague, le jeu s’arrête : <b>trois cartes</b>, tu en gardes <b>une</b> jusqu’à la fin de la partie.</p>
        <p>🔄 Tu peux les <b>relancer une fois</b> par partie ; ⏭ <b>Passer</b> donne +8 ◆.</p>
        <p>Leur couleur dit leur <b>rareté</b> (commune, rare, épique… légendaire, très rare). Les <b>duos</b> ✦ sortent quand tu as déjà une carte de leurs deux familles. Attention aux cartes à <b>double tranchant</b> : un gros plus, un petit moins.</p>
        <p class="doux">Une carte marquée 🛡 contre le monstre qui arrive.</p>`, 'Voir les cartes', 'montreChoix()'); }
    return _mc.apply(this, arguments); }; }
// l'astuce du pouvoir dans la barre du bas dit maintenant que le ✦ est sur toutes les tours prêtes
astucePouvoir = function (i) { const t = S.cases[i]; if (!t || !P.pouvoirPret(t) || localStorage.getItem('guilde-rempart-pouvoir')) return;
  localStorage.setItem('guilde-rempart-pouvoir', '1'); setTimeout(() => dis(`✨ Ta ${P.nomTour(t).toLowerCase()} a un pouvoir : ${P.POUVOIRS[t.v].n} ! Le bouton ✨ Salve, en haut, lance tous tes pouvoirs prêts d’un coup.`), 50); };

// ---------------------------------------------------------------- le glisser-déposer des tours
let glisseR = null;
const caseSousR = (x, y) => { const L = document.querySelectorAll('#plateau .case'); for (const e of L) { const r = e.getBoundingClientRect(); if (x >= r.left && x <= r.right && y >= r.top && y <= r.bottom) return +e.id.slice(4); } return -1; };
function cibleR(a, b) {
  if (!S || b < 0 || b === a) return null; const tb = S.cases[b], ta = S.cases[a];
  if (!tb) return (S.L.pontons || []).includes(b) ? null : { k:'dep' };
  if (ta && tb && ta.v && ta.v === tb.v && ta.niv === tb.niv) return { k:'fus' }; // 30/11 (lot B) : deux tours pareilles fusionnent (gratuit)
  return { k:'ech' };
}
function marqueR(a) { document.querySelectorAll('#plateau .case').forEach(e => { const b = +e.id.slice(4), k = cibleR(a, b), ok = !!k && S.energie >= 1;
  e.classList.toggle('glisseSrc', b === a); e.classList.toggle('dropDep', ok && k.k === 'dep'); e.classList.toggle('dropEch', ok && k.k === 'ech'); e.classList.toggle('dropFus', !!k && k.k === 'fus'); }); }
function finGlisseR() { if (!glisseR) return; clearTimeout(glisseR.tm); if (glisseR.f) glisseR.f.remove(); if (glisseR.b) glisseR.b.remove();
  document.querySelectorAll('#plateau .case').forEach(e => e.classList.remove('glisseSrc', 'dropDep', 'dropEch', 'dropSur', 'dropFus')); glisseR = null; }
function debutGlisseR() {
  if (!glisseR || !S || !S.cases[glisseR.a]) return finGlisseR(); const el = document.getElementById('case' + glisseR.a); if (!el) return finGlisseR();
  glisseR.actif = true; sel = null; marqueGeste();
  const r = el.getBoundingClientRect(), f = document.createElement('div'); f.className = 'fantomeR'; f.style.cssText = `left:${glisseR.x}px;top:${glisseR.y}px;width:${r.width}px;height:${r.height}px`;
  f.innerHTML = htmlCase(S.cases[glisseR.a], glisseR.a); document.body.appendChild(f); glisseR.f = f;
  const b = document.createElement('div'); b.className = 'bulleR'; b.textContent = 'Glisse sur une case'; document.body.appendChild(b); glisseR.b = b;
  bougeR(glisseR.x, glisseR.y); marqueR(glisseR.a); son('choisir'); if (navigator.vibrate) try { navigator.vibrate(15); } catch (e) {}
}
function bougeR(x, y) {
  const g = glisseR; g.x = x; g.y = y; g.f.style.left = x + 'px'; g.f.style.top = y + 'px'; g.b.style.left = x + 'px'; g.b.style.top = (y - g.f.offsetHeight * .7) + 'px';
  const b = caseSousR(x, y), k = cibleR(g.a, b); document.querySelectorAll('#plateau .case.dropSur').forEach(e => e.classList.remove('dropSur'));
  if (k) { const e = document.getElementById('case' + b); if (e) e.classList.add('dropSur'); }
  g.b.textContent = !k ? 'Glisse sur une case' : k.k === 'fus' ? '🔗 Fusionner (gratuit)' : (k.k === 'dep' ? '↔ Déplacer' : '⇄ Échanger') + ' (1 ◆)';
}
document.addEventListener('pointerdown', e => {
  if (!S || S.fini || pause || fen.innerHTML || (sel && sel.t !== 'achat')) return;
  const c = e.target.closest && e.target.closest('#plateau .case'); if (!c || e.target.closest('button')) return;
  const a = +c.id.slice(4); if (!S.cases[a]) return; finGlisseR();
  glisseR = { a, x0:e.clientX, y0:e.clientY, x:e.clientX, y:e.clientY, id:e.pointerId, actif:false, tm:setTimeout(debutGlisseR, 300) };
}, true);
document.addEventListener('pointermove', e => {
  if (!glisseR || e.pointerId !== glisseR.id) return;
  if (!glisseR.actif) { glisseR.x = e.clientX; glisseR.y = e.clientY; if (Math.hypot(e.clientX - glisseR.x0, e.clientY - glisseR.y0) > 12) { clearTimeout(glisseR.tm); debutGlisseR(); } else return; }
  if (!glisseR) return; e.preventDefault(); bougeR(e.clientX, e.clientY);
}, { passive:false });
document.addEventListener('pointerup', e => {
  if (!glisseR || e.pointerId !== glisseR.id) return; const g = glisseR;
  if (!g.actif) { finGlisseR(); return; } // un simple toucher : la fiche s'ouvre comme avant
  const a = g.a, b = caseSousR(e.clientX, e.clientY), k = cibleR(a, b); finGlisseR(); marqueGeste();
  if (!S || S.fini || b === a || fen.innerHTML) return; // une fenêtre s'est ouverte pendant le geste (nouveau monstre…) : on n'agit pas
  if (!k) { dis('Lâche la tour sur une case libre (déplacer) ou sur une autre tour (échanger).'); return; }
  if (k.k === 'fus') { confirmeFusionR(a, b); return; }
  if (k.k === 'dep') { const er = P.deplacer(S, a, b); if (er) dis(er, true); else { son('tour-batir'); dis('↔ Tour déplacée (1 ◆).'); joueFx(); } rafraichit(); return; }
  confirmeEchangeR(a, b);
});
document.addEventListener('pointercancel', () => finGlisseR());
function confirmeFusionR(a, b) { const ta = S.cases[a], tb = S.cases[b]; if (!ta || !tb) return;
  bulleValide(`<h3>🔗 Fusionner ?</h3><p>${P.nomTour(ta)} + ${P.nomTour(tb)} → une seule tour <b>niveau ${tb.niv + 1}</b>, là où tu la lâches. Force ${P.aff(P.degat(S, tb, b))} → <b>${P.aff(P.degat(S, Object.assign({}, tb, { niv:tb.niv + 1 }), b))}</b>.</p><p class="cout4">Gratuit. L’autre case se libère.</p>`, '🔗 Fusionner', () => { const e = P.fusionner(S, a, b); if (e) dis(e, true); else { son('tour-fusion'); banniere('🔗 Fusion !', true); } }); }
function confirmeEchangeR(a, b) {
  const ta = S.cases[a], tb = S.cases[b]; if (!ta || !tb) return;
  if (S.energie < 1) { dis(`Échanger coûte 1 ◆ : tu en as ${Math.floor(S.energie)}.`, true); return; }
  fenetre(`<h2>⇄ Échanger ?</h2><p>${P.nomTour(ta)} ⇄ ${P.nomTour(tb)}</p><p>Les deux tours changent de place. Coût : <b>1 ◆</b> (tu en as ${Math.floor(S.energie)}).</p><p class="doux">Le temps est arrêté pendant que tu choisis.</p>
    <div class="bts"><button onclick="fermer()">Annuler</button><button class="go" onclick="fermer();const e=P.echanger(S,${a},${b});if(e)dis(e,true);else{son('tour-batir');dis('⇄ Les deux tours ont changé de place (1 ◆).');joueFx();}rafraichit()">⇄ Échanger (1 ◆)</button></div>`);
}
