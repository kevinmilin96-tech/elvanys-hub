// 13/12 : nom et icône de l'appli installée, propres à chaque entreprise (fiche « appli » de config/entreprises.js).
// Chargé après config/entreprises.js, sur le Hub et sur la page d'installation. Sans fiche « appli » : Elvanys par défaut.
(function () {
  var all = window.HUB_ENTREPRISES || {};
  var q = new URLSearchParams(location.search).get('e');
  var h = location.hostname.split('.')[0].replace(/-hub$/, '');
  var id = (q && all[q]) ? q : (all[h] ? h : window.HUB_ENTREPRISE_PAR_DEFAUT);
  var a = (all[id] || {}).appli;
  if (!a) return;
  var l = document.querySelector('link[rel="manifest"]');
  if (l && a.manifeste) l.href = a.manifeste;
  if (a.nom) document.querySelectorAll('[data-nom-appli]').forEach(function (el) { el.textContent = el.textContent.replace(/Elvanys/g, a.nom); });
})();
