#!/usr/bin/env python3
"""Page de relecture du déroulé « La grande chasse aux risques » (avril 2027) : labo/boost/chasse-risques-plan.html."""
import html, os, re
S = [
 ("📦 La réserve et le quai", "Large vue d’en haut, un peu en biais : le quai, les palettes, un chariot, la porte de secours.", [
  ("Une palette posée devant la porte de secours", "Un passage de secours reste libre, même « pour deux minutes »."),
  ("L’extincteur caché derrière des cartons", "On doit le voir et l’attraper tout de suite."),
  ("Une personne debout sur les fourches d’un transpalette", "Un transpalette porte des palettes, jamais quelqu’un."),
  ("Un cariste dont la charge cache la vue", "Charge haute : on roule en marche arrière ou on se fait guider."),
  ("Quelqu’un qui grimpe sur le rack pour attraper un carton", "On prend l’escabeau, ou on demande au cariste."),
  ("Une palette mal filmée qui penche", "On la met de côté et on la refait avant de la déplacer."),
  ("Un film plastique qui traîne au sol", "Celui qui le voit le ramasse."),
  ("Un piéton le téléphone à la main près des engins", "On s’arrête pour téléphoner, dans la zone piétons."),
 ]),
 ("🔪 Le laboratoire", "Une cuisine de magasin, vue d’en haut, avec la trancheuse, le four, l’évier et la chambre froide.", [
  ("La trancheuse nettoyée alors qu’elle est encore branchée", "On arrête, on débranche, puis on nettoie."),
  ("Une flaque d’eau devant l’évier", "On essuie tout de suite et on cherche d’où elle vient."),
  ("Un couteau qui dépasse du plan de travail", "Lame rangée, manche jamais dans le vide."),
  ("Un couteau oublié dans l’eau de l’évier", "Un couteau se lave seul, et tout de suite."),
  ("Un plat sorti du four à mains nues", "Gants secs : un gant mouillé laisse passer la chaleur."),
  ("Des cartons empilés contre le four", "Rien qui brûle près d’une source de chaleur."),
  ("Deux produits de nettoyage versés dans le même seau", "On ne mélange jamais, même deux produits « doux »."),
  ("Un carton qui bloque la porte de la chambre froide", "On doit toujours pouvoir ouvrir et sortir."),
 ]),
 ("🛒 Les rayons", "Deux ou trois allées pendant la mise en rayon du matin.", [
  ("Un collaborateur debout sur une caisse retournée", "Un vrai marchepied, même pour un seul produit."),
  ("Un cutter ouvert posé sur un carton", "La lame rentre dès qu’on le lâche."),
  ("Un pack de bouteilles porté à bout de bras", "Contre soi, les genoux pliés."),
  ("Une bouteille cassée au sol, sans rien autour", "On reste à côté, on bloque le passage, on fait prévenir."),
  ("Un câble tendu en travers de l’allée", "On le fait passer ailleurs ou on le recouvre."),
  ("Les gros cartons posés tout en haut", "Le lourd en bas, le léger en haut."),
  ("Un chariot de mise en rayon qui bouche l’allée", "On le range sur le côté, le passage reste libre."),
  ("Un enfant debout dans un caddie", "On prévient le parent, gentiment et tout de suite."),
 ]),
 ("🅿️ Les caisses et le parking", "La ligne de caisses d’un côté, la sortie, le retrait des courses et le parking de l’autre.", [
  ("Un sac dans les jambes, derrière la caisse", "Le sol du poste reste dégagé."),
  ("Une multiprise qui déborde de prises", "Une prise par appareil, jamais de multiprise sur une autre."),
  ("Une hôtesse ou un hôte de caisse tout tordu pour attraper un article lourd", "L’article reste dans le caddie, on prend la douchette."),
  ("Un sol mouillé à l’entrée, sans panneau", "Panneau d’abord, balai ensuite."),
  ("Une longue file de caddies poussée sans voir devant", "Moins de caddies à la fois, et on regarde où l’on va."),
  ("Une personne sur le parking, le soir, sans gilet", "Gilet fluo dès qu’on sort travailler parmi les voitures."),
  ("Un conducteur qui recule en regardant son téléphone", "Côté piéton : on cherche ses yeux avant de passer."),
  ("Une armoire de secours grande ouverte et vide", "On signale tout de suite ce qui manque."),
 ]),
]
Q = [
 ("Quand ouvrir les 4 scènes ?", ["Toutes dès le lundi 26 (mon conseil)", "Une par jour, du lundi au jeudi"], "Avec une scène par jour, quelqu’un en repos jeudi et vendredi en raterait. Toutes ouvertes, chacun joue quand il est là."),
 ("Comment éviter de toucher partout au hasard ?", ["12 touches pour 8 dangers (mon conseil)", "Touches illimitées, mais un chrono", "Aucune limite"], "Un nombre de touches demande de réfléchir. Un chrono gêne ceux qui voient mal ou ne sont pas à l’aise avec un téléphone."),
 ("Le score d’équipe ?", ["Moyenne des dangers trouvés, 3 participants au moins (mon conseil)", "Total des dangers trouvés"], "Avec un total, la plus grande équipe gagne toujours."),
 ("Le mur « Le geste dont je suis fier » du 28 avril ?", ["Une phrase à choisir parmi 12 (mon conseil)", "Texte libre, relu avant affichage", "Pas de mur"], "Des phrases prêtes : rien à surveiller pour l’animateur, et personne ne peut viser un collègue."),
 ("Et si quelqu’un voit un vrai danger dans le magasin ?", ["Boost rappelle de prévenir le responsable (mon conseil)", "Un bouton de signalement dans Boost"], "Un signalement lu trop tard serait pire que rien. Un vrai danger se dit tout de suite, de vive voix."),
]
def sp(s): return re.sub(r" ([:;!?»])", " \\1", s).replace("« ", "« ")
e = lambda s: html.escape(sp(s))
def carte(k, titre, corps, choix):
    b = "".join(f'<button type="button" data-v="{e(c)}" aria-pressed="false">{e(c)}</button>' for c in choix)
    return f'<article data-k="{e(k)}"><h3>{titre}</h3>{corps}<div class="ch">{b}</div><label>Remarque (facultatif)<textarea rows="2"></textarea></label></article>'
dec = "".join(carte(f"Question {i}", f"{i}. {e(q)}", f"<p>{e(p)}</p>", c) for i, (q, c, p) in enumerate(Q, 1))
sc = ""
for i, (t, v, r) in enumerate(S, 1):
    assert len(r) == 8
    li = "".join(f"<li><b>{e(a)}</b><span>{e(b)}</span></li>" for a, b in r)
    sc += carte(f"Scène {i} ({t.split(' ', 1)[1]})", e(t), f"<p>{e(v)}</p><ol>{li}</ol>", ["Je valide", "À revoir"])
page = f"""<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>La grande chasse aux risques</title><style>
*{{box-sizing:border-box}}body{{margin:0;background:#fff8ec;color:#2b2320;font:17px/1.5 system-ui,sans-serif;padding:0 16px 110px}}main{{max-width:720px;margin:auto}}
h1{{font-size:1.7rem;line-height:1.2;margin:24px 0 8px}}h2{{margin:32px 0 10px;font-size:1.3rem}}h3{{margin:0 0 6px;font-size:1.1rem}}p{{margin:6px 0}}
.bande{{height:10px;border-radius:6px;background:repeating-linear-gradient(45deg,#2b2320 0 14px,#ffc02e 14px 28px)}}
article,.bloc{{background:#fff;border:1px solid #ecdcc0;border-radius:14px;padding:16px;margin:12px 0}}
ol{{padding-left:26px}}li{{margin:8px 0}}li span{{display:block;color:#2f6b3a}}
.ch{{display:flex;flex-wrap:wrap;gap:8px;margin:12px 0}}.ch button{{flex:1 1 140px;min-height:48px;padding:10px;border:2px solid #d9c7a5;border-radius:12px;background:#fff;color:inherit;font:inherit;font-weight:600}}
.ch button[aria-pressed=true]{{background:#ffe3a1;border-color:#a86400}}label{{display:block;font-size:.92rem;color:#6b5a48}}textarea{{width:100%;font:inherit;border:1px solid #d9c7a5;border-radius:10px;padding:8px}}
footer{{position:fixed;inset:auto 0 0 0;background:#fff;border-top:1px solid #ecdcc0;padding:10px 16px;display:flex;justify-content:space-between;align-items:center;gap:12px}}
footer button{{min-height:48px;padding:0 18px;border:0;border-radius:12px;background:#2b2320;color:#fff;font:inherit;font-weight:700}}</style></head><body><main>
<h1>⚠️ La grande chasse aux risques</h1><div class="bande"></div><p>Boost, du lundi 26 au vendredi 30 avril 2027. Rien n’est construit : cette page sert à se mettre d’accord avant.</p>
<h2>Comment ça se joue</h2><div class="bloc"><ol>
<li><b>On choisit une scène</b> parmi quatre lieux du magasin.</li><li><b>On touche les dangers</b> dans l’image : 8 par scène, 32 en tout.</li>
<li><b>Chaque danger trouvé ouvre son bon réflexe</b>, en une phrase.</li><li><b>À la fin, le corrigé complet</b> : les 8 dangers, même ceux qu’on a ratés. On peut le relire quand on veut.</li>
<li><b>Le score compte pour l’équipe</b>, au premier essai seulement. On peut rejouer pour le plaisir. Jamais de classement par personne.</li>
<li><b>Le mercredi 28</b>, Journée mondiale : une minute commune sur les écrans, et un mur des bons gestes.</li>
<li><b>Le vendredi 30 au soir</b> : fin, équipe gagnante et succès « Ronde sans faute ».</li></ol></div>
<h2>5 choix à faire</h2>{dec}<h2>Les 4 scènes et leurs dangers</h2><p>En vert, le bon réflexe affiché. À faire relire par le référent sécurité avant la mise en ligne.</p>{sc}
<h2>Ce qu’il me faudra</h2><div class="bloc"><p><b>4 images</b>, une par scène. J’écrirai les prompts après votre accord.</p><p><b>Le point délicat :</b> un générateur oublie facilement un danger sur huit. Dans ce cas, on ne retouche pas l’image : si le danger manque, je le remplace dans la liste par un autre que l’on voit vraiment.</p></div>
</main><footer><span id="n"></span><button type="button" id="cp">Copier mon bilan</button></footer><script>
(function(){{var K='chasse-risques-plan',s={{}};try{{s=JSON.parse(localStorage.getItem(K)||'{{}}')||{{}}}}catch(e){{}}
var A=[].slice.call(document.querySelectorAll('article'));function g(){{try{{localStorage.setItem(K,JSON.stringify(s))}}catch(e){{}}
document.getElementById('n').textContent=A.filter(function(a){{return (s[a.dataset.k]||{{}}).v}}).length+' / '+A.length+' répondues'}}
A.forEach(function(a){{var k=a.dataset.k,b=[].slice.call(a.querySelectorAll('.ch button')),t=a.querySelector('textarea');s[k]=s[k]||{{}};t.value=s[k].t||'';
function d(){{b.forEach(function(x){{x.setAttribute('aria-pressed',String(x.dataset.v===s[k].v))}})}}b.forEach(function(x){{x.onclick=function(){{s[k].v=s[k].v===x.dataset.v?'':x.dataset.v;d();g()}}}});t.oninput=function(){{s[k].t=t.value;g()}};d()}});g();
document.getElementById('cp').onclick=function(){{var T='Bilan : la grande chasse aux risques\\n'+A.map(function(a){{var o=s[a.dataset.k];return a.dataset.k+' : '+(o.v||'pas répondu')+(o.t?' ; remarque : '+o.t:'')}}).join('\\n'),c=this;
function ok(){{c.textContent='Copié !';setTimeout(function(){{c.textContent='Copier mon bilan'}},2000)}}function sec(){{var z=document.createElement('textarea');z.value=T;document.body.appendChild(z);z.select();document.execCommand('copy');z.remove();ok()}}
if(navigator.clipboard)navigator.clipboard.writeText(T).then(ok,sec);else sec()}}}})();</script></body></html>"""
out = os.path.join(os.path.dirname(__file__), "..", "labo", "boost", "chasse-risques-plan.html")
open(out, "w", encoding="utf8").write(page); print("écrit", len(page))
