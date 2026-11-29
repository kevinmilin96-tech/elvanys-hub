// =============================================================================================== LES POUVOIRS DES HÉROS (16/11 nuit)
// Décidé avec l'utilisateur (16/11, Arbre-competences-proposition.md) : pas de grand arbre à côté. Chaque héros a 4 EMPLACEMENTS
// (Garde, Pouvoir, Passif, Ultime) ; chacun propose 2 ou 3 VERSIONS (A = celle d'aujourd'hui). On choisit hors partie, gratuitement.
// Un seul système : le NIVEAU du héros donne 1 point par niveau, qui fait monter le RANG (1 à 10) d'un emplacement.
// Deux préréglages par héros : « 👥 Groupe » (Chroniques à 2 héros ou plus) et « 🗡 Solo » (le reste).
// Stockage : guilde-etoiles → heros[id].pw = { groupe:{ garde:'B', … }, solo:{ … }, rangs:{ garde:3, … } }.
// Besoin de heros-etoiles.js (lireEtoiles, ecrireEtoiles, etatHerosE, niveauH) ; marche aussi dans node (catalogue seul).
(function (racine) {
'use strict';
// les 4 emplacements et le niveau qui ouvre le CHOIX (avant : version A imposée)
const PW_EMP = [
  { k:'garde', n:'Garde', e:'🛡', niv:5, d:'un dé pour protéger' },
  { k:'pouvoir', n:'Pouvoir', e:'✨', niv:10, d:'une combinaison de dés' },
  { k:'passif', n:'Passif', e:'♾', niv:20, d:'toujours actif' },
  { k:'ultime', n:'Ultime', e:'🌟', niv:100, d:'une combinaison rare, quand la jauge ⚡ est pleine' },
];
const PW_RANG_MAX = 10;
// les rôles classiques (demande de l'utilisateur, 16/11 nuit : « pour ne pas perdre les joueurs »)
const PW_ROLES = { tank:['🛡', 'Tank'], soin:['🌿', 'Soin'], degats:['⚔', 'Dégâts'], controle:['🌀', 'Contrôle'], soutien:['🎵', 'Soutien'] };
// la classe connue de chaque héros, en plus de son nom
const PW_CLASSES = {
  maelle:{ n:'Guerrière', d:'forgeronne', e:'⚒' }, aldric:{ n:'Paladin', d:'protecteur', e:'🏮' }, pip:{ n:'Druidesse', d:'soigneuse', e:'🌿' },
  oria:{ n:'Rôdeuse', d:'éclaireuse, archère', e:'🏹' }, gorm:{ n:'Barde', d:'chant de guerre', e:'📯' }, zephine:{ n:'Mage', d:'tempête et alchimie', e:'🌩' },
};
// les combinaisons (le moteur des Chroniques a les mêmes clés)
const PW_COMBOS = {
  paire:'une paire', paire45:'une paire de 4 ou de 5', paire56:'une paire de 5 ou de 6', brelan:'trois dés identiques', suite3:'une suite de 3',
  suite4:'une suite de 4', pairs3:'trois dés pairs', impairs3:'trois dés impairs', pi3:'trois dés pairs ou trois impairs', diff3:'trois dés différents',
  bas3:'trois dés de 3 ou moins', haut3:'trois dés de 5 ou plus', haut34:'trois dés de 4 ou plus', somme12:'trois dés qui font 12 ou plus',
};
// P(version, nom, rôle, animation, couleur, émoji, combinaison, Duel, Chroniques, sujet de l'image)
const P = (v, n, r, a, c, e, co, duel, chron, img) => ({ v, n, r, a, c, e, co:co || null, duel, chron, img });
const POUVOIRS_H = {
  // ------------------------------------------------------------------ PIP, la Druidesse (Forêt) : soin · contrôle (ronces) · dégâts (la louve)
  pip:{
    garde:[
      P('A', 'Écorce bénie', 'controle', 'ronces', '#5fd36a', '🌳', null, 'Un 1 ou un 2 → Épines 3 ; sinon Bouclier = la valeur.', 'Protéger : bouclier = la valeur du dé ; sur un 1 ou un 2, le protégé gagne aussi des Épines (le prochain monstre qui le frappe perd un sceau).', 'a shield of living tree bark covered in small thorns'),
      P('B', 'Mousse douce', 'soin', 'soin', '#9be38f', '🍃', null, '1 dé → Bouclier = la moitié de la valeur (arrondie au-dessus), et ton héros se soigne d’autant.', 'Protéger : bouclier = la moitié du dé, et le protégé reprend 2 PV.', 'a soft cushion of glowing green moss with tiny healing sparkles'),
      P('C', 'Ronce-garde', 'controle', 'ronces', '#3fa34d', '🌵', null, '1 dé → Un 1, 2 ou 3 : Bouclier = la valeur × 2. Un 4, 5 ou 6 : Bouclier = la valeur, et la créature adverse la plus forte est Entravée.', 'Protéger : bouclier = la valeur ; sur un 1 à 3, le monstre le plus proche du protégé est entravé 1 tour (il ne fait rien).', 'a ring of thorny brambles rising from the ground like a wall'),
    ],
    pouvoir:[
      P('A', 'Appel de la Louve', 'degats', 'louve', '#c58bff', '🐺', 'paire45', '4 dés de 4 ou 5 → 7 dégâts, Bouclier 3, +1 marqueur de Meute.', 'Une paire de 4 ou de 5 → la louve mord : un sceau d’un monstre collé à Pip se brise, et Pip gagne bouclier 3.', 'a spectral violet wolf head howling with glowing eyes'),
      P('B', 'Cercle de vie', 'soin', 'soin', '#7dffb0', '🌸', 'suite3', '3 dés qui se suivent → Ton héros se soigne de 6 et chacune de tes créatures de 3.', 'Une suite de 3 → Pip et chaque allié à 2 cases reprennent 3 PV (rang 5 : 4 PV ; rang 10 : jusqu’à 3 cases).', 'a glowing circle of blooming flowers with rising green light'),
      P('C', 'Ronces vives', 'controle', 'ronces', '#2f8f3f', '🌿', 'pairs3', '3 dés de 3 ou moins → Les 2 créatures adverses les plus fortes sont Entravées ; ton héros gagne Épines 2 et 3 dégâts partent au héros adverse.', 'Trois dés pairs → tous les monstres à 4 cases de Pip sont entravés 1 tour (rang 10 : 2 tours).', 'thick living vines bursting out of the ground and wrapping around'),
    ],
    passif:[
      P('A', 'L’Appel de l’Alpha', 'degats', 'louve', '#b07cff', '🐾', null, 'Chaque 6 lancé pose un marqueur de Meute ; à 3, la Louve arrive et attaque seule à chaque tour.', 'Chaque 6 lancé par Pip pose un marqueur ; à 3 (rang 10 : 2), la louve rejoint Pip pour 3 tours : à chaque fin de tour, elle brise un sceau d’un monstre collé à Pip. Puis elle repart (les marqueurs recommencent à zéro).', 'three glowing wolf paw prints on mossy stone'),
      P('B', 'Ronces vivantes', 'controle', 'ronces', '#4caf50', '🥀', null, 'Chaque 6 que tu lances pique le héros adverse : 2 dégâts. Ton héros a toujours Épines 2, et tes créatures Épines 1.', 'Un monstre qui frappe Pip perd un sceau et reste pris dans les ronces : il ne fait rien au tour suivant (sauf le boss).', 'a thorny rose vine coiled like a protective bracelet'),
      P('C', 'Sève partagée', 'soin', 'soin', '#b5f58a', '💧', null, 'Chaque fois que ton héros se soigne, il gagne aussi un Bouclier de 3 ; au début de ton tour, il se soigne de 1.', 'Chaque soin de Pip donne aussi bouclier 3 à l’allié soigné.', 'a glowing drop of golden-green tree sap'),
    ],
    ultime:[
      P('A', 'L’Éveil du Grand Arbre', 'soin', 'soin', '#7dffb0', '🌳', 'bas3', '3 dés de 3 ou moins → ton héros se soigne de 15, tes unités retrouvent toute leur vie.', 'Trois dés de 3 ou moins → tout le groupe revient à ses PV max ; les héros à terre se relèvent.', 'an immense ancient tree awakening with glowing green light in its branches'),
      P('B', 'La Grande Chasse', 'degats', 'louve', '#a46bff', '🌕', 'haut34', '3 dés de 5 ou plus → La Louve arrive tout de suite en Alpha (6 / 10) et attaque deux fois.', 'Trois dés de 4 ou plus → pendant 3 tours (rang 10 : 4), une louve géante accompagne Pip : à chaque fin de tour, elle brise un sceau de chaque monstre collé à Pip.', 'a giant spectral wolf leaping under a full moon'),
    ],
  },
  // ------------------------------------------------------------------ MAËLLE, la Guerrière (Forge) : dégâts · tank · soutien (la forge)
  maelle:{
    garde:[
      P('A', 'Enclume', 'tank', 'halo', '#ff9a3a', '🛡', null, 'Bouclier = valeur, +2 sur 5-6.', 'Protéger : bouclier = la valeur du dé, +2 sur un 5 ou un 6.', 'a heavy iron anvil glowing hot at the edges'),
      P('B', 'Fer rouge', 'degats', 'feu', '#ff5a2a', '🔥', null, '1 dé → Bouclier = la valeur −1, et ta prochaine attaque fait +2 dégâts.', 'Protéger : bouclier = la valeur −1, et +1 sur son prochain sceau « ≥ » ou « Σ ».', 'a glowing red-hot iron bar with sparks'),
      P('C', 'Armure partagée', 'soutien', 'halo', '#ffc06a', '⚙', null, '1 dé → Bouclier = la valeur pour ton héros, et la même chose pour une de tes créatures (la plus abîmée).', 'Protéger un allié : lui ET Maëlle reçoivent chacun la moitié du dé (arrondi au-dessus) en bouclier.', 'two interlocking metal pauldrons joined by a chain'),
    ],
    pouvoir:[
      P('A', 'Coup d’enclume', 'degats', 'feu', '#ff8a2a', '🔨', 'paire', '3 identiques → dégâts = la somme.', 'Une paire → un sceau d’un monstre collé à Maëlle se brise ; une paire de 6 en brise deux.', 'a forge hammer striking with a burst of orange sparks'),
      P('B', 'Marteau-pilon', 'degats', 'feu', '#ff4a1a', '⚒', 'paire56', '3 dés de 5 ou plus → 12 dégâts à une cible, qui passent à travers les boucliers.', 'Une paire de 5 ou de 6 → tous les sceaux « ≥ » d’un monstre collé se brisent (s’il n’en a pas : deux sceaux).', 'a giant steam-powered drop hammer slamming down'),
      P('C', 'Forge de campagne', 'soutien', 'feu', '#ffb84a', '⚙', 'suite3', '3 dés qui se suivent → Tes créatures gagnent +2 attaque pour toute la partie, et ton héros un Bouclier de 3.', 'Une suite de 3 → Maëlle et chaque allié collé à elle ont +1 sur les sceaux « ≥ » et « Σ » pendant 3 tours.', 'a small portable forge with glowing coals and tools'),
    ],
    passif:[
      P('A', 'Métal chaud', 'soutien', 'feu', '#ff9a3a', '♨', null, 'Un 6 sur une carte = 1 Braise, 3 Braises = Équipement gratuit.', 'Chaque 6 posé sur un sceau donne une braise ; à 3 braises, tout le groupe gagne bouclier 3.', 'three glowing embers floating above an ingot'),
      P('B', 'Rancune', 'tank', 'halo', '#ff6a3a', '💢', null, 'Chaque fois qu’on lui fait perdre des PV, sa prochaine attaque gagne +1 dégât (3 au plus).', 'Chaque fois qu’elle est frappée : +1 sur son prochain sceau « ≥ » ou « Σ » (3 au plus).', 'a dented steel breastplate glowing with angry red light'),
      P('C', 'Coup de forge', 'degats', 'feu', '#ffd27a', '💥', null, 'Une Frappe, une Technique, un Pouvoir ou un Ultime qui utilise au moins un 6 fait +2 dégâts.', 'Le trait de Maëlle, renforcé : un 6 brise deux sceaux, et au rang 10 un 5 aussi.', 'a hammer head wrapped in golden fire'),
    ],
    ultime:[
      P('A', 'Le Grand Martelage', 'degats', 'feu', '#ff7a1a', '🌋', 'haut34', '3 dés de 4+ → 16 dégâts, unités +2 attaque.', 'Trois dés de 4 ou plus → trois sceaux d’un monstre collé se brisent (le boss d’abord s’il est collé).', 'a colossal glowing hammer coming down in a shower of molten sparks'),
      P('B', 'Rempart vivant', 'tank', 'halo', '#ffc06a', '🏰', 'haut34', '3 dés identiques → Pendant 2 tours de l’adversaire, ton héros et tes créatures ne prennent que la moitié des dégâts.', 'Trois dés de 4 ou plus → pendant 2 tours, tout le groupe ne prend que la moitié des coups.', 'a wall of interlocking shields forged from glowing metal'),
    ],
  },
  // ------------------------------------------------------------------ ALDRIC, le Paladin (Lanterne) : tank · lumière (dégâts sacrés) · soutien (commander)
  aldric:{
    garde:[
      P('A', 'Parade de fer', 'tank', 'halo', '#ffd27a', '🛡', null, 'Paire → bouclier × 2, sinon le plus haut.', 'Protéger : bouclier = la valeur ; si un autre de ses dés a la même valeur, il est utilisé aussi et le bouclier double. (Son trait couvre aussi ses voisins.)', 'a polished steel kite shield deflecting a strike with a flash'),
      P('B', 'Contre-attaque', 'degats', 'lumiere', '#fff1a8', '☀', null, '1 dé → Bouclier = la valeur ; le prochain qui te frappe reçoit 2 dégâts en retour.', 'Protéger : bouclier habituel, et les protégés gagnent des Épines (le prochain monstre qui les frappe perd un sceau).', 'a shield with a sunburst emblem radiating a counterstrike of light'),
      P('C', 'Bannière', 'soutien', 'lumiere', '#ffe08a', '🚩', null, '1 dé → Bouclier = la valeur −1 pour ton héros ET pour chacune de tes créatures.', 'Protéger : Aldric et chaque allié à 2 cases reçoivent bouclier = la moitié du dé + 1.', 'a tall golden banner with a lantern emblem waving'),
    ],
    pouvoir:[
      P('A', 'Mur de lumière', 'tank', 'lumiere', '#fff6c0', '🧱', 'paire56', 'Deux paires → dégâts, unités Barrière.', 'Une paire de 5 ou de 6 → un mur de lumière : aucun monstre ne frappe à la fin de ce tour.', 'a shimmering wall of golden holy light'),
      P('B', 'Rayon de l’aube', 'degats', 'lumiere', '#ffe36a', '🌅', 'impairs3', '3 dés impairs → 6 dégâts à une cible, et Handicap au héros adverse (un dé de moins à son prochain tour).', 'Trois dés impairs → un rayon brise un sceau d’un monstre à 3 cases.', 'a piercing beam of dawn light from a lantern'),
      P('C', 'En avant !', 'soutien', 'onde', '#ffd27a', '📣', 'suite3', '3 dés qui se suivent → 7 dégâts au héros adverse ; toutes tes créatures gagnent +1 attaque ce tour et peuvent attaquer tout de suite.', 'Une suite de 3 → chaque allié debout reçoit un dé 👣 de 2 pas et +1 sur son prochain sceau « ≥ » ou « Σ ».', 'a raised knight sword pointing forward with golden light trails'),
    ],
    passif:[
      P('A', 'Pureté', 'soutien', 'lumiere', '#fffbe0', '🕊', null, 'Deux 6 → jeton anti-altération.', 'Le Carillon de l’Horloger ne touche jamais Aldric ni les alliés à côté de lui (ils gardent leur plus gros dé).', 'a white dove made of soft light'),
      P('B', 'Lanterne vive', 'degats', 'lumiere', '#ffd96a', '🏮', null, 'Tes coups contre les créatures adverses font +2 dégâts, et ta Garde donne 1 de Bouclier de plus.', 'Ses dés comptent +1 sur les sceaux « ≥ » et « Σ » des élites et des boss.', 'a bright brass lantern blazing with holy light'),
      P('C', 'Serment', 'tank', 'halo', '#ffe9a8', '🤝', null, 'Une fois par combat, ta première créature qui devrait tomber reste debout à 1 vie.', 'Une fois par partie, Aldric ou un allié à côté de lui qui devait tomber reste à 1 PV.', 'a knight hand on a sword hilt swearing an oath with a golden glow'),
    ],
    ultime:[
      P('A', 'La Lame de l’Aube', 'degats', 'lumiere', '#fff1a8', '⚔', 'haut34', '3 identiques → 16 dégâts et Handicap.', 'Trois dés de 4 ou plus → deux sceaux d’un monstre collé se brisent et il est entravé 1 tour.', 'a radiant longsword blazing like the rising sun'),
      P('B', 'Bastion', 'tank', 'halo', '#ffe08a', '🏯', 'haut34', '3 dés de 4 ou plus → Jusqu’à ton prochain tour, ni ton héros ni tes créatures ne perdent de vie.', 'Trois dés de 4 ou plus → personne du groupe ne prend de dégât jusqu’au prochain tour.', 'a fortress tower of golden light rising around the party'),
    ],
  },
  // ------------------------------------------------------------------ ORIA, la Rôdeuse (Carte) : contrôle (prévoir) · dégâts à distance · soutien (trésors)
  oria:{
    garde:[
      P('A', 'Repli', 'controle', 'vent', '#5ff5e6', '🌀', null, 'Impair → Esquive, pair → bouclier.', 'Protéger : sur un dé impair, le prochain coup reçu par le protégé est divisé par 2 ; sur un dé pair, bouclier = la valeur.', 'a swirling cloak of wind blurring a figure'),
      P('B', 'Pas de côté', 'degats', 'fleches', '#6fe0ff', '👣', null, '1 dé → Bouclier = la valeur, et 1 dégât à la créature adverse la plus forte (ou au héros adverse s’il n’en a pas).', 'Protéger Oria : bouclier = la valeur −1, et elle gagne un dé 👣 de 1 pas.', 'a light leather boot leaping sideways with motion lines'),
      P('C', 'Sac de voyage', 'soutien', 'etoile', '#ffd27a', '🎒', null, '1 dé → Bouclier = la valeur ; sur un 5 ou un 6, pioche aussi une carte.', 'Protéger : bouclier = la valeur ; sur un 6, Oria trouve 5 pièces d’or (bourse du groupe).', 'a traveler backpack overflowing with maps and a few gold coins'),
    ],
    pouvoir:[
      P('A', 'Tracé parfait', 'controle', 'etoile', '#7fe9ff', '🧭', 'paire', 'Suite de 4 → choisir une face, 2 cartes, 12 dégâts.', 'Une paire → chaque allié debout : son plus petit dé devient un 5.', 'a glowing compass rose drawing a perfect golden path'),
      P('B', 'Flèche longue', 'degats', 'fleches', '#5ff5e6', '🏹', 'paire', '2 dés de 5 ou plus → 7 dégâts à une cible.', 'Une paire → une flèche brise un sceau d’un monstre à 4 cases.', 'a single long arrow flying with a cyan light trail'),
      P('C', 'Coup d’œil', 'soutien', 'etoile', '#a8f5ff', '👁', 'pairs3', '3 dés pairs → 7 dégâts à une cible, pioche 2 cartes et gagne 1 PC.', 'Trois dés pairs → Oria voit ce que cachent les meubles à 4 cases (écrit dans le journal) et tous les pièges à 4 cases.', 'a sharp keen eye reflected in a spyglass lens'),
    ],
    passif:[
      P('A', 'Œil du cartographe', 'controle', 'vent', '#5ff5e6', '🗺', null, 'Voit les 2 prochaines faces.', 'Son trait (+2 cases, voit les pièges à 2 cases), renforcé : au rang 5, +1 case de plus à chaque déplacement.', 'an unrolled explorer map with a glowing route'),
      P('B', 'Archère', 'degats', 'fleches', '#4fd6ff', '🎯', null, 'Ta Frappe, ta Technique, ton Pouvoir et ton Ultime font +1 dégât.', 'Elle frappe un monstre jusqu’à 2 cases de distance.', 'a curved hunting bow with a nocked arrow'),
      P('C', 'Bonne pioche', 'soutien', 'etoile', '#ffd27a', '🪙', null, 'Tu commences chaque combat avec 1 PC de plus et une carte de plus.', 'Chaque meuble qu’elle fouille donne +2 or au groupe, et sa fouille ne fait jamais de bruit.', 'a small open treasure pouch with gold coins'),
    ],
    ultime:[
      P('A', 'La Carte du monde', 'controle', 'etoile', '#7fe9ff', '🌍', 'suite3', 'Suite de 3 → 15 dégâts et Silence.', 'Une suite de 3 → tous les pièges de la carte se dévoilent et le sablier gagne 3 grains.', 'a huge glowing fantasy map unfolding in the air, showing IMAGINARY invented islands and continents (NOT the real Earth, NO real countries or continents), with tiny mountains, forests, a winding river and a glowing dotted route ; NO letters, NO words on the map'),
      P('B', 'Pluie de flèches', 'degats', 'fleches', '#5ff5e6', '☔', 'haut34', '3 dés de 5 ou plus → 6 dégâts au héros adverse et à chacune de ses créatures.', 'Trois dés de 4 ou plus → une pluie de flèches brise un sceau de chaque monstre à 4 cases.', 'a rain of glowing arrows falling from the sky'),
    ],
  },
  // ------------------------------------------------------------------ GORM, le Barde (Cor) : soutien (chant) · tank (dés en plus) · contrôle (tonnerre)
  gorm:{
    garde:[
      P('A', 'Peau épaisse', 'tank', 'halo', '#4f8bff', '🐻', null, 'Bouclier = somme des impairs, 6 → Épines 2.', 'Protéger : bouclier = la valeur, +1 sur un dé impair ; sur un 6, le protégé gagne aussi des Épines.', 'a thick bear-fur cloak with a bronze clasp'),
      P('B', 'Chant protecteur', 'soutien', 'onde', '#6fa8ff', '🎶', null, '1 dé → Bouclier = la valeur −1 pour ton héros, et la valeur −2 pour chacune de tes créatures.', 'Protéger : Gorm et chaque allié à 2 cases reçoivent bouclier = la moitié du dé.', 'glowing blue musical waves forming a protective dome'),
      P('C', 'Grondement', 'controle', 'onde', '#3f6bff', '🌩', null, '1 dé → Bouclier = la valeur, et la créature adverse la plus forte perd 1 attaque pour toute la partie.', 'Protéger Gorm : bouclier = la valeur, et le monstre collé le plus proche est repoussé d’une case.', 'a deep rumbling sound wave cracking the ground'),
    ],
    pouvoir:[
      P('A', 'Chant de guerre', 'soutien', 'onde', '#4f8bff', '📯', 'pi3', '4 pairs ou impairs → dégâts, unités +2.', 'Trois dés pairs ou trois impairs → tout le groupe a +1 sur les sceaux « ≥ » et « Σ » jusqu’à la fin du tour.', 'a great war horn blowing powerful blue sound waves'),
      P('B', 'Second souffle', 'tank', 'onde', '#8ab4ff', '🎲', 'paire', '2 dés identiques, une fois par tour → 6 dégâts au héros adverse, puis tous tes autres dés libres sont relancés.', 'Une paire → Gorm relance ses autres dés, avec 1 dé de plus (une fois par tour).', 'a bard taking a deep breath with swirling blue air around'),
      P('C', 'Coup de tonnerre', 'controle', 'eclair', '#7fa0ff', '⚡', 'suite3', '3 dés qui se suivent → 4 dégâts au héros adverse et à chacune de ses créatures.', 'Une suite de 3 → un sceau de 2 monstres collés à Gorm se brise (les deux plus proches de tomber).', 'a thunderclap shockwave bursting from a drum'),
    ],
    passif:[
      P('A', 'Grand souffle', 'tank', 'onde', '#4f8bff', '🌬', null, 'Moins de PV → Pouvoir +2.', 'Son trait (4 dés), renforcé : sous la moitié de ses PV, il lance un 5e dé.', 'a mighty gust of wind coming out of a horn'),
      P('B', 'Écho du cor', 'soutien', 'onde', '#9ec0ff', '🔊', null, 'Après ton Pouvoir, tes créatures gagnent +2 attaque pour ce tour.', 'Ses alliés à 2 cases ont +1 case à chaque déplacement.', 'an echoing horn with concentric blue rings'),
      P('C', 'Voix de la montagne', 'controle', 'onde', '#5f7fff', '⛰', null, 'Tes coups qui touchent tout le camp adverse (Grand Souffle, Coup de tonnerre) font +1 dégât à chaque cible.', 'Le Carillon ne le touche pas, et ses dés comptent +1 sur les sceaux « Σ ».', 'a snowy mountain peak with a voice echoing as blue waves'),
    ],
    ultime:[
      P('A', 'Le Grand Souffle', 'controle', 'eclair', '#4f8bff', '🌪', 'pi3', '3 pairs ou impairs → 14 dégâts et 4 à chaque unité.', 'Trois dés pairs ou trois impairs → un sceau de chaque monstre à 3 cases se brise (deux au boss).', 'a colossal blast of wind and thunder from a giant horn'),
      P('B', 'Le grand cor', 'soutien', 'onde', '#8ab4ff', '🎺', 'suite3', '4 dés qui se suivent → Tous tes dés reviennent et sont relancés, avec 2 relances : tu rejoues ton tour (Garde comprise).', 'Une suite de 3 → tout le groupe relance ses dés (ceux qui lui restent).', 'a giant ornate horn glowing with golden and blue light'),
    ],
  },
  // ------------------------------------------------------------------ ZÉPHINE, la Mage (Tempête) : soutien (alchimie) · dégâts (foudre) · contrôle (vent)
  zephine:{
    garde:[
      P('A', 'Fumée', 'soutien', 'alchimie', '#c58bff', '💨', null, 'Bouclier = valeur, +3 si le dé a été modifié.', 'Protéger : bouclier = la valeur, +2 si ce dé a été changé (retourné, Tracé parfait, Grand œuvre).', 'a puff of violet alchemical smoke from a flask'),
      P('B', 'Éclair-réflexe', 'degats', 'eclair', '#ff4a6a', '⚡', null, '1 dé → Bouclier = la valeur −1 ; le prochain qui te frappe reçoit 2 dégâts.', 'Protéger Zéphine : bouclier = la valeur −1, et elle gagne des Épines (le prochain monstre qui la frappe perd un sceau).', 'a crackling red lightning aura around raised hands'),
      P('C', 'Bourrasque', 'controle', 'vent', '#ff8a9a', '🌬', null, '1 dé → Bouclier = la valeur ; sur un 6, la créature adverse la plus forte est renvoyée (dans la main de son joueur).', 'Protéger : bouclier = la valeur, et le monstre collé le plus proche du protégé est repoussé de 2 cases.', 'a violent gust of wind pushing everything back'),
    ],
    pouvoir:[
      P('A', 'Grand œuvre', 'soutien', 'alchimie', '#d08bff', '⚗', 'diff3', '5 différents → 6 dégâts et tous tes dés au choix au prochain tour.', 'Trois dés différents → l’allié à 2 cases qui a le plus petit dé (ou Zéphine) : ce dé devient un 6.', 'a bubbling alchemical flask turning into gold'),
      P('B', 'Chaîne d’éclairs', 'degats', 'eclair', '#ff4040', '🌩', 'suite3', '3 dés qui se suivent → 5 dégâts au héros adverse et à 2 de ses créatures (les plus fortes).', 'Une suite de 3 → un éclair saute et brise un sceau sur 3 monstres à 3 cases.', 'a chain of red lightning jumping between three points'),
      P('C', 'Tornade', 'controle', 'vent', '#ff7a8a', '🌪', 'impairs3', '3 dés impairs → Toutes les créatures adverses sont Entravées et le héros adverse perd 4 PV.', 'Trois dés impairs → jusqu’à 3 monstres à 3 cases sont repoussés de 2 cases.', 'a small fierce tornado spinning with red sparks'),
    ],
    passif:[
      P('A', 'Transmutation', 'soutien', 'alchimie', '#c58bff', '🔄', null, 'Retourne un dé (1↔6…) une fois par tour.', 'Une fois par tour, elle retourne un de ses dés (1↔6, 2↔5, 3↔4) : bouton ⚗ sous ses dés.', 'a dull grey lump of lead turning into shining gold in a circle of light (one half still grey, the other half already golden, with sparkles where it changes) ; NO star shape, NO hexagram, NO pentagram, NO astrological or religious symbol'),
      P('B', 'Vent', 'degats', 'eclair', '#ff4040', '🌩', null, 'Ta deuxième attaque du tour (Frappe, Technique, Pouvoir ou Ultime) fait +1 dégât.', 'Son trait (frappe à 2 cases), renforcé : au rang 10, jusqu’à 3 cases.', 'a red storm cloud with a lightning bolt'),
      P('C', 'Œil du cyclone', 'controle', 'vent', '#ffa0b0', '🌀', null, 'À chaque tour de l’adversaire, chaque coup reçu après le premier fait 1 dégât de moins.', 'Quand 2 monstres ou plus lui sont collés, chaque coup qu’elle reçoit fait 1 de moins.', 'the calm eye at the center of a swirling storm'),
    ],
    ultime:[
      P('A', 'La Pierre philosophale', 'soutien', 'alchimie', '#e0a0ff', '💎', 'somme12', 'Somme 12 → 12 dégâts, Poison 4, unités 1 / 1.', 'Trois dés qui font 12 ou plus → chaque monstre à 4 cases perd tous ses sceaux « Σ ».', 'a radiant red philosopher stone floating above a flask'),
      P('B', 'Le grand orage', 'degats', 'eclair', '#ff3030', '⛈', 'haut34', '3 dés de 4 ou plus → 6 dégâts au héros adverse, puis pendant 2 tours : l’adversaire lance un dé de moins, et tous tes coups font +2 dégâts.', 'Trois dés de 4 ou plus → chaque monstre à 4 cases perd un sceau tout de suite, puis pendant 2 tours les monstres frappent de 1 de moins et le groupe a +1 sur les sceaux « ≥ » et « Σ ».', 'a huge thunderstorm with many red lightning bolts'),
    ],
  },
};

// ------------------------------------------------------------------ 19/11 (décision de l'utilisateur) : les TALENTS des héros d'aventure (ex. aventuriers.js TALENTS)
// deviennent des choix de plus de l'emplacement PASSIF, avec les rangs et les points comme les autres : une seule progression.
// Réservés aux HÉROS D'AVENTURE (ils servaient à ce que deux héros de la même voie ne se ressemblent pas ; les héros de la Guilde ont leur passif à eux).
// niv = le niveau où le talent s'ouvre (comme avant : 5, 10, 20) ; un talent déjà choisi avant le 19/11 reste ouvert (a.talents).
// 22/11 : l'effet des talents dans les combats contre les monstres (Odyssée, Invasion… ; pouvoirs-duel.js, PW_TALENTS_DUEL)
const TAL_COMBAT = { robuste:'Commence chaque combat avec un Bouclier de 4.', eclaireur:'Une relance de plus à chaque tour.', protecteur:'Ta Garde donne 2 de Bouclier de plus.',
  chanceux:'La première altération du combat (Poison, Saignement, Handicap) est annulée.', brute:'Une Frappe avec un 5 ou un 6 fait +2 dégâts.', guerisseur:'Tes soins rendent 2 PV de plus.' };
const T = (v, n, r, a, c, e, niv, chron, img) => Object.assign(P(v, n, r, a, c, e, null, TAL_COMBAT[v] || '—', chron, img), { talent:true, niv });
const PW_TALENTS = [
  T('robuste', 'Robuste', 'tank', 'bouclier', '#e07a5f', '💪', 5, '+4 PV, et +1 PV de plus tous les 2 rangs.', 'a sturdy leather belt with a heart-shaped buckle'),
  T('eclaireur', 'Pied léger', 'controle', 'vent', '#7ad3c8', '🥾', 5, '+1 case à chaque déplacement (+2 au rang 10).', 'a pair of light travelling boots with small wings'),
  T('protecteur', 'Protecteur', 'tank', 'bouclier', '#ffd27a', '🛡', 10, 'Quand il protège un ami, le bouclier donné est plus fort de 2 (+1 tous les 2 rangs).', 'a wide round shield raised to cover a friend'),
  T('chanceux', 'Chanceux', 'soutien', 'lumiere', '#7dffb0', '🍀', 10, 'Les pièges cachés dans les meubles ne le touchent jamais (le rang n’ajoute rien à ce talent).', 'a glowing four-leaf clover'),
  T('brute', 'Coup puissant', 'degats', 'impact', '#ff6b5a', '🔨', 20, 'Quand il frappe avec un 5 ou un 6, il brise DEUX sceaux (dès le rang 10 : aussi avec un 4).', 'a heavy war hammer cracking a stone'),
  T('guerisseur', 'Herboriste', 'soin', 'soin', '#9be38f', '🌿', 20, 'Ses soins rendent la moitié du dé +2 PV (+1 tous les 2 rangs), à lui ou à un voisin.', 'a bundle of healing herbs and a small mortar'),
];
const estAventurier = id => !POUVOIRS_H[id] && !!classeDe(id);
// les versions proposées pour un emplacement : celles de la classe, + les talents dans le Passif des héros d'aventure
const versionsDe = (id, emp) => { const c = classeDe(id); if (!c) return []; return emp === 'passif' && estAventurier(id) ? [...POUVOIRS_H[c][emp], ...PW_TALENTS] : POUVOIRS_H[c][emp]; };
const talentAcquis = (id, v) => { if (typeof avTrouve !== 'function') return false; const a = avTrouve(id); return !!(a && a.talents && Object.values(a.talents).includes(v)); };
// une version est-elle ouverte ? A toujours ; un talent à son niveau (ou déjà choisi avant) ; le reste au niveau de l'emplacement
const versionOuverte = (id, emp, X) => !X || X.v === 'A' || pwEssai() || (X.talent ? nivDe(id) >= X.niv || talentAcquis(id, X.v) : nivDe(id) >= empDe(emp).niv);
// la reprise : le talent choisi avant devient le Passif choisi (dans les deux préréglages) si rien n'est encore choisi
function repriseTalents(id) {
  if (!aLs() || !estAventurier(id) || typeof avTrouve !== 'function') return; const a = avTrouve(id); if (!a || !a.talents) return;
  const l = Object.keys(a.talents).sort((x, y) => y - x).map(k => a.talents[k]).filter(Boolean); if (!l.length) return; // le plus haut talent choisi
  const P0 = pwBrut(id); if (P0.repriseT) return;
  pwEcrit(id, Q => { ['groupe', 'solo'].forEach(pre => { if (!Q[pre].passif) Q[pre].passif = l[0]; }); Q.repriseT = 1; });
}

// ------------------------------------------------------------------ le stockage (guilde-etoiles)
const aLs = () => typeof localStorage !== 'undefined' && typeof lireEtoiles === 'function';
function classeDe(id) {
  if (POUVOIRS_H[id]) return id;
  if (typeof avTrouve === 'function') { const a = avTrouve(id); if (a && POUVOIRS_H[a.voie]) return a.voie; }
  return null;
}
const pwBrut = id => { if (!aLs()) return {}; const h = lireEtoiles().heros[id]; return (h && h.pw) || {}; };
const nivDe = id => typeof niveauH === 'function' ? niveauH(id) || 1 : 1;
const empDe = k => PW_EMP.find(e => e.k === k);
// 16/11 nuit : le MODE ESSAI (interrupteur de la page des pouvoirs) ouvre tous les choix, le temps de les tester ; les rangs, eux, restent payés en points
const pwEssai = () => { try { return typeof localStorage !== 'undefined' && localStorage.getItem('guilde-pw-essai') === '1'; } catch (e) { return false; } };
const pwOuvert = (id, emp) => pwEssai() || nivDe(id) >= empDe(emp).niv;
// les 4 pouvoirs actifs d'un héros pour un préréglage : { garde:{ v, rang, def }, … }
function pouvoirsDe(id, pre) {
  const c = classeDe(id); if (!c) return null; repriseTalents(id);
  const P0 = pwBrut(id), ch = P0[pre === 'groupe' ? 'groupe' : 'solo'] || {}, R = P0.rangs || {}, o = {};
  PW_EMP.forEach(E => { const L = versionsDe(id, E.k), X = L.find(x => x.v === ch[E.k]); const v = X && versionOuverte(id, E.k, X) ? ch[E.k] : 'A';
    o[E.k] = { v, rang:Math.min(PW_RANG_MAX, R[E.k] || 0), def:L.find(x => x.v === v) }; });
  return o;
}
// ce que reçoit le moteur des Chroniques (petit, pour le jeu à distance) : les deux préréglages
function pwPourMoteur(id) {
  const f = pre => { const o = pouvoirsDe(id, pre); if (!o) return null; const r = {}; PW_EMP.forEach(E => r[E.k] = { v:o[E.k].v, rang:o[E.k].rang }); return r; };
  const g = f('groupe'); return g ? { groupe:g, solo:f('solo') } : null;
}
// 17/11 (l'utilisateur : « 40 points pour tout maxer, c'est rapide ? » ; choix : de plus en plus cher) : le rang N coûte 1 point (rangs 1-4),
// 2 points (rangs 5-7), 3 points (rangs 8-10) : 19 points par emplacement, 76 pour les 4 (tout au maximum vers le niveau 77)
const coutRang = n => n <= 4 ? 1 : n <= 7 ? 2 : 3;
const coutJusqua = r => { let t = 0; for (let n = 1; n <= r; n++) t += coutRang(n); return t; };
const rangsTotal = id => Object.values(pwBrut(id).rangs || {}).reduce((t, v) => t + coutJusqua(v || 0), 0); // points déjà dépensés
// 29/11 : le Parangon prend les points en trop (heros-etoiles.js : PAR_LIGNES, parangonBonus) ; les Échanges du Forgeron en ajoutent (parPlus) ou en retirent (parMoins)
// 29/11 soir (décision de l'utilisateur, comme Diablo 3) : LE PARANGON EST COMMUN AU COMPTE. Les points en trop de TOUS les héros (4 emplacements à 10/10)
// remplissent un seul Parangon (guilde-etoiles → par), dont les crans renforcent tous les héros. Un héros remis à zéro ne touche pas aux crans posés,
// mais ses points en trop ne comptent plus tant qu'il n'est pas remonté : s'il manque des points, on ne pose plus de nouveau cran (« en attente »).
const toutAuMax = id => { const R = pwBrut(id).rangs || {}; return PW_EMP.every(E => (R[E.k] || 0) >= PW_RANG_MAX); };
const pointsBruts = id => { const P0 = pwBrut(id); return nivDe(id) - 1 + (P0.parPlus | 0) - (P0.parMoins | 0) - rangsTotal(id); };
// les points de rangs encore à placer sur CE héros (une fois tout au rang 10, ils partent au Parangon commun)
const pointsPouvoirs = id => toutAuMax(id) ? 0 : Math.max(0, pointsBruts(id));
// les points en trop de CE héros, versés au Parangon commun
const parEnTrop = id => toutAuMax(id) ? Math.max(0, pointsBruts(id)) : 0;
const herosDuCompte = () => { if (!aLs()) return []; return Object.keys(lireEtoiles().heros || {}).filter(id => classeDe(id)); };
const parGagnes = () => herosDuCompte().reduce((t, id) => t + parEnTrop(id), 0);
const parDepense = () => typeof parTotal === 'function' ? parTotal() : 0; // les crans posés, pour tout le compte
const parLibres = () => Math.max(0, parGagnes() - parDepense());
const parAttente = () => Math.max(0, parDepense() - parGagnes()); // crans posés qui attendent qu'un héros remonte
const parOuvert = () => herosDuCompte().some(toutAuMax) || parDepense() > 0;
const parDetail = () => herosDuCompte().map(id => ({ id, n:parEnTrop(id) })).filter(x => x.n > 0).sort((a, b) => b.n - a.n);
// placer n points dans une ligne du Parangon commun (le 1er argument, un héros, est gardé pour les anciens appels)
function placerParangon(id, k, n = 1) {
  if (typeof PAR_LIGNES === 'undefined' || !PAR_LIGNES.some(L => L.k === k)) return 'Ligne inconnue.';
  if (!parOuvert()) return 'La Constellation s’ouvre quand un héros a ses 4 emplacements au rang 10.';
  n = Math.min(n | 0, parLibres()); if (n <= 0) return parAttente() ? 'Des étoiles placées attendent qu’un héros remis à zéro remonte : pas de nouveau point pour l’instant.' : 'Plus de point à placer : monte le niveau d’un héros qui a tout au rang 10.';
  parEcrit(C => { C[k] = (C[k] || 0) + n; }); return 'ok';
}
// remise à zéro des crans : gratuite, quand on veut hors partie ; les points reviennent
function parangonZero() { if (!parDepense()) return 'Aucune étoile placée.'; parEcrit(C => { Object.keys(C).forEach(k => delete C[k]); }); return 'ok'; }
// les Échanges : donner un point en trop (pris sur ce héros ET libre dans le Parangon commun) / recevoir un point
function parDonnePoint(id) { if (!toutAuMax(id)) return 'Seuls les points en trop (tout au rang 10) se donnent.'; if (parEnTrop(id) < 1 || parLibres() < 1) return 'Aucun point libre.'; pwEcrit(id, P => { P.parMoins = (P.parMoins | 0) + 1; }); return 'ok'; }
function parRecoitPoint(id) { if (!classeDe(id)) return 'Héros inconnu.'; pwEcrit(id, P => { P.parPlus = (P.parPlus | 0) + 1; }); return 'ok'; }
function pwEcrit(id, f) { const d = lireEtoiles(), h = etatHerosE(d, id); h.pw = h.pw || {}; ['groupe', 'solo'].forEach(k => h.pw[k] = h.pw[k] || {}); h.pw.rangs = h.pw.rangs || {}; f(h.pw); ecrireEtoiles(d); }
// choisir une version (gratuit, hors partie) ; renvoie 'ok' ou une phrase qui dit pourquoi
function choisirPouvoir(id, pre, emp, v) {
  const c = classeDe(id), E = empDe(emp); if (!c || !E) return 'Héros inconnu.';
  const X = versionsDe(id, emp).find(x => x.v === v); if (!X) return 'Version inconnue.';
  if (!versionOuverte(id, emp, X)) return `Ce choix s’ouvre au niveau ${X.talent ? X.niv : E.niv}.`;
  pwEcrit(id, P0 => { P0[pre === 'groupe' ? 'groupe' : 'solo'][emp] = v; }); return 'ok';
}
function monterRang(id, emp) {
  if (!empDe(emp)) return 'Emplacement inconnu.'; if ((pwBrut(id).rangs || {})[emp] >= PW_RANG_MAX) return 'Déjà au rang 10.';
  const cout = coutRang(((pwBrut(id).rangs || {})[emp] || 0) + 1); if (pointsPouvoirs(id) < cout) return `Il faut ${cout} point${cout > 1 ? 's' : ''} pour ce rang : monte le niveau du héros.`;
  pwEcrit(id, P0 => { P0.rangs[emp] = (P0.rangs[emp] || 0) + 1; }); return 'ok';
}
// le préréglage selon la partie : Chroniques à 2 héros ou plus = Groupe ; le reste = Solo
const prereglagePour = nb => nb >= 2 ? 'groupe' : 'solo';
// le nom du build (ex. « Pip soigneuse ») : le rôle le plus présent
function nomBuild(id, pre) {
  const o = pouvoirsDe(id, pre); if (!o) return ''; const n = {}; PW_EMP.forEach(E => { const r = o[E.k].def.r; n[r] = (n[r] || 0) + 1; });
  const r = Object.keys(n).sort((a, b) => n[b] - n[a])[0];
  return { tank:'protectrice', soin:'soigneuse', degats:'frappeuse', controle:'stratège', soutien:'meneuse' }[r] || '';
}
// l'icône peinte du pouvoir (decor/pw-<classe>-<emp>-<v>.webp) si elle existe, sinon l'émoji
const PW_VER = { 'oria-ultime-a':2 }; // image refaite = nouvelle adresse
const pwIcone = (c, emp, d, px) => `<img src="decor/pw-${c}-${emp}-${d.v.toLowerCase()}.webp?v=${PW_VER[c + '-' + emp + '-' + d.v.toLowerCase()] || 1}" alt="" style="width:${px || 34}px;height:${px || 34}px;object-fit:contain;vertical-align:middle;border-radius:8px" onerror="this.replaceWith(document.createTextNode('${d.e}'))">`;

const API = { toutAuMax, placerParangon, parangonZero, parDonnePoint, parRecoitPoint, parDepense, parEnTrop, parGagnes, parLibres, parAttente, parOuvert, parDetail, herosDuCompte, PW_TALENTS, versionsDe, versionOuverte, estAventurier, repriseTalents, PW_EMP, PW_RANG_MAX, PW_ROLES, PW_CLASSES, PW_COMBOS, POUVOIRS_H, classeDe, pouvoirsDe, pwPourMoteur, pointsPouvoirs, choisirPouvoir, monterRang, coutRang, coutJusqua, prereglagePour, nomBuild, pwIcone, pwOuvert, pwEssai };
if (typeof module !== 'undefined' && module.exports) module.exports = API; else Object.assign(racine, API);
})(typeof window !== 'undefined' ? window : globalThis);
