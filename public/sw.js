self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(clients.claim()));

self.addEventListener('push', (event) => {
  if (!event.data) return;

  let data;
  try { data = event.data.json(); }
  catch { data = { title: 'Ingat — Le', body: event.data.text() }; }

  event.waitUntil(
    (async () => {
      // 1. Tampilkan notifikasi OS
      await self.registration.showNotification(data.title, {
        body: data.body,
        tag: 'ingat-' + (data.reminderId || Date.now()),
        renotify: true,
        requireInteraction: true,
        silent: false,
        vibrate: [500, 200, 500],
        data: {
          title: data.title,
          body: data.body,
          reminderId: data.reminderId || '',
        },
      });

      // 2. Kirim ke semua tab terbuka
      const allClients = await self.clients.matchAll({
        type: 'window',
        includeUncontrolled: true,
      });

      for (const client of allClients) {
        client.postMessage({
          type: 'INGAT_FIRE',
          title: data.title,
          body: data.body,
        });
      }
    })()
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();

  const d = event.notification.data || {};
  const qs = '?notif=1&t=' + encodeURIComponent(d.title || '') + '&b=' + encodeURIComponent(d.body || '');

  event.waitUntil(
    (async () => {
      const allClients = await self.clients.matchAll({
        type: 'window',
        includeUncontrolled: true,
      });

      // Stop sound di tab lain
      for (const client of allClients) {
        client.postMessage({ type: 'INGAT_STOP' });
      }

      // Fokus tab yang ada atau buka baru
      if (allClients.length > 0) {
        const c = allClients[0];
        await c.focus();
        c.postMessage({
          type: 'INGAT_FIRE',
          title: d.title || '',
          body: d.body || '',
        });
        return;
      }

      // Tidak ada tab → buka baru dengan query param
      await self.clients.openWindow('/' + qs);
    })()
  );
});