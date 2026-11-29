// Tek Kalbim — bildirim çalışanı (service worker)
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
// Sayfa her açılışta sunucudan kontrol edilsin: telefon eski sürümü göstermesin
self.addEventListener('fetch', e => {
  if (e.request.mode === 'navigate') e.respondWith(fetch(e.request, { cache: 'no-cache' }).catch(() => fetch(e.request)));
});
self.addEventListener('push', e => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch { d = { body: e.data ? e.data.text() : '' }; }
  e.waitUntil(self.registration.showNotification(d.title || 'Tek Kalbim', {
    body: d.body || '', icon: 'icon-192.png', badge: 'icon-192.png',
    tag: d.tag || 'tekkalbim', renotify: true, data: { url: d.url || './' }
  }));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const url = (e.notification.data && e.notification.data.url) || './';
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(ws => {
    const target = new URL(url, self.registration.scope).href;
    for (const w of ws) if (w.url.split('?')[0] === target.split('?')[0] && 'focus' in w) return w.focus();
    if (!target.includes('admin.html')) for (const w of ws) if (!w.url.includes('admin.html') && 'focus' in w) return w.focus();
    return self.clients.openWindow(target);
  }));
});
