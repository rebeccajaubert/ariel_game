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
      if (!self.navigator.onLine) {
        const saved = await cache.match(target)
        if (saved) return saved
      }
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
    const saved = await cache.match(target)
    const range = request.headers.get('Range')
    if (!saved || (range && !url.pathname.endsWith('.mp3'))) return fetch(request)
    if (range) return audioRange(saved, range)
    return saved
  })())
})

// Safari requests byte ranges even when the whole recording is already cached.
async function audioRange(response, range) {
  const audio = await response.blob()
  const match = /^bytes=(\d*)-(\d*)$/.exec(range)
  const start = match?.[1] ? Number(match[1]) : Math.max(0, audio.size - Number(match?.[2]))
  const end = match?.[1] && match[2] ? Math.min(Number(match[2]), audio.size - 1) : audio.size - 1
  if (!match || !Number.isFinite(start) || start > end) {
    return new Response(null, { status: 416, headers: { 'Content-Range': `bytes */${audio.size}` } })
  }
  return new Response(audio.slice(start, end + 1), {
    status: 206,
    headers: {
      'Content-Type': audio.type || 'audio/mpeg',
      'Content-Length': String(end - start + 1),
      'Content-Range': `bytes ${start}-${end}/${audio.size}`,
      'Accept-Ranges': 'bytes',
    },
  })
}
