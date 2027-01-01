const version = 'antakshry-shell-1'
self.addEventListener('install', (event) =>
  event.waitUntil(
    caches
      .open(version)
      .then((c) => c.addAll(['/offline.html', '/192.png', '/manifest.webmanifest'])),
  ),
)
self.addEventListener('activate', (e) =>
  e.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((k) => k.startsWith('antakshry-shell-') && k !== version)
            .map((k) => caches.delete(k)),
        ),
      ),
  ),
)
self.addEventListener('fetch', (event) => {
  const { request } = event,
    url = new URL(request.url)
  if (request.method !== 'GET' || url.origin !== location.origin) return
  if (request.mode === 'navigate')
    event.respondWith(fetch(request).catch(() => caches.match('/offline.html')))
  else if (url.pathname.startsWith('/_next/static/'))
    event.respondWith(
      caches.open(version).then(async (cache) => {
        const hit = await cache.match(request)
        if (hit) return hit
        const res = await fetch(request)
        if (res.ok) await cache.put(request, res.clone())
        return res
      }),
    )
})
