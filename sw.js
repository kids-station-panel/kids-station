const CACHE = "ks-v132";
self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c =>
    Promise.all([c.add("/"), c.add("/panel.html")]).catch(() => {})
  ));
  self.skipWaiting();
});
self.addEventListener("activate", e => {
  e.waitUntil(
    caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => clients.claim())
  );
});
self.addEventListener("fetch", e => {
  const url = new URL(e.request.url);
  if (e.request.mode === "navigate") {
    if (url.pathname.startsWith('/panel')) {
      // Panel → cache-first (SPA, rarely changes mid-session)
      e.respondWith(caches.match("/panel.html").then(r => r || fetch("/panel.html")));
    } else {
      // Tüm diğer sayfalar (bilgi-guncelleme, basvuru, sozlesme vb.) → network-first
      e.respondWith(fetch(e.request).catch(() => caches.match(e.request)));
    }
    return;
  }
  if (url.pathname.endsWith('.js')) {
    e.respondWith(fetch(e.request).catch(() => caches.match(e.request)));
    return;
  }
  e.respondWith(fetch(e.request).catch(() => caches.match(e.request)));
});

self.addEventListener("push", e => {
  const data = e.data ? e.data.json() : {};
  const title = data.title || "Kids Station";
  const opts = {
    body: data.body || "Yeni bildirim",
    icon: "/logo.jpg", badge: "/logo.jpg",
    vibrate: [200, 100, 200], data,
  };
  e.waitUntil(self.registration.showNotification(title, opts));
});

self.addEventListener("notificationclick", e => {
  e.notification.close();
  e.waitUntil(clients.matchAll({ type: "window", includeUncontrolled: true }).then(list => {
    for (const client of list) {
      if (client.url.includes(self.location.origin)) { client.focus(); return; }
    }
    clients.openWindow(self.location.origin + "/panel.html?panel=1");
  }));
});
