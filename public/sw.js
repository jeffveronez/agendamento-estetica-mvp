/* global caches, clients, fetch, Response, self, URL */

// Cache do app shell. Incremente a versão ao mudar a estratégia ou os ícones.
const CACHE_NAME = 'lumiere-estetica-v13'
const APP_SHELL = [
  '/',
  '/manifest.webmanifest',
  '/icons/icon-192.png',
  '/icons/icon-512.png',
  '/icons/icon-maskable-512.png',
  '/icons/apple-touch-icon.png',
]

const OFFLINE_HTML = `<!doctype html>
<html lang="pt-BR">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>Lumière Estética — offline</title>
    <style>
      body { margin: 0; min-height: 100vh; display: grid; place-items: center; padding: 2rem; background: #f8f6f1; color: #1b2b26; font-family: Georgia, serif; text-align: center; }
      h1 { font-size: 2rem; font-weight: 500; margin: 0 0 1rem; }
      p { color: #69746e; line-height: 1.6; margin: 0 0 1.5rem; }
      button { border: 0; border-radius: 999px; padding: 0.9rem 1.5rem; background: #0f4c42; color: #fcfbf8; cursor: pointer; font: inherit; }
    </style>
  </head>
  <body>
    <main>
      <h1>Você está offline</h1>
      <p>Conecte-se à internet para continuar cuidando de você.</p>
      <button type="button" onclick="location.reload()">Tentar novamente</button>
    </main>
  </body>
</html>`

async function precache() {
  const cache = await caches.open(CACHE_NAME)

  await Promise.all(
    APP_SHELL.map(async (url) => {
      try {
        const response = await fetch(url, { cache: 'no-cache' })
        if (response.ok) await cache.put(url, response)
      } catch {
        // Um ícone ausente não deve impedir a instalação do service worker.
      }
    }),
  )

  // O HTML de build referencia assets com hash (/assets/index-*.js|css).
  // Descobri-los aqui permite abrir o app offline já na primeira instalação.
  try {
    const response = await fetch('/', { cache: 'no-cache' })
    if (!response.ok) return

    await cache.put('/', response.clone())
    const html = await response.text()

    await cache.put(
      '/index.html',
      new Response(html, {
        headers: { 'Content-Type': 'text/html; charset=utf-8' },
      }),
    )

    const assetUrls = [...new Set(html.match(/\/assets\/[^"')\s]+/g) ?? [])]
    await Promise.all(
      assetUrls.map(async (url) => {
        try {
          await cache.add(url)
        } catch {
          // O cache runtime cobre esse asset na próxima visita online.
        }
      }),
    )
  } catch {
    // Sem HTML em cache, a navegação ainda usa a rede.
  }
}

async function networkFirst(request) {
  try {
    const response = await fetch(request)

    if (response.ok) {
      try {
        const cache = await caches.open(CACHE_NAME)
        await cache.put('/index.html', response.clone())
      } catch {
        // Cache é opcional; a resposta de rede continua válida.
      }
    }

    return response
  } catch {
    return (
      (await caches.match('/index.html')) ??
      (await caches.match('/')) ??
      new Response(OFFLINE_HTML, {
        headers: { 'Content-Type': 'text/html; charset=utf-8' },
      })
    )
  }
}

async function cacheFirst(request) {
  const cached = await caches.match(request)
  if (cached) return cached

  const response = await fetch(request)

  if (response.ok) {
    try {
      const cache = await caches.open(CACHE_NAME)
      await cache.put(request, response.clone())
    } catch {
      // Falha de cache não deve quebrar o carregamento.
    }
  }

  return response
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    precache().then(() => {
      self.skipWaiting()
    }),
  )
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys()
      await Promise.all(
        keys
          .filter((key) => key !== CACHE_NAME)
          .map((key) => caches.delete(key)),
      )
      await self.clients.claim()
    })(),
  )
})

self.addEventListener('fetch', (event) => {
  const { request } = event

  if (request.method !== 'GET') return

  const url = new URL(request.url)

  if (url.origin !== self.location.origin) return
  if (url.pathname === '/sw.js') return
  if (
    url.pathname.startsWith('/rest/') ||
    url.pathname.startsWith('/auth/') ||
    url.pathname.startsWith('/storage/')
  ) {
    return
  }

  if (request.mode === 'navigate') {
    event.respondWith(networkFirst(request))
    return
  }

  if (
    url.pathname.startsWith('/assets/') ||
    ['script', 'style', 'font', 'image'].includes(request.destination)
  ) {
    event.respondWith(cacheFirst(request))
  }
})
