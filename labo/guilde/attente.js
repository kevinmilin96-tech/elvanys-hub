// 29/11 (l'utilisateur : « tout ce qui s'affiche dans le jeu a son image peinte ; un émoji n'est qu'une attente ») :
// les images EN ATTENTE. Le jeu montre l'image peinte dès que Claude a rangé le fichier, sinon il garde l'émoji. Aucune liste à tenir à jour.
//   imgOu(src, repli, attrs) : une <img> qui se remplace par le repli (texte HTML) si le fichier manque (pour ce qui est dessiné une fois : cartes, fenêtres)
//   imgPrete(src, apres)    : vrai quand l'image est chargée (sonde une seule fois ; « apres » est appelé quand elle arrive) : pour ce qui est redessiné souvent
(function (g) {
  const E = {};
  g.imgPrete = (src, apres) => { if (E[src] === undefined) { E[src] = 0; const i = new Image(); i.onload = () => { E[src] = 1; if (apres) try { apres(); } catch (e) {} }; i.onerror = () => { E[src] = -1; }; i.src = src; } return E[src] === 1; };
  g.imgOu = (src, repli, attrs = '') => (g.imgPrete(src), E[src] === -1) ? repli : `<img src="${src}" alt="" ${attrs} onerror="this.outerHTML=decodeURIComponent('${encodeURIComponent(repli).replace(/'/g, '%27')}')">`;
})(typeof window !== 'undefined' ? window : globalThis);
