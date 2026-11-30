// =============================================================================================== LE REMPART DES RUNES · le MOTEUR (27/11)
// Tower defense EN TEMPS RÉEL façon Plants vs Zombies (règles : ~/perso/dice-arena/Rempart-des-runes-regles.md, décisions du 27/11).
// 5 chemins verticaux, 5 cases de tours par chemin au-dessus du rempart. Les monstres descendent en continu ; chaque tour tire tout droit
// vers le haut, sur son chemin. On ACHÈTE les tours avec l'énergie ◆ ; les DÉS (un toutes les 8 s, réserve de 3) font MONTER une tour de leur face ;
// une PAIRE de dés = une Tour-rune. Le PUITS DE RUNES produit de l'énergie. Moteur pur, sans dessin, déterministe par graine
// (écran : rempart.html ; simulateur : ~/perso/dice-arena/outils/simuler-rempart.mjs). La Défense de la porte (defense-moteur.js) n'est pas touchée :
// ses sortes de tours et ses monstres sont recopiés ici, avec des chiffres pour le temps réel.
(function (racine) {
'use strict';
const PAS = 0.1;                    // pas de temps fixe (secondes)
const NC = 5, NR = 5;               // 5 chemins, 5 cases de tours par chemin (rangée 0 = contre le rempart, 4 = la plus haute)
const HAUT = 10;                    // les monstres naissent à y = 10 (cases), le rempart est à y = 0 ; les tours sont entre 0 et 5
const R = {
  rempart:20, energieDepart:12 /* 27/11 nuit : 8 → 12, l'utilisateur manquait d'énergie au début */, energieMax:60, regenE:2.4 /* s par ◆ */, deDelai:8, desMax:3, jaugeMax:14,
  niv:[0, 1, 1.75, 2.8, 4.2], nivMax:4, etoileMax:5, etoile:0.35, pouvoirRecharge:20, pouvoirNiv:2, besaceMax:2, reforge:6, accalmie:25, etire:1 /* 28/11 : les temps de NIVEAUX sont écrits pour des niveaux de 4-5 min avec accalmies (avant : ×1,35) */,
  runeBonus:0.25, pv:5, nombre:3 /* 28/11 : 3 fois plus de monstres, chacun bien moins solide */, runeMax:3, puitsDelai:6, comboBonus:0.3, bowling:90,
  // 27/11 soir (plus d'action) : les runes ◆ à toucher, l'appel de la vague, le sort du héros
  suivi:0.9, heroBoss:1.8 /* 29/11 (lot 1) : boss et Kraken en Héroïque, comme leurs troupes (×1,8) */, cristalVie:6, cristalAuto:6 /* 28/11 : l'utilisateur : 6 s, pas de bonus au toucher */, cristalPuits:2, cristalMonstre:2, cristalChance:1 / 3, puitsDelaiC:10, appelMin:3, appelMax:8, sortRecharge:30, sortDepart:12,
};
R.regenE = 3.0;
// 30/11 (LOT B, « le Rempart enrichi ») : plus de niveau maximum (R.nivMax = 4 reste le niveau de la SPÉCIALISATION et du pouvoir entier),
// la roue des éléments en temps réel, la Salve, les ordres, les reliques, le bonus après chaque vague, le sans fin.
Object.assign(R, { nivPente:1.2, eveil:1.25, evoNiv:12, etatT:4, reacCd:1.2, chaine:.1, chaineMax:10, chaineT:3, ordreCout:3, ordreRecharge:15, bonusVie:9, aff:100 }); // l'énergie qui monte seule baisse d'autant (3 s par ◆ au lieu de 2,4) : le reste vient des runes ramassées
// les sortes de tours (une par face de dé) : prix en ◆, cadence (s), dégâts au niveau 1
const SORTES = {
  1:{ n:'Tour de givre', e:'❄', prix:4, cad:1.4, dg:3, d:'Ralentit sa cible de moitié pendant 2 s (les boss ne ralentissent pas).' },
  2:{ n:'Tour de poison', e:'☠', prix:4, cad:1.8, dg:2, poison:2.2, d:'Empoisonne sa cible 4 s : le poison traverse l’armure et empêche le troll de se soigner (le golem de pierre ne s’empoisonne pas).' },
  3:{ n:'Tour d’archers', e:'🏹', prix:3, cad:1.0, dg:3, fleches:2, d:'Deux flèches à chaque tir. Elle voit les chauves-souris.' },
  4:{ n:'Canon', e:'💣', prix:5, cad:2.0, dg:9, eclats:0.5, d:'Gros boulet ; les éclats touchent à moitié les monstres tout proches. Il ne touche pas les monstres qui volent.' },
  5:{ n:'Tour de foudre', e:'⚡', prix:5, cad:1.6, dg:7, saut:0.6, d:'L’éclair saute sur un monstre d’un chemin voisin. Elle voit le spectre même invisible.' },
  6:{ n:'Grande tour', e:'🗼', prix:6, cad:2.5, dg:20, perce:true, d:'Le plus gros tir sur un seul monstre ; traverse l’armure.' },
};
const PUITS = { n:'Puits de runes', e:'🔮', prix:3, d:'Il ne tire pas : toutes les 10 secondes, il fait jaillir une rune ◆ (2 ◆) à toucher. Pose-le tôt, loin des monstres. Investir ou se défendre ?' };
const EFFET_PAIRE = {
  1:{ e:'❄', d:'ses voisines ralentissent aussi leur cible' }, 2:{ e:'☠', d:'ses voisines empoisonnent aussi' },
  3:{ e:'🏹', d:'ses voisines tirent plus vite (+30 %)' }, 4:{ e:'💣', d:'les tirs de ses voisines éclatent' },
  5:{ e:'⚡', d:'les tirs de ses voisines sautent sur un chemin voisin' }, 6:{ e:'🗼', d:'les tirs de ses voisines traversent l’armure' },
};
const POUVOIRS = {
  1:{ n:'Grand gel', d:'Tous les monstres de la carte sont gelés 1 s (1,5 s au niveau 4).' }, 2:{ n:'Nuage toxique', d:'Tout son chemin est empoisonné, très fort.' },
  3:{ n:'Flèches marquantes', d:'Quatre flèches sur chaque monstre de son chemin ; les monstres touchés prennent +25 % de dégâts de toutes les tours pendant 4 s.' }, 4:{ n:'Bombardement', d:'Un très gros tir sur chaque monstre de son chemin.' },
  5:{ n:'Tempête', d:'La foudre frappe chaque monstre des 5 chemins.' }, 6:{ n:'Tir perçant', d:'Un tir énorme traverse tout son chemin, boss compris.' },
};
// les monstres (vitesse en cases par seconde ; dg = coups au rempart)
const MONSTRES = {
  dore:{ n:'Gobelin doré', e:'🪙', pv:40, vit:1.0, dg:0, d:'Il fonce sans s’arrêter et ne frappe pas le rempart. Abattu, il lâche une pluie de ◆.', contre:'Toutes les tours : vite, il est rapide !' },
  gobelin:{ n:'Gobelin', e:'👺', pv:16, vit:.55, dg:2, d:'Peu de vie, assez rapide.', contre:'N’importe quelle tour : il est fragile.' },
  sanglier:{ n:'Sanglier', e:'🐗', pv:48, vit:.32, dg:4, d:'Beaucoup de vie, lent.', contre:'Le canon 💣 et, plus tard, le poison ☠.' },
  chauve:{ n:'Chauve-souris', e:'🦇', pv:20, vit:.6, dg:2, vol:true, d:'Elle vole : les boulets du canon passent dessous.', contre:'Les archers 🏹 et le givre ❄ la touchent.' },
  bouclier:{ n:'Porte-bouclier', e:'🛡', pv:34, vit:.35, dg:3, armure:3, d:'Chaque tir sur lui fait 3 de moins.', contre:'Le poison ☠ traverse le bouclier ; les gros tirs du canon aussi.' },
  troll:{ n:'Troll', e:'🧌', pv:75, vit:.3, dg:5, regen:2.5, d:'Il se soigne sans arrêt… sauf s’il est empoisonné.', contre:'Le poison ☠ : empoisonné, il ne se soigne plus.' },
  spectre:{ n:'Spectre', e:'👻', pv:30, vit:.42, dg:3, spectre:true, d:'Il disparaît une seconde sur deux : tes tours ne le voient plus… sauf la foudre, et toutes les tours à 2 cases ou moins d’une tour de foudre, qui le voient tout le temps.', contre:'Une tour de foudre ⚡ sur son chemin (ou juste à côté) : tout autour d’elle, il ne peut plus se cacher.' },
  chaman:{ n:'Chaman', e:'🧙', pv:26, vit:.42, dg:3, soigneur:true, d:'Toutes les 2,5 s, il soigne les monstres tout près de lui… sauf s’il est empoisonné.', contre:'Abats-le en premier : la grande tour 🗼, ou le poison ☠ qui l’empêche de soigner.' },
  mineur:{ n:'Mineur', e:'⛏', pv:34, vit:.42, dg:3, mineur:true, d:'Il creuse : sur 2 cases (en haut de tes tours), il passe sous terre et aucune tour ne le voit.', contre:'Des tours en bas du chemin, près du rempart : elles le voient quand il ressort.' },
  golem:{ n:'Golem de pierre', e:'🗿', pv:130, vit:.2, dg:6, antiPoison:true, d:'Très résistant et lent. Le poison ne prend pas sur la pierre.', contre:'La grande tour 🗼 et le canon 💣.' },
  // 29/11 : LE 2e MONDE, la côte des pirates. Les « matelots » = les monstres du 1er monde sous un autre nom (mêmes règles).
  matelot:{ n:'Gobelin pirate', e:'🗡', pv:16, vit:.55, dg:2, d:'Un gobelin passé pirate : peu de vie, assez rapide.', contre:'N’importe quelle tour : il est fragile.' },
  cochon:{ n:'Cochon de cale', e:'🐖', pv:48, vit:.32, dg:4, d:'Le sanglier des bateaux : beaucoup de vie, lent.', contre:'Le canon 💣 et le poison ☠.' },
  perroquet:{ n:'Perroquet', e:'🦜', pv:20, vit:.6, dg:2, vol:true, d:'Il vole : les boulets du canon passent dessous.', contre:'Les archers 🏹 et le givre ❄ le touchent.' },
  // les 5 « monstres qui dérangent » : chacun a une tour qui le contre et une réponse d'un toucher
  crabe:{ n:'Crabe sauteur', e:'🦀', pv:22, vit:.5, dg:2, saute:true, derange:true, d:'Arrivé à ta première ligne de tours, il SAUTE par-dessus… sauf s’il est ralenti par le givre ou arrêté net.', contre:'Le givre ❄ en haut du chemin : ralenti, il ne saute plus. Ou une barricade 🧱, un piège de givre 🧊 posés devant lui.' },
  singe:{ n:'Singe voleur', e:'🐒', pv:22, vit:.65, dg:2, voleur:true, derange:true, d:'Il file droit sur un puits de runes et le tient : le puits ne produit plus. Au bout de 15 s, il repart avec ton énergie perdue.', contre:'Les tours du chemin sous le puits ou juste à côté de lui le visent. Et un toucher sur lui : il lâche le puits et s’enfuit !' },
  corail:{ n:'Gardien de corail', e:'🪸', pv:52, vit:.3, dg:4, antiGivre:true, carapace:true, derange:true, d:'Sa carapace : le givre glisse dessus (il ne ralentit pas, et le givre lui fait moitié moins mal).', contre:'Le poison ☠ et le canon 💣. Le sort de ton héros lui fait deux fois plus mal.' },
  fantome:{ n:'Pirate fantôme', e:'🏴‍☠️', pv:28, vit:.45, dg:3, fantome:true, derange:true, d:'Invisible : seules la foudre ⚡, et les tours à 2 cases ou moins d’une tour de foudre, le voient.', contre:'Une tour de foudre ⚡ sur son chemin. La cloche du navire 🔔 et les flèches marquantes le montrent à tout le monde un moment.' },
  anguille:{ n:'Anguille', e:'🐍', pv:26, vit:.6, dg:3, anguille:true, derange:true, d:'À mi-chemin, elle file sur le chemin voisin le moins défendu.', contre:'Des archers 🏹 sur deux chemins voisins. L’appât 🥩 ou le détour ↪️ la ramènent où tu veux.' },
  // le KRAKEN (niveau 10) : la tête au centre, quatre tentacules ; ils ne bougent pas (fixe), chaque chemin frappe SA partie
  ktete:{ n:'Le Kraken', e:'🐙', pv:9000, vit:0, dg:0, boss:true, fixe:true, kraken:'tete', d:'La tête du Kraken. Tant que moins de deux tentacules sont à terre, elle ne prend que la moitié des coups.', contre:'Les tours du chemin du milieu. Abats d’abord deux tentacules !' },
  ktent:{ n:'Tentacule du Kraken', e:'🦑', pv:1800, vit:0, dg:0, boss:true, fixe:true, kraken:'tent', d:'Un tentacule. Abattu, il se rétracte, puis repousse un peu plus faible.', contre:'Les tours de son chemin. Quand il prépare un coup, touche-le 3 fois pour le faire lâcher.' },
  titan:{ n:'Titan de feu', e:'🌋', pv:1600, vit:.13, dg:99, boss:true, d:'Le boss : il change de chemin et casse la tour qu’il atteint. S’il touche le rempart, le rempart tombe.', contre:'Toutes tes plus grosses tours, ta Tour-rune, ton Ultime et le dé bowling.' },
};
// ÉLITES (cadre doré) : ×1,8 vie, frappent 1,5 fois plus fort
const ELITE = { pv:1.8, dg:1.5 };
// 6 héros : un PASSIF et un ULTIME chacun (la jauge se remplit en abattant des monstres)
const HEROS_R = {
  maelle:{ passif:'Métal chaud : tes canons 💣 et tes grandes tours 🗼 frappent 25 % plus fort.', ultime:'Le Grand Martelage', ud:'Un énorme coup sur le monstre le plus proche du rempart, et toutes tes tours tirent deux fois plus vite pendant 5 s.' },
  gorm:{ passif:'Écho du cor : quand une tour monte avec un dé, ses voisines frappent 30 % plus fort pendant 10 s.', ultime:'Le Grand Souffle', ud:'Un gros coup sur le premier monstre de chaque chemin, et tes tours frappent 50 % plus fort pendant 6 s.' },
  aldric:{ passif:'Rempart béni : le rempart a 3 PV de plus, et tes tours frappent 40 % plus fort les élites et le boss.', ultime:'Jugement', ud:'Chaque monstre prend un coup, et le rempart reprend 3 PV.' },
  pip:{ passif:'Graines de rune : tes puits produisent 20 % plus vite, et ton premier puits est gratuit.', ultime:'Forêt vivante', ud:'Les monstres (sauf le boss) restent pris dans les ronces 4 s et prennent un coup.' },
  oria:{ passif:'Œil de faucon : tes tours d’archers 🏹 tirent 12 % plus vite.', ultime:'Pluie d’étoiles', ud:'Un gros coup sur le premier monstre de chaque chemin, et +2 ◆.' },
  zephine:{ passif:'Vent glacé : tes tours de givre ❄ et de poison ☠ frappent 40 % plus fort, et le givre dure plus longtemps.', ultime:'Tempête de neige', ud:'Les monstres (sauf le boss) reculent de 2 cases et prennent un coup.' },
};
// 27/11 soir : le SORT du héros, posé au doigt où on veut (recharge 30 s) : c = chemin, y = hauteur (en cases)
const SORTS_R = {
  maelle:{ n:'L’enclume', e:'⚒', d:'Une enclume tombe où tu touches : un gros coup sur les monstres tout autour.' },
  gorm:{ n:'Le cor des collines', e:'📯', d:'Sur le chemin touché, les monstres reculent d’une case et demie et prennent un coup.' },
  aldric:{ n:'Le marteau de lumière', e:'🔨', d:'Un coup de lumière où tu touches : les monstres autour sont étourdis 2 s.' },
  pip:{ n:'Le mur de ronces', e:'🌿', d:'Un mur de ronces pousse où tu touches : il bloque le chemin 4 s et pique les monstres arrêtés (le boss passe au travers, ralenti).' },
  oria:{ n:'La pluie de flèches', e:'🏹', d:'Des flèches tombent sur trois chemins, autour de l’endroit touché.' },
  zephine:{ n:'Le gel', e:'❄', d:'Tout gèle autour de l’endroit touché : les monstres restent pris 3 s (le boss ralentit).' },
};
// 27/11 soir : deux SPÉCIALISATIONS au niveau 4 pour chaque sorte (choix définitif dans la fiche de la tour)
const SPE = {
  1:{ a:{ n:'Aura de givre', d:'Tous les monstres de son chemin, au-dessus d’elle et jusqu’à 4 cases, avancent moins vite.' }, b:{ n:'Lance de glace', d:'+50 % de dégâts, et le tir transperce : il touche aussi le monstre de derrière.' } },
  2:{ a:{ n:'Peste', d:'Un monstre empoisonné qui tombe passe son poison aux monstres tout près de lui.' }, b:{ n:'Acide', d:'Le poison fait 80 % de dégâts en plus, et ses tirs traversent l’armure.' } },
  3:{ a:{ n:'Tir rapide', d:'Elle tire 60 % plus vite.' }, b:{ n:'Flèches perçantes', d:'+25 % de dégâts, et les flèches traversent l’armure.' } },
  4:{ a:{ n:'Mortier', d:'Les éclats touchent aussi les chemins voisins, et plus loin.' }, b:{ n:'Gros boulet', d:'+70 % de dégâts et la cible est étourdie un instant, mais il tire un peu moins vite.' } },
  5:{ a:{ n:'Chaîne d’éclairs', d:'L’éclair saute sur trois monstres au lieu d’un.' }, b:{ n:'Paratonnerre', d:'+50 % de dégâts, et elle révèle les spectres jusqu’à 3 cases (au lieu de 2).' } },
  6:{ a:{ n:'Œil du chasseur', d:'Elle vise le monstre qui a le plus de vie au-dessus d’elle, avec +30 % de dégâts.' }, b:{ n:'Baliste', d:'Son tir traverse tout le chemin : chaque monstre au-dessus d’elle prend 60 % du coup.' } },
};
// 27/11 soir (décision de l'utilisateur) : 3 DÉFIS FIXES par niveau = 3 MÉDAILLES, en plus des 3 étoiles. Un défi se valide pendant une
// VICTOIRE ; plusieurs peuvent se valider la même partie. 100 % d'un niveau = 3 étoiles + 3 médailles. Chaque défi pousse vers une nouveauté du niveau.
const DEFIS = {
  1:[ { k:'sanscanon', n:'Sans canon', d:'Gagne sans bâtir un seul canon 💣.', ok:S => !S.batiSortes[4] },
      { k:'appel2', n:'Pressé d’en découdre', d:'Appelle 2 vagues en avance avec le bouton ⏩.', ok:S => S.appels >= 2 },
      { k:'parfait', n:'Sans une égratignure', d:'Gagne sans laisser passer un seul monstre.', ok:S => S.passes === 0 } ],
  2:[ { k:'runes15', n:'Cueilleur de runes', d:'Ramasse 15 runes ◆ du bout du doigt.', ok:S => S.ramasses >= 15 },
      { k:'puits3', n:'Source d’énergie', d:'Bâtis 3 puits de runes 🔮 dans la même partie.', ok:S => S.puitsBatis >= 3 },
      { k:'chauvegivre', n:'Ailes gelées', d:'Abats 4 chauves-souris ralenties par le givre ❄.', ok:S => (S.tues.chauveLent || 0) >= 4 } ],
  3:[ { k:'trollpoison', n:'Le troll sans soin', d:'Abats le troll pendant qu’il est empoisonné ☠.', ok:S => (S.tues.trollPoison || 0) >= 1 },
      { k:'chaman', n:'Pas de guérisseur', d:'Aucun chaman ne touche le rempart.', ok:S => !(S.passe.chaman || 0) },
      { k:'sanssort', n:'Sans magie', d:'Gagne sans utiliser le sort du héros.', ok:S => S.sorts === 0 } ],
  4:[ { k:'spectre', n:'Chasseur de fantômes', d:'Aucun spectre ne touche le rempart.', ok:S => !(S.passe.spectre || 0) },
      { k:'spe', n:'Maître bâtisseur', d:'Spécialise une tour au niveau 4.', ok:S => S.cases.some(t => t && t.spe) || S.speFaites > 0 },
      { k:'appel3', n:'Toujours plus', d:'Appelle 3 vagues en avance avec le bouton ⏩.', ok:S => S.appels >= 3 } ],
  5:[ { k:'rune', n:'Le pouvoir de la paire', d:'Fais monter une tour de deux niveaux avec une paire de dés.', ok:S => (S.paires || 0) > 0 },
      { k:'mineur', n:'Rien sous terre', d:'Aucun mineur ne touche le rempart.', ok:S => !(S.passe.mineur || 0) },
      { k:'sansbowling', n:'Sans boule', d:'Bats le Titan sans lancer le dé bowling 🎳.', ok:S => S.bowlings === 0 } ],
  6:[ { k:'boum', n:'Quel boum !', d:'Abats 4 monstres d’un seul tonneau de poudre 🛢.', ok:S => (S.tonneauMax || 0) >= 4 },
      { k:'pinces', n:'Pinces coupées', d:'Aucun crabe ne touche le rempart.', ok:S => !(S.passe.crabe || 0) },
      { k:'sautmax', n:'Les pieds dans le sable', d:'Au plus 3 crabes sautent par-dessus tes tours.', ok:S => (S.sauts || 0) <= 3 } ],
  7:[ { k:'rienvole', n:'Rien n’a été volé', d:'Aucun singe n’attrape un de tes puits.', ok:S => !(S.volesTot || 0) },
      { k:'peche', n:'Pêche miraculeuse', d:'Prends 5 monstres dans un seul filet 🕸.', ok:S => (S.filetMax || 0) >= 5 },
      { k:'pilotis', n:'Bâtisseur de pilotis', d:'Bâtis 3 puits de runes 🔮.', ok:S => (S.puitsBatis || 0) >= 3 } ],
  8:[ { k:'ausec', n:'Au sec', d:'Pas plus de 3 tours noyées par la marée dans toute la partie.', ok:S => (S.noyees || 0) <= 3 },
      { k:'corail', n:'Corail brisé', d:'Aucun gardien de corail ne touche le rempart.', ok:S => !(S.passe.corail || 0) },
      { k:'ancre', n:'Ancre lourde', d:'Fais tomber l’ancre ⚓ 3 fois.', ok:S => (S.ancres || 0) >= 3 } ],
  9:[ { k:'foudre10', n:'Chasseur de fantômes', d:'Abats 10 pirates fantômes avec la foudre ⚡.', ok:S => (S.tues.fantomeFoudre || 0) >= 10 },
      { k:'cloche', n:'Sonne la cloche', d:'Sonne la cloche du navire 🔔 3 fois.', ok:S => (S.cloches || 0) >= 3 },
      { k:'anguille', n:'Pas une anguille', d:'Aucune anguille ne touche le rempart.', ok:S => !(S.passe.anguille || 0) } ],
  10:[ { k:'centbras', n:'Cent bras', d:'Abats 6 tentacules du Kraken.', ok:S => (S.tentAbattus || 0) >= 6 },
      { k:'bordee', n:'Feu de toutes pièces', d:'Tire 3 bordées des canons 💥.', ok:S => (S.bordees || 0) >= 3 },
      { k:'pare', n:'Lâche ça !', d:'Fais lâcher 2 coups de tentacule en le touchant.', ok:S => (S.pares || 0) >= 2 } ],
};
// 29/11 (scénario du 2e monde, validé le 28/11 ; section 10 « le roguelite en plus riche ») : LE CHOIX D'AMÉLIORATION, dans TOUS les niveaux.
// Après chaque grosse vague (sauf la dernière), le jeu s'arrête : 3 cartes, on en garde UNE jusqu'à la fin de la partie.
// Idées reprises (jamais leur code) : Rogue Tower (le choix), Hades (familles + cartes duo), Vampire Survivors (évolutions des tours niveau 4),
// Slay the Spire / Balatro (carte à double tranchant, raretés qui se voient), Monster Train (relancer, passer), Brotato (cartes qui grandissent).
// r = rareté : c commune, r rare, e épique, d duo, l légendaire, x double tranchant ; fam = famille ; s = sorte de tour requise dans le niveau ;
// puits = seulement si le niveau a des puits ; contre = monstres « qui dérangent » qu'elle contre ; evo = sorte de tour qu'elle fait évoluer au niveau 4 ;
// duo = les deux familles qu'il faut déjà avoir ; grandit = l'effet monte à chaque vague tenue sans perte.
const FAMILLES = { archers:'🏹 Archers', canon:'💣 Canon', givre:'❄ Givre', poison:'☠ Poison', foudre:'⚡ Foudre', grande:'🗼 Grande tour', energie:'◆ Énergie', des:'🎲 Dés', besace:'🎒 Besace', heros:'✨ Héros', rempart:'🧱 Rempart' };
const RARETES = { c:{ n:'Commune', p:6 }, r:{ n:'Rare', p:3 }, e:{ n:'Épique', p:1.5 }, d:{ n:'Duo', p:2.5 }, l:{ n:'Légendaire', p:.45 }, x:{ n:'Double tranchant', p:0 } };
const EVOS = { 3:{ n:'Baliste', d:'ses flèches traversent tout le chemin (60 % du coup à chaque monstre derrière)' }, 4:{ n:'Mortier royal', d:'+50 % de dégâts, et ses éclats touchent les trois chemins autour' },
  1:{ n:'Cœur de l’hiver', d:'chaque tir gèle sa cible un instant (pas le boss) et tout son chemin avance moins vite' }, 2:{ n:'Fiole noire', d:'+50 % de poison, et un monstre empoisonné qui tombe passe son poison à ses voisins' },
  5:{ n:'Orage vivant', d:'l’éclair saute sur trois monstres de plus' }, 6:{ n:'Œil du phare', d:'elle tire deux fois à chaque coup' } };
const AMELIO = {
  carquois:{ fam:'archers', r:'c', e:'🏹', n:'Carquois double', d:'Tes archers tirent une flèche de plus.', s:3, evo:3 },
  lynx:{ fam:'archers', r:'r', e:'🏹', n:'Œil de lynx', d:'Tes archers voient les monstres invisibles (spectres, pirates fantômes).', s:3, contre:['spectre', 'fantome'] },
  poudre:{ fam:'canon', r:'c', e:'💣', n:'Poudre fine', d:'Ton canon touche aussi les monstres qui volent.', s:4, contre:['chauve', 'perroquet'] },
  charge:{ fam:'canon', r:'c', e:'💣', n:'Grosse charge', d:'Ton canon frappe 40 % plus fort.', s:4, contre:['corail', 'golem'], evo:4 },
  gelcont:{ fam:'givre', r:'c', e:'❄', n:'Gel contagieux', d:'Le givre ralentit aussi les monstres tout près de sa cible.', s:1, contre:['crabe'] },
  glace:{ fam:'givre', r:'e', e:'❄', n:'Glace éternelle', d:'Un monstre ralenti 3 fois de suite par le givre gèle 2 s (pas le boss).', s:1, contre:['crabe'], evo:1 },
  venin:{ fam:'poison', r:'c', e:'☠', n:'Venin lent', d:'Ton poison dure deux fois plus longtemps.', s:2, contre:['troll', 'chaman', 'corail'], evo:2 },
  chaine:{ fam:'foudre', r:'c', e:'⚡', n:'Chaîne d’éclairs', d:'Ta foudre saute sur un monstre de plus.', s:5, contre:['fantome', 'spectre'], evo:5 },
  vigie:{ fam:'grande', r:'c', e:'🗼', n:'Vigie', d:'Ta grande tour voit une case plus loin sur les côtés : elle tire aussi sur les deux chemins voisins.', s:6, contre:['singe', 'anguille'], evo:6 },
  source:{ fam:'energie', r:'c', e:'◆', n:'Source vive', d:'Tes puits font jaillir 3 ◆ au lieu de 2.', puits:1 },
  pillage:{ fam:'energie', r:'c', e:'◆', n:'Pillage', d:'+1 ◆ de plus pour chaque monstre abattu.' },
  tresor:{ fam:'energie', r:'c', e:'◆', n:'Trésor enfoui', d:'+15 ◆ tout de suite.' },
  tirelire:{ fam:'energie', r:'r', e:'🐷', n:'La tirelire', d:'Qui grandit : à chaque vague tenue sans perte, elle donne ◆ ; 2 ◆ la première fois, puis 1 de plus à chaque fois.', grandit:1 },
  pipes:{ fam:'des', r:'c', e:'🎲', n:'Dés pipés', d:'Tes dés tombent plus souvent sur une tour que tu as déjà.' },
  sacoche:{ fam:'besace', r:'c', e:'🎒', n:'Sacoche', d:'Une place de plus dans la besace, et un dé de besace tout de suite.' },
  sortrapide:{ fam:'heros', r:'c', e:'✨', n:'Sort rapide', d:'Le sort de ton héros se recharge en 20 s au lieu de 30.' },
  ultime:{ fam:'heros', r:'e', e:'⚡', n:'Ultime nourri', d:'La jauge d’Ultime monte 50 % plus vite.' },
  macon:{ fam:'rempart', r:'c', e:'🧱', n:'Maçon', d:'Le rempart reprend 4 PV tout de suite, puis 1 PV après chaque grosse vague.' },
  fondations:{ fam:'rempart', r:'c', e:'🏰', n:'Fondations', d:'Monter une tour avec ton énergie coûte 2 ◆ de moins.' },
  aguerri:{ fam:'rempart', r:'r', e:'🎖', n:'Tours aguerries', d:'Qui grandit : +3 % de dégâts pour toutes tes tours à chaque vague tenue sans perte.', grandit:1 },
  // les cartes DUO (deux familles déjà choisies dans la partie)
  flglace:{ duo:['givre', 'archers'], r:'d', e:'❄🏹', n:'Flèches de glace', d:'Chaque flèche de tes archers ralentit sa cible.', s:3 },
  boultox:{ duo:['canon', 'poison'], r:'d', e:'💣☠', n:'Boulets toxiques', d:'Les boulets du canon empoisonnent tout ce qu’ils touchent.', s:4 },
  paraton:{ duo:['foudre', 'grande'], r:'d', e:'⚡🗼', n:'Paratonnerre', d:'Chaque tir de ta grande tour fait sauter un éclair sur un monstre d’un chemin voisin.', s:6 },
  fleelec:{ duo:['archers', 'foudre'], r:'d', e:'🏹⚡', n:'Flèches électriques', d:'Une flèche sur deux de tes archers saute sur un monstre d’un chemin voisin.', s:3 },
  gelven:{ duo:['givre', 'poison'], r:'d', e:'❄☠', n:'Gel venimeux', d:'Un monstre ralenti prend 50 % de dégâts de poison en plus.', s:2 },
  besheros:{ duo:['besace', 'heros'], r:'d', e:'🎒✨', n:'Besace du héros', d:'Chaque objet de la besace posé remplit 2 points de la jauge d’Ultime, et le sort recharge de 5 s.' },
  // les cartes À DOUBLE TRANCHANT (une fois sur trois, une des trois cartes en est une)
  furie:{ r:'x', e:'🔥', n:'Furie', d:'+60 % de dégâts pour toutes tes tours… mais le rempart perd 5 PV tout de suite.' },
  butin:{ r:'x', e:'💰', n:'Butin maudit', d:'+30 ◆ tout de suite… mais la prochaine vague a trois monstres de plus.' },
  verre:{ r:'x', e:'🍷', n:'Canon de verre', d:'Toutes tes tours tirent 25 % plus vite… mais le rempart perd 4 PV pour toute la partie (aussi son maximum).' },
  pacte:{ r:'x', e:'🎲', n:'Pacte du dé', d:'Deux dés tout de suite… mais aucun dé ne roule pendant les 30 secondes suivantes.' },
  // les LÉGENDAIRES (très rares, une seule par partie)
  maindor:{ r:'l', e:'🌟', n:'La main d’or', d:'À chaque grosse vague, pendant 20 s, tous tes dés sont des dés d’or : ils font monter n’importe quelle tour.' },
  coeur:{ r:'l', e:'💛', n:'Le cœur du rempart', d:'Une fois dans la partie, le rempart qui devait tomber reste debout à 1 PV et repousse tous les monstres de 3 cases.' },
};
const famillesDe = S => { const n = {}; S.amelio.forEach(k => { const A = AMELIO[k]; if (A.fam) n[A.fam] = (n[A.fam] || 0) + 1; (A.duo || []).forEach(f => { n[f] = (n[f] || 0) + 1; }); }); return n; };
const amelioOk = (S, k) => { const A = AMELIO[k]; if (A.relique || S.amelio.includes(k) || (A.s && !S.L.sortes.includes(A.s)) || (A.puits && !S.L.puits)) return false;
  if (A.duo) { const f = famillesDe(S); return A.duo.every(x => f[x]); }
  if (A.r === 'l') return !S.amelio.some(x => AMELIO[x].r === 'l');
  if (k === 'furie' || k === 'verre') return S.rempart > 8;
  return true; };
// une tour niveau 4 dont la famille a sa carte d'évolution évolue (Vampire Survivors)
const evoDe = (S, t) => !!t && !t.puits && !t.rune && t.niv >= R.nivMax && (S.amelio.some(k => AMELIO[k].evo === t.v) || (t.niv >= R.evoNiv && !!t.spe)); // 30/11 (lot B) : ou au niveau 12, spécialisée
function tireChoix(S, iv) {
  // les monstres qui dérangent d'ici le prochain choix (ou la fin)
  const prochaine = S.grosses.find(k => k > iv), fin = prochaine == null ? S.nbVagues : prochaine + 1;
  const types = [...new Set(S.file.filter(x => x.vague > iv && x.vague < fin).map(x => x.m.replace('*', '')))];
  const genants = types.filter(t => Object.keys(AMELIO).some(k => (AMELIO[k].contre || []).includes(t) && amelioOk(S, k)));
  const pool = Object.keys(AMELIO).filter(k => AMELIO[k].r !== 'x' && amelioOk(S, k)), cartes = [];
  const tire = L => { const poids = L.map(k => RARETES[AMELIO[k].r].p), tot = poids.reduce((a, x) => a + x, 0); let r = S.rng() * tot; for (let j = 0; j < L.length; j++) { r -= poids[j]; if (r < 0) return L[j]; } return L[L.length - 1]; };
  while (cartes.length < 3 && cartes.length < pool.length) cartes.push(tire(pool.filter(x => !cartes.includes(x))));
  let contre = null, garde = -1;
  if (genants.length) { contre = genants[Math.floor(S.rng() * genants.length)]; garde = cartes.findIndex(k => (AMELIO[k].contre || []).includes(contre));
    if (garde < 0) { const L = pool.filter(k => (AMELIO[k].contre || []).includes(contre) && !cartes.includes(k)); if (L.length) { garde = Math.floor(S.rng() * cartes.length); cartes[garde] = tire(L); } } }
  // une fois sur trois : une carte à double tranchant, jamais à la place de la carte qui contre
  if (S.rng() < 1 / 3) { const X = Object.keys(AMELIO).filter(k => AMELIO[k].r === 'x' && amelioOk(S, k)); if (X.length) { let j = Math.floor(S.rng() * 3); if (j === garde) j = (j + 1) % 3; cartes[j] = X[Math.floor(S.rng() * X.length)]; } }
  // 30/11 (lot B) : après un chef ou un boss abattu, une des trois cartes est une RELIQUE (jamais à la place de la carte qui contre)
  let relique = null; if (S.bossDus > 0) { const Q = Object.keys(RELIQUES).filter(k => !S.amelio.includes(k)); if (Q.length) { let j = cartes.length < 3 ? cartes.length : Math.floor(S.rng() * 3); if (j === garde) j = (j + 1) % 3; relique = Q[Math.floor(S.rng() * Q.length)]; cartes[j] = relique; } S.bossDus = 0; }
  return cartes.length ? { cartes, contre, relique } : null;
}
function choisirAmelio(S, k) {
  if (!S.choix || !S.choix.cartes.includes(k)) return 'Choisis une des trois cartes.';
  S.choix = null; S.amelio.push(k); S.am[k] = true; if (AMELIO[k].grandit) S.grandit[k] = 0;
  if (k === 'tresor') S.energie = Math.min(R.energieMax, S.energie + 15);
  if (k === 'sacoche') { S.besaceMax++; S.deObjet++; }
  if (k === 'macon') S.rempart = Math.min(S.rempartMax, S.rempart + 4);
  if (k === 'furie') S.rempart = Math.max(1, S.rempart - 5);
  if (k === 'verre') { S.rempartMax -= 4; S.rempart = Math.max(1, Math.min(S.rempartMax, S.rempart - 4)); }
  if (k === 'butin') { S.energie = Math.min(R.energieMax, S.energie + 30); const x = S.file[0]; if (x) for (let j = 0; j < 3; j++) S.file.push({ t:x.t + 1 + j * 1.3, m:x.m.replace('*', ''), vague:x.vague }); S.file.sort((a, b) => a.t - b.t);
    const V = x && S.vStat[x.vague]; if (V) V.n += 3; }
  if (k === 'rqCoeur') { S.rempartMax += 5; S.rempart += 5; }
  if (k === 'pacte') { for (let j = 0; j < 2 && S.des.length < R.desMax + 2; j++) S.des.push({ id:++MID, v:tireDe(S) }); S.deT = R.deDelai + 30; }
  fx(S, { t:'amelio', k }); log(S, `🃏 Amélioration gardée : ${AMELIO[k].e} ${AMELIO[k].n} (${RARETES[AMELIO[k].r].n.toLowerCase()}).`); return null;
}
// une relance par partie (trois nouvelles cartes), ou « Passer » contre 8 ◆
function relancerChoix(S) { if (!S.choix) return 'Rien à relancer.'; if (S.relances <= 0) return 'Tu as déjà relancé dans cette partie.';
  S.relances--; const c = S.choix.iv; S.choix = Object.assign(tireChoix(S, c) || S.choix, { iv:c }); log(S, '🔄 Les cartes sont relancées.'); return null; }
function passerChoix(S) { if (!S.choix) return 'Rien à passer.'; S.choix = null; S.energie = Math.min(R.energieMax, S.energie + 8); S.passes8 = (S.passes8 || 0) + 1; log(S, '⏭ Aucune carte : +8 ◆.'); return null; }
// 29/11 : LES PIÈGES DU DÉCOR du 2e monde (Orcs Must Die) : un ou deux par niveau, avec une recharge ; vise = ce qu'il faut toucher ensuite
const DECOR = {
  tonneau:{ e:'🛢', n:'Tonneau de poudre', d:'Il explose : un gros coup sur tous les monstres à 2 cases ou moins de lui.', rec:40, c:2, y:6.6 },
  filet:{ e:'🕸', n:'Filet de pêche', d:'Il tombe sur le chemin que tu touches : les monstres y restent pris 5 s (le boss ralentit).', rec:35, vise:'chemin' },
  cloche:{ e:'🔔', n:'Cloche du navire', d:'Tous les monstres invisibles se voient pendant 6 s, et le nuage d’encre se dissipe.', rec:45 },
  bordee:{ e:'💥', n:'Bordée des canons', d:'Touche une hauteur du plateau : toute la ligne prend un gros coup, sur les cinq chemins.', rec:50, vise:'ligne' },
  ancre:{ e:'⚓', n:'Ancre qui tombe', d:'Touche un chemin : l’ancre écrase son plus gros monstre (pas le boss).', rec:60, vise:'chemin' },
};
function piegeDecor(S, n, c, y) {
  if (S.fini) return 'Le niveau est fini.'; const P0 = S.decor[n]; if (!P0) return 'Pas de piège ici.'; if (P0.cd > 0) return `Il se recharge (${Math.ceil(P0.cd)} s).`;
  const D = DECOR[P0.k]; if (D.vise === 'chemin' && c == null) return 'Touche un chemin.'; if (D.vise === 'ligne' && y == null) return 'Touche une hauteur.';
  c = c == null ? null : Math.max(0, Math.min(NC - 1, Math.round(c))); P0.cd = D.rec; const viv = S.monstres.filter(atteint), k0 = S.kills; let r = '';
  if (P0.k === 'tonneau') { viv.filter(m => Math.hypot(m.c - D.c, m.y - D.y) <= 2).forEach(m => frappe(S, m, S.f * 45, { perce:true })); S.tonneauMax = Math.max(S.tonneauMax || 0, S.kills - k0); }
  else if (P0.k === 'filet') { let n = 0; viv.filter(m => m.c === c && !M(m).fixe).forEach(m => { if (M(m).boss) m.lent = Math.max(m.lent, 5); else { m.racine = Math.max(m.racine, 5); m.sautNon = true; } n++; }); S.filetMax = Math.max(S.filetMax || 0, n); }
  else if (P0.k === 'cloche') { S.cloche = 6; if (S.encre) S.encre.t = 0; S.cloches = (S.cloches || 0) + 1; }
  else if (P0.k === 'bordee') { viv.filter(m => Math.abs(m.y - y) <= .8).forEach(m => frappe(S, m, S.f * 40 * (M(m).boss ? 2 : 1), { perce:true, voit:true })); S.bordees = (S.bordees || 0) + 1; }
  else if (P0.k === 'ancre') { const m = viv.filter(m => m.c === c && !M(m).boss).sort((a, b) => b.pv - a.pv)[0]; if (m) { frappe(S, m, S.f * 120, { perce:true }); S.ancres = (S.ancres || 0) + 1; if (m.elite && m.mort) S.ancreElite = 1; } else r = ' (personne)'; }
  fx(S, { t:'decor', k:P0.k, c, y }); log(S, `${D.e} ${D.n}${c != null ? ' (chemin ' + (c + 1) + ')' : ''}${r} !`); return null;
}
// toucher un monstre : le singe voleur lâche le puits et s'enfuit ; un tentacule qui prépare son coup encaisse un toucher
function toucherMonstre(S, id) { const m = S.monstres.find(x => x.id === id); if (!m || m.mort || S.fini) return null;
  if (M(m).voleur) { fuit(S, m, true); return 'singe'; }
  if (M(m).kraken === 'tent' && S.kraken && S.kraken.annonce && S.kraken.annonce.k === 'coup' && S.kraken.annonce.c === m.c) { const A = S.kraken.annonce; A.touches++; fx(S, { t:'ktouche', c:m.c, n:A.touches });
    if (A.touches >= 3) { S.kraken.annonce = null; S.kraken.atkT = S.kraken.rage ? 4.5 : 7; S.pares = (S.pares || 0) + 1; fx(S, { t:'kpare', c:m.c }); log(S, '🦑 Le tentacule lâche prise !'); } return 'tent'; }
  return null; }
function fuit(S, m, touche) { if (m.tient != null && S.cases[m.tient]) S.cases[m.tient].vole = 0; m.tient = null; m.mort = true; m.mortT = S.t; m.fuite = true; finiVague(S, m);
  if (touche) S.singesChasses = (S.singesChasses || 0) + 1; fx(S, { t:'fuit', id:m.id }); log(S, touche ? '🐒 Le singe lâche le puits et s’enfuit !' : '🐒 Le singe repart avec ton énergie.'); }
// LE KRAKEN : il arrive avec la dernière grosse vague du niveau 10
function spawnKraken(S, x) { const ad = Math.max(.9, Math.min(1.1, S.adapt)), mk = (t, c, y, vague) => { const pv = Math.round(MONSTRES[t].pv * S.fBoss * ad); const m = { id:++MID, t, c, y, pv, pvMax:pv, lent:0, racine:0, poison:null, vague, change:0, vitX:1 }; S.monstres.push(m); return m; };
  const tete = mk('ktete', 2, 8.7, x.vague); [0, 1, 3, 4].forEach(c => mk('ktent', c, 8.3, -1));
  S.kraken = { tete:tete.id, phase:1, atkT:8, annonce:null, rage:false }; S.vus.ktete = S.vus.ktent = 1; fx(S, { t:'kraken' }); fx(S, { t:'nouveau', m:'ktete' }); log(S, '🐙 Le Kraken surgit !'); }
function krakenTour(S) { const K = S.kraken; if (!K || K.vaincu) return; const tete = S.monstres.find(m => m.id === K.tete); if (!tete) return;
  const tents = S.monstres.filter(m => M(m).kraken === 'tent' && !m.mort);
  tents.forEach(m => { if (m.retracte > 0) { m.retracte -= PAS; if (m.retracte <= 0) { m.pvMax = Math.round(m.pvMax * .7); m.pv = m.pvMax; fx(S, { t:'repousse', c:m.c }); } } });
  const pc = tete.pv / tete.pvMax; if (K.phase === 1 && pc < .66) { K.phase = 2; fx(S, { t:'kphase', n:2 }); log(S, '🐙 Le Kraken entre en furie (phase 2) !'); renforts(S, 'matelot', 4); }
  if (K.phase === 2 && pc < .33) { K.phase = 3; K.rage = true; tents.forEach(m => { m.retracte = 0; m.pv = m.pvMax; }); fx(S, { t:'kphase', n:3 }); log(S, '🐙 RAGE : tous les tentacules repoussent !'); }
  if (K.annonce) { K.annonce.t -= PAS; if (K.annonce.t > 0) return; const A = K.annonce; K.annonce = null; K.atkT = K.rage ? 4.5 : 7;
    if (A.k === 'coup') { const t = S.cases[A.i], tt = tents.find(m => m.c === A.c); if (t && tt && !(tt.retracte > 0)) { t.assomme = 6; fx(S, { t:'kcoup', i:A.i }); log(S, `🦑 Coup de tentacule : ${nomTour(t)} ne tire plus pendant 6 s.`); } }
    else if (A.k === 'encre') { S.encre = { cs:A.cs, t:6 }; fx(S, { t:'kencre', cs:A.cs }); log(S, '🐙 Nuage d’encre sur deux chemins !'); }
    else if (A.k === 'renforts') { const L = tents.filter(m => m.retracte > 0).map(m => m.c); if (L.length) L.forEach(c => { for (let j = 0; j < 2; j++) S.file.unshift({ t:S.t + j * 1.2, m:'crabe', c, vague:-1, y:HAUT - 2 }); }); else renforts(S, 'crabe', 3); S.file.sort((a, b) => a.t - b.t); log(S, '🦀 Le Kraken appelle des crabes !'); }
    return; }
  K.atkT -= PAS; if (K.atkT > 0) return;
  const choix = []; const visables = tents.filter(m => !(m.retracte > 0) && [...Array(NR).keys()].some(r => { const t = S.cases[ix(m.c, r)]; return t && !t.puits && !t.rune; }));
  if (visables.length) choix.push('coup', 'coup'); choix.push('encre'); if (tents.some(m => m.retracte > 0) || S.rng() < .4) choix.push('renforts');
  const k = choix[Math.floor(S.rng() * choix.length)], A = { k, t:4, touches:0 };
  if (k === 'coup') { const m = visables[Math.floor(S.rng() * visables.length)]; A.c = m.c; for (let r = NR - 1; r >= 0; r--) { const t = S.cases[ix(m.c, r)]; if (t && !t.puits && !t.rune) { A.i = ix(m.c, r); break; } } }
  if (k === 'encre') { const a = Math.floor(S.rng() * (NC - 1)); A.cs = [a, a + 1]; }
  K.annonce = A; fx(S, { t:'kannonce', k, c:A.c, cs:A.cs }); }
function renforts(S, m, n) { for (let j = 0; j < n; j++) S.file.unshift({ t:S.t + .5 + j * .9, m, c:Math.floor(S.rng() * NC), vague:-1, y:HAUT - 2 }); S.file.sort((a, b) => a.t - b.t); }
// les médailles gagnées pendant cette partie (seulement si elle est gagnée)
const medailles = S => S.fini === 'gagne' ? (DEFIS[S.niveau] || []).filter(D => D.ok(S)).map(D => D.k) : [];

// ------------------------------------------------------------------------------- les 5 niveaux du premier monde
// vagues : [début (s), [monstres…]] ; « * » = élite ; la dernière vague est la « grande vague » (et le boss au niveau 5)
const NIVEAUX = [
  { n:'La lisière', sortes:[3, 4], puits:false, bowling:false, runes:false, nouveau:'gobelin', f:0.68,
    debloque:'Tes premières tours : 🏹 les archers et 💣 le canon. Les dés font monter une tour de leur face.',
    vagues:[[8, ['gobelin']], [24, ['gobelin', 'gobelin']], [42, ['gobelin', 'sanglier']], [62, ['gobelin', 'gobelin', 'gobelin', 'sanglier'], true], [100, ['gobelin', 'gobelin']], [118, ['sanglier', 'gobelin']], [136, ['gobelin', 'gobelin', 'sanglier']], [158, ['sanglier', 'sanglier', 'gobelin', 'gobelin', 'gobelin'], true], [200, ['gobelin', 'gobelin', 'sanglier']], [220, ['sanglier', 'gobelin', 'gobelin', 'gobelin']], [242, ['sanglier', 'sanglier', 'sanglier', 'gobelin', 'gobelin', 'gobelin'], true]] },
  { n:'Le gué des chauves-souris', sortes:[3, 4, 1], puits:true, bowling:false, runes:false, nouveau:'chauve', f:0.92,
    debloque:'Nouveau : ❄ la tour de givre, et 🔮 le puits de runes qui produit de l’énergie.',
    vagues:[[8, ['gobelin']], [24, ['chauve', 'gobelin']], [42, ['sanglier', 'chauve']], [62, ['gobelin', 'gobelin', 'chauve', 'sanglier'], true], [102, ['chauve', 'chauve']], [120, ['sanglier', 'gobelin', 'chauve']], [140, ['gobelin', 'gobelin', 'chauve', 'chauve']], [162, ['sanglier', 'chauve', 'chauve', 'gobelin', 'gobelin'], true], [205, ['sanglier', 'gobelin', 'gobelin', 'chauve']], [225, ['chauve', 'chauve', 'sanglier', 'gobelin']], [248, ['sanglier', 'sanglier', 'chauve', 'chauve', 'gobelin', 'gobelin'], true]] },
  { n:'Le pont du troll', sortes:[3, 4, 1, 2], puits:true, bowling:true, runes:false, nouveau:'bouclier', nouveaux:['bouclier', 'chaman'], miniBoss:'troll', f:0.47,
    debloque:'Nouveau : ☠ la tour de poison et 🎳 le dé bowling (un par niveau : il écrase tout un chemin). Et attention au chaman qui soigne !',
    vagues:[[8, ['gobelin', 'gobelin']], [24, ['bouclier']], [42, ['chauve', 'bouclier', 'gobelin']], [64, ['chaman', 'sanglier', 'bouclier', 'gobelin'], true], [104, ['sanglier*', 'chauve', 'gobelin']], [124, ['bouclier', 'chaman', 'chauve']], [146, ['bouclier', 'bouclier', 'gobelin', 'gobelin']], [168, ['troll', 'chaman', 'bouclier', 'chauve'], true], [212, ['sanglier', 'bouclier', 'chaman', 'gobelin']], [234, ['chauve', 'chauve', 'bouclier*', 'gobelin']], [258, ['troll*', 'chaman', 'bouclier', 'gobelin', 'gobelin', 'chauve'], true]] },
  { n:'La brume des spectres', sortes:[3, 4, 1, 2, 5, 6], puits:true, bowling:true, runes:false, nouveau:'spectre', nouveaux:['spectre'], f:0.6,
    debloque:'Nouveau : ⚡ la tour de foudre et 🗼 la grande tour.',
    vagues:[[8, ['gobelin', 'chauve']], [24, ['spectre']], [42, ['bouclier', 'spectre']], [64, ['sanglier', 'chauve', 'spectre', 'gobelin'], true], [104, ['troll', 'gobelin', 'gobelin']], [124, ['spectre', 'spectre', 'bouclier*']], [148, ['sanglier', 'chauve', 'chauve', 'spectre']], [172, ['troll', 'sanglier*', 'spectre', 'chauve', 'gobelin'], true], [216, ['bouclier', 'spectre', 'gobelin', 'gobelin']], [238, ['troll', 'spectre', 'chauve']], [262, ['bouclier', 'bouclier', 'spectre', 'spectre', 'chauve', 'chauve'], true]] },
  { n:'Le Titan de feu', sortes:[3, 4, 1, 2, 5, 6], puits:true, bowling:true, runes:true, nouveau:'golem', nouveaux:['mineur', 'golem'], boss:'titan', f:0.5,
    debloque:'Nouveau : les Tours-runes ! Une PAIRE de dés posée sur une case libre bâtit une Tour-rune qui renforce ses voisines. Et des mineurs qui creusent sous tes tours…',
    vagues:[[8, ['gobelin', 'gobelin']], [24, ['golem']], [44, ['mineur', 'spectre', 'bouclier', 'chauve']], [66, ['troll', 'mineur', 'sanglier', 'gobelin'], true], [108, ['golem', 'spectre', 'chaman', 'gobelin']], [130, ['bouclier*', 'troll', 'mineur', 'chauve']], [154, ['golem', 'spectre', 'mineur', 'bouclier', 'gobelin'], true], [198, ['troll*', 'sanglier', 'chaman', 'chauve']], [220, ['golem', 'mineur', 'spectre', 'gobelin']], [246, ['titan', 'gobelin', 'gobelin', 'chaman', 'chauve'], true]] },
  // 29/11 : LE 2e MONDE, la côte des pirates (scénario ~/perso/dice-arena/Rempart-monde2-scenario.md) : toutes les tours, des terrains, un piège du décor par niveau
  { n:'La crique aux crabes', sortes:[3, 4, 1, 2, 5, 6], puits:true, bowling:true, runes:true, monde:2, nouveaux:['matelot', 'cochon', 'perroquet', 'crabe'], sable:true, decor:['tonneau'], f:2.05,
    debloque:'La côte des pirates ! Les crabes sauteurs passent par-dessus ta première ligne de tours. Sur le sable mouillé, tout le monde avance un peu moins vite. Et le 🛢 tonneau de poudre explose d’un toucher.',
    vagues:[[8, ['matelot']], [24, ['matelot', 'crabe']], [42, ['cochon', 'crabe']], [64, ['crabe', 'crabe', 'matelot', 'cochon'], true], [104, ['perroquet', 'crabe', 'matelot']], [124, ['cochon', 'crabe', 'perroquet']], [146, ['crabe', 'crabe', 'matelot', 'matelot']], [168, ['cochon*', 'crabe', 'crabe', 'perroquet'], true], [212, ['crabe', 'perroquet', 'matelot', 'cochon']], [234, ['crabe*', 'crabe', 'perroquet', 'matelot']], [258, ['cochon*', 'crabe', 'crabe', 'crabe', 'perroquet', 'matelot'], true]] },
  { n:'Le village sur pilotis', sortes:[3, 4, 1, 2, 5, 6], puits:true, bowling:true, runes:true, monde:2, nouveaux:['singe'], pontons:[6, 8, 16, 18], decor:['filet'], f:1.55,
    debloque:'Des singes voleurs foncent sur tes puits ! Touche-les pour qu’ils lâchent prise. Les pontons 🌊 ne portent pas de tour. Le 🕸 filet de pêche arrête tout un chemin.',
    vagues:[[8, ['matelot']], [24, ['singe', 'matelot']], [42, ['cochon', 'perroquet']], [64, ['singe', 'crabe', 'cochon', 'matelot'], true], [104, ['perroquet', 'singe', 'matelot']], [124, ['cochon', 'crabe', 'singe']], [146, ['singe', 'perroquet', 'matelot', 'matelot']], [168, ['cochon*', 'singe', 'crabe', 'perroquet'], true], [212, ['singe', 'singe', 'cochon', 'matelot']], [234, ['crabe', 'perroquet*', 'singe', 'matelot']], [258, ['cochon*', 'singe', 'singe', 'crabe', 'perroquet', 'matelot'], true]] },
  { n:'La marée montante', sortes:[3, 4, 1, 2, 5, 6], puits:true, bowling:true, runes:true, monde:2, nouveaux:['corail'], maree:true, decor:['ancre'], f:1.6,
    debloque:'La marée ! Toutes les 45 s, annoncée 8 s avant, l’eau couvre la ligne du bas de deux chemins : les tours noyées ne tirent plus pendant 8 s. Le gardien de corail ne craint pas le givre. Et l’⚓ ancre écrase le plus gros monstre d’un chemin.',
    vagues:[[8, ['matelot']], [24, ['corail']], [42, ['cochon', 'perroquet', 'matelot']], [64, ['corail', 'crabe', 'singe', 'matelot'], true], [104, ['corail', 'perroquet', 'matelot']], [124, ['cochon', 'corail', 'crabe']], [146, ['corail', 'perroquet', 'singe', 'matelot']], [168, ['corail*', 'cochon', 'crabe', 'perroquet'], true], [212, ['corail', 'singe', 'cochon', 'matelot']], [234, ['corail', 'perroquet', 'crabe*', 'matelot']], [258, ['corail*', 'corail', 'cochon', 'crabe', 'perroquet', 'matelot'], true]] },
  { n:'L’épave hantée', sortes:[3, 4, 1, 2, 5, 6], puits:true, bowling:true, runes:true, monde:2, nouveaux:['fantome', 'anguille'], brume:[1, 3], decor:['cloche'], f:1.28,
    debloque:'Des pirates fantômes invisibles (seule la foudre les voit) et des anguilles qui changent de chemin. La brume cache le haut de deux chemins. La 🔔 cloche du navire montre tous les invisibles.',
    vagues:[[8, ['matelot']], [24, ['fantome']], [42, ['anguille', 'matelot']], [64, ['fantome', 'anguille', 'corail', 'matelot'], true], [104, ['fantome', 'perroquet', 'anguille']], [124, ['corail', 'fantome', 'crabe']], [146, ['anguille', 'anguille', 'fantome', 'matelot']], [168, ['corail*', 'fantome', 'anguille', 'singe'], true], [212, ['fantome', 'fantome', 'cochon', 'anguille']], [234, ['anguille', 'perroquet', 'corail*', 'fantome']], [258, ['fantome*', 'fantome', 'anguille', 'anguille', 'corail', 'matelot'], true]] },
  { n:'L’antre du Kraken', sortes:[3, 4, 1, 2, 5, 6], puits:true, bowling:true, runes:true, monde:2, nouveaux:['ktete'], sable:true, pontons:[5, 9], maree:true, decor:['bordee', 'cloche'], boss:'kraken', f:1.6,
    debloque:'Tout se mélange : sable, pontons, marée. Et au bout… LE KRAKEN, sur les cinq chemins à la fois. Chaque chemin frappe sa partie : abats deux tentacules pour blesser la tête ! 💥 La bordée des canons balaie toute une ligne.',
    vagues:[[8, ['matelot', 'matelot']], [24, ['corail', 'crabe']], [44, ['fantome', 'anguille', 'singe', 'perroquet']], [66, ['corail', 'crabe', 'fantome', 'cochon'], true], [108, ['anguille', 'singe', 'corail', 'perroquet']], [130, ['crabe*', 'fantome', 'corail', 'matelot']], [154, ['corail*', 'anguille', 'fantome', 'crabe', 'singe'], true], [198, ['cochon*', 'crabe', 'fantome', 'perroquet']], [220, ['corail', 'anguille', 'singe', 'matelot']], [246, ['kraken', 'crabe', 'matelot', 'fantome', 'perroquet'], true]] },
];
// ------------------------------------------------------------------------------- hasard à graine
function graine(s) { let a = (s >>> 0) || 1; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
let MID = 0;
const nomTour = t => t.puits ? PUITS.n : t.rune ? `Tour-rune ${EFFET_PAIRE[t.paire].e} niv. ${t.rv}` : `${SORTES[t.v].n} niv. ${t.niv}${t.spe ? ' · ' + SPE[t.v][t.spe].n : ''}${t.et ? ' ' + '★'.repeat(t.et) : ''}`;

// une partie : heros (maelle…), niveau (1-5), o = { graine, force (forceSuiveuse du héros, 1 = débutant) }
// 29/11 (lot 3b) : la vie des monstres (boss et Kraken compris) selon le palier ; PAL_REMPART.k[palier − 1], puis la pente après le dernier cran.
// Réglé au simulateur palier par palier (section 15 de Architecture-des-modes-29-11.md).
const HERO_NIV = { 10:1.2 }, HERO_BOSS = { 10:1.1 }; // réglé au simulateur : bon joueur au palier conseillé ≈ 33-46 %
const PAL_REMPART = { k:[1, 3.2, 5.1, 6.6, 8.8], pente:.9 };
function palierRempart(k) { const T = PAL_REMPART.k; k = Math.max(1, k | 0); return Math.round((T[Math.min(k, T.length) - 1] + PAL_REMPART.pente * Math.max(0, k - T.length)) * 100) / 100; }
function nouvelle(heros, niveau, o) {
  o = o || {}; let L = o.L || NIVEAUX[niveau - 1]; const rng = graine(o.graine || (Date.now() & 0xffffff));
  // 28/11 : le MODE HÉROÏQUE (un niveau déjà gagné, rejoué plus dur) : monstres +80 %, une grosse vague de plus avant la dernière, la difficulté ne baisse jamais
  if (o.heroique) { const v = L.vagues, gs = v.map((w, k) => w[2] ? k : -1).filter(k => k >= 0), der = v[v.length - 1], mod = v[gs.length > 1 ? gs[1] : gs[0]];
    L = Object.assign({}, L, { vagues:[...v.slice(0, -1), [der[0], mod[1].slice(), true], [der[0] + 45, der[1], true]] }); }
  // 29/11 (LOT 3b, la récolte) : avec un PALIER (o.palierK), les monstres suivent le palier et plus le héros (le suivi à 90 % disparaît) ;
  // le héros garde sa force (S.puiss : ses tours frappent plus fort). Sans palier (anciens simulateurs) : l'ancien suivi.
  // 29/11 (lot 3b) : la force de l'Héroïque PAR NIVEAU (×1,8 partout, sauf l'antre du Kraken : 6 % de victoires pour un bon joueur, intenable)
  const hf = o.heroique ? (HERO_NIV[niveau] || 1.8) : 1;
  const fs = o.palierK ? palierRempart(o.palierK) : 1 + R.suivi * Math.max(0, (o.force || 1) - 1), f = L.f * R.pv * (o.pv || 1) * fs * hf; // la maison : les monstres suivent la force du héros (27/11 soir : R.suivi = 90 % du gain au Rempart, 40 % avant : un héros très monté écrasait tout)
  const S = { heros, niveau, L, rng, f, puiss:Math.max(1, o.force || 1), fBoss:fs * (o.pvBoss || 1) * (o.heroique ? (HERO_BOSS[niveau] || R.heroBoss) : 1) /* 29/11 (lot 1) : les boss prennent aussi l'Héroïque */, t:0, energie:R.energieDepart, eAcc:0, rempart:R.rempart, rempartMax:R.rempart,
    cases:Array(NC * NR).fill(null), monstres:[], file:[], des:[], deT:R.deDelai, jauge:0, ultimes:0, bowling:L.bowling ? 1 : 0,
    kills:0, fini:null, fx:[], log:[], effets:{}, vus:{}, puitsGratuit:heros === 'pip', gelPartout:0,
    cristaux:[], ramasses:0, perdus:0, sortT:R.sortDepart, sorts:0, evtT:30, cadeau:null, orage:0, defi:null, murs:[], pieges:[], detours:[], appats:[], besace:[], deObjet:0, appels:0, bati:0, bowlings:0, perteMax:0,
    batiSortes:{}, passes:0, passe:{}, tues:{}, runesBaties:0, speFaites:0, annonce:false, vagueVue:-1,
    heroique:!!o.heroique, decor:(L.decor || []).map(k => ({ k, cd:15 })), mareeCd:L.maree ? 40 : 0, maree:null, encre:null, cloche:0, sauts:0, volesTot:0, noyees:0, tentAbattus:0, amelio:[], am:{}, choix:null, relances:1, besaceMax:R.besaceMax, grandit:{}, adapt:1, adaptOn:o.adapt !== false, vStat:L.vagues.map(() => ({ pertes:0, morts:[], vus:0, finis:0, n:0 })), adaptLog:[] };
  L.vagues.forEach((v, iv) => { S.vStat[iv].n = v[1].length; });
  // 30/11 (lot B) : UN CHEF au milieu de chaque niveau à partir du 2e (dans la 2e grosse vague) : abattu, il laisse une RELIQUE dans le choix de cartes
  if (!L.sansFin && niveau >= 2) { const gs = L.vagues.map((w, k) => w[2] ? k : -1).filter(k => k >= 0), g2 = gs[1];
    if (g2 != null && g2 < L.vagues.length - 1) { L = Object.assign({}, L, { vagues:L.vagues.map((w, k) => k === g2 ? [w[0], [CHEF_M[L.monde || 1] || 'roitroll', ...w[1]], true] : w) }); S.L = L; S.chefV = g2; } }
  S.meteoV = L.vagues.map((v, iv) => tireMeteo(S, iv)); S.meteo = 'clair';
  if (heros === 'aldric') { S.rempart += 3; S.rempartMax += 3; }
  // la file des apparitions : chaque vague se répand sur quelques secondes, chemins au hasard
  // 28/11 (l'utilisateur : « le gobelin passe large » devant une tour niveau 1) : des monstres MOINS SOLIDES mais PLUS NOMBREUX (R.nombre), comme
  // Plants vs Zombies : une tour de base tue un monstre de base sur son chemin ; la difficulté vient du nombre et des chemins à couvrir.
  const NB = +(typeof process !== 'undefined' && process.env && process.env.NB) || R.nombre || 1;
  L.vagues.forEach(([t0, liste], iv) => { const n = Math.max(liste.length, Math.round(liste.length * (iv < 2 ? Math.min(NB, 2) : NB))), /* 27/11 nuit : les 2 premières vagues ×2 seulement, le temps de bâtir */ pas = (iv === L.vagues.length - 1 ? 1.6 : 2.6) * liste.length / n;
    for (let j = 0; j < n; j++) { const m = liste[j % liste.length]; if (j >= liste.length && (/titan|kraken/.test(m) || (MONSTRES[m.replace('*', '')] || {}).chef)) continue; S.file.push({ t:t0 * R.etire + j * pas + rng() * 1.2, m, vague:iv }); } });
  // 27/11 nuit : une vague compte TOUS ses monstres (avec R.nombre, elle en a 3 fois plus que sa liste) ; avant, elle était jugée finie au premier tiers
  S.vStat.forEach((V, iv) => { V.n = S.file.filter(x => x.vague === iv).length; });
  // 28/11 (l'utilisateur : « les premières 30 secondes souples, avec des gobelins, pour s'installer ») : les 2 premières vagues de chaque niveau
  // (et du mode Héroïque) ne sont QUE des gobelins de base, sans le bonus héroïque ni la difficulté qui s'adapte
  S.file.forEach(x => { if (x.vague < 2) { x.m = L.monde === 2 ? 'matelot' : 'gobelin'; x.doux = true; } }); S.fDoux = f / hf;
  S.grosses = L.vagues.map((v, k) => v[2] || k === L.vagues.length - 1 ? k : -1).filter(k => k >= 0); S.annoncees = [];
  S.file.sort((a, b) => a.t - b.t); S.nbVagues = L.vagues.length; S.fin = S.file.length ? S.file[S.file.length - 1].t : 0;
  S.vT = L.vagues.map((v, iv) => Math.min(...S.file.filter(x => x.vague === iv).map(x => x.t)));
  S.reacs = { vapeur:0, electro:0, nuage:0, cristaux:0 }; S.roue = []; S.nuages = []; S.chaine = 0; S.ordreT = 6; S.reserve = {}; S.jc = S.jc || []; // le début de chaque vague (pour les drapeaux)
  savoirDebutR(S, o);
  return S;
}
// =============================================================================================== 📚 LE SAVOIR DE LA GARDE (lot C, 30/11) : les effets au Rempart
// S.savoir = SAVOIR.effets('rempart') (savoir-garde.js) ; vide dans les modes à chances égales (défi du jour).
const svR = (S, k) => (S.savoir && S.savoir[k]) || 0;
function savoirDebutR(S, o) {
  const V = o.savoir; S.savoir = V || null; if (!V || !V.actif) return;
  if (!o.L || !o.L.sansFin) { if (V.aguerri > 1) { S.f *= V.aguerri; S.fBoss *= V.aguerri; S.fDoux *= V.aguerri; S.aguerriSV = V.aguerri; } }
  S.energie += V.energie || 0; S.relances += V.relances || 0; S.deplLibres = V.deplLibres || 0; S.faces = V.faces || 0; S.veteransA = V.veterans || 0;
  S.orCases = (typeof SAVOIR !== 'undefined' ? SAVOIR.chemins(V.chantier, NC) : [[], [2], [0, 4], [0, 2, 4]][V.chantier] || []).map(c => ix(c, 0)).filter(i => !(S.L.pontons || []).includes(i));
}
const caseOr = (S, i) => (S.orCases || []).includes(i);
// les tours de VÉTÉRANS : offertes (sans énergie), posées où le joueur veut
function poseVeteran(S, v, i) { if (!(S.veteransA > 0)) return 'Plus de tour de vétérans.'; if (!SORTES[v] || !sortesOk(S).includes(v)) return 'Pas encore débloqué.'; if (S.cases[i] || i === S.geanteCase) return 'Choisis une case libre.'; if ((S.L.pontons || []).includes(i)) return 'C’est un ponton sur l’eau : pas de tour ici.';
  S.veteransA--; S.cases[i] = { id:++MID, v, niv:1, et:0, cd:.3, paye:0, pw:0 }; S.bati++; log(S, `🎖 Tour de vétérans : ${SORTES[v].n}.`); fx(S, { t:'batit', i }); return null; }
// le DÉPART AVANCÉ : bâtir et monter sans énergie avec le budget, le temps arrêté, puis lancer
function prepBatir(S, v, i) { const P = S.prep; if (!P) return 'Pas de préparation.'; if (S.cases[i]) return 'Choisis une case libre.'; if ((S.L.pontons || []).includes(i)) return 'Pas de tour ici.'; if (P.tours <= 0) return 'Plus de tour à poser : monte les tiennes.'; if (P.niveaux <= 0) return 'Plus de niveau à placer.';
  P.tours--; P.niveaux--; S.cases[i] = { id:++MID, v, niv:1, et:0, cd:.3, paye:0, pw:0 }; fx(S, { t:'batit', i }); return null; }
function prepMonte(S, i, n) { const P = S.prep, t = S.cases[i]; if (!P || !t || !t.v) return 'Choisis une tour.'; n = Math.min(n || 1, P.niveaux); if (n <= 0) return 'Plus de niveau à placer.'; P.niveaux -= n; t.niv += n; fx(S, { t:'monte', i }); return null; }
function prepFin(S) { if (!S.prep) return; const r = S.prep; S.prep = null; log(S, `🚩 Le rempart est prêt${r.niveaux ? ` (${r.niveaux} niveaux non placés)` : ''} : la vague ${(S.vDepart || 0) + 1} part !`); }
// FACE AU CHOIX
function changeFace(S, k, v) { const d = S.des[k]; if (!(S.faces > 0)) return 'Plus de face au choix.'; if (!d) return 'Choisis un dé.'; if (!sortesOk(S).includes(v)) return 'Cette tour n’est pas encore débloquée.'; S.faces--; d.v = v; log(S, `🎯 Face au choix : le dé devient un ${v}.`); return null; }
// MÉTÉO APPRIVOISÉE et PARI DE MOUSTACHE : proposés au début de chaque vague (sans arrêter le jeu, 10 s pour choisir)
function choisirMeteo(S, k) { const C = S.choixMeteo; if (!C || !C.opts.includes(k)) return 'Choisis une des météos proposées.'; S.meteoV[C.iv] = k; S.choixMeteo = null; log(S, `🌦 Météo apprivoisée : la vague ${numVague(S, C.iv)} sera ${METEO[k].e} ${METEO[k].n}.`); return null; }
function parier(S, oui) { const C = S.choixPari; if (!C) return 'Pas de pari.'; S.choixPari = null; if (oui) { S.pari = { iv:C.iv }; log(S, '🐱 Pari de Moustache : aucun monstre ne touchera le rempart pendant cette vague !'); } return null; }
function savoirVague(S, iv) { // appelé quand la vague iv arrive à l'écran
  if (!S.savoir || !S.savoir.actif || S.prep) return;
  if (svR(S, 'meteo') && iv + 1 < S.L.vagues.length + (S.sansFin ? 1 : 0)) { const T = ['clair', 'pluie', 'froid', 'canicule'], cur = (S.meteoV || [])[iv + 1] || 'clair', n = svR(S, 'meteo') >= 3 ? 4 : svR(S, 'meteo') + 1;
    S.choixMeteo = { iv:iv + 1, opts:[cur, ...T.filter(x => x !== cur).sort(() => S.rng() - .5)].slice(0, n), t:10 }; fx(S, { t:'choixMeteo' }); }
  if (svR(S, 'pari')) { S.choixPari = { iv, t:10 }; fx(S, { t:'choixPari' }); }
  if (svR(S, 'dore') && numVague(S, iv) % svR(S, 'dore') === 0) S.doreProchain = true;
}
// LA TOUR GÉANTE (sommet du Bâtisseur)
const GEANTE_NIV = 8;
function geantePossible(S, a, b) { if (!svR(S, 'geante') || S.geanteFaite) return false; const ta = S.cases[a], tb = S.cases[b];
  return !!(ta && tb && ta.v && tb.v && a !== b && ta.niv >= GEANTE_NIV && tb.niv >= GEANTE_NIV && voisins(a).includes(b)); }
const geantesDe = (S, a) => S.cases.map((t, b) => geantePossible(S, a, b) ? b : -1).filter(b => b >= 0);
function geante(S, a, b) { if (!geantePossible(S, a, b)) return `Il faut deux tours voisines de niveau ${GEANTE_NIV} ou plus (une fois par partie).`;
  const ta = S.cases[a], tb = S.cases[b]; ta.geante = true; ta.niv = Math.max(ta.niv, tb.niv) + 2; ta.et = Math.max(ta.et || 0, tb.et || 0); ta.spe = ta.spe || tb.spe;
  S.cases[b] = null; S.geanteCase = b; S.geanteDe = a; S.geanteFaite = true; S.piedT = 6; S.monstres.forEach(m => { if (m.tient === b) m.tient = null; });
  log(S, `🏰 LA TOUR GÉANTE se dresse (niveau ${ta.niv}) : elle tire sur 3 chemins !`); fx(S, { t:'geante', i:a, b }); return null; }
function piedGeante(S) { const i = S.cases.findIndex(t => t && t.geante); if (i < 0) return; S.piedT = (S.piedT || 6) - PAS; if (S.piedT > 0) return; S.piedT = 6;
  const L = S.monstres.filter(m => atteint(m) && Math.abs(m.c - i % NC) <= 1 && m.y <= HAUT - .5).sort((a, b) => a.y - b.y); const m = L[0]; if (!m) { S.piedT = 1; return; }
  fx(S, { t:'pied', i, id:m.id }); log(S, `🦶 La tour géante écrase ${M(m).n} d’un coup de pied !`); frappe(S, m, M(m).boss ? m.pvMax * (M(m).fleau ? .03 : .06) : m.elite ? m.pvMax * .3 : m.pv + 1, { perce:true, voit:true }); }
// LE DÉ FOU (sommet du Joueur de dés) : une fois par vague
const deFouPret = S => !!svR(S, 'deFou') && !S.fini && !S.prep && S.vagueVue >= 0 && S.deFouV !== S.vagueVue;
function deFou(S, face) {
  if (!deFouPret(S)) return 'Le dé fou attend la prochaine vague.'; S.deFouV = S.vagueVue; face = face || 1 + Math.floor(S.rng() * 6); S.deFous = (S.deFous || 0) + 1;
  const fm = forceMoy(S), vis = () => S.monstres.filter(m => atteint(m) && m.y <= HAUT);
  if (face === 1) { S.danseT = 4; log(S, '💃 Dé fou : les monstres dansent 4 secondes !'); }
  else if (face === 2) { for (let k = 0; k < 6; k++) { const L = vis(); if (!L.length) break; const m = L[Math.floor(S.rng() * L.length)]; fx(S, { t:'mini', id:m.id }); frappe(S, m, fm * 3, { voit:true }); } log(S, '🏹 Dé fou : une pluie de mini-tours !'); }
  else if (face === 3) { const m = vis().sort((a, b) => b.pv - a.pv)[0]; if (m) { fx(S, { t:'boulet', id:m.id }); frappe(S, m, (M(m).boss ? m.pvMax * .12 : m.pvMax * .3) + fm * 5, { perce:true, voit:true }); } log(S, '🐱 Dé fou : Moustache en boulet de canon !'); }
  else if (face === 4) { vis().filter(m => !M(m).boss && !M(m).fixe).sort((a, b) => a.y - b.y).slice(0, 3).forEach(m => { m.envers = 4; fx(S, { t:'envers', id:m.id }); }); log(S, '🔄 Dé fou : trois monstres changent de camp !'); }
  else if (face === 5) { S.trampo = 1; log(S, '🤸 Dé fou : le rempart devient un trampoline pour le prochain monstre.'); }
  else { S.x2T = 6; log(S, '✨ Dé fou : tous tes dégâts ×2 pendant 6 secondes !'); }
  fx(S, { t:'defou', face }); return null;
}
const log = (S, t) => { const l = `${S.t.toFixed(0)} s · ${t}`; S.log.unshift(l); if (S.log.length > 160) S.log.length = 160; (S.jc = S.jc || []).push(l); if (S.jc.length > 5000) S.jc.splice(0, S.jc.length - 5000); }; // 30/11 (lot B) : S.jc = le journal COMPLET, dans l'ordre, pour le carnet
const fx = (S, e) => { S.fx.push(e); };
const ix = (c, r) => r * NC + c;
const voisins = i => { const c = i % NC, r = Math.floor(i / NC), L = []; if (c > 0) L.push(i - 1); if (c < NC - 1) L.push(i + 1); if (r > 0) L.push(i - NC); if (r < NR - 1) L.push(i + NC); return L; };
const sortesOk = S => S.L.sortes;
const tourDe = (S, i) => S.cases[i];

// ---------------------------------------------------------------------- actions du joueur (renvoient un message d'erreur, ou rien si c'est fait)
function prixDe(S, v) { return v === 'puits' ? (S.puitsGratuit ? 0 : PUITS.prix) : SORTES[v].prix; }
function batir(S, v, i) {
  if (S.fini) return 'Le niveau est fini.';
  if (v === 'puits' ? !S.L.puits : !sortesOk(S).includes(v)) return 'Pas encore débloqué.';
  if (S.cases[i]) return 'Cette case est prise.'; if ((S.L.pontons || []).includes(i)) return 'C’est un ponton sur l’eau : pas de tour ici.'; if (i === S.geanteCase) return 'La tour géante occupe cette case.';
  const p = caseOr(S, i) && v !== 'puits' ? 0 : prixDe(S, v); if (S.energie < p) return `Il faut ${p} ◆.`; // lot C : la case dorée du Chantier en plus est gratuite
  S.energie -= p; if (v === 'puits') S.puitsBatis = (S.puitsBatis || 0) + 1; else { S.bati++; S.batiSortes[v] = (S.batiSortes[v] || 0) + 1; }
  if (v === 'puits') { S.cases[i] = { id:++MID, puits:true, acc:0, paye:p }; S.puitsGratuit = false; log(S, '🔮 Puits de runes bâti.'); }
  else { S.cases[i] = { id:++MID, v, niv:1, et:0, cd:0.3, paye:p, pw:Math.max(0, ...S.cases.filter(x => x && x.v === v && !x.puits && !x.rune).map(x => x.pw || 0)) }; /* 28/11 : une tour neuve attend la même recharge que ses sœurs */ log(S, `${SORTES[v].e} ${SORTES[v].n} bâtie.`); }
  fx(S, { t:'batit', i });
}
function deplacer(S, a, b) {
  if (S.fini) return 'Le niveau est fini.'; const t = S.cases[a];
  if (!t) return 'Pas de tour ici.'; if (S.cases[b] || b === S.geanteCase) return 'Choisis une case libre.'; if ((S.L.pontons || []).includes(b)) return 'C’est un ponton sur l’eau : pas de tour ici.'; if (t.geante) return 'La tour géante est bien trop lourde à déplacer.';
  if (S.deplLibres > 0) { S.deplLibres--; log(S, `🔨 Maçon pressé : déplacement gratuit (il en reste ${S.deplLibres}).`); } else { if (S.energie < 1) return 'Déplacer coûte 1 ◆.'; S.energie -= 1; } S.cases[b] = t; S.cases[a] = null; fx(S, { t:'batit', i:b }); log(S, `↔ ${nomTour(t)} déplacée.`);
}
// 29/11 (demande de l'utilisateur) : ÉCHANGER deux tours (glisser-déposer d'une tour sur une autre), même prix qu'un déplacement : 1 ◆
function echanger(S, a, b) {
  if (S.fini) return 'Le niveau est fini.'; const ta = S.cases[a], tb = S.cases[b];
  if (!ta || !tb || a === b) return 'Il faut deux tours pour les échanger.'; if (ta.geante || tb.geante) return 'La tour géante est bien trop lourde à déplacer.';
  if (S.deplLibres > 0) { S.deplLibres--; log(S, `🔨 Maçon pressé : échange gratuit (il en reste ${S.deplLibres}).`); } else { if (S.energie < 1) return 'Échanger coûte 1 ◆.'; S.energie -= 1; } S.cases[a] = tb; S.cases[b] = ta; S.monstres.forEach(m => { if (m.tient === a) m.tient = b; else if (m.tient === b) m.tient = a; });
  fx(S, { t:'batit', i:a }); fx(S, { t:'batit', i:b }); log(S, `⇄ ${nomTour(ta)} et ${nomTour(tb)} échangent leur place.`); return null;
}
function demolir(S, i) {
  const t = S.cases[i]; if (!t) return 'Pas de tour ici.';
  const r = Math.floor((t.paye || 0) / 2) + 2 * svR(S, 'macon'); S.energie += r; S.cases[i] = null; if (t.geante) { S.geanteCase = null; S.geanteDe = null; } S.monstres.forEach(m => { if (m.tient === i) m.tient = null; }); fx(S, { t:'demolit', i }); log(S, `🔨 ${nomTour(t)} démolie (+${r} ◆).`);
  return null;
}
const rendDemolir = t => Math.floor((t.paye || 0) / 2);
// un dé sur une tour de sa face : +1 niveau (au niveau 4 : une étoile ★ qui renforce aussi le pouvoir)
function poserDe(S, k, i) {
  if (S.fini) return 'Le niveau est fini.'; const d = S.des[k], t = S.cases[i];
  if (!d) return 'Choisis un dé.'; if (!t || t.puits || t.rune) return 'Un dé se pose sur une tour de sa face.';
  if (t.v !== d.v && !d.or && !(S.effets.or > 0)) return `Ce dé de ${d.v} fait monter une ${SORTES[d.v].n.toLowerCase()}.`;
  const cn = coutDe(t); if (S.energie < cn) return `Monter au niveau ${t.niv + 1} : il faut aussi ${cn} ◆.`;
  S.des.splice(k, 1); S.energie -= cn; const ev = eveil(t);
  t.niv += d.dore ? 2 : 1; log(S, `⬆ ${nomTour(t)}${cn ? ` (${cn} ◆)` : ''}${d.dore ? ' (🌟 dé doré : +2)' : ''}.`); if (eveil(t) > ev) { fx(S, { t:'eveil', i }); log(S, `🌟 ${SORTES[t.v].n} s’éveille (niveau ${t.niv}) : +25 % !`); }
  fx(S, { t:'monte', i });
  if (S.heros === 'gorm') voisins(i).forEach(x => { if (S.cases[x]) S.cases[x].echo = 10; });
}
// une PAIRE de dés : une Tour-rune sur une case libre, ou +1 niveau sur une Tour-rune de la même valeur
function poserPaire(S, k1, k2, i) {
  // 30/11 (LOT B, l'utilisateur : « la paire doit devenir beaucoup plus simple ») : plus de Tour-rune. Deux dés pareils = +2 niveaux d'une tour
  // de leur face, pour le prix d'un seul niveau. Les tours qui peuvent la prendre s'allument (écran).
  if (S.fini) return 'Le niveau est fini.';
  const a = S.des[k1], b = S.des[k2]; if (!a || !b || k1 === k2) return 'Choisis deux dés.'; if (a.v !== b.v || a.or || b.or) return 'Il faut deux dés pareils.';
  const t = S.cases[i]; if (!t || t.puits || t.rune || t.v !== a.v) return `Une paire de ${a.v} fait monter une ${SORTES[a.v].n.toLowerCase()} de deux niveaux.`;
  const cn = coutDe(t); if (S.energie < cn) return `Il faut ${cn} ◆.`;
  [k1, k2].sort((x, y) => y - x).forEach(k => S.des.splice(k, 1)); S.energie -= cn; const ev = eveil(t);
  t.niv += 2; S.paires = (S.paires || 0) + 1; S.runesBaties = S.paires; log(S, `🎲🎲 Paire : ${nomTour(t)} (+2 niveaux${cn ? `, ${cn} ◆` : ''}).`);
  if (eveil(t) > ev) { fx(S, { t:'eveil', i }); log(S, `🌟 ${SORTES[t.v].n} s’éveille : +25 % !`); }
  fx(S, { t:'paire', i }); if (S.heros === 'gorm') voisins(i).forEach(x => { if (S.cases[x]) S.cases[x].echo = 10; });
}
// les paires possibles maintenant : [{ v, k1, k2 }] (deux dés pareils de la réserve, pas des dés d'or)
function paires(S) { const L = []; S.des.forEach((d, k) => { if (d.or || L.some(p => p.v === d.v)) return; const j = S.des.findIndex((x, j) => j > k && !x.or && x.v === d.v); if (j > 0) L.push({ v:d.v, k1:k, k2:j }); }); return L; }
// 30/11 (LOT B) : FUSION à distance : deux tours pareilles (même sorte, même niveau), n'importe où : celle qu'on lâche disparaît, l'autre monte d'un niveau
function fusionner(S, a, b) {
  if (S.fini) return 'Le niveau est fini.'; const ta = S.cases[a], tb = S.cases[b];
  if (!ta || !tb || a === b || ta.puits || tb.puits || ta.rune || tb.rune) return 'Il faut deux tours.';
  if (ta.v !== tb.v || ta.niv !== tb.niv) return 'On fusionne deux tours de la même sorte et du même niveau.'; if (ta.geante || tb.geante) return 'La tour géante ne fusionne plus.';
  const ev = eveil(tb); S.cases[a] = null; tb.niv++; tb.et = Math.max(tb.et || 0, ta.et || 0); if (!tb.spe && ta.spe) tb.spe = ta.spe; tb.paye = (tb.paye || 0) + (ta.paye || 0);
  S.monstres.forEach(m => { if (m.tient === a) m.tient = null; }); S.fusions = (S.fusions || 0) + 1;
  fx(S, { t:'fusion', a, i:b }); log(S, `🔗 Fusion : ${nomTour(tb)}.`); if (eveil(tb) > ev) fx(S, { t:'eveil', i:b }); return null;
}
const fusionsDe = (S, i) => { const t = S.cases[i]; if (!t || !t.v) return []; return S.cases.map((x, j) => x && j !== i && x.v === t.v && x.niv === t.niv && !x.puits && !x.rune ? j : -1).filter(j => j >= 0); };
// jeter un dé (s'il ne sert à rien) : +1 ◆, et la place se libère pour le suivant
function jeterDe(S, k) { if (!S.des[k]) return 'Pas de dé.'; S.des.splice(k, 1); S.energie += 1; log(S, '🎲 Dé jeté (+1 ◆).'); }
// le dé bowling : il roule sur tout un chemin, du rempart vers le haut
function bowling(S, c) {
  if (S.fini) return 'Le niveau est fini.'; if (!S.bowling) return 'Plus de dé bowling dans ce niveau.';
  S.bowling--; S.bowlings++; fx(S, { t:'bowling', c }); log(S, `🎳 Dé bowling sur le chemin ${c + 1} !`);
  S.monstres.filter(m => m.c === c && atteint(m)).forEach(m => frappe(S, m, M(m).boss ? R.bowling * 2 : R.bowling * S.f * 2, { perce:true, voit:true, src:'bowling' }));
}
// l'Ultime du héros
function ultime(S) {
  if (S.fini) return 'Le niveau est fini.'; if (S.jauge < R.jaugeMax) return 'La jauge n’est pas pleine.';
  S.jauge = 0; S.ultimes++; const h = S.heros, vivants = S.monstres.filter(atteint), F = S.f * 10;
  const tetes = () => { const L = []; for (let c = 0; c < NC; c++) { const x = vivants.filter(m => m.c === c).sort((a, b) => a.y - b.y)[0]; if (x) L.push(x); } return L; };
  if (h === 'maelle') { const m = vivants.sort((a, b) => a.y - b.y)[0]; if (m) frappe(S, m, F * 8, { perce:true, voit:true }); S.effets.rapide = 5; }
  else if (h === 'gorm') { tetes().forEach(m => frappe(S, m, F * 4, { perce:true, voit:true })); S.effets.cri = 6; }
  else if (h === 'aldric') { vivants.forEach(m => frappe(S, m, F * 2.2, { perce:true, voit:true })); S.rempart = Math.min(S.rempartMax, S.rempart + 3); }
  else if (h === 'pip') { vivants.forEach(m => { if (!M(m).boss) m.racine = 4; frappe(S, m, F * 1.5, { perce:true, voit:true }); }); }
  else if (h === 'oria') { tetes().forEach(m => frappe(S, m, F * 2.5, { perce:true, voit:true })); S.energie += 2; }
  else if (h === 'zephine') { vivants.forEach(m => { if (!M(m).boss) m.y = Math.min(HAUT, m.y + 2); frappe(S, m, F * 1.8, { perce:true, voit:true }); }); }
  fx(S, { t:'ultime', h }); log(S, `⚡ Ultime : ${HEROS_R[h].ultime} !`);
}
// le pouvoir d'une tour : 28/11 (l'utilisateur ne dépasse presque jamais le niveau 4 en une partie) dès le NIVEAU 2, à toucher, recharge 20 s ;
// plus petit aux niveaux 2-3 (×0,6), entier au niveau 4, et chaque étoile ★ le renforce encore (+10 %)
const pouvoirPret = t => !!t && !t.puits && !t.rune && t.niv >= R.pouvoirNiv && !(t.pw > 0);
function pouvoir(S, i) {
  const t = S.cases[i]; if (!t || t.puits || t.rune || t.niv < R.pouvoirNiv) return `Le pouvoir arrive au niveau ${R.pouvoirNiv}.`; if (t.pw > 0) return 'Le pouvoir se recharge.';
  const k = (t.niv >= R.nivMax ? 1 : .6) * (1 + .1 * (t.et || 0));
  // 28/11 (l'utilisateur : « les pouvoirs sur chaque tour, ça va être un peu cheater ») : UNE recharge par sorte de tour, partagée par toutes les tours de cette sorte
  S.cases.forEach(x => { if (x && !x.puits && !x.rune && x.v === t.v) x.pw = rechargePw(S); });
  const c = i % NC, dg = degat(S, t, i) * 3 * k, chemin = S.monstres.filter(m => m.c === c && atteint(m));
  if (t.v === 1) S.monstres.filter(atteint).forEach(m => { if (!M(m).boss) m.racine = Math.max(m.racine, t.niv >= R.nivMax ? 1.5 : 1); else m.lent = Math.max(m.lent, 1.5); if (m.c === c) frappe(S, m, dg / 3, { voit:true }); });
  else if (t.v === 2) chemin.forEach(m => { frappe(S, m, dg / 3, { voit:true }); if (!M(m).antiPoison) m.poison = { dps:dg / 2, t:5 }; });
  else if (t.v === 3) chemin.forEach(m => { m.marque = 4; for (let n = 0; n < 4; n++) frappe(S, m, dg / 3, { voit:true }); });
  else if (t.v === 4) chemin.forEach(m => frappe(S, m, dg, { voit:true, perce:true }));
  else if (t.v === 5) S.monstres.filter(atteint).forEach(m => frappe(S, m, dg / 2, { voit:true }));
  else chemin.forEach(m => frappe(S, m, dg * 1.5, { voit:true, perce:true }));
  // 30/11 (lot B) : les pouvoirs élémentaires portent leur élément (la Salve, dans le bon ordre, fait tourner la roue)
  const el = ELEM[t.v]; if (el) S.monstres.filter(m => atteint(m) && (t.v === 1 || t.v === 5 || m.c === c)).forEach(m => element(S, m, el, dg / 2));
  S.pouvoirs = (S.pouvoirs || 0) + 1; fx(S, { t:'pouvoir', i, v:t.v }); log(S, `✦ ${POUVOIRS[t.v].n} !`);
}

// 27/11 soir (retour de l'utilisateur : « l'énergie monte à 40 sans usage ») : l'énergie sert aussi à MONTER une tour (plus cher qu'un dé)
// et à ACHETER un dé (le moins cher, pour garder l'intérêt des dés). Prix pour monter : prix de la tour × niveau visé (étoile : × 5).
const PRIX_DE = 6;
const prixMonter = (t, S) => !t || t.puits || t.rune ? 0 : Math.max(1, SORTES[t.v].prix * (t.niv + 1) - (S && S.am && S.am.fondations ? 2 : 0));
// 30/11 (lot B) : l'ÉTOILE de maîtrise (niveau 4 et plus, 5 au plus) s'achète à l'énergie ; les dés, eux, font toujours monter le niveau
const prixEtoile = (t, S) => !t || t.puits || t.rune || t.niv < R.nivMax || (t.et || 0) >= R.etoileMax ? 0 : Math.max(1, SORTES[t.v].prix * 5 - (S && S.am && S.am.fondations ? 2 : 0));
function monterEnergie(S, i, etoile) {
  if (S.fini) return 'Le niveau est fini.'; const t = S.cases[i], p = etoile ? prixEtoile(t, S) : prixMonter(t, S); if (!p) return etoile ? 'Pas d’étoile possible ici (niveau 4, 5 étoiles au plus).' : 'Cette tour ne monte pas.';
  if (S.energie < p) return `Il faut ${p} ◆.`; S.energie -= p; t.paye = (t.paye || 0) + Math.round(p / 2); const ev = eveil(t);
  if (!etoile) { t.niv++; log(S, `⬆ ${nomTour(t)} (${p} ◆).`); if (eveil(t) > ev) fx(S, { t:'eveil', i }); } else { t.et = (t.et || 0) + 1; log(S, `★ ${nomTour(t)} (${p} ◆).`); }
  fx(S, { t:'monte', i }); if (S.heros === 'gorm') voisins(i).forEach(x => { if (S.cases[x]) S.cases[x].echo = 10; });
}
function acheterDe(S) {
  if (S.fini) return 'Le niveau est fini.'; if (S.des.length >= R.desMax) return 'Ta réserve de dés est pleine.'; if (S.energie < PRIX_DE) return `Un dé coûte ${PRIX_DE} ◆.`;
  S.energie -= PRIX_DE; const v = tireDe(S); S.des.push({ id:++MID, v }); fx(S, { t:'de', v }); log(S, `🎲 Dé acheté (${PRIX_DE} ◆).`);
}
// 27/11 soir : RAMASSER une rune ◆ (toucher avant qu'elle s'éteigne)
function ramasser(S, id) {
  const k = S.cristaux.findIndex(x => x.id === id); if (k < 0) return 'Trop tard : elle s’est éteinte.';
  const x = S.cristaux.splice(k, 1)[0]; S.energie = Math.min(R.energieMax, S.energie + x.v); S.ramasses++; fx(S, { t:'ramasse', id, v:x.v, c:x.c, y:x.y });
}
function jaillit(S, c, y, v) { y = Math.min(y, HAUT - 1.6); /* 28/11 : jamais hors de l'écran, en haut */ S.cristaux.push({ id:++MID, c, y, v, t:R.cristalVie }); fx(S, { t:'cristal' }); }
// 27/11 soir : APPELER LA VAGUE en avance (entre deux vagues) : bonus ◆ = secondes gagnées / 2 (8 au plus) + un peu de jauge d'Ultime
function appelInfo(S) {
  if (S.fini || !S.file.length) return null; const iv = S.file[0].vague, t0 = Math.min(...S.file.filter(x => x.vague === iv).map(x => x.t)), gain = t0 - S.t;
  if (gain < R.appelMin) return null; return { vague:iv, gain, bonus:Math.min(R.appelMax, Math.floor(gain / 2)), jauge:Math.min(2, Math.floor(gain / 6)) };
}
function appelVague(S) {
  const A = appelInfo(S); if (!A) return 'La vague arrive déjà.';
  S.file.forEach(x => { x.t -= A.gain; }); S.vT = S.vT.map((t, k) => k >= A.vague ? t - A.gain : t); S.fin -= A.gain;
  S.energie = Math.min(R.energieMax, S.energie + A.bonus); S.jauge = Math.min(R.jaugeMax, S.jauge + A.jauge); S.appels++;
  fx(S, { t:'appel', bonus:A.bonus }); log(S, `⏩ Vague appelée en avance (+${A.bonus} ◆).`);
}
// 28/11 (idée de l'utilisateur, façon Vampire Survivors) : LA BESACE. Après chaque grosse vague, un dé à lancer ; sa face donne un OBJET DE CONTRÔLE
// rangé dans la besace (2 places). On le pose au doigt sur le plateau. Le 6 est un joker (on choisit l'objet en le posant).
const OBJETS = {
  givre:{ f:1, e:'🧊', n:'Piège de givre', d:'Posé sur un chemin : le premier monstre qui passe dessus reste gelé 4 s (le boss est ralenti).' },
  epines:{ f:2, e:'🌵', n:'Piège d’épines', d:'Posé sur un chemin : pendant 12 s, chaque monstre qui le traverse est blessé et ralenti.' },
  barricade:{ f:3, e:'🧱', n:'Barricade', d:'Un mur sur un chemin : il bloque les monstres 6 s (le boss passe, ralenti).' },
  repousse:{ f:4, e:'💨', n:'Souffle', d:'Les monstres du chemin touché remontent de 2 cases (le boss d’une demi-case).' },
  detour:{ f:5, e:'↪️', n:'Détour', d:'Les monstres du chemin touché passent sur le chemin voisin le mieux défendu, et ceux qui arrivent dans les 8 s aussi.' },
  appat:{ f:6, e:'🥩', n:'Appât', d:'Posé sur un chemin pendant 6 s : les monstres à 3 cases ou moins (sauf le boss) viennent sur ce chemin, même ceux qui arrivent. Regroupe-les sous tes meilleures tours.' },
};
const FACE_OBJET = ['', 'givre', 'epines', 'barricade', 'repousse', 'detour', 'joker'];
function lancerObjet(S) {
  if (S.fini) return 'Le niveau est fini.'; if (!S.deObjet) return 'Pas de dé à lancer : il en vient un après chaque grosse vague.';
  if (S.besace.length >= S.besaceMax) return 'Ta besace est pleine : pose d’abord un objet.';
  const f = 1 + Math.floor(S.rng() * 6), k = FACE_OBJET[f]; S.deObjet--; S.besace.push({ id:++MID, k, f });
  log(S, `🎒 Dé de la besace : ${f} → ${k === 'joker' ? '🃏 joker (au choix)' : OBJETS[k].e + ' ' + OBJETS[k].n}.`); fx(S, { t:'objet', f, k }); return null;
}
// mieux défendu = plus de dégâts par seconde des tours du chemin
const forceChemin = (S, c) => { let x = 0; for (let r = 0; r < NR; r++) { const t = S.cases[ix(c, r)]; if (t && !t.puits && !t.rune) x += degat(S, t, ix(c, r)) / cadence(S, t, ix(c, r)); } return x; };
function voisinFort(S, c) { const v = [c - 1, c + 1].filter(x => x >= 0 && x < NC); return v.sort((a, b) => forceChemin(S, b) - forceChemin(S, a))[0]; }
function poserObjet(S, n, c, y, choix) {
  if (S.fini) return 'Le niveau est fini.'; const o = S.besace[n]; if (!o) return 'Choisis un objet de la besace.';
  const k = o.k === 'joker' ? choix : o.k; if (!OBJETS[k]) return 'Choisis l’objet du joker.';
  c = Math.max(0, Math.min(NC - 1, Math.round(c))); y = Math.max(0.3, Math.min(HAUT, y)); const vivants = S.monstres.filter(atteint);
  if (k === 'givre' || k === 'epines') S.pieges.push({ id:++MID, k, c, y, t:k === 'givre' ? 40 : 12 });
  else if (k === 'barricade') S.murs.push({ c, y, t:6, k:'barricade' });
  else if (k === 'repousse') vivants.filter(m => m.c === c && !M(m).fixe).forEach(m => { m.y = Math.min(HAUT, m.y + (M(m).boss ? .5 : 2)); });
  else if (k === 'detour') { const v = voisinFort(S, c); S.detours.push({ c, v, t:8 }); vivants.filter(m => m.c === c && !M(m).boss).forEach(m => { m.c = v; }); }
  else if (k === 'appat') { vivants.filter(m => !M(m).boss && Math.abs(m.y - y) <= 3).forEach(m => { m.c = c; }); S.appats.push({ id:++MID, c, y, t:6 }); } // 28/11 soir : il reste 6 s, visible, et attire ceux qui arrivent
  S.besace.splice(n, 1); S.objets = (S.objets || 0) + 1; if (S.am.besheros) { S.jauge = Math.min(R.jaugeMax, S.jauge + 2); S.sortT = Math.max(0, S.sortT - 5); }
  fx(S, { t:'pose', k, c, y, v:k === 'detour' ? S.detours[S.detours.length - 1].v : null }); log(S, `${OBJETS[k].e} ${OBJETS[k].n} posé${k === 'barricade' ? 'e' : ''} (chemin ${c + 1}).`); return null;
}
// 28/11 (idée de l'utilisateur : « des choses qui pop de temps en temps pour garder le joueur à l'affût ») : LES ÉVÉNEMENTS.
// Un toutes les 25-40 s comptées hors grosses vagues (≈ 1 par minute en tout) (le premier vers 30 s), jamais pendant une grosse vague ; jamais deux fois le même de suite.
const EVTS = {
  moustache:{ e:'🐈', n:'Moustache et sa bourse', d:'Touche-le avant qu’il parte : de l’énergie ou un dé de besace.', cadeau:4 },
  aigle:{ e:'🦅', n:'L’aigle messager', d:'Touche-le : un dé d’or 🌟 qui fait monter n’importe quelle tour.', cadeau:5 },
  dore:{ e:'🪙', n:'Le gobelin doré', d:'Il fonce ! Abats-le pour une pluie de ◆ (il ne frappe pas le rempart).' },
  orage:{ e:'🌩', n:'L’orage', d:'15 s : la foudre frappe des monstres au hasard ; une tour touchée tire deux fois plus vite.' },
  charge:{ e:'🐗', n:'La charge', d:'Un chef sanglier fonce sur le chemin marqué ▼ : une barricade ou un piège l’arrête !' },
  defi:{ e:'🎯', n:'Le défi du marchand', d:'Abats 10 monstres en 20 s : un dé de besace.' },
  destin:{ e:'🎲', n:'Le dé du destin', d:'Touche-le pour le lancer ! 5-6 : tes tours frappent +40 % pendant 15 s · 3-4 : +10 ◆ · 1-2 : trois gobelins de plus.', cadeau:6 },
  etoile:{ e:'⭐', n:'L’étoile filante', d:'Touche-la : ton Ultime se remplit d’un coup.', cadeau:4 },
};
const grosseEnCours = S => S.grosses.some(k => S.t >= S.vT[k] - 8 && !(S.vStat[k] && S.vStat[k].fait));
function lanceEvt(S) {
  // 28/11 : le défi du marchand seulement s'il y a assez de monstres à abattre (pas pendant une accalmie)
  const aVenir = S.monstres.filter(atteint).length + S.file.filter(x => x.t < S.t + 16).length;
  const L = Object.keys(EVTS).filter(k => k !== S.dernierEvt && (k !== 'defi' || aVenir >= 14)), k = L[Math.floor(S.rng() * L.length)], c = Math.floor(S.rng() * NC); S.dernierEvt = k; S.evts = (S.evts || 0) + 1;
  if (EVTS[k].cadeau) S.cadeau = { id:++MID, k, t:EVTS[k].cadeau, max:EVTS[k].cadeau, y:.2 + S.rng() * .3 };
  else if (k === 'dore') { S.file.push({ t:S.t + .5, m:'dore', c, vague:-1 }); S.file.sort((a, b) => a.t - b.t); }
  else if (k === 'charge') { S.file.push({ t:S.t + 4, m:'sanglier*', c, vague:-1, charge:true }); S.file.sort((a, b) => a.t - b.t); }
  else if (k === 'orage') { S.orage = 15; S.orageAcc = 0; }
  else if (k === 'defi') S.defi = { t:20, k0:S.kills, but:10 };
  fx(S, { t:'evt', k, c }); log(S, `${EVTS[k].e} ${EVTS[k].n} !`);
}
function eclair(S) { const v = S.monstres.filter(atteint); if (v.length) { const m = v[Math.floor(S.rng() * v.length)]; frappe(S, m, S.f * 25, { perce:true, voit:true }); fx(S, { t:'eclair', id:m.id }); }
  if (S.rng() < .35) { const L = S.cases.map((t, i) => t && !t.puits && !t.rune ? i : -1).filter(i => i >= 0); if (L.length) { const i = L[Math.floor(S.rng() * L.length)]; S.cases[i].surch = 6; fx(S, { t:'surcharge', i }); } } }
function evenements(S) {
  if (S.cadeau) { S.cadeau.t -= PAS; if (S.cadeau.t <= 0) { fx(S, { t:'cadeauPerdu', k:S.cadeau.k }); S.cadeau = null; } }
  if (S.orage > 0) { S.orage -= PAS; S.orageAcc += PAS; if (S.orageAcc >= 1.5) { S.orageAcc = 0; eclair(S); } }
  if (S.defi) { S.defi.t -= PAS; if (S.kills - S.defi.k0 >= S.defi.but) { S.deObjet++; fx(S, { t:'defiOk' }); log(S, '🎯 Défi réussi : un dé de besace !'); S.defi = null; }
    else if (S.defi.t <= 0) { fx(S, { t:'defiRate' }); S.defi = null; } }
  if (S.cadeau || S.orage > 0 || S.defi || grosseEnCours(S) || S.t > S.fin) return;
  S.evtT -= PAS; if (S.evtT <= 0) { lanceEvt(S); S.evtT = 25 + S.rng() * 15; }
}
function toucherCadeau(S) {
  const x = S.cadeau; if (!x || S.fini) return null; S.cadeau = null; const r = { k:x.k };
  if (x.k === 'moustache') { if (S.rng() < .5) { S.energie = Math.min(R.energieMax, S.energie + 10); r.txt = '+10 ◆'; } else { S.deObjet++; r.txt = 'un dé de besace 🎲'; } }
  else if (x.k === 'aigle') { if (S.des.length < R.desMax) { S.des.push({ id:++MID, v:0, or:true }); r.txt = 'un dé d’or 🌟 : il monte n’importe quelle tour'; } else { S.energie = Math.min(R.energieMax, S.energie + 10); r.txt = '+10 ◆ (réserve de dés pleine)'; } }
  else if (x.k === 'etoile') { S.jauge = R.jaugeMax; r.txt = 'ton Ultime est plein !'; }
  else if (x.k === 'destin') { const f = 1 + Math.floor(S.rng() * 6); r.f = f;
    if (f >= 5) { S.effets.destin = 15; r.txt = 'tes tours frappent +40 % pendant 15 s !'; }
    else if (f >= 3) { S.energie = Math.min(R.energieMax, S.energie + 10); r.txt = '+10 ◆'; }
    else { for (let j = 0; j < 3; j++) S.file.push({ t:S.t + 1 + j * .8, m:'gobelin', vague:-1 }); S.file.sort((a, b) => a.t - b.t); r.txt = 'trois gobelins de plus… courage !'; r.mal = true; } }
  log(S, `${EVTS[x.k].e} ${EVTS[x.k].n}${r.f ? ' (' + r.f + ')' : ''} : ${r.txt}`); return r;
}
// 27/11 soir : le SORT du héros posé au doigt (c = chemin 0-4, y = hauteur en cases)
function sort(S, c, y) {
  if (S.fini) return 'Le niveau est fini.'; if (S.sortT > 0) return `Le sort se recharge (${Math.ceil(S.sortT)} s).`;
  c = Math.max(0, Math.min(NC - 1, Math.round(c))); y = Math.max(0.3, Math.min(HAUT, y));
  const h = S.heros, F = S.f * 10, vivants = S.monstres.filter(atteint), pres = (m, r) => Math.hypot(m.c - c, m.y - y) <= r;
  S.sortT = S.am.sortrapide ? 20 : R.sortRecharge; S.sorts++; const frappe0 = frappeBase, frappe = (S, m, dg, o) => frappe0(S, m, dg, Object.assign({}, o, { src:'sort' }));
  if (h === 'maelle') vivants.filter(m => pres(m, 1.4)).forEach(m => frappe(S, m, F * 1.8, { perce:true }));
  else if (h === 'gorm') vivants.filter(m => m.c === c).forEach(m => { if (!M(m).boss) m.y = Math.min(HAUT, m.y + 1.5); frappe(S, m, F * .9, { perce:true }); });
  else if (h === 'aldric') vivants.filter(m => pres(m, 1.4)).forEach(m => { if (!M(m).boss) m.racine = Math.max(m.racine, 2); frappe(S, m, F * 1.1, { perce:true }); });
  else if (h === 'pip') S.murs.push({ c, y, t:4 });
  else if (h === 'oria') vivants.filter(m => Math.abs(m.c - c) <= 1 && Math.abs(m.y - y) <= 1.6).forEach(m => { for (let k = 0; k < 3; k++) frappe(S, m, F * .45, { perce:true }); });
  else if (h === 'zephine') vivants.filter(m => pres(m, 1.6)).forEach(m => { if (M(m).boss) m.lent = 3; else m.racine = Math.max(m.racine, 3); frappe(S, m, F * 1, { perce:true }); });
  fx(S, { t:'sort', h, c, y }); log(S, `${SORTS_R[h].e} ${SORTS_R[h].n} !`);
}
// 27/11 soir : SPÉCIALISER une tour au niveau 4 (choix définitif)
// 28/11 (idée de l'utilisateur) : REFORGER une tour en une autre sorte. Elle perd UNE étoile (ou un niveau si elle n'en a pas, jamais sous 1),
// sa spécialisation est à refaire, elle se tait 6 s, et ça coûte de l'énergie selon son niveau (prix de la nouvelle sorte × niveau gardé).
const prixReforge = (t, v) => SORTES[v].prix * Math.max(1, t.et ? t.niv : t.niv - 1);
function reforger(S, i, v) {
  const t = S.cases[i]; if (S.fini) return 'Le niveau est fini.'; if (!t || t.puits || t.rune) return 'Seule une tour se reforge.';
  if (!S.L.sortes.includes(v) || v === t.v) return 'Choisis une autre sorte de tour.'; const p = prixReforge(t, v); if (S.energie < p) return `Il faut ${p} ◆.`;
  S.energie -= p; const avant = nomTour(t); if (t.et) t.et--; else t.niv = Math.max(1, t.niv - 1);
  t.v = v; t.spe = null; t.reforge = R.reforge; t.cd = R.reforge;
  t.pw = Math.max(t.pw || 0, ...S.cases.filter(x => x && x !== t && x.v === v && !x.puits && !x.rune).map(x => x.pw || 0));
  S.reforges = (S.reforges || 0) + 1; fx(S, { t:'reforge', i }); log(S, `⚒ ${avant} reforgée en ${nomTour(t)} (${p} ◆).`); return null;
}
function specialiser(S, i, k) {
  const t = S.cases[i]; if (!t || t.puits || t.rune) return 'Pas de tour ici.'; if (t.niv < R.nivMax) return 'Il faut une tour au niveau 4.';
  if (t.spe) return 'Cette tour est déjà spécialisée.'; if (k !== 'a' && k !== 'b') return 'Choisis une spécialisation.';
  t.spe = k; S.speFaites++; fx(S, { t:'monte', i }); log(S, `✦ ${nomTour(t)} : ${SPE[t.v][k].n}.`);
}

// 27/11 soir (accord de l'utilisateur) : LA DIFFICULTÉ QUI S'ADAPTE PENDANT LA PARTIE, pour gagner « de justesse », sans écraser ni souffrir.
// Quand une vague est finie (tous ses monstres abattus ou arrivés), on mesure sa pression : PV du rempart perdus, et la hauteur où ses monstres
// sont morts (en cases du rempart). Idéal : 0 à 2 PV perdus et des monstres qui tombent dans les 1-2 dernières cases. S.adapt (vie des monstres
// des vagues suivantes) monte doucement si tout est écrasé loin, descend si le rempart souffre ; bornes 0,8-1,25 (niveau 1 : jamais au-dessus de 1).
// Rien n'est montré au joueur ; une ligne « ⚖ » par vague dans le journal de la partie.
// 27/11 nuit : maxN1 vaut pour les niveaux 1 ET 2 (ils ne durcissent jamais, retour de l'utilisateur battu au niveau 2)
const ADAPT = { min:.8, max:2.2 /* 28/11 : 1,25 → 1,6 ; 29/11 : 1,6 → 2,2, l’utilisateur gagnait encore le niveau 3 sans perdre un PV au plafond */, maxN1:1, monteFort:.16, monte:.08, monteDoux:.04, baisse:.07, baisseFort:.1 };
// 30/11 (lot B) : avec la roue, la Salve et les ordres, les monstres tombent PLUS HAUT : la difficulté qui s'adapte montait trop vite (+16 % par vague)
// et écrasait le débutant à la fin. Montée adoucie et seuils relevés (ADAPT_B), mêmes bornes.
Object.assign(ADAPT, { monteFort:.07, monte:.04, monteDoux:.02, loinFort:8.5, loin:5, loinDoux:3 });
// 28/11 : après une grosse vague finie, si la suivante est encore loin, on annonce l'accalmie (le temps de bâtir)
function calme(S, iv) { if (!S.grosses.includes(iv) || iv >= S.nbVagues - 1) return; S.deObjet++;
  if (S.am.macon) S.rempart = Math.min(S.rempartMax, S.rempart + 1);
  if (!S.sansChoix) { const C = tireChoix(S, iv); if (C) { S.choix = Object.assign(C, { iv }); S.choixVus = (S.choixVus || []).concat(C.cartes); fx(S, { t:'choix' }); } } fx(S, { t:'deObjet' }); log(S, '🎲 Un dé pour la besace !');
  // une VRAIE accalmie : la vague suivante attend au moins R.accalmie s après la fin de la grosse vague (on décale toute la suite)
  const dec = Math.max(0, S.t + R.accalmie - S.vT[iv + 1]); if (dec > 0) { S.file.forEach(x => { if (x.vague > iv) x.t += dec; }); S.vT = S.vT.map((t, k) => k > iv ? t + dec : t); S.fin += dec; }
  const dt = Math.round(S.vT[iv + 1] - S.t); if (dt >= 10) { fx(S, { t:'calme', dt }); log(S, `🌿 Accalmie : ${dt} s avant la vague suivante.`); } }
// 28/11 (choix de l'utilisateur) : aussi un dé de besace toutes les 2 petites vagues finies (≈ 5-6 dés par niveau avec les grosses)
function deTous2(S, iv) { if (S.grosses.includes(iv) || iv >= S.nbVagues - 1) return; S.petites = (S.petites || 0) + 1; if (S.petites % 2 === 0) { S.deObjet++; fx(S, { t:'deObjet', petit:true }); log(S, '🎲 Un dé pour la besace !'); } }
function bilanVague(S, iv) {
  const V = S.vStat[iv]; if (V.fait) return; V.fait = true; deTous2(S, iv);
  if (S.pari && S.pari.iv === iv) { S.pari = null; if (!V.pertes) { const g = svR(S, 'pariGain'); S.energie = Math.min(R.energieMax, S.energie + g); S.parisG = (S.parisG || 0) + 1; fx(S, { t:'pari', ok:true, n:g }); log(S, `🐱 Pari gagné : +${g} ◆ !`); } else { fx(S, { t:'pari', ok:false }); log(S, '🐱 Pari perdu : le rempart a été touché.'); } }
  S.vagueTenue = Math.max(S.vagueTenue == null ? -1 : S.vagueTenue, iv); S.folleV = 0;
  if (!S.grosses.includes(iv) && iv < S.nbVagues - 1 && !S.fini) proposeBonus(S);
  if (S.sansFin && S.grosses.includes(iv)) { S.point = pointSauvegarde(S, iv); fx(S, { t:'point', v:numVague(S, iv) }); log(S, `🚩 Point de sauvegarde : vague ${numVague(S, iv)}.`); }
  if (V.pertes === 0) for (const k in S.grandit) { S.grandit[k]++; if (k === 'tirelire') { const g = S.grandit[k] + 1; S.energie = Math.min(R.energieMax, S.energie + g); fx(S, { t:'tirelire', g }); log(S, `🐷 La tirelire grandit : +${g} ◆.`); } } if (!S.adaptOn) { calme(S, iv); return; }
  const loin = V.morts.length ? V.morts.reduce((a, y) => a + y, 0) / V.morts.length : 0, avant = S.adapt; let txt;
  if (V.pertes >= 5) { S.adapt -= ADAPT.baisseFort; txt = 'pression forte → monstres moins forts'; }
  else if (V.pertes >= 3) { S.adapt -= ADAPT.baisse; txt = 'pression assez forte → monstres un peu moins forts'; }
  else if (V.pertes === 0 && loin > ADAPT.loinFort) { S.adapt += ADAPT.monteFort; txt = 'pression très faible (ils tombent tout en haut) → monstres plus forts'; } // 29/11
  else if (V.pertes === 0 && loin > ADAPT.loin) { S.adapt += ADAPT.monte; txt = 'pression faible → monstres un peu plus forts'; }
  else if (V.pertes === 0 && loin > ADAPT.loinDoux) { S.adapt += ADAPT.monteDoux; txt = 'pression un peu faible → monstres à peine plus forts'; }
  else if (V.pertes > 0 && loin < 1.5) { S.adapt -= ADAPT.monteDoux; txt = 'le rempart souffre un peu → monstres à peine moins forts'; }
  else txt = 'bonne pression → rien ne change';
  // 28/11 soir : en Héroïque, les niveaux 1-2 durcissent aussi (la règle « jamais durcis » est pour les débutants)
  const plafond = S.niveau <= 2 && !S.heroique ? ADAPT.maxN1 : ADAPT.max, plancher = S.heroique ? 1 : ADAPT.min, voulu = Math.round(S.adapt * 100) / 100;
  S.adapt = Math.max(plancher, Math.min(plafond, voulu));
  if (S.adapt === avant && voulu > plafond) txt = 'pression faible, mais les monstres sont déjà au plus fort pour ce niveau';
  else if (S.adapt === avant && voulu < plancher) txt = S.heroique ? 'pression forte, mais en Héroïque la difficulté ne baisse jamais' : 'pression forte, mais les monstres sont déjà au plus faible';
  const l = `⚖ vague ${iv + 1} : ${txt} (${V.pertes} PV perdus, morts à ${loin.toFixed(1).replace('.', ',')} cases ; ×${avant.toFixed(2).replace('.', ',')} → ×${S.adapt.toFixed(2).replace('.', ',')})`;
  S.adaptLog.push({ v:iv + 1, pertes:V.pertes, loin, adapt:S.adapt }); log(S, l);
  calme(S, iv);
}
const finiVague = (S, m) => { const V = S.vStat[m.vague]; if (!V) return; V.finis++; if (V.finis >= V.n) bilanVague(S, m.vague); };
// 27/11 soir (retour de l'utilisateur : « quasiment jamais de dé flèche ») : un TIRAGE PLUS JUSTE.
// Un dé sur deux sert ce qui est bâti : tiré parmi les sortes des tours qui peuvent encore monter (pondéré par leur nombre) ;
// l'autre vient d'un SAC (chaque sorte du niveau deux fois, mélangé, rempli à nouveau quand il est vide) : pas de longues séries.
function tireDe(S) {
  // 29/11 soir (l'utilisateur : « la médaille de la paire est impossible ») : tant qu'aucune Tour-rune n'est bâtie dans un niveau à runes,
  // un dé gardé seul a 60 % de chances d'être suivi d'un dé pareil (une paire devient faisable en gardant un dé)
  if (!S.paires && S.des.length >= 1 && !S.des.some((d, k) => S.des.findIndex(x => x.v === d.v) !== k)) { const g = S.des.filter(d => !d.or); if (g.length && S.rng() < .6) return g[Math.floor(S.rng() * g.length)].v; }
  const montables = S.cases.filter(t => t && t.v && S.L.sortes.includes(t.v));
  if (montables.length && S.rng() < (S.am && S.am.pipes ? .8 : .5)) return montables[Math.floor(S.rng() * montables.length)].v;
  if (!S.sac || !S.sac.length) { S.sac = S.L.sortes.flatMap(v => [v, v]); for (let k = S.sac.length - 1; k > 0; k--) { const j = Math.floor(S.rng() * (k + 1)); [S.sac[k], S.sac[j]] = [S.sac[j], S.sac[k]]; } }
  return S.sac.pop();
}
// ---------------------------------------------------------------------- le temps qui passe
const M = m => MONSTRES[m.t];
// un chemin défendu = au moins une tour qui tire (pas un puits, pas une Tour-rune)
const defendu = (S, c) => { for (let r = 0; r < NR; r++) { const t = S.cases[ix(c, r)]; if (t && !t.puits && !t.rune) return true; } return false; };
// 27/11 soir : le chemin du prochain monstre est annoncé 5 s avant (pour apprendre)
const ANNONCE_S = 5;
const annonceOn = () => true; // 28/11 (l'utilisateur : « aucune indication au début ») : à tous les niveaux
function annonces(S) { const B = S.L.brume || []; return S.file.filter(x => x.c != null && x.t > S.t && !B.includes(x.c) && x.m !== 'kraken').map(x => { const m = x.m.replace('*', ''); return { c:x.c, dt:x.t - S.t, m, der:!!(MONSTRES[m] && MONSTRES[m].derange) }; }).sort((a, b) => b.der - a.der); } // un monstre qui dérange passe devant sur son chemin
function apparait(S, x) {
  if (x.m === 'kraken') { spawnKraken(S, x); return; }
  const elite = x.m.endsWith('*'), t = elite ? x.m.slice(0, -1) : x.m, B = MONSTRES[t];
  const ad = x.doux ? 1 : B.boss ? Math.max(.9, Math.min(1.1, S.adapt)) : S.adapt; // la difficulté qui s'adapte (le boss : ±10 % au plus)
  const c = x.c != null ? x.c : Math.floor(S.rng() * NC), pv = Math.round(B.pv * (B.boss && !B.chef ? S.fBoss * (S.sansFin ? S.f / 2.5 : 1) : x.doux ? S.fDoux : S.f) * (elite ? ELITE.pv : 1) * ad * (x.k || 1) * (B.fleau ? Math.pow(SF.fleauPente, Math.max(0, numVague(S, x.vague) - SF.fleau)) * ((S.savoir && S.savoir.fleau) || 1) : 1));
  const m = { id:++MID, t, c, y:x.y || HAUT, pv, pvMax:pv, elite, lent:0, poison:null, racine:0, change:B.boss ? 14 : 0, vague:x.vague, vitX:x.charge ? 2.4 : 1, charge:!!x.charge };
  // le singe voleur file droit sur un puits libre (le plus proche de son chemin)
  if (B.voleur) { const L = S.cases.map((t, i) => t && t.puits && !t.vole && !S.monstres.some(o => o.but === i && !o.mort) ? i : -1).filter(i => i >= 0).sort((a, b) => Math.abs(a % NC - c) - Math.abs(b % NC - c)); if (L.length) { m.but = L[0]; m.c = L[0] % NC; } }
  const met = METEO[(S.meteoV || [])[x.vague]]; if (met && met.etat && !B.boss && !B.fixe) laisseEtat(S, m, met.etat), m.etatT = 6;
  S.monstres.push(m); fx(S, { t:'arrive', id:m.id });
  // 27/11 soir (l'utilisateur perdait des PV sans comprendre) : un monstre qui descend un chemin SANS tour qui tire est signalé en haut du chemin
  if (!B.boss && !defendu(S, c)) fx(S, { t:'vide', c });
  if (!S.vus[t]) { S.vus[t] = 1; fx(S, { t:'nouveau', m:t }); }
  if (x.vague === S.nbVagues - 1 && !S.grande) { S.grande = true; fx(S, { t:'grande' }); }
  if (B.boss) { fx(S, { t:'boss', m:t }); log(S, `👑 ${B.n} arrive !`); }
}
function mul(S, t, i) {
  let k = 1; const h = S.heros;
  if (h === 'maelle' && (t.v === 4 || t.v === 6)) k *= 1.25;
  if (h === 'zephine' && (t.v === 1 || t.v === 2)) k *= 1.4;
  if (t.echo > 0) k *= 1.3; if (S.focus && S.focus.t > 0 && S.focus.c === i % NC) k *= 1.5; if (S.effets.cri > 0) k *= 1.5; if (S.effets.destin > 0) k *= 1.4;
  const rn = runesAutour(S, i); rn.forEach(r => { k *= 1 + R.runeBonus * r.rv; });
  if (comboChemin(S, i % NC) === t.v) k *= 1 + R.comboBonus;
  if (caseOr(S, i)) k *= 1.2; if (S.x2T > 0) k *= 2; // lot C : case dorée, dé fou ×2
  if (S.am.charge && t.v === 4) k *= 1.4; if (S.am.furie) k *= 1.6; if (S.am.aguerri) k *= 1 + .03 * (S.grandit.aguerri || 0); if (t.evo && t.v === 4) k *= 1.5;
  if (t.spe) k *= ({ '1b':1.5, '3b':1.25, '4b':1.7, '5b':1.5, '6a':1.3 })[t.v + t.spe] || 1;
  return k;
}
const runesAutour = (S, i) => voisins(i).map(x => S.cases[x]).filter(t => t && t.rune);
const effetsPaire = (S, i) => new Set(runesAutour(S, i).map(r => r.paire));
// COMBO DE LIGNE : 3 tours de la même sorte sur un chemin
function comboChemin(S, c) { const n = {}; for (let r = 0; r < NR; r++) { const t = S.cases[ix(c, r)]; if (t && t.v) n[t.v] = (n[t.v] || 0) + 1; } const v = Object.keys(n).find(k => n[k] >= 3); return v ? +v : 0; }
// la force du héros (niveau, rang, équipement : forceSuiveuse) rend ses tours plus fortes ; les monstres suivent à 90 % (R.suivi, depuis le 27/11 soir)
function degat(S, t, i) { return SORTES[t.v].dg * nivF(t.niv) * Math.pow(R.eveil, eveil(t)) * (S.ech || 1) * (1 + R.etoile * (t.et || 0)) * mul(S, t, i) * (S.puiss || 1); }
function cadence(S, t, i) { let c = SORTES[t.v].cad; if (t.spe === 'a' && t.v === 3) c /= 1.6; if (t.spe === 'b' && t.v === 4) c *= 1.25; if (S.heros === 'oria' && t.v === 3) c /= 1.12; if (effetsPaire(S, i).has(3)) c /= 1.3; if (S.effets.rapide > 0) c /= 2; if (t.surch > 0) c /= 2; if (S.am.verre) c /= 1.25; return c; }
// 27/11 soir : le mineur est SOUS TERRE sur 2 cases (en haut des tours) ; le spectre n'est visible que près d'une tour de foudre
const sousTerre = m => M(m).mineur && m.y > 3 && m.y <= 5;
const atteint = m => !m.mort && !sousTerre(m) && !(m.retracte > 0);
function revele(S, m) {
  for (let i = 0; i < S.cases.length; i++) { const t = S.cases[i]; if (!t || t.v !== 5) continue;
    const portee = t.spe === 'b' ? 3 : 2; if (Math.hypot(i % NC - m.c, Math.floor(i / NC) + .5 - m.y) <= portee) return true; }
  return false;
}
const visible = (S, m, v) => atteint(m) && !(M(m).fantome && v !== 5 && !(v === 3 && S.am.lynx) && !(S.cloche > 0) && !(m.marque > 0) && !revele(S, m)) && !(S.encre && S.encre.t > 0 && S.encre.cs.includes(m.c) && !(S.cloche > 0)) && !(M(m).spectre && v !== 5 && !(v === 3 && S.am.lynx) && !revele(S, m) && Math.floor(S.t) % 2 === 1) && !(M(m).vol && v === 4 && !S.am.poudre);
// la cible d'une tour : le monstre de son chemin, au-dessus d'elle, le plus proche du rempart
function cible(S, c, r, v, fort) { let b = null; for (const m of S.monstres) if (m.c === c && m.y > r + 0.5 && m.y <= HAUT && visible(S, m, v) && (!b || (fort ? m.pv > b.pv : m.y < b.y))) b = m; return b; }
function frappe(S, m, dg, o = {}) { return frappeBase(S, m, dg, o); }
function frappeBase(S, m, dg, o = {}) {
  if (m.mort) return; const B = M(m);
  if (B.armure && !o.perce) dg = Math.max(1, dg - B.armure * (m.elite ? 1.5 : 1));
  if ((m.elite || B.boss) && S.heros === 'aldric') dg *= 1.4;
  if (B.carapace && o.src === 'sort') dg *= 2; if (B.carapace && o.v === 1) dg *= .5;
  if (B.kraken === 'tete' && S.monstres.filter(x => M(x).kraken === 'tent' && x.retracte > 0).length < 2) dg *= .5;
  if (o.v) m.dernierV = o.v;
  if (m.marque > 0) dg *= 1.25; // 28/11 : marqué par les flèches marquantes
  m.pv -= dg; m.touche = 0.25;
  if (B.fleau && !m.brise && svR(S, 'brise')) { m.brise = true; fx(S, { t:'brise', id:m.id }); log(S, '💥 Brise-Fléau : le Fléau peut maintenant être ralenti !'); }
  if (m.pv <= 0) meurt(S, m);
}
function meurt(S, m) {
  if (M(m).kraken === 'tent') { m.pv = 0; m.retracte = 12; m.poison = null; S.tentAbattus++; S.jauge = Math.min(R.jaugeMax, S.jauge + 2); fx(S, { t:'retracte', c:m.c }); log(S, `🦑 Un tentacule est abattu (${S.tentAbattus}) : il se rétracte.`); return; }
  if (M(m).kraken === 'tete') { S.monstres.forEach(x => { if (M(x).kraken === 'tent') { x.mort = true; x.mortT = S.t; } }); if (S.kraken) { S.kraken.vaincu = true; S.kraken.annonce = null; } S.encre = null; fx(S, { t:'krakenVaincu' }); log(S, '🐙 Le Kraken replonge pour de bon ! Grisebarbe s’enfuit.'); }
  if (m.tient != null && S.cases[m.tient]) S.cases[m.tient].vole = 0;
  if (m.t === 'fantome' && m.dernierV === 5) S.tues.fantomeFoudre = (S.tues.fantomeFoudre || 0) + 1;
  if (M(m).boss && !M(m).fixe) { S.bossDus = (S.bossDus || 0) + 1; S.chefsAbattus = (S.chefsAbattus || 0) + (M(m).chef ? 1 : 0); if (M(m).fleau) S.fleaux = (S.fleaux || 0) + 1; fx(S, { t:'chefTombe', id:m.id, m:m.t }); log(S, `💥 ${M(m).n} est abattu !${M(m).fleau ? '' : ' Une relique t’attend au prochain choix.'}`); }
  if (m.etat === 'gele' && S.am.rqGivre) S.monstres.forEach(x => { if (x !== m && atteint(x) && Math.hypot(x.c - m.c, x.y - m.y) <= 1.3) laisseEtat(S, x, 'gele'); });
  m.mort = true; m.mortT = S.t; S.kills++; S.energie += S.am.pillage ? 2 : 1;
  if (m.t === 'dore') { for (let j = 0; j < 4; j++) jaillit(S, Math.max(0, Math.min(NC - 1, m.c + (j % 3) - 1)), Math.max(.5, m.y + (j - 1.5) * .6), 3); fx(S, { t:'dore', id:m.id }); log(S, '🪙 Le gobelin doré est abattu : une pluie de ◆ !'); }
  if (m.t === 'chauve' && m.lent > 0) S.tues.chauveLent = (S.tues.chauveLent || 0) + 1; if (m.t === 'troll' && m.poison) S.tues.trollPoison = (S.tues.trollPoison || 0) + 1; if (S.vStat[m.vague]) S.vStat[m.vague].morts.push(m.y); finiVague(S, m);
  if (!M(m).boss && S.rng() < R.cristalChance) jaillit(S, m.c, Math.max(.4, m.y), R.cristalMonstre);
  if (m.poison && m.poison.peste) S.monstres.forEach(x => { if (atteint(x) && x !== m && !M(x).antiPoison && Math.hypot(x.c - m.c, x.y - m.y) <= 1.3) x.poison = { dps:m.poison.dps, t:4, peste:true }; }); S.jauge = Math.min(R.jaugeMax, S.jauge + (M(m).boss ? 4 : m.elite ? 2 : 1) * (S.am.ultime ? 1.5 : 1)); fx(S, { t:'meurt', id:m.id }); if (M(m).boss) log(S, `💥 ${M(m).n} est tombé !`); }
function tir(S, t, i, colG) {
  const c = colG != null ? colG : i % NC, r = Math.floor(i / NC), sp = t.spe ? t.v + t.spe : ''; let m = cible(S, c, r, t.v, sp === '6a');
  // la Vigie : la grande tour vise aussi les deux chemins voisins (le monstre le plus proche du rempart)
  if (t.v === 6 && S.am.vigie) [c - 1, c + 1].filter(x => x >= 0 && x < NC).forEach(x => { const o = cible(S, x, r, 6, sp === '6a'); if (o && (!m || o.y < m.y)) m = o; });
  if (!m) m = S.monstres.find(x => x.tient != null && !x.mort && voisins(i).includes(x.tient)) || null; // le singe qui tient un puits voisin
  if (!m) return false;
  const S0 = SORTES[t.v], ef = effetsPaire(S, i), dg = degat(S, t, i), perce = S0.perce || ef.has(6) || sp === '2b' || sp === '3b';
  const coup = (x, k) => {
    const kn = (t.v === 3 && x.etat === 'gele' ? 1.5 : 1) * (t.v === 6 && (x.etat === 'fumant' || x.etat === 'empoisonne') ? 1.5 : 1); // 30/11 : les tours sans élément profitent des états
    frappe(S, x, dg * k * kn, { perce, v:t.v }); if (ELEM[t.v]) element(S, x, ELEM[t.v], dg * k);
    if ((t.v === 1 || ef.has(1) || (t.v === 3 && S.am.flglace)) && !M(x).boss && !M(x).antiGivre) givre(S, x, S.heros === 'zephine' ? 3 : 2, t);
    if ((t.v === 2 || ef.has(2) || (t.v === 4 && S.am.boultox)) && !M(x).antiPoison) x.poison = { dps:(S0.poison || 1.5) * nivF(t.niv) * (S.ech || 1) * mul(S, t, i) * (sp === '2b' ? 1.8 : 1) * (t.evo && t.v === 2 ? 1.5 : 1) * (t.v === 4 ? .5 : 1), t:S.am.venin ? 8 : 4, peste:sp === '2a' || (t.evo && t.v === 2) };
    if (t.evo && t.v === 1 && !M(x).boss) x.racine = Math.max(x.racine, .6);
    if (sp === '4b' && !M(x).boss) x.racine = Math.max(x.racine, .5);
  };
  const n = (S0.fleches || 1) + (t.v === 3 && S.am.carquois ? 1 : 0) + (t.evo && t.v === 6 ? 1 : 0); for (let k = 0; k < n; k++) coup(m, 1);
  // l'évolution Baliste (archers) traverse tout le chemin
  if (t.evo && t.v === 3) S.monstres.forEach(x => { if (x !== m && x.c === m.c && x.y > m.y && x.y <= HAUT && visible(S, x, 3)) frappe(S, x, dg * .6, { perce:true }); });
  // les duos qui font sauter un éclair : Paratonnerre (grande tour), Flèches électriques (une flèche sur deux)
  if ((t.v === 6 && S.am.paraton) || (t.v === 3 && S.am.fleelec && (t.fl = !t.fl))) { const vs = [m.c - 1, m.c + 1].filter(x => x >= 0 && x < NC); for (const vc of vs) { const x = cible(S, vc, -1, 5); if (x) { frappe(S, x, dg * .5, {}); fx(S, { t:'saut', de:m.id, a:x.id }); break; } } }
  // la lance de glace transperce (le monstre de derrière) ; la baliste traverse tout le chemin
  if (sp === '1b') { const x = S.monstres.filter(x => x !== m && x.c === c && x.y > m.y && visible(S, x, 1)).sort((a, b) => a.y - b.y)[0]; if (x) coup(x, .7); }
  if (sp === '6b') S.monstres.forEach(x => { if (x !== m && x.c === c && x.y > r + .5 && x.y <= HAUT && visible(S, x, 6)) frappe(S, x, dg * .6, { perce:true }); });
  if (t.v === 4 || ef.has(4)) { const large = sp === '4a' || (t.evo && t.v === 4); S.monstres.forEach(x => { if (x !== m && Math.abs(x.c - c) <= (large ? 1 : 0) && Math.abs(x.y - m.y) < (large ? 1.5 : 1) && visible(S, x, 4)) frappe(S, x, dg * (large ? .7 : S0.eclats || .5), {}); if (t.v === 4) element(S, x, 'feu', dg * .5); }); }
  if (t.v === 5 || ef.has(5)) { const vs = [c - 1, c + 1, c].filter(x => x >= 0 && x < NC); let n5 = (sp === '5a' ? 3 : 1) + (S.am.chaine ? 1 : 0) + (t.evo && t.v === 5 ? 3 : 0);
    for (const vc of vs) { if (!n5) break; const x = vc === c ? S.monstres.filter(x => x !== m && x.c === c && visible(S, x, 5)).sort((a, b) => a.y - b.y)[0] : cible(S, vc, -1, 5); if (x && x !== m) { frappe(S, x, dg * (S0.saut || .5), {}); if (t.v === 5) element(S, x, 'foudre', dg * .5); fx(S, { t:'saut', de:m.id, a:x.id }); n5--; } } }
  fx(S, { t:'tir', i, v:t.v, id:m.id });
  return true;
}
// 29/11 : un coup de givre (cartes Gel contagieux et Glace éternelle)
function givre(S, x, d, t) {
  x.gC = (x.lent > 0 ? (x.gC || 0) : 0) + 1; x.lent = Math.max(x.lent, d);
  if (S.am.glace && x.gC >= 3 && !M(x).boss) { x.gC = 0; x.racine = Math.max(x.racine, 2); fx(S, { t:'gele', id:x.id }); }
  if (S.am.gelcont) S.monstres.forEach(y => { if (y !== x && atteint(y) && !M(y).boss && !M(y).antiGivre && Math.hypot(y.c - x.c, y.y - x.y) <= 1.2) y.lent = Math.max(y.lent, 1.5); });
}
function etape(S) {
  if (S.fini || S.choix || S.prep) return; /* 29/11 : le temps s'arrête pendant le choix d'amélioration (lot C : et pendant la préparation d'un départ avancé) */ S.t = Math.round((S.t + PAS) * 1000) / 1000;
  // l'énergie qui monte seule
  S.eAcc += PAS; if (S.eAcc >= R.regenE) { S.eAcc -= R.regenE; S.energie = Math.min(R.energieMax, S.energie + 1); }
  // les dés : un toutes les 8 s, réserve de 3 (si la réserve est pleine, le dé attend)
  if (S.des.length < R.desMax) { S.deT -= PAS; if (S.deT <= 0) { S.deT = R.deDelai; const v = tireDe(S), dore = !!S.doreProchain; S.doreProchain = false; S.des.push({ id:++MID, v, dore }); fx(S, { t:'de', v, dore }); } }
  // lot C : le Savoir (choix de météo et pari qui attendent 10 s, dé fou, ×2, géante)
  if (S.choixMeteo) { S.choixMeteo.t -= PAS; if (S.choixMeteo.t <= 0) S.choixMeteo = null; } if (S.choixPari) { S.choixPari.t -= PAS; if (S.choixPari.t <= 0) S.choixPari = null; }
  if (S.danseT > 0) S.danseT -= PAS; if (S.x2T > 0) S.x2T -= PAS; if (S.geanteFaite) piedGeante(S);
  for (const k in S.effets) if (S.effets[k] > 0) S.effets[k] -= PAS;
  // 30/11 (lot B) : la roue (états, brûlure, nuages, chaîne), les ordres, le bonus de la vague, le sans fin
  roueTemps(S); if (S.focus) { S.focus.t -= PAS; if (S.focus.t <= 0) S.focus = null; } if (S.ordreT > 0) S.ordreT -= PAS;
  if (S.bonus) { S.bonus.t -= PAS; if (S.bonus.t <= 0) { S.bonus = null; fx(S, { t:'bonusPerdu' }); } }
  if (S.sansFin) ajouteVagues(S);
  evenements(S);
  // 29/11 : le 2e monde (pièges du décor, cloche, encre, marée, Kraken)
  S.decor.forEach(x => { if (x.cd > 0) x.cd -= PAS; }); if (S.cloche > 0) S.cloche -= PAS; if (S.encre && S.encre.t > 0) { S.encre.t -= PAS; if (S.encre.t <= 0) S.encre = null; }
  if (S.L.maree) { if (S.maree) { S.maree.t -= PAS; if (S.maree.t <= 0) { S.maree = null; S.mareeCd = 45; fx(S, { t:'mareeBasse' }); } }
    else { S.mareeCd -= PAS; if (S.mareeCd <= 8 && !S.mareeProchaine) { const a = Math.floor(S.rng() * (NC - 1)); S.mareeProchaine = [a, a + 1]; fx(S, { t:'mareeAnnonce', cs:S.mareeProchaine }); log(S, `🌊 La marée monte dans 8 s (chemins ${a + 1} et ${a + 2}).`); }
      if (S.mareeCd <= 0) { const cs = S.mareeProchaine; S.mareeProchaine = null; S.maree = { cs, t:8 }; let n = 0; cs.forEach(c => { const t = S.cases[ix(c, 0)]; if (t && !t.puits && !t.rune) { t.noye = 8; n++; } }); S.noyees += n; fx(S, { t:'maree', cs, n }); log(S, `🌊 La marée couvre le bas des chemins ${cs[0] + 1} et ${cs[1] + 1}${n ? ` : ${n} tour${n > 1 ? 's' : ''} noyée${n > 1 ? 's' : ''}` : ''}.`); } } }
  krakenTour(S);
  if (S.sortT > 0) S.sortT -= PAS;
  // les runes ◆ qui flottent : elles s'éteignent après 6 s
  for (const x of S.cristaux) x.t -= PAS;
  // 28/11 (l'utilisateur : « viser une rune ouvre la fiche du monstre ») : une rune pas touchée S'ENVOLE SEULE vers le compteur au bout de 3 s ;
  // la toucher avant rapporte +1 ◆ de bonus (ramasser). Plus aucune rune perdue.
  const parties = S.cristaux.filter(x => x.t <= R.cristalVie - R.cristalAuto); if (parties.length) { S.cristaux = S.cristaux.filter(x => x.t > R.cristalVie - R.cristalAuto);
    parties.forEach(x => { S.energie = Math.min(R.energieMax, S.energie + x.v); S.autoRunes = (S.autoRunes || 0) + 1; fx(S, { t:'vole', id:x.id, v:x.v, c:x.c, y:x.y }); }); }
  for (const w of S.murs) w.t -= PAS; S.murs = S.murs.filter(w => w.t > 0);
  for (const x of S.pieges) x.t -= PAS; S.pieges = S.pieges.filter(x => x.t > 0 && !x.fini);
  for (const x of S.detours) x.t -= PAS; S.detours = S.detours.filter(x => x.t > 0);
  S.appats = S.appats || []; for (const x of S.appats) x.t -= PAS; S.appats = S.appats.filter(x => x.t > 0);
  // les annonces de vague : « une énorme vague approche » 5 s avant la dernière
  // 28/11 : chaque GROSSE vague (3e champ « true » dans NIVEAUX) est annoncée 8 s avant ; après elle, une accalmie (voir bilanVague)
  S.grosses.forEach(k => { const tg = S.vT[k]; if (!S.annoncees.includes(k) && S.t >= tg - 8 && S.t < tg + 1) { S.annoncees.push(k); if (S.am.maindor) { S.effets.or = 28; fx(S, { t:'maindor' }); } fx(S, { t:'annonce', derniere:k === S.nbVagues - 1, n:S.grosses.indexOf(k) + 1, sur:S.grosses.length }); } });
  // les apparitions (27/11 soir : chemin tiré à l'avance pour les monstres annoncés)
  for (const x of S.file) { if (x.t - S.t > ANNONCE_S) break; if (x.c == null && annonceOn(S, x)) x.c = Math.floor(S.rng() * NC);
    const m0 = x.m.replace('*', ''); if (MONSTRES[m0] && MONSTRES[m0].derange) { S.annDer = S.annDer || {}; if (!S.annDer[m0]) { S.annDer[m0] = 1; fx(S, { t:'derange', m:m0, c:x.c }); } } }
  while (S.file.length && S.file[0].t <= S.t) { const x = S.file.shift(); if (x.vague > S.vagueVue) { S.vagueVue = x.vague; S.meteo = (S.meteoV || [])[x.vague] || 'clair'; if (S.sansFin) S.ech = kEch(S, x.vague) * ((S.savoir && S.savoir.degats) || 1);
      fx(S, { t:'vague', n:numVague(S, x.vague), sur:S.sansFin ? 0 : S.nbVagues, meteo:S.meteo }); if (S.meteo !== 'clair') log(S, `${METEO[S.meteo].e} Météo de la vague : ${METEO[S.meteo].n}.`); savoirVague(S, x.vague); } apparait(S, x); }
  // les tours
  S.cases.forEach((t, i) => {
    if (!t) return;
    if (t.puits && t.vole) return;
    if (t.puits) { t.acc += PAS * (S.heros === 'pip' ? 1.2 : 1); if (t.acc >= R.puitsDelaiC) { t.acc -= R.puitsDelaiC; jaillit(S, i % NC, Math.floor(i / NC) + .5, R.cristalPuits + (S.am.source ? 1 : 0)); fx(S, { t:'puits', i }); } return; }
    if (t.rune) return;
    if (!t.evo && evoDe(S, t)) { t.evo = true; fx(S, { t:'evo', i }); log(S, `⭐ ${SORTES[t.v].n} évolue : ${EVOS[t.v].n} !`); }
    if ((t.spe === 'a' || t.evo) && t.v === 1) { const r = Math.floor(i / NC); S.monstres.forEach(m => { if (m.c === i % NC && m.y > r + .5 && m.y < r + 4.5 && atteint(m) && !M(m).boss) m.lent = Math.max(m.lent, .2); }); }
    if (t.echo > 0) t.echo -= PAS; if (t.pw > 0) t.pw -= PAS; if (t.surch > 0) t.surch -= PAS;
    if (t.reforge > 0) { t.reforge -= PAS; return; }
    if (t.assomme > 0) { t.assomme -= PAS; return; } if (t.noye > 0) { t.noye -= PAS; return; }
    t.cd -= PAS; if (t.cd <= 0) { if (t.geante) { const c0 = i % NC; let ok = false; [c0 - 1, c0, c0 + 1].filter(c => c >= 0 && c < NC).forEach(c => { if (tir(S, t, i, c)) ok = true; }); t.cd = ok ? cadence(S, t, i) : .1; } else if (tir(S, t, i)) t.cd = cadence(S, t, i); else t.cd = 0.1; }
  });
  // les monstres
  for (const m of S.monstres) {
    if (m.mort) continue; const B = M(m);
    if (m.poison) { m.pv -= m.poison.dps * PAS * (S.am.gelven && m.lent > 0 ? 1.5 : 1); m.poison.t -= PAS; if (m.poison.t <= 0) m.poison = null; if (m.pv <= 0) { meurt(S, m); continue; } }
    else if (B.regen) m.pv = Math.min(m.pvMax, m.pv + B.regen * S.f * PAS);
    if (m.touche > 0) m.touche -= PAS;
    if (B.fixe) { m.lent = 0; m.racine = 0; continue; }
    let v = B.vit * (m.vitX || 1) * (S.L.sable && !B.boss ? .88 : 1); if (m.lent > 0) { m.lent -= PAS; v *= .5; }
    if (m.envers > 0) { m.envers -= PAS; m.y += B.vit * PAS * 1.5; if (m.envers <= 0 || m.y >= HAUT) { log(S, `🔄 ${B.n} part pour de bon.`); meurt(S, m); } continue; }
    if (S.danseT > 0 && !B.fleau) { m.danse = 1; continue; } m.danse = 0;
    // le singe qui tient un puits ne bouge plus ; au bout de 15 s il repart
    if (m.tient != null) { m.tientT = (m.tientT || 0) + PAS; if (m.tientT >= 15 || !S.cases[m.tient] || !S.cases[m.tient].puits) fuit(S, m, false); continue; }
    const combo = comboChemin(S, m.c); if (combo === 1 && !B.boss) v *= .65; if (combo === 2 && !B.antiPoison && !m.poison) m.poison = { dps:1 * S.f, t:1 };
    if (m.marque > 0) m.marque -= PAS;
    if (m.racine > 0) { m.racine -= PAS; v = 0; }
    // le chaman soigne ses voisins (sauf s'il est empoisonné)
    if (B.soigneur) { m.soinT = (m.soinT || 0) + PAS; if (m.soinT >= 2.5) { m.soinT = 0; if (!m.poison && atteint(m)) { let n = 0;
      S.monstres.forEach(x => { if (x !== m && atteint(x) && !M(x).boss && x.pv < x.pvMax && Math.hypot(x.c - m.c, x.y - m.y) <= 1.6) { x.pv = Math.min(x.pvMax, x.pv + x.pvMax * .12); n++; } }); if (n) fx(S, { t:'soin', id:m.id }); } } }
    const y0 = m.y; m.y -= v * PAS;
    // le mur de ronces de Pip : arrêté (le boss passe ralenti, le mineur passe dessous)
    // 28/11 : les objets de la besace (pièges, détour)
    if (!sousTerre(m)) for (const x of S.pieges) if (x.c === m.c && !x.fini) {
      if (x.k === 'givre' && y0 >= x.y && m.y < x.y) { x.fini = true; m.sautNon = true; if (B.boss) m.lent = Math.max(m.lent, 4); else m.racine = Math.max(m.racine, 4); m.y = x.y; fx(S, { t:'piege', id:m.id }); }
      else if (x.k === 'epines' && Math.abs(m.y - x.y) <= .6) { if (!(m.pique || (m.pique = [])).includes(x.id)) { m.pique.push(x.id); fx(S, { t:'pique', id:m.id }); } m.lent = Math.max(m.lent, .3); frappe(S, m, S.f * 12 * PAS, { perce:true }); } }
    if (!B.boss && m.y < HAUT - .5) for (const x of S.detours) if (x.c === m.c) m.c = x.v;
    if (!B.boss && S.appats) for (const x of S.appats) if (m.c !== x.c && Math.abs(m.y - x.y) <= 3) m.c = x.c;
    if (!sousTerre(m)) for (const w of S.murs) if (w.c === m.c && y0 >= w.y && m.y < w.y) { m.sautNon = true; if (B.boss) m.y = y0 - v * PAS * .3; else m.y = w.y; frappe(S, m, S.f * 6 * PAS, { perce:true }); }
    // le crabe saute par-dessus la 1re ligne de tours (pas s'il est ralenti, gelé ou a été arrêté net)
    if (B.saute && !m.saute && y0 > 5 && m.y <= 5) { m.saute = true; if (!(m.lent > 0) && !m.sautNon) { m.y = Math.max(.3, m.y - 1.4); S.sauts++; fx(S, { t:'saute', id:m.id }); } }
    // le singe atteint son puits
    if (B.voleur && m.but != null && m.tient == null) { const r = Math.floor(m.but / NC), t = S.cases[m.but]; if (!t || !t.puits || t.vole) m.but = null; else if (m.c === m.but % NC && m.y <= r + .6) { m.tient = m.but; m.y = r + .6; t.vole = m.id; S.volesTot++; fx(S, { t:'singeVole', id:m.id, i:m.but }); log(S, '🐒 Un singe attrape un puits de runes !'); } }
    // l'anguille change de chemin à mi-course, vers le voisin le moins défendu
    if (B.anguille && !m.glisse && y0 > 6.5 && m.y <= 6.5) { m.glisse = true; const vs = [m.c - 1, m.c + 1].filter(x => x >= 0 && x < NC).sort((a, b) => forceChemin(S, a) - forceChemin(S, b)); const de = m.c; m.c = vs[0]; fx(S, { t:'anguille', id:m.id, de, a:m.c }); }
    if (B.mineur && y0 > 5 && m.y <= 5) fx(S, { t:'creuse', id:m.id }); if (B.mineur && y0 > 3 && m.y <= 3) fx(S, { t:'ressort', id:m.id });
    if (B.boss) {
      m.change -= PAS; if (m.change <= 0 && m.y > 5.5) { m.change = 14; const n = m.c + (S.rng() < .5 ? -1 : 1); m.c = n < 0 ? 1 : n >= NC ? NC - 2 : n; fx(S, { t:'bond', id:m.id }); log(S, `👑 ${B.n} change de chemin.`); }
      // il casse la tour qu'il atteint
      if (!B.chef) for (let r = NR - 1; r >= 0; r--) { const i = ix(m.c, r); if (S.cases[i] && y0 > r + .5 && m.y <= r + .5) { log(S, `💥 ${B.n} écrase ${nomTour(S.cases[i])}.`); S.cases[i] = null; fx(S, { t:'demolit', i }); } }
    }
    if (m.y <= 0 && S.trampo && !B.boss) { S.trampo = 0; m.y = HAUT; fx(S, { t:'trampo', id:m.id }); log(S, `🤸 Boing ! ${B.n} rebondit jusqu’au départ.`); continue; }
    if (m.y <= 0 && numVague(S, m.vague) <= 25) S.touche25 = true;
    if (m.y <= 0) { m.mort = true; m.mortT = S.t; m.arrive = true; const dg = Math.round(B.dg * (m.elite ? ELITE.dg : 1)); S.rempart -= dg; if (S.vStat[m.vague]) S.vStat[m.vague].pertes += dg; finiVague(S, m);
      S.passes++; S.passe[m.t] = (S.passe[m.t] || 0) + 1; fx(S, { t:'rempart', dg, id:m.id }); log(S, `🧱 ${B.n} frappe le rempart (−${dg}).`); }
  }
  S.monstres = S.monstres.filter(m => !m.mort || S.t - m.mortT < 1);
  if (S.rempart <= 0 && S.am.coeur && !S.coeurPris) { S.coeurPris = true; S.rempart = 1; S.monstres.forEach(m => { if (!m.mort && !M(m).boss && !M(m).fixe) m.y = Math.min(HAUT, m.y + 3); }); fx(S, { t:'coeur' }); log(S, '💛 Le cœur du rempart : il tient à 1 PV !'); }
  if (S.rempart <= 0) { S.rempart = 0; S.fini = 'perdu'; log(S, '💥 Le rempart est tombé.'); }
  else if (!S.file.length && !S.monstres.some(m => !m.mort)) { S.fini = 'gagne'; log(S, '🏆 Le niveau est gagné.'); }
}
// avancer de « sec » secondes
function avance(S, sec) { const n = Math.round(sec / PAS); for (let k = 0; k < n && !S.fini; k++) etape(S); }
const etoiles = S => S.fini !== 'gagne' ? 0 : S.rempart >= S.rempartMax * .75 ? 3 : S.rempart >= S.rempartMax * .45 ? 2 : 1;
const avancement = S => Math.min(1, S.t / (S.fin + 8));
const posVague = (S, k) => Math.min(1, S.vT[k] / (S.fin + 8)); // la place du drapeau de la vague k sur la barre

// 28/11 soir (demande de l'utilisateur : « le héros n'a aucune influence ») : ce que le héros apporte à UNE tour, pour l'afficher
function bonusHeros(S, t) { const h = S.heros; if (!t || t.rune) return null;
  if (t.puits) return h === 'pip' ? 'produit 20 % plus vite' : null;
  if (h === 'maelle' && (t.v === 4 || t.v === 6)) return '+25 % de dégâts';
  if (h === 'zephine' && (t.v === 1 || t.v === 2)) return '+40 % de dégâts' + (t.v === 1 ? ', et le givre dure plus longtemps' : '');
  if (h === 'oria' && t.v === 3) return 'tire 12 % plus vite';
  if (h === 'aldric') return '+40 % contre les élites et le boss';
  if (h === 'gorm' && t.echo > 0) return '+30 % : l’écho du cor (une voisine vient de monter)';
  return null; }
// le conseil de Moustache pour chaque niveau : quels héros y sont le mieux placés
const CONSEILS = {
  1:{ h:['maelle', 'oria'], t:'Des gobelins et des sangliers : les canons 💣 de Maëlle et les archers 🏹 d’Oria y font merveille.' },
  2:{ h:['oria', 'zephine', 'pip'], t:'Des chauves-souris, que les canons ne touchent pas : les archers 🏹 d’Oria, le givre ❄ de Zéphine, ou Pip et ses puits, puisqu’ici seuls les puits donnent de l’énergie.' },
  3:{ h:['zephine', 'aldric'], t:'Des boucliers, des chamans et un troll qui se soigne : le poison ☠ de Zéphine, ou Aldric, plus fort contre le troll.' },
  4:{ h:['gorm', 'oria'], t:'Des spectres qui disparaissent : beaucoup de tours différentes, que l’écho du cor de Gorm renforce, ou les archers 🏹 d’Oria.' },
  5:{ h:['aldric', 'maelle'], t:'Des golems de pierre et le Titan : Aldric, plus fort contre le boss et qui soigne le rempart, ou les grandes tours 🗼 de Maëlle.' },
  6:{ h:['zephine', 'oria'], t:'Des crabes qui sautent ta première ligne : du givre ❄ tout en haut des chemins (Zéphine le renforce), et des archers 🏹 d’Oria pour les perroquets.' },
  7:{ h:['pip', 'gorm'], t:'Des singes qui volent tes puits : Pip et ses puits rapides, ou Gorm, dont l’écho du cor renforce les tours voisines du puits.' },
  8:{ h:['zephine', 'maelle'], t:'Le gardien de corail se moque du givre : le poison ☠ de Zéphine ou les canons 💣 de Maëlle. Et garde la ligne du bas libre pour la marée !' },
  9:{ h:['gorm', 'oria'], t:'Des fantômes invisibles et des anguilles qui changent de chemin : des tours de foudre ⚡ un peu partout (Gorm les renforce), et les archers 🏹 d’Oria sur deux chemins voisins.' },
  10:{ h:['aldric', 'maelle'], t:'Le Kraken : Aldric frappe fort le boss et soigne le rempart, Maëlle fait des canons et des grandes tours redoutables.' } };
// =============================================================================================== LOT B (30/11) : LE REMPART ENRICHI
// Cahier des charges : ~/perso/dice-arena/Mecaniques-bilan-30-11.md ; compte rendu : ~/perso/dice-arena/Rempart-enrichi-lot-B.md.
// Plus de niveau maximum · la paire simple (+2) · la fusion à distance · la roue des éléments en temps réel · la Salve · les ordres ·
// le bonus après chaque petite vague · les reliques des boss · un chef toutes les 3-4 vagues · le sans fin (Fléau, points de sauvegarde, défi du jour).
const nivF = n => { n = Math.max(1, n | 0); return n <= R.nivMax ? R.niv[n] : R.niv[R.nivMax] * Math.pow(R.nivPente, n - R.nivMax); };
const eveil = t => t && t.niv >= 10 ? Math.floor(t.niv / 5) - 1 : 0;           // 🌟 tous les 5 niveaux à partir du 10e : +25 % cumulés
const coutDe = t => !t || t.niv < R.nivMax ? 0 : 1 + Math.floor((t.niv - R.nivMax) / 3); // un dé au-delà du niveau 4 coûte un peu d'énergie (1, puis 2…)
// les GROS CHIFFRES : tout l'affichage est × R.aff (100), le rapport vie / dégâts ne change pas ; 950 · 8 450 · 12,3 k · 1,5 M (espaces insécables)
function fmt(n) { n = Math.round(n || 0); const a = Math.abs(n);
  if (a < 10000) return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  if (a < 1e6) return (a < 1e5 ? (n / 1000).toFixed(1).replace('.0', '') : Math.round(n / 1000)).toString().replace('.', ',') + ' k';
  if (a < 1e9) return (n / 1e6).toFixed(a < 1e7 ? 1 : 0).replace('.0', '').replace('.', ',') + ' M';
  return (n / 1e9).toFixed(1).replace('.0', '').replace('.', ',') + ' Md'; }
const aff = n => fmt(n * R.aff);

// ---------------------------------------------------------------- la roue des éléments (comme la Défense, en temps réel)
const ELEM = { 1:'givre', 2:'poison', 4:'feu', 5:'foudre' };
const ELEMS = { givre:{ e:'❄', n:'givre' }, feu:{ e:'🔥', n:'feu' }, foudre:{ e:'⚡', n:'foudre' }, poison:{ e:'☠', n:'poison' } };
const ETAT_DE = { givre:'gele', feu:'fumant', poison:'empoisonne', foudre:null };
const ETATS = {
  gele:{ e:'❄', n:'Gelé', c:'#9fd8ff', d:'Ralenti. Le feu 🔥 (canon) le fera exploser en vapeur ♨.' },
  mouille:{ e:'💧', n:'Mouillé', c:'#4aa3ff', d:'Trempé : la foudre ⚡ va l’électrocuter, et la décharge saute de monstre en monstre.' },
  fumant:{ e:'🔥', n:'Fumant', c:'#ff8a2a', d:'Il brûle un peu chaque seconde. Le poison ☠ fera un nuage toxique.' },
  empoisonne:{ e:'☠', n:'Empoisonné', c:'#7dff6a', d:'Le poison le ronge et il ne se soigne plus. Le givre ❄ le fera éclater en cristaux 💎.' } };
const REACT = {
  vapeur:{ e:'♨', n:'Vapeur', de:'gele', par:'feu', laisse:'mouille', mul:1.6, pct:.12, pctE:.05, zone:1.4, d:'Le feu sur la glace : une explosion de vapeur (12 % de sa vie en plus du tir) touche tout autour et laisse tout le monde Mouillé 💧.' },
  electro:{ e:'⚡', n:'Électrocution', de:'mouille', par:'foudre', laisse:'fumant', mul:1.5, pct:.08, pctE:.04, sauts:3, portee:2.4, d:'La foudre sur un mouillé (8 % de sa vie en plus) : la décharge saute sur 3 monstres proches (les mouillés d’abord, qui s’électrocutent à leur tour), les étourdit et les laisse Fumants 🔥.' },
  nuage:{ e:'☁', n:'Nuage toxique', de:'fumant', par:'poison', laisse:'empoisonne', mul:1, pct:.08, pctE:.04, duree:5, dps:.035, d:'Le poison sur la fumée (8 % de sa vie) : un nuage vert reste 5 s sur place et ronge tous ceux qui le traversent (3,5 % de leur vie par seconde), qui ressortent Empoisonnés ☠.' },
  cristaux:{ e:'💎', n:'Cristaux', de:'empoisonne', par:'givre', laisse:'gele', mul:2.2, pct:.16, pctE:.06, zone:1.2, d:'Le givre sur le poison : il cristallise et éclate (16 % de sa vie en plus, traverse l’armure) ; les éclats touchent autour, et tout le monde finit Gelé ❄.' } };
const ROUE = ['vapeur', 'electro', 'nuage', 'cristaux'];
function reactionDe(S, m, el) {
  let k = ROUE.find(x => REACT[x].de === m.etat && REACT[x].par === el) || null;
  if (!k && el === 'feu' && m.etat === 'mouille' && S.am.rqPoudre) k = 'vapeur';
  if (!k && el === 'foudre' && m.etat === 'gele' && S.am.rqParat) k = 'cristaux';
  return k; }
// ce que ferait un élément sur un monstre (l'annonce « ⚡ ici = électrocution ») : { k } réaction, { etat } nouvel état, { resiste }, ou null
function predit(S, m, el) {
  if (!m || !el || m.mort) return null; const B = M(m);
  if ((el === 'poison' && B.antiPoison) || (el === 'givre' && B.antiGivre)) return { resiste:true, txt:'🚫' };
  const k = reactionDe(S, m, el); if (k) return { k, txt:`${REACT[k].e} ${REACT[k].n}` };
  const e = ETAT_DE[el]; return e && m.etat !== e ? { etat:e, txt:`→ ${ETATS[e].e}` } : null; }
const pctVie = (m, X) => m.pvMax * (m.elite || M(m).boss ? X.pctE : X.pct);
const chaineMul = S => Math.max(1 + svR(S, 'chaineDep'), 1 + R.chaine * Math.max(0, (S.chaine || 0) - 1)); // lot C : Chaîne courte
// applique un ÉLÉMENT (dg = la force du coup qui le porte) : une réaction de la roue, sinon son état
function element(S, m, el, dg, prof) {
  if (!el || !m || m.mort || !atteint(m)) return; const B = M(m);
  if ((el === 'poison' && B.antiPoison) || (el === 'givre' && B.antiGivre)) return;
  const k = reactionDe(S, m, el);
  if (k) { if (!(m.reacT > 0)) reaction(S, m, k, dg, prof || 0); return; } // une réaction par monstre toutes les 1,2 s au plus (sinon tout fond)
  const e = ETAT_DE[el]; if (!e) return;
  if (e === 'fumant') m.brule = { dps:dg * .12, t:R.etatT };
  if (m.etat !== e) S.etatsPoses = (S.etatsPoses || 0) + 1;
  m.etat = e; m.etatT = R.etatT;
}
function laisseEtat(S, x, e) { if (x.mort) return; const B = M(x); if ((e === 'gele' && B.antiGivre) || (e === 'empoisonne' && B.antiPoison)) return;
  x.etat = e; x.etatT = R.etatT; if (e === 'gele' && (!B.boss || (B.fleau && x.brise))) x.lent = Math.max(x.lent, 1.5); }
function reaction(S, m, k, dg, prof, deb) {
  const X = REACT[k]; m.reacT = R.reacCd; m.etat = null; if (k === 'cristaux') m.poison = null;
  if (!deb) { S.chaine = Math.min(R.chaineMax, (S.chaine || 0) + (S.am.rqEcho ? 2 : 1)); S.chaineT = R.chaineT; S.chaineMaxP = Math.max(S.chaineMaxP || 0, S.chaine); }
  const mc = chaineMul(S) * (k === 'vapeur' && S.am.rqChaud ? 1.5 : 1) * (k === 'cristaux' && S.am.rqCristal ? 2 : 1) * (svR(S, 'reacMul') || 1) * (deb || 1); // lot C : Flacons ouverts, Chaudron
  let tot = 0, n = 0; const coup = (x, part, o) => { if (x.mort) return; const d = (dg * X.mul + pctVie(x, X)) * mc * part; tot += d; n++; frappe(S, x, d, Object.assign({ reac:true, voit:true }, o)); };
  S.reacs = S.reacs || { vapeur:0, electro:0, nuage:0, cristaux:0 }; S.reacs[k]++; S.reactions = (S.reactions || 0) + 1;
  if (k === 'vapeur' || k === 'cristaux') {
    const z = X.zone * (k === 'vapeur' && S.am.rqChaud ? 1.5 : 1), autour = S.monstres.filter(x => x !== m && atteint(x) && Math.hypot(x.c - m.c, x.y - m.y) <= z);
    coup(m, 1, { perce:k === 'cristaux' }); autour.forEach(x => { coup(x, .8, { perce:k === 'cristaux' }); laisseEtat(S, x, X.laisse); }); laisseEtat(S, m, X.laisse);
  } else if (k === 'electro') {
    coup(m, 1); if (!M(m).boss) m.racine = Math.max(m.racine, .8); laisseEtat(S, m, X.laisse);
    let reste = X.sauts + (S.am.rqCond ? 2 : 0), de = m; const deja = new Set([m.id]);
    while (reste-- > 0) { const o = S.monstres.filter(x => !deja.has(x.id) && atteint(x) && Math.hypot(x.c - de.c, x.y - de.y) <= X.portee)
        .sort((a, b) => ((b.etat === 'mouille') - (a.etat === 'mouille')) || (Math.hypot(a.c - de.c, a.y - de.y) - Math.hypot(b.c - de.c, b.y - de.y)))[0];
      if (!o) break; deja.add(o.id); fx(S, { t:'saut', de:de.id, a:o.id });
      if (o.etat === 'mouille' && !(o.reacT > 0) && (prof || 0) < 6) reaction(S, o, 'electro', dg, (prof || 0) + 1);
      else { coup(o, .5); if (!M(o).boss) o.racine = Math.max(o.racine, .5); laisseEtat(S, o, X.laisse); }
      de = o; }
  } else if (k === 'nuage') {
    coup(m, 1); laisseEtat(S, m, X.laisse);
    (S.nuages = S.nuages || []).push({ id:++MID, c:m.c, y:Math.max(.4, m.y), t:X.duree + (S.am.rqNuage ? 3 : 0) + (S.heros === 'pip' ? 1 : 0), dps:X.dps * (S.heros === 'pip' ? 1.5 : 1) });
  }
  if (S.am.rqFolle && (S.folleV || 0) < 4) { S.folleV = (S.folleV || 0) + 1; S.energie = Math.min(R.energieMax, S.energie + 1); }
  fx(S, { t:'reac', k, id:m.id, c:m.c, y:m.y, n:S.chaine, dg:tot, nb:n, prof:prof || 0 });
  if (!prof) log(S, `${X.e} ${X.n}${S.chaine > 1 ? ` (chaîne ×${S.chaine})` : ''} : ${aff(tot)} de dégâts sur ${n} monstre${n > 1 ? 's' : ''}.`);
  // 🫕 LE CHAUDRON QUI DÉBORDE : chaque réaction en déclenche une 2e au hasard (à 30 %), qui ne compte ni pour la chaîne ni pour la roue
  if (deb) return;
  if (svR(S, 'chaudron') && !m.mort) { const k2 = ROUE.filter(x => x !== k)[Math.floor(S.rng() * 3)]; S.debords = (S.debords || 0) + 1; fx(S, { t:'deborde', id:m.id, k:k2 }); reaction(S, m, k2, dg, (prof || 0) + 1, .3); }
  S.roue = S.roue || []; if (!S.roue.includes(k)) S.roue.push(k);
  if (ROUE.every(x => S.roue.includes(x))) { S.roue = []; S.roues = (S.roues || 0) + 1; S.energie = Math.min(R.energieMax, S.energie + 5); S.jauge = Math.min(R.jaugeMax, S.jauge + 2);
    fx(S, { t:'roue' }); log(S, '🎡 La roue a tourné : les 4 réactions ! +5 ◆ et +2 à la jauge d’Ultime.'); }
}
// le temps des états, de la brûlure, des nuages, de la chaîne (appelé à chaque pas)
function roueTemps(S) {
  if (S.chaineT > 0) { S.chaineT -= PAS; if (S.chaineT <= 0) S.chaine = 0; }
  for (const m of S.monstres) { if (m.mort) continue;
    if (m.reacT > 0) m.reacT -= PAS;
    if (m.etat) { m.etatT -= PAS; if (m.etatT <= 0) m.etat = null; }
    if (m.brule) { frappe(S, m, m.brule.dps * PAS, { perce:true, voit:true, dot:true }); m.brule.t -= PAS; if (m.brule.t <= 0 || m.etat !== 'fumant') m.brule = null; } }
  if (S.nuages && S.nuages.length) { for (const n of S.nuages) { n.t -= PAS;
      S.monstres.forEach(x => { if (atteint(x) && x.c === n.c && Math.abs(x.y - n.y) <= .9) { frappe(S, x, x.pvMax * n.dps * (M(x).boss ? .4 : 1) * PAS, { perce:true, voit:true, dot:true }); if (!x.etat && !M(x).antiPoison) laisseEtat(S, x, 'empoisonne'); } }); }
    S.nuages = S.nuages.filter(n => n.t > 0); }
}
// LA MÉTÉO de la vague (idée de la Défense) : les monstres de cette vague ARRIVENT avec un état
const METEO = {
  clair:{ e:'☀', n:'Temps clair', d:'Aucun effet.' },
  pluie:{ e:'🌧', n:'Pluie', etat:'mouille', d:'Les monstres de cette vague arrivent Mouillés 💧 : la foudre ⚡ va s’amuser.' },
  froid:{ e:'🥶', n:'Grand froid', etat:'gele', d:'Les monstres de cette vague arrivent Gelés ❄ : prépare le canon 🔥 pour la vapeur.' },
  canicule:{ e:'🌞', n:'Canicule', etat:'fumant', d:'Les monstres de cette vague arrivent Fumants 🔥 : le poison ☠ fera des nuages.' } };
const tireMeteo = (S, iv) => iv < 2 ? 'clair' : S.rng() < .35 ? ['pluie', 'froid', 'canicule'][Math.floor(S.rng() * 3)] : 'clair';

// ---------------------------------------------------------------- ✨ LA SALVE (un toucher lance tous les pouvoirs prêts ; 🔒 en réserve = ils attendent)
// L'ordre de la Salve est pensé pour faire tourner la roue : givre ❄ → canon 🔥 (vapeur) → foudre ⚡ (électrocution) → poison ☠ (nuage) → archers → grande tour.
const ORDRE_SALVE = [1, 4, 5, 2, 3, 6];
const rechargePw = S => (S.am.rqRapide ? 14 : R.pouvoirRecharge) * (svR(S, 'echo') ? .75 : 1); // lot C : l'Écho du Rempart
const ciblesPw = (S, i) => { const t = S.cases[i]; if (!t || !t.v) return 0; return S.monstres.filter(m => atteint(m) && (t.v === 1 || t.v === 5 || m.c === i % NC)).length; };
function salveListe(S) { const L = [];
  for (const v of ORDRE_SALVE) { if ((S.reserve || {})[v]) continue; let b = -1, bn = 0;
    S.cases.forEach((t, i) => { if (t && t.v === v && pouvoirPret(t)) { const n = ciblesPw(S, i) + t.niv / 100; if (n >= 1 && n > bn) { bn = n; b = i; } } });
    if (b >= 0) L.push(b); }
  return L; }
function salve(S) {
  if (S.fini) return 'Le niveau est fini.'; const L = salveListe(S);
  if (!L.length) { const pr = S.cases.some(t => pouvoirPret(t)); return pr ? (S.cases.some(t => pouvoirPret(t) && !(S.reserve || {})[t.v]) ? 'Aucun pouvoir prêt n’a de cible pour l’instant.' : 'Tes pouvoirs prêts sont tous en réserve 🔒.') : 'Aucun pouvoir n’est prêt.'; }
  L.forEach(i => pouvoir(S, i)); S.salves = (S.salves || 0) + 1; if (L.length >= 2) S.salvesPleines = (S.salvesPleines || 0) + 1; fx(S, { t:'salve', n:L.length, L }); log(S, `✨ Salve : ${L.length} pouvoir${L.length > 1 ? 's' : ''} lancé${L.length > 1 ? 's' : ''}.`); return null; }
function reserver(S, v) { S.reserve = S.reserve || {}; S.reserve[v] = !S.reserve[v]; log(S, `${S.reserve[v] ? '🔒' : '✨'} Pouvoir ${POUVOIRS[v].n} ${S.reserve[v] ? 'mis en réserve' : 'relâché'}.`); return null; }

// ---------------------------------------------------------------- 📯 LES ORDRES (au choix ; l'ordre propre du héros = son sort, gratuit quand il est rechargé)
const ORDRES = {
  concentre:{ e:'🎯', n:'Feu concentré', col:true, d:'Les tours du chemin choisi tirent +50 % pendant 8 s.' },
  gel:{ e:'🌬', n:'Vent glacé', col:true, el:'givre', k:1.2, d:'Chaque monstre du chemin choisi prend un coup de givre, puis le givre : il gèle… ou éclate en 💎 cristaux s’il est empoisonné.' },
  braises:{ e:'🔥', n:'Braises', col:true, el:'feu', k:1.4, d:'Chaque monstre du chemin choisi prend un coup de feu : il devient Fumant… ou ♨ vapeur s’il est gelé.' },
  miasme:{ e:'☠', n:'Miasme', col:true, el:'poison', k:1, d:'Chaque monstre du chemin choisi prend un coup de poison : il est Empoisonné… ou ☁ nuage toxique s’il est Fumant.' },
  orage:{ e:'⛈', n:'Orage', col:true, el:'foudre', k:1.2, d:'Chaque monstre du chemin choisi prend un coup de foudre : ⚡ électrocution s’il est Mouillé.' },
  averse:{ e:'🌧', n:'Averse', d:'Tous les monstres SANS état deviennent Mouillés 💧 tout de suite : prépare l’électrocution.' },
  renfort:{ e:'🧱', n:'Renforcer le rempart', d:'Le rempart reprend 2 PV.' } };
const coutOrdre = () => R.ordreCout;
// la force moyenne de tes tours (au moins celle d'une tour d'archers niveau 1) : la base des ordres
function forceMoy(S) { const L = S.cases.map((t, i) => t && t.v ? degat(S, t, i) : 0).filter(x => x > 0); const b = SORTES[3].dg * (S.ech || 1) * (S.puiss || 1); return Math.max(b, L.length ? L.reduce((a, x) => a + x, 0) / L.length : b); }
function inutileOrdre(S, k, c) { const O = ORDRES[k], vis = S.monstres.filter(m => atteint(m) && !M(m).fixe || (atteint(m) && M(m).kraken));
  if (O.col && c != null) { if (k === 'concentre') { let t = 0; for (let r = 0; r < NR; r++) { const x = S.cases[ix(c, r)]; if (x && x.v) t++; } if (!t) return 'aucune tour sur ce chemin'; }
    return vis.some(m => m.c === c) ? null : 'aucun monstre sur ce chemin'; }
  if (O.col) return [0, 1, 2, 3, 4].every(x => inutileOrdre(S, k, x)) ? 'aucun chemin avec des monstres' : null;
  if (k === 'averse') return vis.some(m => !m.etat) ? null : 'aucun monstre sans état';
  if (k === 'renfort') return S.rempart >= S.rempartMax ? 'le rempart est plein' : null;
  return null; }
function ordre(S, k, c) {
  if (S.fini) return 'Le niveau est fini.'; const O = ORDRES[k]; if (!O) return 'Ordre inconnu.';
  if (S.ordreT > 0) return `Les ordres se rechargent (${Math.ceil(S.ordreT)} s).`; const p = coutOrdre(); if (S.energie < p) return `Un ordre coûte ${p} ◆.`;
  if (O.col && c == null) return 'Choisis un chemin.'; const pq = inutileOrdre(S, k, c); if (pq) return 'Cet ordre ne servirait à rien : ' + pq + '.';
  S.energie -= p; S.ordreT = R.ordreRecharge; S.ordres = (S.ordres || 0) + 1;
  if (k === 'concentre') S.focus = { c, t:8 };
  else if (O.el) { const F = forceMoy(S) * O.k; S.monstres.filter(m => atteint(m) && m.c === c).forEach(m => { frappe(S, m, F, { voit:true }); if (O.el === 'givre' && !M(m).boss && !M(m).antiGivre) m.lent = Math.max(m.lent, 2); if (O.el === 'poison' && !M(m).antiPoison) m.poison = { dps:F * .4, t:4 }; element(S, m, O.el, F); }); }
  else if (k === 'averse') S.monstres.filter(m => atteint(m) && !m.etat).forEach(m => laisseEtat(S, m, 'mouille'));
  else if (k === 'renfort') S.rempart = Math.min(S.rempartMax, S.rempart + 2);
  fx(S, { t:'ordre', k, c }); log(S, `${O.e} Ordre : ${O.n}${O.col ? ` (chemin ${c + 1})` : ''} · ${p} ◆.`); return null; }

// ---------------------------------------------------------------- 🎁 LE BONUS APRÈS CHAQUE PETITE VAGUE (1 parmi 3, sans arrêter le jeu : 9 s pour toucher)
// (les grosses vagues gardent leurs cartes d'amélioration, qui arrêtent le temps ; après un chef ou un boss, l'une des trois est une RELIQUE)
const BONUS = {
  energie:{ e:'◆', n:'+6 ◆', d:'6 énergies tout de suite.' },
  de:{ e:'🎲', n:'Un dé', d:'Un dé de plus dans ta réserve.' },
  pv:{ e:'🧱', n:'+1 PV', d:'Le rempart reprend 1 PV.' },
  jauge:{ e:'⚡', n:'+3 jauge', d:'3 points de jauge d’Ultime.' },
  recharge:{ e:'✨', n:'Pouvoirs −8 s', d:'Les pouvoirs de toutes tes tours se rechargent de 8 s.' },
  forge:{ e:'⚒', n:'Forge', d:'Ta tour la plus faible monte d’un niveau, sans dé.' },
  averse:{ e:'🌧', n:'Averse', d:'Tous les monstres sans état deviennent Mouillés 💧.' } };
function bonusOk(S, k) { if (k === 'de') return S.des.length < R.desMax; if (k === 'pv') return S.rempart < S.rempartMax; if (k === 'forge' || k === 'recharge') return S.cases.some(t => t && t.v); if (k === 'averse') return S.monstres.some(m => atteint(m) && !m.etat) || S.file.some(x => x.t < S.t + 6); return true; }
function proposeBonus(S) { if (S.sansBonus) return; const L = Object.keys(BONUS).filter(k => bonusOk(S, k)), C = [];
  while (C.length < 3 && L.length) C.push(L.splice(Math.floor(S.rng() * L.length), 1)[0]); if (C.length) { S.bonus = { cartes:C, t:R.bonusVie }; fx(S, { t:'bonus' }); } }
function prendreBonus(S, k) { if (!S.bonus || !S.bonus.cartes.includes(k)) return 'Ce bonus n’est plus là.'; S.bonus = null; S.bonusPris = (S.bonusPris || 0) + 1;
  if (k === 'energie') S.energie = Math.min(R.energieMax, S.energie + 6);
  else if (k === 'de') S.des.push({ id:++MID, v:tireDe(S) });
  else if (k === 'pv') S.rempart = Math.min(S.rempartMax, S.rempart + 1);
  else if (k === 'jauge') S.jauge = Math.min(R.jaugeMax, S.jauge + 3);
  else if (k === 'recharge') S.cases.forEach(t => { if (t && t.pw > 0) t.pw = Math.max(0, t.pw - 8); });
  else if (k === 'forge') { let b = -1; S.cases.forEach((t, i) => { if (t && t.v && (b < 0 || t.niv < S.cases[b].niv)) b = i; }); if (b >= 0) { S.cases[b].niv++; fx(S, { t:'monte', i:b }); } }
  else if (k === 'averse') S.monstres.filter(m => atteint(m) && !m.etat).forEach(m => laisseEtat(S, m, 'mouille'));
  fx(S, { t:'bonusPris', k }); log(S, `🎁 Bonus : ${BONUS[k].e} ${BONUS[k].n}.`); return null; }

// ---------------------------------------------------------------- 🏺 LES RELIQUES (une des trois cartes, après un chef ou un boss abattu)
const RELIQUES = {
  rqGivre:{ e:'❄', n:'Givre éclatant', d:'Un monstre gelé qui tombe éclate : ses voisins sont gelés à leur tour.' },
  rqChaud:{ e:'♨', n:'Chaudière', d:'La vapeur fait 50 % de plus et touche plus loin.' },
  rqCond:{ e:'🔌', n:'Conducteur', d:'L’électrocution saute sur 2 monstres de plus.' },
  rqNuage:{ e:'☁', n:'Brume tenace', d:'Les nuages toxiques durent 3 s de plus.' },
  rqCristal:{ e:'💎', n:'Cristal pur', d:'Les cristaux font deux fois plus mal.' },
  rqFolle:{ e:'🎡', n:'Roue folle', d:'Chaque réaction donne +1 ◆ (4 par vague au plus).' },
  rqEcho:{ e:'🔁', n:'Écho de la roue', d:'La chaîne monte deux fois plus vite.' },
  rqPoudre:{ e:'🧨', n:'Poudre noire', d:'Le feu sur un monstre Mouillé fait aussi de la vapeur.' },
  rqParat:{ e:'🗲', n:'Paratonnerre de cuivre', d:'La foudre sur un monstre Gelé fait éclater des cristaux.' },
  rqCoeur:{ e:'🏰', n:'Cœur de pierre', d:'Le rempart gagne 5 PV (son maximum aussi).' },
  rqRapide:{ e:'⏱', n:'Mécanique huilée', d:'Les pouvoirs des tours se rechargent en 14 s au lieu de 20.' } };
RARETES.q = { n:'Relique', p:0 };
Object.keys(RELIQUES).forEach(k => { AMELIO[k] = Object.assign({ r:'q', relique:true }, RELIQUES[k]); });

// ---------------------------------------------------------------- 👑 LES CHEFS (un boss au milieu de chaque niveau, à partir du niveau 2) et LE FLÉAU (sans fin)
MONSTRES.roitroll = { n:'Roi des trolls', e:'👑', pv:110, vit:.2, dg:8, boss:true, chef:true, regen:3, d:'Un chef : beaucoup de vie, il change de chemin et se soigne… sauf s’il est empoisonné. Abattu, il laisse une RELIQUE.', contre:'Le poison ☠ (plus de soin), la grande tour 🗼 et le canon 💣.' };
MONSTRES.capitaine = { n:'Capitaine Grisebarbe', e:'🏴‍☠️', pv:100, vit:.22, dg:8, boss:true, chef:true, d:'Le chef des pirates : il change de chemin. Abattu, il laisse une RELIQUE.', contre:'Toutes tes plus grosses tours, et la Salve ✨.' };
MONSTRES.golemroi = { n:'Golem ancien', e:'🗿', pv:140, vit:.15, dg:10, boss:true, chef:true, antiPoison:true, d:'Un chef de pierre, très lent et très solide ; le poison ne prend pas. Abattu, il laisse une RELIQUE.', contre:'Le canon 💣, la grande tour 🗼, et la vapeur ♨ (givre puis canon).' };
MONSTRES.fleau = { n:'Le Fléau', e:'☄', pv:420, vit:.14, dg:10, boss:true, chef:true, fleau:true, d:'Il revient à chaque vague après la 25e, plus fort à chaque fois. Il n’est pas invincible : la roue, la Salve et tes plus grosses tours le font tomber.', contre:'Tout ce que tu as : la chaîne de réactions, la Salve, l’Ultime.' };
const CHEF_M = { 1:'roitroll', 2:'capitaine' };
// 30/11 (lot B) : avec la roue, la Salve, les paires et le bonus, le débutant gagnait 100 % du premier monde : niveaux 3 à 5 plus solides (×LOTB_M1)
const LOTB_M1 = { 3:1.6, 4:1.8, 5:1.9 }; Object.keys(LOTB_M1).forEach(n => { NIVEAUX[n - 1].f *= LOTB_M1[n]; });

// ---------------------------------------------------------------- ♾ LE SANS FIN (vagues fabriquées au fur et à mesure)
// La vie des monstres monte de SF.vie par vague, TOUS tes dégâts de SF.ech (S.ech) : le rapport grandit doucement, ce sont les NIVEAUX des tours qui suivent.
// Un boss toutes les 3 vagues (relique + point de sauvegarde), le Fléau à chaque vague dès la 25e (franchissable : SF.fleauPente par vague, crochet du Savoir).
const SF = { vie:1.14, ech:1.085, fleau:25, fleauPente:1.25, f:.75, ecart:20, ecartBoss:12, depart:8 };
const SF_POOL = [[0, 'gobelin'], [0, 'sanglier'], [1, 'chauve'], [3, 'bouclier'], [5, 'troll'], [5, 'chaman'], [7, 'spectre'], [7, 'mineur'], [9, 'golem'], [12, 'crabe'], [12, 'corail'], [14, 'anguille'], [14, 'fantome']];
const SF_BOSS = ['roitroll', 'capitaine', 'golemroi', 'roitroll', 'capitaine', 'golemroi', 'titan']; // le Titan (qui fait tomber le rempart s'il l'atteint) à la vague 21, puis toutes les 21 vagues
const numVague = (S, iv) => (S.vDepart || 0) + iv + 1; // le numéro affiché d'une vague (le sans fin peut repartir d'un point de sauvegarde)
function genSF(S, iv) {
  const v = (S.vDepart || 0) + iv, pool = SF_POOL.filter(x => x[0] <= v).map(x => x[1]), n = 3 + Math.floor(v / 3), L = [];
  for (let j = 0; j < n; j++) { const m = pool[Math.floor(S.rng() * pool.length)]; L.push(v >= 4 && S.rng() < Math.min(.3, .06 + v * .01) ? m + '*' : m); }
  const boss = v % 3 === 2; if (boss) L.unshift(SF_BOSS[Math.floor(v / 3) % SF_BOSS.length]);
  if (v + 1 >= SF.fleau) L.unshift('fleau');
  return [L, boss]; }
const kVie = (S, iv) => Math.pow(SF.vie, (S.vDepart || 0) + iv);
const kEch = (S, iv) => Math.pow(SF.ech, (S.vDepart || 0) + iv);
// ajoute les vagues suivantes à la file (sans fin) : il y en a toujours 3 d'avance
function ajouteVagues(S) {
  while (S.L.vagues.length - Math.max(0, S.vagueVue) < 4) {
    const iv = S.L.vagues.length, prev = S.L.vagues[iv - 1], t0 = iv ? Math.max(S.t + 4, prev[0] + (prev[2] ? SF.ecart + SF.ecartBoss : SF.ecart)) : SF.depart, [liste, boss] = genSF(S, iv);
    S.L.vagues.push([t0, liste, boss]); S.vStat.push({ pertes:0, morts:[], vus:0, finis:0, n:0 }); S.meteoV.push(tireMeteo(S, (S.vDepart || 0) + iv));
    const nb = Math.round(liste.length * (iv < 2 && !S.vDepart ? 2 : 3)), pas = 2.6 * liste.length / nb, k = kVie(S, iv);
    let nn = 0; for (let j = 0; j < nb; j++) { const m = liste[j % liste.length]; if (j >= liste.length && (MONSTRES[m.replace('*', '')].boss)) continue; S.file.push({ t:t0 + j * pas + S.rng() * 1.2, m, vague:iv, k, doux:iv < 2 && !S.vDepart }); nn++; }
    S.vStat[iv].n = nn; S.file.sort((a, b) => a.t - b.t); S.vT.push(t0); if (boss) S.grosses.push(iv);
    S.fin = S.file[S.file.length - 1].t;
  }
}
// opts : { graine, force, defi (le défi du jour), depart (un point de sauvegarde), savoir:{ degats, fleau, rempart } (crochet du lot C) }
function nouvelleSansFin(heros, o) {
  o = o || {}; const L0 = { n:o.defi ? 'Le défi du jour' : 'Sans fin', sortes:[3, 4, 1, 2, 5, 6], puits:true, bowling:true, runes:true, sansFin:true, f:SF.f, vagues:[], decor:[] };
  const S = nouvelle(heros, 1, Object.assign({}, o, { L:L0, adapt:false }));
  S.sansFin = true; S.defiJour = o.defi || null; S.nbVagues = 1e6; S.bowling = 1;
  if (S.savoir && S.savoir.rempart) { S.rempart += S.savoir.rempart; S.rempartMax += S.savoir.rempart; }
  if (o.depart) restaure(S, o.depart);
  // lot C : un DÉPART AVANCÉ (vague 10, 20, 30) : rempart vide, budget de tours et de niveaux à placer soi-même, le temps arrêté
  if (o.avance && S.savoir) { const B = o.budget || {}; S.vDepart = o.avance - 1; S.energie = B.energie || S.energie; if (B.rempart) S.rempart = Math.min(S.rempartMax, B.rempart); S.prep = { tours:B.tours || 9, niveaux:B.niveaux || 40 }; S.repart = true;
    log(S, `🚩 Départ à la vague ${o.avance} : ${S.prep.tours} tours et ${S.prep.niveaux} niveaux à placer, puis « Lancer la vague ».`); }
  ajouteVagues(S); return S; }
// un POINT DE SAUVEGARDE (après chaque boss vaincu en sans fin) : ce qu'il faut pour repartir de la vague suivante
function pointSauvegarde(S, iv) { return { vague:numVague(S, iv), heros:S.heros, energie:Math.floor(S.energie), rempart:Math.ceil(S.rempart), rempartMax:S.rempartMax,
  cases:S.cases.map(t => t ? { v:t.v, niv:t.niv, et:t.et || 0, spe:t.spe || null, evo:!!t.evo, puits:!!t.puits, paye:t.paye || 0 } : null), amelio:S.amelio.slice(), grandit:Object.assign({}, S.grandit), besaceMax:S.besaceMax, date:Date.now() }; }
function restaure(S, P) { S.vDepart = P.vague; S.energie = P.energie; S.rempartMax = P.rempartMax; S.rempart = Math.min(P.rempartMax, P.rempart); S.besaceMax = P.besaceMax || S.besaceMax;
  S.cases = P.cases.map(c => !c ? null : c.puits ? { id:++MID, puits:true, acc:0, paye:c.paye } : { id:++MID, v:c.v, niv:c.niv, et:c.et, spe:c.spe, evo:c.evo, cd:.3, paye:c.paye, pw:0 });
  S.amelio = P.amelio.slice(); S.amelio.forEach(k => { S.am[k] = true; }); S.grandit = Object.assign({}, P.grandit || {}); S.repart = true; }
// LE DÉFI DU JOUR (même graine pour tous ce jour-là) : ★ 8 vagues · ★★ 15 vagues · ★★★ le défi du jour
const DEFIS_JOUR = {
  reac:{ n:'25 réactions', d:'Déclenche 25 réactions de la roue (vapeur, électrocution, nuage, cristaux).', ok:S => (S.reactions || 0) >= 25 },
  roue:{ n:'La roue tourne', d:'Fais tourner la roue 2 fois (les 4 réactions, deux fois).', ok:S => (S.roues || 0) >= 2 },
  chaine:{ n:'Chaîne ×6', d:'Monte la chaîne de réactions jusqu’à ×6.', ok:S => (S.chaineMaxP || 0) >= 6 },
  salves:{ n:'Trois Salves', d:'Lance 3 Salves ✨ de 2 pouvoirs ou plus.', ok:S => (S.salvesPleines || 0) >= 3 },
  paires:{ n:'Quatre paires', d:'Fais monter des tours avec 4 paires de dés.', ok:S => (S.paires || 0) >= 4 } };
const jourCle = d => { d = d || new Date(); return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate(); };
function defiDuJour(cle) { const K = Object.keys(DEFIS_JOUR); cle = cle || jourCle(); return { cle, k:K[cle % K.length], graine:(cle * 2654435761) >>> 0 }; }
const vaguesTenues = S => S.vagueTenue == null ? (S.vDepart || 0) : numVague(S, S.vagueTenue);
const etoilesSF = S => !S.defiJour ? 0 : (vaguesTenues(S) >= 8 ? 1 : 0) + (vaguesTenues(S) >= 15 ? 1 : 0) + (DEFIS_JOUR[S.defiJour.k].ok(S) ? 1 : 0);

const API = { DECOR, piegeDecor, toucherMonstre, AMELIO, FAMILLES, RARETES, EVOS, tireChoix, choisirAmelio, relancerChoix, passerChoix, evoDe, famillesDe, reforger, prixReforge, EVTS, toucherCadeau, pouvoirPret, OBJETS, lancerObjet, poserObjet, voisinFort, PAS, NC, NR, HAUT, R, SORTES, PUITS, EFFET_PAIRE, POUVOIRS, MONSTRES, ELITE, HEROS_R, NIVEAUX, SORTS_R, SPE, DEFIS,
  nouvelle, batir, deplacer, echanger, demolir, rendDemolir, poserDe, poserPaire, jeterDe, bowling, ultime, pouvoir, etape, avance,
  ramasser, monterEnergie, acheterDe, prixMonter, PRIX_DE, appelInfo, appelVague, sort, specialiser, medailles, sousTerre, revele, posVague,
  annonces, defendu, etoiles, avancement, prixDe, nomTour,
  svR, caseOr, poseVeteran, prepBatir, prepMonte, prepFin, changeFace, choisirMeteo, parier, geantePossible, geantesDe, geante, deFouPret, deFou, GEANTE_NIV,
  nivF, eveil, coutDe, fmt, aff, paires, fusionner, fusionsDe, prixEtoile, ELEM, ELEMS, ETATS, REACT, ROUE, predit, reactionDe, METEO, salve, salveListe, reserver, ciblesPw, rechargePw, ORDRES, ordre, inutileOrdre, coutOrdre, forceMoy,
  BONUS, prendreBonus, RELIQUES, SF, nouvelleSansFin, numVague, pointSauvegarde, DEFIS_JOUR, defiDuJour, jourCle, etoilesSF, vaguesTenues, atteint, voisins, comboChemin, runesAutour, degat, cadence, ix, bonusHeros, CONSEILS, PAL_REMPART, palierRempart, HERO_NIV, HERO_BOSS };
if (typeof module !== 'undefined' && module.exports) module.exports = API; else racine.REMPART = API;
})(typeof window !== 'undefined' ? window : globalThis);
