/* 影聚 service worker：網路優先，離線時才用快取（避免更新後看到舊版） */
const CACHE = 'yingju-shell-v3';
const SHELL = ['./', 'index.html', 'app.js', 'config.js', 'manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-512.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).catch(() => {})); self.skipWaiting(); });
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET' || new URL(r.url).origin !== location.origin) return;
  e.respondWith(
    fetch(r,{cache:'no-cache'}).then(res => { const copy = res.clone(); caches.open(CACHE).then(c => c.put(r, copy)).catch(() => {}); return res; })
      .catch(() => caches.match(r).then(m => m || caches.match('index.html')))
  );
});

/* 推播通知 */
self.addEventListener('push', e => {
  let d = {};
  try { d = e.data.json(); } catch (_) {}
  e.waitUntil(self.registration.showNotification(d.title || '影聚', {
    body: d.body || '有新的消息', icon: 'icons/icon-192.png', tag: d.tag || 'yingju', data: { tab: d.tab || '' }
  }));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const tab = (e.notification.data && e.notification.data.tab) || '';
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(cs => {
    const c = cs.find(x => x.url.startsWith(self.registration.scope));
    if (c) { if (tab) c.postMessage({ tab }); return c.focus(); }
    return self.clients.openWindow(self.registration.scope + (tab ? '?tab=' + tab : ''));
  }));
});
