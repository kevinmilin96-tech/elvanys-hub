# Fabrique labo/boost/types-de-jeux.html (répertoire des types de jeux de Boost). À relancer après chaque nouveau jeu : python3 outils/types-de-jeux.py
import html, os, re
D='demo'; F='fev'; M='mars'; A='avril'
NOM={D:('✅ En ligne sur la démo','d'),F:('🟡 Prêt, février 2027','p'),M:('🟡 Prêt, mars 2027','p'),A:('🟡 Prêt, avril 2027','p')}
LIEN={F:'/boost/jeux-fevrier/',M:'/boost/jeux-mars/',A:'/boost/jeux-avril/'}
# (type, geste, comment on joue, [(clé du code, jeu, salle, état)], idées de reprise)
FAM=[
('⚡ Réflexe et rapidité','Voir vite, toucher vite.',[
 ('La chasse','👆 toucher','Des cibles apparaissent au hasard et s’enfuient. On les touche avant.',[('stress','👾 Chasse au stress','Salle bonus, Mois sans tabac',D),('ghosts','👻 Chasse aux fantômes','La crypte, Halloween',D)],'pièces d’or, cadeaux'),
 ('Le tape-taupe','👆 toucher','Des têtes sortent de leur cachette. On tape les bonnes, jamais les autres.',[('tapelutin','🧝 Tape-lutin','L’Atelier des Lutins, Noël',D),('risque','⚠️ Tape le risque !','Le bureau de Gérard, sécurité',A)],'« Éteins tout ! » (juin)'),
 ('Le tir de bulles','🎯 viser et lâcher','On vise, on lâche : trois pareilles qui se touchent éclatent.',[('citrouille','🎃 Le Tir à la Citrouille','La crypte, Halloween',D),('coeurs','💌 Les cœurs en bulles','La boîte aux petits mots, Saint-Valentin',F)],'boules de Noël'),
 ('Les envahisseurs','↔️ glisser','Des rangées descendent. On glisse de gauche à droite, le personnage tire tout seul.',[('invaders','🥨 Les Bretzels de l’espace','L’Atelier des Lutins, Noël',D)],'« Les décibels de l’espace » (juin)'),
 ('L’attrape','↔️ glisser','Tout tombe du haut. On déplace son panier pour attraper le bon et éviter le mauvais.',[('oeufs','🐣 La pluie d’œufs','Le verger du lapin, Pâques',M)],'la gourde (juin), le panier de récolte (septembre)')]),
('🎯 Adresse et précision','Le bon moment, la bonne force, la main sûre.',[
 ('La tour','👆 toucher au bon moment','Un bloc passe de gauche à droite. On le pose pile au-dessus, sinon il rétrécit.',[('tour','🏰 La Tour du Manoir Hanté','La crypte, Halloween',D),('geant','⛄ Le géant de neige','La cabane du saleur, hiver',F)],'tour de cadeaux, pyramide de cartons'),
 ('Le rythme','👆 toucher au bon moment','Des lumières arrivent en cadence. On touche quand elles sont pile à leur place.',[('minuit','🕛 Pile à minuit','La terrasse de minuit, Nouvel An',D)],'« Le concert du parking » (juin)'),
 ('La réaction en chaîne','👆 un seul toucher','Une étincelle en allume d’autres, qui en allument d’autres. Tout se joue sur le bon endroit.',[('bouquet','🎆 Le bouquet en chaîne','La terrasse de minuit, Nouvel An',D)],'« Merci en chaîne » (mai)'),
 ('Le palet','🏹 tirer et lâcher','On dose sa force pour s’arrêter au plus près du centre.',[('palet','🥌 Le palet givré','La cabane du saleur, hiver',F)],'la pétanque de la guinguette (juillet)'),
 ('L’arrêt pile','✋ garder le doigt appuyé','On garde le doigt appuyé et on lâche juste au bon poids.',[('botte','🌱 La botte parfaite','La cabane du producteur, asperge',A)],'« La quintaine » (juillet)'),
 ('Le tracé','✍️ dessiner','On suit un modèle avec le doigt. Le jeu donne la précision en %.',[('barbier','✂️ Le barbier de précision','Salle bonus, Mois sans tabac',D),('pinceau','🖌️ Le pinceau du maître','La maison de thé, Japon',M)],'le cœur, le ruban, la signature')]),
('🧱 Ranger et empiler','Trouver la bonne place.',[
 ('Les lignes de cartons','↔️ glisser et tourner','Les cartons tombent. On remplit des lignes entières pour les faire disparaître.',[('tetris','📦 Le Tetris des cartons','Le centre de tri, déchets',D)],''),
 ('La palette','👆 choisir la place','On empile 10 colis : le lourd en bas, rien qui dépasse, rien qui penche. Pas de chronomètre.',[('palette','📦 La palette parfaite','Le bureau de Gérard, sécurité',A)],'le coffre de la voiture, le chariot du client')]),
('🔀 Trier et décider','Choisir vite, mais choisir bien.',[
 ('Le tri','↔️ glisser','Une carte arrive. On la glisse dans la bonne case.',[('sort','♻️ Le tri sélectif','Le centre de tri, déchets',D),('resolutions','🎊 Les bonnes résolutions','La terrasse de minuit, Nouvel An',D)],'« L’armure de tous les jours » (juillet)'),
 ('Le tapis roulant','👆 3 boutons','Les objets défilent. Pour chacun, on choisit la bonne action avant qu’il tombe.',[('chaine','🎁 La Chaîne de montage','L’Atelier des Lutins, Noël',D),('vestiaire','🧥 Le vestiaire d’hiver','La cabane du saleur, hiver',F)],'la réception des marchandises'),
 ('La cuisine','👆 enchaîner','Les commandes s’affichent. On prépare, on cuit, on sert, et on fait attention aux allergies.',[('bredeles','🍪 La Brigade des Bredeles','L’Atelier des Lutins, Noël',D),('labo','🍕 Coup de feu au labo','Le bureau de Gérard, sécurité',A)],'la brigade des cannelés (septembre)'),
 ('La remise en ordre','👆 toucher','Des souvenirs mélangés à remettre dans l’ordre, avec 3 vies.',[('annee','🗓️ Remets l’année dans l’ordre','La boîte à souvenirs, bilan',D)],'« Les gestes dans l’ordre » (juillet)')]),
('🧠 Mémoire et observation','Regarder, retenir, trouver.',[
 ('Le mémo','👆 toucher','Des cartes face cachée. On retrouve les paires.',[('feve','👑 Où est la fève ?','L’atelier du pâtissier, Galette',D)],'les gestes de sécurité'),
 ('Les paires qui vont ensemble','👆 toucher','On relie deux cartes différentes : une personne et son invention.',[('pionnieres','💜 Elles ont changé le monde','La galerie des pionnières, 8 mars',M)],'un métier et son outil'),
 ('Les gobelets','👀 suivre des yeux','Trois cachettes se mélangent de plus en plus vite. Où est-elle ?',[('masques','🎭 Sous quel masque ?','Les coulisses du carnaval',F)],'les citrouilles (octobre)'),
 ('Les chemins','👀 suivre des yeux','Des chemins se croisent. On devine où l’on arrive avant de lancer.',[('bambou','🎋 Les chemins de bambou','La maison de thé, Japon',M)],'« Suis le ruban » (octobre)'),
 ('L’intrus dans la foule','👀 chercher','Des dizaines de dessins pareils, un seul différent.',[('trefle','☘️ Le trèfle à quatre feuilles','Le champ de trèfles, Saint-Patrick',M)],'l’étiquette fausse du rayon')]),
('🕹️ Jeux rétro','Comme sur les vieilles consoles : on avance et on évite.',[
 ('Le vol','✋ appuyer et relâcher','On appuie pour monter, on relâche pour descendre, entre les obstacles.',[('lanterne','🏮 La lanterne de minuit','La terrasse de minuit, Nouvel An',D)],'la montgolfière'),
 ('Le serpent','↕️ glisser pour tourner','La file s’allonge à chaque objet ramassé. On évite sa propre queue.',[('dragon','🐉 Le dragon des lanternes','La cabane du saleur, Nouvel An chinois',F)],'le petit train de la région (septembre)'),
 ('La traversée','👆 avancer case par case','On saute d’un appui à l’autre pendant que tout bouge.',[('grenouille','🐸 La grenouille de l’étang','La maison de thé, Japon',M)],'la traversée du bac (août)'),
 ('Le démineur','🧮 réfléchir','Un chiffre dit combien de dangers sont autour. On éclaire tout, sauf eux.',[('ronde','🔦 La ronde de nuit','Le bureau de Gérard, sécurité',A)],'')]),
('🫁 Calme','Pas de score, pas de record : juste souffler.',[
 ('La respiration','😌 suivre le dessin','Un dessin grandit : on inspire. Il rétrécit : on expire.',[('breath','🫁 Respiration','Salle bonus, Mois sans tabac',D),('petales','🌸 Le souffle des pétales','La maison de thé, Japon',M)],'« Étire-toi et respire » (mai), « La marée respire » (août)')]),
]
QUIZ=[('Quiz','plusieurs choix, une bonne réponse'),('Vrai / Faux','deux boutons'),('Swip’test','glisser des phrases vers Vrai ou Faux'),('Estimation','un curseur : plus on est près, plus on a de points'),('L’Intrus','trouver ce qui est en trop'),('Tri','ranger par catégories, ou remettre dans l’ordre'),('Mêlée de mots','retrouver des mots dans une grille'),('Puzzle','reconstituer une image'),('Cible','poser un repère au bon endroit sur une photo (chasse aux risques)'),('Mime le geste','faire le geste avec le doigt, par exemple couper un ruban'),('Carton à ouvrir','couper le ruban dans le bon sens pour découvrir la leçon'),('Silhouette mystère','une silhouette par semaine à reconnaître'),('Répartition','partager 100 points entre des idées, sans bonne réponse'),('Sondage, smileys, échelle, texte libre','pour donner son avis')]
MODES=[('Essentiel','on apprend, tranquillement'),('Chrono','20 secondes par question'),('Survie','quelques vies, pas plus'),('Hardcore','les vies ET le chronomètre')]
ESC=['Scène à fouiller','Cadenas à code','Question à choix','Remettre dans l’ordre','Document à lire','Mot caché','Code César','Câblage','Rapport à remplir','Message en morse','Lampe UV','Associer','Plan et calque']
GRANDS=[('Versus','deux secteurs face à face'),('Championnat','poules, finales et ligue de la revanche'),('Raid du magasin','tout le monde contre un même adversaire'),('Escape de la semaine','une enquête à épisodes'),('Salon de pause','une partie à plusieurs avec un code à 4 chiffres'),('Mur interactif','on joue tous ensemble sur l’écran'),('Pronostics','deviner la suite de l’actualité'),('Marche et jauges solidaires','chacun apporte sa part'),('Duel contre le robot','3 questions, tout seul')]
PREVU=[('Janvier','Les différences','deux images presque pareilles : toucher ce qui change'),('Mai','Zoé a dit','faire le geste, seulement si « Zoé a dit »'),('Mai','Le ping-pong','renvoyer la balle avec sa raquette'),('Mai','Les couloirs','la route défile, on change de file'),('Juin','La mélodie','répéter une suite de lumières et de notes'),('Juillet','Le casse-briques','une balle rebondit et casse un mur'),('Juillet','Le saut','toucher pour sauter au bon moment'),('Août','Le filet','descendre, attendre, remonter au bon moment'),('Août','Le guide','tourner les flèches pour mener tout le monde dehors'),('Septembre','L’équilibre','rester au centre malgré les secousses')]
RES='corde à sauter en cadence, compter ce qui passe, retrouver la silhouette, photo au bon moment, pousse-caisses, plateau en équilibre, plume dans le vent, ballon d’air pur, massage cardiaque en rythme (à relire par un secouriste)'
e=html.escape
def typo(s): return re.sub(r' ([:;!?»%])',' \\1',s).replace('« ','« ')
jeux=[g for _,_,l in FAM for t in l for g in t[3]]; nt=sum(len(l) for _,_,l in FAM)
# contrôle : la page doit contenir exactement les jeux du code
code=open(os.path.expanduser('~/elvanys/boost/src/play/BonusRoom.jsx'),encoding='utf-8').read(); g=code[code.index('const GAMES = {'):]; g=g[:g.index('\n};')]
cles=set(re.findall(r'^  (\w+): \{',g,re.M)); page={x[0] for x in jeux}
print('dans le code et pas ici :',cles-page,'| ici et pas dans le code :',page-cles)
def carte(t):
  n,ge,co,js,re_=t
  L=''.join(f'<li><span class="s {NOM[s][1]}">{NOM[s][0]}</span><b>{e(j)}</b><small>{e(sa)}</small>'+(f'<a href="{LIEN[s]}">▶️ Essayer</a>' if s in LIEN else '')+'</li>' for _,j,sa,s in js)
  return f'<article class="t"><h3>{e(n)}</h3><p class="g">{e(ge)}</p><p>{e(co)}</p><ul>{L}</ul>'+(f'<p class="i">💡 Idées de reprise : {e(re_)}</p>' if re_ else '')+'</article>'
def liste(l): return '<ul class="q">'+''.join(f'<li><b>{e(a)}</b> : {e(b)}</li>' for a,b in l)+'</ul>'
nd=sum(1 for x in jeux if x[3]==D)
c=f'<header><h1>🎮 Tous nos types de jeux</h1><p>Un « type », c’est une façon de jouer. On peut la réutiliser autant de fois qu’on veut, avec un autre dessin et un autre thème.</p><div class="n"><p><b>{nt}</b> types de mini-jeux</p><p><b>{len(jeux)}</b> mini-jeux faits</p><p><b>{nd}</b> en ligne sur la démo</p><p><b>{len(PREVU)}</b> types à construire</p></div></header>'
c+='<input id="r" type="search" placeholder="Chercher : glisser, Noël, mémoire…" aria-label="Chercher un jeu"><p id="v" hidden>Aucun jeu avec ce mot.</p>'
for f,s,l in FAM: c+=f'<section class="f"><h2>{e(f)}</h2><p class="s0">{e(s)}</p>'+''.join(map(carte,l))+'</section>'
c+='<section class="x"><h2>❓ Dans les quiz</h2><p class="s0">Les façons de poser une question.</p>'+liste(QUIZ)+'<h3>Les 4 niveaux</h3>'+liste(MODES)+'</section>'
c+='<section class="x"><h2>🔐 Dans les escapes</h2><p class="s0">Les épreuves que l’on peut assembler.</p><p>'+e(' · '.join(ESC))+'</p></section>'
c+='<section class="x"><h2>🏆 Les grands jeux d’équipe</h2>'+liste(GRANDS)+'</section>'
c+='<section class="x"><h2>🛠️ Les types à construire</h2><p class="s0">Déjà validés dans le programme 2027.</p>'+liste([(f'{n} ({m.lower()})',d) for m,n,d in PREVU])+'<h3>En réserve, sans date</h3><p>'+e(RES[0].upper()+RES[1:])+'.</p></section>'
css='''*{box-sizing:border-box}body{margin:0;background:#f6f4ef;color:#26233a;font:16px/1.5 system-ui,sans-serif}main{max-width:720px;margin:auto;padding:18px 16px 50px}h1{font-size:1.6rem;line-height:1.2;margin:.2em 0}h2{font-size:1.25rem;margin:34px 0 0}h3{font-size:1.05rem;margin:0}.s0{margin:2px 0 10px;color:#625d78}
.n{display:grid;grid-template-columns:1fr 1fr;gap:4px 18px;margin:12px 0}.n p{margin:0}.n b{font-size:1.3rem;color:#6b2bd9}#r{width:100%;font:inherit;padding:11px 14px;border:1px solid #b9b3cc;border-radius:10px;background:#fff}
.t{background:#fff;border-radius:12px;padding:14px 16px;margin:10px 0}.t p{margin:4px 0}.g{color:#6b2bd9;font-weight:600;font-size:.9rem}.t ul{list-style:none;padding:0;margin:10px 0 4px}.t li{border-top:1px solid #e6e2ee;padding:8px 0}.t li b,.t li small{display:block}.t li small{color:#625d78;font-size:.88rem}.t li a{display:inline-block;padding:6px 0;color:#1d5f96;font-weight:600}
.s{font-size:.8rem;font-weight:600}.d{color:#2b7a1c}.p{color:#8a5200}.i{font-size:.9rem;color:#4b4670}.q{padding-left:20px}.q li{margin:5px 0}.x h3{margin-top:16px}'''
js='''const R=document.getElementById('r'),n=s=>s.toLowerCase().normalize('NFD').replace(/[\\u0300-\\u036f]/g,'');R.oninput=()=>{const q=n(R.value.trim());let k=0;document.querySelectorAll('.f').forEach(f=>{let m=0;f.querySelectorAll('.t').forEach(t=>{const o=n(t.textContent).includes(q);t.hidden=!o;if(o)m++});f.hidden=!m;k+=m});document.querySelectorAll('.x').forEach(x=>{const o=!q||n(x.textContent).includes(q);x.hidden=!o;if(o)k++});document.getElementById('v').hidden=k>0}'''
o=f'<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Boost : tous nos types de jeux</title><style>{css}</style></head><body><main>{typo(c)}</main><script>{js}</script></body></html>'
open(os.path.expanduser('~/elvanys/elvanys-hub/labo/boost/types-de-jeux.html'),'w',encoding='utf-8').write(o)
print(nt,'types,',len(jeux),'jeux,',nd,'en ligne')
