const scope = self.registration.scope
const cachePrefix = `offenstat:${scope}:`
const cacheName = cachePrefix + build
const shell = new URL('index.html', scope).href
const assets = new Set(files.map(file => new URL(file, scope).href))

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(cacheName)
    try {
      await cache.addAll([...assets].map(url => new Request(url, { cache: 'reload' })))
    } catch (error) {
      await caches.delete(cacheName)
      throw error
    }
  })())
})

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const names = await caches.keys()
    await Promise.all(names.filter(name => name.startsWith(cachePrefix) && name !== cacheName)
      .map(name => caches.delete(name)))
    await self.clients.claim()
  })())
})

self.addEventListener('fetch', event => {
  const { request } = event
  if (request.method !== 'GET') return
  const url = new URL(request.url)
  if (request.mode === 'navigate') url.search = ''
  const isGameLaunch = request.mode === 'navigate' && (url.href === scope || url.href === shell)
  const target = isGameLaunch ? shell : url.href
  if (!assets.has(target)) return
  event.respondWith((async () => {
    const cache = await caches.open(cacheName)
    if (isGameLaunch) {
      try {
        const response = await fetch(request, { cache: 'no-cache' })
        if (response.ok) return response
        return await cache.match(target) ?? response
      } catch (error) {
        const saved = await cache.match(target)
        if (saved) return saved
        throw error
      }
    }
    return await cache.match(target) ?? fetch(request)
  })())
})
