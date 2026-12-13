/* Appli Android « Elvanys » (13/12/2026) : si l'appli installée est plus ancienne que la dernière version, un petit bandeau
   propose la nouvelle (page d'installation). Ne fait rien dans un navigateur ou une appli à jour. */
(function () {
  var m = /ElvanysAppli\/([0-9.]+)/.exec(navigator.userAgent || '');
  if (!m) return;
  function nombres(v) { return v.split('.').map(Number); }
  function plusRecent(a, b) { var x = nombres(a), y = nombres(b); for (var i = 0; i < Math.max(x.length, y.length); i++) { var d = (x[i] || 0) - (y[i] || 0); if (d) return d > 0; } return false; }
  fetch('telecharger/elvanys-version.txt', { cache: 'no-store' }).then(function (r) { return r.ok ? r.text() : ''; }).then(function (t) {
    t = (t || '').trim();
    if (!/^[0-9.]+$/.test(t) || !plusRecent(t, m[1])) return;
    try { if (sessionStorage.getItem('appli_maj_vue')) return; sessionStorage.setItem('appli_maj_vue', '1'); } catch (e) { /* tant pis */ }
    var d = document.createElement('div');
    d.style.cssText = 'position:fixed;left:10px;right:10px;bottom:10px;z-index:99999;background:#0e70b5;color:#fff;padding:12px 14px;border-radius:14px;font:600 15px system-ui,sans-serif;display:flex;gap:10px;align-items:center;box-shadow:0 4px 14px rgba(0,0,0,.3)';
    d.innerHTML = '<span style="flex:1">Une nouvelle version de l’appli Elvanys est disponible.</span><a href="installer.html" style="background:#e8891c;color:#fff;padding:8px 12px;border-radius:10px;text-decoration:none;font-weight:800">Voir</a><button type="button" aria-label="Fermer" style="background:none;border:0;color:#fff;font-size:20px">×</button>';
    d.querySelector('button').onclick = function () { d.remove(); };
    document.body.appendChild(d);
  }).catch(function () {});
})();
