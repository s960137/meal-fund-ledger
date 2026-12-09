// Online ledger data and page assets must always come from the current deployment.
// Earlier versions cached the home page, leaving it pointed at removed build files.
self.addEventListener("install", (event) => {
  event.waitUntil(self.skipWaiting());
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((key) => key.startsWith("lunch-fee-shell-")).map((key) => caches.delete(key))))
      .then(() => self.clients.claim()),
  );
});
