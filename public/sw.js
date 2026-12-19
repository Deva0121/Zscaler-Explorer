/* Offline support. Pages: network first, saved copy when offline. Built files have hashed names, so: saved copy first. */
const CACHE = 'zx-v2'
const EXTRA = ['/manifest.webmanifest', '/icons/icon.svg', '/icons/icon-192.png', '/icons/icon-512.png', '/icons/apple-touch-icon.png']
const FONT_HOSTS = ['fonts.googleapis.com', 'fonts.gstatic.com']

/**
 * Fetch a built file. In the first seconds after a deployment the host can answer with index.html (status 200)
 * for a script it does not have yet. Never keep that answer: wait and ask again.
 */
async function getAsset(url) {
  for (let i = 0; ; i++) {
    const res = await fetch(url, i ? { cache: 'reload' } : undefined)
    const wrong = !res.ok || (res.headers.get('content-type') || '').includes('text/html')
    if (!wrong) return res
    if (i === 4) throw new Error('asset not available: ' + url)
    await new Promise((done) => setTimeout(done, 600 * (i + 1)))
  }
}

/** Save index.html with the exact script and style files it names, then drop files from older versions. */
async function saveShell(res) {
  const html = await res.clone().text()
  const files = [...html.matchAll(/(?:src|href)="(\/assets\/[^"]+)"/g)].map((m) => m[1])
  if (!files.length) return
  const cache = await caches.open(CACHE)
  for (const f of files) if (!(await cache.match(f, { ignoreVary: true }))) await cache.put(f, await getAsset(f))
  await cache.put('/', res)
  for (const req of await cache.keys()) {
    const u = new URL(req.url)
    if (u.origin === location.origin && u.pathname.startsWith('/assets/') && !files.includes(u.pathname)) await cache.delete(req, { ignoreVary: true })
  }
}

self.addEventListener('install', (e) => {
  e.waitUntil((async () => {
    await saveShell(await fetch('/', { cache: 'no-cache' }))
    await (await caches.open(CACHE)).addAll(EXTRA)
    await self.skipWaiting()
  })())
})

self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k !== CACHE) await caches.delete(k)
    await self.clients.claim()
  })())
})

async function page(e) {
  const saved = () => caches.match('/', { ignoreVary: true })
  const live = fetch(e.request).then((res) => {
    if (res.ok) e.waitUntil(saveShell(res.clone()).catch(() => {}))
    return res
  })
  // On a very slow link, show the saved copy after four seconds instead of a blank screen.
  const slow = new Promise((done) => setTimeout(done, 4000)).then(saved)
  try {
    return (await Promise.race([live, slow])) || (await live)
  } catch {
    return (await saved()) || Response.error()
  }
}

async function file(req) {
  const hit = await caches.match(req, { ignoreVary: true })
  if (hit) return hit
  const built = new URL(req.url).pathname.startsWith('/assets/')
  const res = built ? await getAsset(req.url) : await fetch(req)
  if (res.ok) (await caches.open(CACHE)).put(req, res.clone())
  return res
}

self.addEventListener('fetch', (e) => {
  const { request } = e
  if (request.method !== 'GET') return
  const u = new URL(request.url)
  if (request.mode === 'navigate') { if (u.origin === location.origin) e.respondWith(page(e)) }
  else if (FONT_HOSTS.includes(u.hostname) || (u.origin === location.origin && /^\/(assets|icons)\/|^\/manifest/.test(u.pathname))) e.respondWith(file(request))
})
