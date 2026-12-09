// Pointys — service worker (09/12/2026, copie de celui d’Agorys) : reçoit les alertes envoyées par le facteur et les affiche ; un toucher ouvre
// Pointys à la bonne page (data.url = « #/conv/… », « #/visite/… »). Rien d'autre (pas de cache).
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()));

self.addEventListener('push', (event) => {
  let data = {};
  try { data = event.data ? event.data.json() : {}; } catch (e) { data = {}; }
  const titre = data.title || 'Pointys';
  const options = {
    body: data.body || '',
    tag: data.tag || 'pointys',
    icon: new URL('pointys-192.png', self.registration.scope).href,
    badge: new URL('pointys-192.png', self.registration.scope).href,
    vibrate: [150, 80, 150],
    renotify: true,
    data: data.data || {},
  };
  event.waitUntil(self.registration.showNotification(titre, options));
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const base = self.registration.scope; // https://…/pointys/
  const url = base + (event.notification.data && event.notification.data.url ? String(event.notification.data.url) : '#/');
  event.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((liste) => {
    for (const c of liste) { if (c.url.indexOf(base) === 0 && 'focus' in c) { c.navigate(url).catch(() => {}); return c.focus(); } }
    if (self.clients.openWindow) return self.clients.openWindow(url);
    return null;
  }));
});
