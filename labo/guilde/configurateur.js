// 22/11 (idée de l'utilisateur, page configurateur-proposition.html validée « d'accord avec tous les points ») :
// LE CONFIGURATEUR DE PARTIE, commun à tous les jeux. Trois écrans à la suite : 1. le mode (grandes cartes illustrées, la carte
// touchée s'affiche en grand avec sa description, « ▶ Reprendre » seulement sur le mode qui a une partie en cours) → 2. le héros
// (retenu par jeu : c'est le jeu qui le garde) → 3. les options du mode → ▶ Jouer.
// Chaque jeu ne donne que sa description (CFG.ouvre(def)) :
//   def = { jeu, titre, retour:'menu.html', regles:'regles()', heros:()=>html des boutons, fiche:()=>html,
//           modes:[{ k, e, n, img, desc:()=>html, pas:()=>[texte…], partie:()=>null|{ texte, reprendre:'code', abandonner:'code' } }],
//           options:(mode)=>[{ k, titre, aide?, verrou?:texte, choix?:[{ v, n, d? }], def? }],
//           resume:(mode, opts)=>texte, lancer:(mode, opts)=>{},
//           herosId?:()=>clé du héros choisi (ou tableau : une équipe) → « ⚡ Puissance » sous le choix du héros,
//           paliers?:'recolte'|'aventure'|(mode)=>…, paliersMode?:(mode)=>clé → l'option commune « 🏔 Palier » (paliers.js ; 29/11 : mode atelier seulement),
//           equitable?:(mode)=>vrai → la ligne « ⚖ Mode équitable » (29/11, lot 2 : famille 1, stats de base pour tous, pas de Puissance) }
// Le dernier mode et les options choisies sont gardés sur le téléphone (clé guilde-config-<jeu>).
(function () {
  const css = document.createElement('style');
  css.textContent = `
  .cfg-boite { max-width:520px; width:100%; box-sizing:border-box; margin:0 auto; container-type:inline-size; padding:0 2cqw; flex:1 1 auto; min-height:0; overflow-y:auto; } /* la Fosse : #app en colonne, sans défilement de la page */
  .cfg { padding-bottom:30cqw; }
  .cfg .haut { display:flex; justify-content:space-between; align-items:center; padding:2cqw 0; font-size:3.4cqw; }
  .cfg .haut a, .cfg .haut button { color:var(--doux, #c9c1ea); background:none; border:0; font-size:3.4cqw; text-decoration:none; cursor:pointer; }
  .cfg h1 { text-align:center; color:var(--or, #ffd98a); margin:1cqw 0; font-size:6.4cqw; font-family:Georgia, serif; }
  .cfg .fil { display:flex; justify-content:center; gap:1.5cqw; margin:1cqw 0 1.5cqw; }
  .cfg .fil span { width:15cqw; height:1.4cqw; border-radius:1cqw; background:#ffffff22; }
  .cfg .fil span.on { background:var(--or, #ffd98a); } .cfg .fil span.fait { background:#5fb84a; }
  .cfg .etape { text-align:center; color:var(--doux, #c9c1ea); font-size:3.3cqw; margin-bottom:2.5cqw; }
  .cfg .modes { display:flex; gap:2cqw; }
  .cfg .mode { flex:1; border-radius:3.5cqw; overflow:hidden; border:2px solid #ffffff22; background:#00000055; position:relative; cursor:pointer; padding:0; color:inherit; text-align:center; }
  .cfg .mode img { width:100%; height:auto; aspect-ratio:3 / 4; object-fit:cover; display:block; filter:brightness(.7) saturate(.8); }
  .cfg .mode b { display:block; padding:1.4cqw 1cqw 2cqw; font-size:3cqw; }
  .cfg .mode.on { border-color:var(--or, #ffd98a); box-shadow:0 0 4cqw #ffd98a55; } .cfg .mode.on img { filter:none; }
  /* 22/11 (l'utilisateur : « le bouton Reprendre gêne en haut à droite ») : petite pastille posée en bas de l'image, juste au-dessus du nom */
  .cfg .mode .rep { position:absolute; top:19.5cqw; left:50%; transform:translateX(-50%); white-space:nowrap; background:#163a2aee; border:1px solid #5fdc8f; color:#7ff0a8; border-radius:3cqw; font-size:2.4cqw; padding:.3cqw 1.8cqw; font-weight:bold; z-index:2; }
  .cfg .cfg-grand { border-radius:4cqw; overflow:hidden; border:2px solid var(--or, #ffd98a); margin-top:3cqw; background:#1a1230; animation:cfgEntre .35s ease-out; }
  /* 22/11 (l'utilisateur : « les images sont coupées ») : l'image entière, sur un fond flou fait de la même image */
  .cfg .cfg-grand .fond { position:relative; overflow:hidden; display:flex; justify-content:center; background:#0d0a18; }
  .cfg .cfg-grand .fond i { position:absolute; inset:-10%; background-size:cover; background-position:center; filter:blur(14px) brightness(.55); }
  .cfg .cfg-grand .fond img { position:relative; height:70cqw; max-width:100%; width:auto; object-fit:contain; display:block; }
  .cfg .cfg-grand .t { padding:2.5cqw 3cqw 3cqw; } .cfg .cfg-grand .t b { color:var(--or, #ffd98a); font-size:4.4cqw; }
  .cfg .cfg-grand .t p { margin:1.2cqw 0 0; font-size:3.3cqw; color:#ddd3ff; line-height:1.35; }
  .cfg .pas { display:inline-block; background:#ffffff14; border-radius:2cqw; padding:.5cqw 2cqw; margin:1.4cqw 1.2cqw 0 0; font-size:2.9cqw; }
  @keyframes cfgEntre { from { opacity:.3; transform:scale(.96); } to { opacity:1; transform:none; } }
  .cfg .heros { display:grid; grid-template-columns:repeat(3, 1fr); gap:2cqw; }
  .cfg .heros button { background:#221d42; border:2px solid #4b4580; border-radius:3cqw; padding:2cqw 1cqw; font-size:3.2cqw; color:#efe6ff; cursor:pointer; }
  .cfg .heros button.on { border-color:var(--or, #ffd98a); background:#3a2f12; } .cfg .heros button:disabled { opacity:.35; }
  .cfg .heros img { width:16cqw; height:16cqw; border-radius:50%; object-fit:cover; display:block; margin:0 auto 1cqw; }
  .cfg-equi { text-align:center; margin:2.4cqw auto 0; padding:1.6cqw 3cqw; border-radius:3cqw; background:#1d3a4a; color:#bfe8ff; font-size:3.3cqw; line-height:1.35; max-width:92%; } .cfg-bas .cfg-equi { margin:0 auto 1.6cqw; font-size:3cqw; }
  .cfg .cfg-puiss { text-align:center; margin-top:2.4cqw; font-size:3.6cqw; color:#f3c96b; } .cfg .cfg-puiss b { font-size:4.4cqw; }
  .cfg .heros small { display:block; font-size:2.5cqw; color:var(--doux, #c9c1ea); }
  #cfg-recomp { position:fixed; inset:0; z-index:9999; background:#000a; display:flex; align-items:center; justify-content:center; padding:16px; } #cfg-recomp .b { position:relative; max-width:440px; width:100%; max-height:80dvh; overflow-y:auto; overscroll-behavior:contain; background:#1d1838; border:1px solid #f3c96b88; border-radius:16px; padding:16px 16px 18px; color:#ddd3ff; font:15px/1.5 Georgia, serif; } #cfg-recomp h3 { color:#f3c96b; margin:0 34px 10px 0; } #cfg-recomp p { margin:0; } #cfg-recomp .x { position:absolute; top:8px; right:8px; width:36px; height:36px; border-radius:50%; border:2px solid #f3c96b; background:#0006; color:#f3c96b; font-size:18px; }
  .cfg button.recomp { display:block; width:100%; color:#f3c96b; font-weight:bold; cursor:pointer; }
  .cfg .recomp { margin:1.5cqw 0; background:#2a1f45; border:1px solid #f3c96b55; border-radius:2.5cqw; padding:1.5cqw 2.5cqw; font-size:3cqw; color:#ddd3ff; text-align:left; } .cfg .recomp summary { color:#f3c96b; font-weight:bold; cursor:pointer; } .cfg .recomp p { margin:1.5cqw 0 0; line-height:1.4; }
  .cfg .fiche { display:block !important; text-align:left; background:#ffffff0d; border-radius:3cqw; padding:2.5cqw 3cqw; margin-top:3cqw; font-size:3.2cqw; color:#ddd3ff; line-height:1.4; }
  .cfg .opt { background:#ffffff0c; border:1px solid #ffffff1c; border-radius:3cqw; padding:2.4cqw 3cqw; margin-bottom:2.4cqw; }
  .cfg .opt h4 { margin:0 0 1.5cqw; font-size:3.7cqw; color:var(--or, #ffd98a); } .cfg .opt h4 i { font-style:normal; font-weight:normal; color:var(--doux, #c9c1ea); font-size:2.9cqw; }
  .cfg .opt .aide { font-size:3cqw; color:var(--doux, #c9c1ea); line-height:1.35; }
  .cfg .ch { display:flex; gap:1.6cqw; flex-wrap:wrap; }
  .cfg .ch button { background:#ffffff12; border:1.5px solid #ffffff2a; border-radius:2.5cqw; padding:1.6cqw 2.6cqw; font-size:3.1cqw; color:inherit; cursor:pointer; }
  .cfg .ch button.on { border-color:var(--or, #ffd98a); background:#3a2f12; color:#ffe9b0; font-weight:bold; }
  .cfg .ch-d { margin-top:1.6cqw; font-size:3cqw; color:#ddd3ff; line-height:1.35; }
  .cfg-bas { position:fixed; left:0; right:0; bottom:0; z-index:60 !important; padding:2.5cqw 3cqw calc(2.5cqw + env(safe-area-inset-bottom)); background:linear-gradient(transparent, #0d0a18 30%); z-index:20; }
  .cfg-bas > div { max-width:520px; margin:0 auto; container-type:inline-size; }
  .cfg-bas .recap { background:#ffffff10; border-radius:3cqw; padding:1.6cqw 3cqw; font-size:3cqw; margin-bottom:2cqw; color:#ddd3ff; }
  .cfg-bas button { display:block; width:100%; border-radius:4cqw; padding:3.2cqw; font-size:4.6cqw; font-weight:bold; border:0; cursor:pointer; margin-top:1.6cqw; }
  .cfg-bas .go { background:linear-gradient(#f7b23a, #e07a12); color:#2a1400; }
  .cfg-bas .go2 { background:#163a2a; border:2px solid #5fdc8f; color:#7ff0a8; }
  .cfg-bas .go3 { background:#ffffff18; color:#efe6ff; }
  .cfg-bas .go:disabled { background:#ffffff18; color:var(--doux, #c9c1ea); font-size:3.6cqw; }
  .cfg-bas .lig { display:flex; gap:2cqw; align-items:center; } .cfg-bas .lig .go2 { flex:1; text-align:left; font-size:3.6cqw; padding:2.4cqw 3cqw; } .cfg-bas .lig .x { width:auto; flex:none; background:none; color:var(--doux, #c9c1ea); font-size:4cqw; padding:2cqw; margin:0; }
  .cfg .ch button:disabled { opacity:.45; }
  .cfg-bas .ab { background:none; color:var(--doux, #c9c1ea); font-size:3cqw; font-weight:normal; text-decoration:underline; padding:1cqw; margin:0; }`;
  document.head.appendChild(css);

  const CFG = window.CFG = { def:null, etape:1, mode:null, opts:{} };
  const cle = () => 'guilde-config-' + CFG.def.jeu;
  const garde = () => { try { localStorage.setItem(cle(), JSON.stringify({ mode:CFG.mode, opts:CFG.opts })); } catch (e) {} };
  // 29/11 soir (l'utilisateur : « une case récompense dans les descriptions, pour voir ce qu'on peut avoir dans chaque mode ») :
  // relevé dans le code (~/perso/dice-arena/Recompenses-par-mode.md) ; clé « jeu:mode » ; affiché repliable sous la description du mode
  const RECOMP_MODES = {
    // ---------------------------------------------------------------- CRYPTE
    'crypte:jour': '⚖ Chances égales (stats de base pour tous) · ✨ 🪙 🔹 à chaque monstre tombé · Gardien vaincu : 60 ✨ · 50 🪙 · 25 🔹 · 5 💎 · ★ étoiles du jour · classement entre amis · pas d’équipement ni de relique (chances égales)',
    'crypte:flash': '⚖ Chances égales · 1er essai du jour : +10 ✨ et 🪙 5 par ★ (+5 ✨ par ★), à récupérer dans le carnet · ✨ 🪙 🔹 à chaque monstre tombé et 60 ✨ · 50 🪙 · 25 🔹 · 5 💎 au Gardien · pas d’équipement ni de relique · rejoué « pour le plaisir » : plus rien',
    'crypte:hasard': '✨🪙🔹 par monstre tombé (× palier) · Gardien vaincu : 60 ✨ · 50 🪙 · 25 🔹 · 5 💎 (× palier) · 🛡 1 chance sur 2 (+ palier) · 🎒 relique d’armurerie (sûre à 3 ★, 1 chance sur 4 sinon ; plafonnée par le palier, sinon 10 🔹) · 🎁 coffre du jour ×2 + 1 🏅 à la 1re victoire du jour · 3 défis à ★ · défaite : 10 ✨ (× palier)',
    'crypte:descente': '✨🪙🔹 à chaque combat gagné (× palier) · élite/boss d’étage : 💎 et 🛡 (1 chance sur 2 au boss) · fin gagnée : 150 ✨ + 🎒 relique d’armurerie (défaite : 20 ✨ par étage atteint) · 🏅 renommée de la Descente (nouveaux trésors) · 🎁 coffre du jour ×2 + 1 🏅 à la 1re victoire du jour · tout × palier',
    // ---------------------------------------------------------------- ODYSSÉE
    'odyssee:jour': '⚖ Chances égales (stats de base) · ✨ 🪙 🔹 à chaque salle, élite et boss, 💎 éclats du héros · en fin d’île : 🪙 et 🔹 au coffre des héros · score + classement entre amis · pas d’équipement, ni marques, ni panoplie, ni Gardien',
    'odyssee:saison': '✨🪙🔹 par salle vidée, élite (20 ✨ · 💎 2 · 🛡 1 chance sur 5), boss (60 ✨ · 💎 5 · 🛡 1 chance sur 2) · en fin d’Odyssée : 🪙 (60 + 15 par victoire) et 🔹 (40 + 8 par victoire), +25 % par cran d’Ascension (40 % si perdue) · boss de fin = 👑 Gardien du palier : 🏅 2 marques (15 la 1re fois, 4 ensuite) + 1 chance sur 5 de 🛡 de la panoplie du palier + ouvre le palier suivant la 1re fois · Pantheon, titres, cartes nouvelles, Ascension',
    'odyssee:sansfin': '✨🪙🔹 par salle, élite, boss · à chaque étage descendu : 40 ✨ · 25 🪙 · 12 🔹 · 3 💎 · 🛡 1 chance sur 4 · 🪙 et 🔹 en fin d’Odyssée (comme la Saison) · boss d’étage : 🏅 marques du palier · record d’étage',
    'odyssee:route': '✨🪙🔹 par salle, élite, boss (60 ✨ · 💎 5 · 🛡 1 chance sur 2 au Titan) · 🪙 et 🔹 en fin de route · Titan = 👑 Gardien du palier : 🏅 marques, panoplie, ouvre le palier suivant · titres et succès de la Route',
    // ---------------------------------------------------------------- EXPÉDITIONS
    'expeditions:voyage': '15 ✨ · 8 🪙 · 4 🔹 · 1 💎 à chaque escale gagnée (× palier) · Titan/boss vaincu : 60 ✨ · 50 🪙 · 25 🔹 · 5 💎 · 🛡 3 chances sur 5 (× palier, plafonné) · 🎁 coffre du jour ×2 + 1 🏅 à la 1re victoire du jour · nouvelles mers, Ascension, recrues à débloquer · ★ traversée parfaite = succès',
    'expeditions:jour': '⚖ Chances égales (capitaine et recrues de base) · 15 ✨ · 8 🪙 · 4 🔹 · 1 💎 par escale gagnée · boss vaincu : 60 ✨ · 50 🪙 · 25 🔹 · 5 💎 · score + classement entre amis · pas d’équipement',
    'expeditions:flash': '⚖ Chances égales · 1er essai du jour : +10 ✨ et 🪙 5 par ★ (+5 ✨ par ★), à récupérer dans le carnet · ✨ 🪙 🔹 💎 à chaque combat gagné et au boss · pas d’équipement · ★★★ = succès « Expédition parfaite »',
    'expeditions:duel': 'Duel d’équipages contre l’ordinateur : 15 ✨ · 8 🪙 · 4 🔹 · 1 💎 quand tu gagnes · pas de palier, pas de butin d’équipement',
    // ---------------------------------------------------------------- DÉFENSE
    'defense:vagues': '10 ✨ · 5 🪙 · 3 🔹 · 1 💎 par vague tenue (× palier) · Titan abattu : 60 ✨ · 50 🪙 · 25 🔹 · 5 💎 · 🛡 1 chance sur 2 (× palier, plafonné) · 🎁 coffre du jour ×2 + 1 🏅 à la 1re victoire du jour · ★ (3 étoiles dont le défi du jour) · score',
    'defense:jour': '⚖ Mode équitable (Normal imposé, stats de base) · 10 ✨ · 5 🪙 · 3 🔹 · 1 💎 par vague tenue · pas de Titan/coffre/palier ni de pièce d’équipement · ★ (3 étoiles) · score + classement entre amis',
    'defense:sansfin': '10 ✨ · 5 🪙 · 3 🔹 · 1 💎 par vague tenue (× palier) · pas de boss final, donc ni 🛡 ni coffre du jour · record de vagues · points de sauvegarde après chaque boss',
    // ---------------------------------------------------------------- DUEL
    'duel:ordi': 'Duel gagné : 30 ✨ · 15 🪙 · 8 🔹 · 2 💎 (perdu : 10 ✨) · à chances égales : pas de butin d’équipement ni de palier · quêtes, succès, trophées',
    'duel:semaine': 'Comme le duel contre l’ordinateur (30 ✨ · 15 🪙 · 8 🔹 · 2 💎) + 🔏 Sceau de la semaine à ta 1re victoire · règle de la semaine pour toi ET l’ordinateur · à chances égales : pas de butin d’équipement',
    'duel:eclair': '⚖ Mode équitable · 1er essai du jour : +10 ✨ et 🪙 5 par ★ (+5 ✨ par ★), à récupérer dans le carnet · en plus le gain d’un duel gagné (30 ✨ · 15 🪙 · 8 🔹 · 2 💎) · rejoué : rien de plus · à chances égales : pas de butin d’équipement',
    'duel:enigme': '20 ✨ à récupérer dans le carnet (1re réussite du jour) · série de jours (titres à 7, 30 et 100 jours) · titre Sphinx de la Guilde · à chances égales : pas de butin d’équipement',
    'duel:tuto': '+100 ✨ la 1re fois (entraînement de Moustache) · débloque Zéphine et le cadre « Diplômé de la Guilde » · pas d’autre récompense',
    // ---------------------------------------------------------------- REMPART
    'rempart:monde': '✨ 10 + 5 par ★ et 🪙 10 + 5 par ★ à chaque victoire (× palier), 1re victoire d’un niveau : +30 ✨ +10×niveau et 🪙 +20 +10×niveau · 💎 3 · 🏅 médailles (3 défis par niveau : +15 ✨ · +10 🪙 chacune), 100 % du niveau : +60 ✨ · +50 🪙 · ★ jusqu’à 3 par niveau · 🎁 coffre du jour ×2 + 1 🏅 · héros débloqués · pas de 🛡 ni de 🔹',
    'rempart:monde2': 'Comme le premier monde (✨ 🪙 💎 3 × palier, ★ ★ ★, 🏅 médailles +15 ✨ · +10 🪙, coffre du jour ×2 + 1 🏅) · niveaux 6 à 10 de la côte des pirates · +80 ✨ · +60 🪙 une fois quand tu as vu toutes les cartes d’amélioration · pas de 🛡 ni de 🔹',
    'rempart:heroique': 'Niveaux déjà gagnés rejoués plus durs : +20 ✨ · +15 🪙 par victoire, 👑 couronne la 1re fois (+100 ✨ · +80 🪙) · plus les ✨ 🪙 💎 3 de base (× palier) et 🎁 coffre du jour ×2 + 1 🏅 · pas de 🛡 ni de 🔹',
    'rempart:sansfin': 'Pas encore ouvert (« Bientôt ») : aucune récompense',
    // ---------------------------------------------------------------- FOSSE
    'fosse:fosse': 'Tous les 10 monstres abattus : 5 ✨ · 4 🪙 · 2 🔹 (× palier) · Titan vaincu : 60 ✨ · 50 🪙 · 25 🔹 · 5 💎 · 🛡 1 chance sur 2 · 🎒 relique d’armurerie (sûre à 3 ★ ; plafonnée par le palier) · 🎁 coffre du jour ×2 + 1 🏅 à la 1re victoire du jour · défaite après 1 min : 10 ✨ · ★ jusqu’à 3 · records',
    // ---------------------------------------------------------------- ÉPREUVES
    'epreuves:tour': '15 ✨ · 20 🪙 · 10 🔹 · 2 💎 par étage passé (× palier, un combat gagné par étage) · tous les 5 étages : 🎒 relique d’armurerie (plafonnée par le palier, sinon 10 🔹) + 💠 5 éclats de Guilde · 🎁 coffre du jour ×2 + 1 🏅 à la 1re victoire du jour · record d’étage · perdre ne coûte rien',
    'epreuves:chasse': '2 💎 par essai (× palier) · paliers de dégâts de la semaine : 40 dégâts = 💠 4 + 30 ✨, 80 = 💠 8 + 60 ✨, 130 = 💠 15 + 100 ✨ (× palier), à récupérer dans le carnet · 🪙 30 si le défi du combat est réussi · 2 essais par jour',
    'epreuves:mort': 'Comme la Chasse (2 💎 par essai) · boss tombé (999 dégâts) : 💠 10 + 200 ✨ une fois par semaine, à récupérer dans le carnet · record de dégâts · 2 essais par jour',
    // ---------------------------------------------------------------- CHRONIQUES
    'chroniques:partie': 'Par héros, à la victoire sur le boss (une fois par partie) : 60 ✨ · 50 🪙 · 25 🔹 · 5 💎 · 🛡 1 chance sur 2 · 🎒 relique d’armurerie (★★★ si le sablier n’est pas vide) · ⬆ XP de tes héros d’aventure (120) · 🪙 25 + 🔹 30 + 🛡 pour la Forge · 🏅 2 marques du palier I + 1 chance sur 5 de 🛡 de la panoplie des Lanternes · chapitre de saison : +150 ✨ · pas de palier encore',
    'chroniques:campagne': 'Chaque chapitre gagné rapporte comme « Une partie » (60 ✨ · 50 🪙 · 25 🔹 · 5 💎 par héros, 🛡, 🎒, 🏅 2 marques) · tes héros deviennent plus forts d’un chapitre à l’autre · objets du sac gardés',
    'chroniques:aventures': 'Fin d’aventure : +150 ✨ (selon l’aventure) · 5 💎 à chaque héros de l’équipe · 🎒 relique d’armurerie ★★★ · 🪙 60 + 1 🛡 pour la Forge · ⬆ XP des héros d’aventure · or et 🛡 trouvés pendant le donjon · aventure de saison : quête « chapitre de la saison » · pas de 🏅 ni de palier',
    'chroniques:ligne': 'Chacun sur son téléphone : boss vaincu = 60 ✨ · 50 🪙 · 25 🔹 · 5 💎 pour chacun de TES héros · 📬 dans la boîte aux lettres, une seule fois : 🪙 25 + 🔹 30 + jusqu’à 3 🛡 (🪙 5 + 🔹 10 si perdu) · 🏅 2 marques · chapitre de saison : +150 ✨'
  };
  // 30/11 (l'utilisateur : « je déplie les récompenses, on ne peut pas descendre, on ne voit pas tout ») : le texte s'ouvre dans une petite fenêtre qui défile
  const recompHTML = M => { const t = RECOMP_MODES[CFG.def.jeu + ':' + M.k]; return t ? `<button class="recomp" onclick="event.stopPropagation();CFG.recomp('${CFG.def.jeu}:${M.k}')">🎁 Ce que tu peux gagner ›</button>` : ''; };
  CFG.recomp = cle => { const t = RECOMP_MODES[cle]; if (!t) return; let v = document.getElementById('cfg-recomp'); if (v) v.remove();
    v = document.createElement('div'); v.id = 'cfg-recomp'; v.onclick = e => { if (e.target === v) v.remove(); };
    v.innerHTML = `<div class="b"><button class="x" onclick="document.getElementById('cfg-recomp').remove()">✕</button><h3>🎁 Ce que tu peux gagner</h3><p>${t.split(' · ').join('<br>• ')}</p></div>`;
    document.body.appendChild(v); };
  const leMode = () => CFG.def.modes.find(m => m.k === CFG.mode) || CFG.def.modes[0];
  // 25/11 : un mot trop long pour la carte (« l’ordinateur ») : le nom rétrécit au lieu d’être coupé
const taillNom = n => { const L = Math.max(...String(n).split(/[\s-]+/).map(w => w.length)); return L > 10 ? ` style="font-size:${Math.max(2.2, 3 * 10.5 / L).toFixed(2)}cqw"` : ''; };
const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;' }[c]));
  const bip = k => { try { if (typeof son === 'function') son(k); } catch (e) {} };

  // ouvre le configurateur (def), en gardant l'étape si on redessine le même jeu ; o.mode = mode présélectionné, o.etape = étape
  CFG.ouvre = function (def, o) {
    { const pa = document.getElementById('carnet-pastille'); if (pa) pa.remove(); } // 28/11 : la pastille « Journal de la partie » cachait « ▶ Jouer »
    o = o || {};
    if (!CFG.def || CFG.def.jeu !== def.jeu) {
      CFG.etape = 1; let m = null;
      try { m = JSON.parse(localStorage.getItem('guilde-config-' + def.jeu) || 'null'); } catch (e) {}
      CFG.mode = m && def.modes.some(x => x.k === m.mode) ? m.mode : def.modes[0].k; CFG.opts = (m && m.opts) || {};
    }
    CFG.def = def;
    if (o.mode && def.modes.some(x => x.k === o.mode)) { CFG.mode = o.mode; CFG.etape = 1; }
    if (o.etape) CFG.etape = o.etape;
    CFG.dessine();
  };
  CFG.mode_ = k => { if (CFG.mode !== k) bip('choisir'); CFG.mode = k; garde(); CFG.dessine(); };
  // un mode sans choix du héros (sansHeros : l'énigme, le tutoriel) saute l'étape 2
  CFG.va = n => { const M = leMode(); if (n === 2 && M.sansHeros) n = CFG.etape === 3 ? 1 : 3; CFG.etape = n; bip('choisir'); CFG.dessine(); try { window.scrollTo(0, 0); } catch (e) {} };
  CFG.choix = (k, v) => { const o = CFG.opts[CFG.mode] = CFG.opts[CFG.mode] || {}; o[k] = v; garde(); bip('choisir');
    if (k === 'palier' && typeof Paliers !== 'undefined') Paliers.choisir(Paliers.modeDe(CFG.def, CFG.mode), v); CFG.dessine(); };
  // 29/11 (lot 1 du plan des modes) : les options du jeu + l'option commune « 🏔 Palier » en tête (paliers.js, visible en mode atelier seulement)
  const optionsDe = m => { const D = CFG.def, L = D.options ? D.options(m) : []; let p = typeof Paliers !== 'undefined' && D.paliers ? Paliers.option(D, m) : null; if (p && D.paliersFiltre) p = D.paliersFiltre(m, p); /* 02/12 : un scénario sans boss garde le palier I (Chroniques) */ return p ? [p].concat(L) : L; };
  // les options du mode, avec leur valeur (gardée, ou celle par défaut)
  CFG.valeurs = function () {
    const L = optionsDe(CFG.mode), o = CFG.opts[CFG.mode] || {}, r = {};
    L.forEach(x => { if (!x.choix) return; const v = o[x.k]; const ok = x.choix.filter(c => !c.dis), t = ok.find(c => String(c.v) === String(v)); r[x.k] = t ? t.v : (x.def !== undefined && ok.some(c => c.v === x.def) ? x.def : (ok[0] || x.choix[0]).v); });
    return r;
  };
  CFG.jouer = function () { const v = CFG.valeurs(); bip('melange'); CFG.ferme(); CFG.def.lancer(CFG.mode, v); };
  // quand le jeu s'affiche : la barre du bas disparaît, et au retour on repart du choix du mode
  CFG.ferme = function () { const b = document.getElementById('cfg-bas'); if (b) b.remove(); CFG.etape = 1; document.documentElement.classList.remove('cfg-fige'); };

  CFG.dessine = function () {
    const D = CFG.def, M = leMode(), E = CFG.etape, jeu = document.getElementById(D.racine || 'jeu');
    const fil = `<div class="fil">${(M.sansHeros ? [1, 3] : [1, 2, 3]).map(i => `<span class="${i < E ? 'fait' : i === E ? 'on' : ''}"></span>`).join('')}</div>`;
    // 23/11 : un jeu ouvert depuis une autre page (ex. « Jouer avec Pip » de Mes decks) y ramène à toutes les étapes (D.retourFixe)
    const retour = D.retourFixe ? `<a href="${D.retourFixe.href}">‹ ${D.retourFixe.n}</a>` : E === 1 ? `<a href="${D.retour || 'menu.html'}">‹ Retour</a>` : `<button onclick="CFG.va(${E - 1})">‹ ${E === 2 || M.sansHeros ? 'Mode' : 'Héros'}</button>`;
    let corps = '', bas = '';
    // une partie en cours (partie) ou plusieurs (parties : les emplacements de l'Odyssée) ; un mode fermé (verrou) ne va pas plus loin
    const parties = M.parties ? M.parties() : M.partie && M.partie() ? [M.partie()] : [], partie = parties[0] || null, verrou = M.verrou ? M.verrou() : null;
    const enCours = m => (m.parties ? m.parties().length : m.partie && m.partie()) ? '<span class="rep">▶ En cours</span>' : '';
    if (E === 1) {
      corps = `<div class="etape">1 · Choisis ton mode</div>
        <div class="modes"${D.modes.length < 2 ? ' style="display:none"' : ''}>${D.modes.map(m => `<button class="mode ${m.k === M.k ? 'on' : ''}" onclick="CFG.mode_('${m.k}')">${enCours(m)}<img src="${m.img}" alt="" onerror="this.style.visibility='hidden'"><b${taillNom(m.n)}>${m.e} ${esc(m.n)}</b></button>`).join('')}</div>
        <div class="cfg-grand" id="cfg-grand"><div class="fond"><i style="background-image:url('${M.img}')"></i><img src="${M.img}" alt="" onerror="this.remove()"></div><div class="t"><b>${M.e} ${esc(M.n)}</b><p>${M.desc ? M.desc() : ''}</p>${recompHTML(M)}${(M.pas ? M.pas() : []).map(p => `<span class="pas">${p}</span>`).join('')}${parties.length === 1 ? `<span class="pas" style="background:#163a2a;color:#7ff0a8">Partie en cours : ${partie.texte}</span>` : ''}${verrou ? `<span class="pas" style="background:#3a1a1a;color:#ffb3a8">🔒 ${verrou}</span>` : ''}</div></div>`;
      bas = verrou && !parties.length ? `<button class="go" disabled>🔒 ${verrou}</button>`
        : parties.length > 1 ? parties.map(x => `<div class="lig"><button class="go2" onclick="CFG.ferme();${x.reprendre}">▶ ${x.texte}</button><button class="x" onclick="if(confirm('Effacer cette partie ? Elle sera perdue.')){${x.abandonner};CFG.dessine()}">✕</button></div>`).join('') + (verrou ? '' : `<button class="go3" onclick="CFG.va(2)">Nouvelle partie ›</button>`)
        : partie ? `<button class="go2" onclick="CFG.ferme();${partie.reprendre}">▶ Reprendre</button><button class="go3" onclick="CFG.va(2)">Nouvelle partie ›</button><button class="ab" onclick="if(confirm('Abandonner cette partie ? Elle sera effacée.')){${partie.abandonner};CFG.dessine()}">✕ abandonner la partie en cours</button>`
        : `<button class="go" onclick="CFG.va(2)">Suivant ›</button>`;
    } else if (E === 2) {
      corps = `<div class="etape">2 · Avec qui ?</div><div class="heros">${D.heros()}</div>${equiHTML() || puissHTML()}${D.fiche ? `<div class="fiche">${D.fiche()}</div>` : ''}`;
      // 23/11 (les Chroniques : de 1 à 4 héros) : un jeu peut dire qu'il manque un héros (herosOk : '' = bon, sinon le message)
      const manque = D.herosOk ? D.herosOk() : '';
      bas = manque ? `<button class="go" disabled>${manque}</button>` : `<button class="go" onclick="CFG.va(3)">Suivant ›</button>`;
    } else {
      const L = optionsDe(M.k), V = CFG.valeurs();
      corps = `<div class="etape">3 · Les options</div>${L.length ? L.map(x => {
        if (!x.choix) return `<div class="opt"><h4>${x.titre}${x.verrou ? ` <i>🔒 ${x.verrou}</i>` : ''}</h4>${x.aide ? `<div class="aide">${x.aide}</div>` : ''}</div>`;
        const c = x.choix.find(c => c.v === V[x.k]);
        return `<div class="opt"><h4>${x.titre}</h4>${x.aide ? `<div class="aide" style="margin-bottom:1.6cqw">${x.aide}</div>` : ''}<div class="ch">${x.choix.map(c => `<button class="${c.v === V[x.k] ? 'on' : ''}" ${c.dis ? 'disabled' : ''} onclick='CFG.choix(${JSON.stringify(x.k)}, ${JSON.stringify(c.v)})'>${c.dis ? '🔒 ' : ''}${c.n}</button>`).join('')}</div>${c && c.d ? `<div class="ch-d">${c.d}</div>` : ''}</div>`;
      }).join('') : '<div class="opt"><div class="aide">Pas d’option pour ce mode.</div></div>'}`;
      bas = `<div class="recap">${D.resume ? D.resume(M.k, V) : ''}</div>${M.sansHeros ? equiHTML() : ''}${partie && !D.plusieurs ? '<div class="recap" style="color:#ffb3a8">⚠ Ta partie en cours sera abandonnée.</div>' : ''}<button class="go" onclick="CFG.jouer()">▶ Jouer</button>`;
    }
    jeu.innerHTML = `<div class="cfg-boite"><div class="cfg"><div class="haut"${D.place ? ` style="padding-right:${D.place}"` : ''}>${retour}<span></span><button onclick="${D.regles || ''}">❓ Règles</button></div><h1>${D.titre}</h1>${fil}${corps}</div></div>`;
    let b = document.getElementById('cfg-bas');
    if (!b) { b = document.createElement('div'); b.id = 'cfg-bas'; b.className = 'cfg-bas'; document.body.appendChild(b); }
    b.innerHTML = `<div>${bas}</div>`;
    // 23/11 (l'utilisateur : « que le scroll soit bloqué ») : si tout tient sur l'écran au-dessus de la barre du bas, la page ne défile plus du tout
    fige(); jeu.querySelectorAll('img').forEach(i => i.complete || i.addEventListener('load', fige, { once:true }));
  };
  // 29/11 (lot 2 du plan des modes) : les modes ÉQUITABLES (famille 1 : Duel, flashs…) le disent clairement, et la Puissance n'y est pas montrée
  function equiHTML() { const D = CFG.def; let e = false; try { e = typeof D.equitable === 'function' ? !!D.equitable(CFG.mode) : !!D.equitable; } catch (x) {} return e ? '<div class="cfg-equi">⚖ <b>Mode équitable</b> : ton héros joue avec ses stats de base, comme tout le monde.</div>' : ''; }
  // 29/11 (lot 1) : la Puissance du héros choisi (ou de chaque héros de l'équipe), sous le choix du héros
  function puissHTML() {
    const D = CFG.def; if (!D.herosId || typeof puissanceHeros !== 'function') return '';
    if (D.paliers && typeof Paliers !== 'undefined' && !Paliers.familleDe(D, CFG.mode)) return ''; // un mode équitable (flash, jour, Duel d'équipages) : la Puissance n'y compte pas
    let h = null; try { h = D.herosId(); } catch (e) {} const L = (Array.isArray(h) ? h : [h]).filter(Boolean); if (!L.length) return '';
    const id = k => typeof k === 'string' && k.startsWith('av:') ? k.slice(3) : k, nom = k => { try { return typeof nomHeros === 'function' ? nomHeros(id(k)) : id(k); } catch (e) { return id(k); } };
    const pu = k => { try { return puissanceHeros(id(k)); } catch (e) { return 0; } };
    return `<div class="cfg-puiss">${L.length === 1 ? `${typeof icoPuiss === 'function' ? icoPuiss() : '⚡'} Puissance <b>${puissTxt(pu(L[0]))}</b>` : L.map(k => `${esc(nom(k))} ${typeof icoPuiss === 'function' ? icoPuiss() : '⚡'} <b>${puissTxt(pu(k))}</b>`).join(' · ')}</div>`;
  }
  function fige() {
    const cfg = document.querySelector('.cfg'), b = document.getElementById('cfg-bas'), H = document.documentElement;
    if (!cfg || !b) { H.classList.remove('cfg-fige'); return; }
    const mesure = () => { let m = 0; [...cfg.children].forEach(e => { m = Math.max(m, e.getBoundingClientRect().bottom + scrollY); }); return m; };
    // 27/11 (l'utilisateur : « je peux défiler, tu ne peux pas fixer sur un écran entier ? ») : la grande image du mode rétrécit juste ce qu'il faut
    // pour que tout tienne au-dessus de la barre du bas (jamais moins de 14 % de l'écran)
    const gi = document.querySelector('#cfg-grand .fond img'), place = innerHeight - b.getBoundingClientRect().height;
    if (gi) { gi.style.height = ''; const trop = mesure() - place + 6; if (trop > 0) gi.style.height = Math.max(innerHeight * .14, gi.getBoundingClientRect().height - trop) + 'px'; }
    let bas = mesure();
    const tient = bas <= innerHeight - b.getBoundingClientRect().height + 4;
    H.classList.toggle('cfg-fige', tient); if (tient) scrollTo(0, 0);
  }
  addEventListener('resize', () => requestAnimationFrame(fige));
  const st2 = document.createElement('style');
  st2.textContent = 'html.cfg-fige, html.cfg-fige body { overflow:hidden !important; overscroll-behavior:none; } html.cfg-fige .cfg-boite { overflow:hidden; }';
  document.head.appendChild(st2);
})();
