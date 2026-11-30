// No-op self-cleaning service worker to prevent 404s on stale browser registrations
self.addEventListener('install', () => {
  self.skipWaiting();
});

self.addEventListener('activate', async () => {
  const registrations = await self.registration.unregister();
  const clients = await self.clients.matchAll();
  for (const client of clients) {
    client.navigate(client.url);
  }
});
