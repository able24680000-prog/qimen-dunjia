/**
 * sw.js · 轻量静态资源缓存（仅加速 Pyodide 运行时与奇门 Python 引擎文件）
 *
 * 设计约束：
 * - 不拦截页面 HTML 导航和前端业务 JS，避免出现旧版本页面滞留；
 * - 对版本锁定的 Pyodide CDN 文件采用 Cache-First，二次访问免重复下载 ~10MB；
 * - 对本地 qimen_engine / qimen_api 文件采用按引擎内容哈希命名的独立缓存，
 *   每次发版若引擎有改动则自动切换新缓存并清理旧缓存。
 */

const PYODIDE_CACHE = 'qimen-pyodide-v0.27.7'
const ENGINE_CACHE = 'qimen-engine-__ENGINE_HASH__'
const ALLOWED_PYODIDE_HOSTS = new Set([
  'cdn.jsdelivr.net',
  'fastly.jsdelivr.net',
  'gcore.jsdelivr.net',
])

function isPyodideAsset(url) {
  return ALLOWED_PYODIDE_HOSTS.has(url.hostname) && url.pathname.startsWith('/pyodide/v0.27.7/')
}

function isLocalEngineAsset(url) {
  if (url.origin !== self.location.origin) return false
  return url.pathname.includes('/qimen_engine/') || url.pathname.includes('/qimen_api/')
}

async function cacheFirst(request, cacheName) {
  const cache = await caches.open(cacheName)
  const cached = await cache.match(request)
  if (cached) return cached
  const response = await fetch(request)
  if (response && response.ok && (response.type === 'basic' || response.type === 'cors')) {
    cache.put(request, response.clone()).catch(() => {})
  }
  return response
}

self.addEventListener('install', () => {
  self.skipWaiting()
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key.startsWith('qimen-engine-') && key !== ENGINE_CACHE)
            .map((key) => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  )
})

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return
  const url = new URL(event.request.url)
  if (isPyodideAsset(url)) {
    event.respondWith(cacheFirst(event.request, PYODIDE_CACHE))
  } else if (isLocalEngineAsset(url)) {
    event.respondWith(cacheFirst(event.request, ENGINE_CACHE))
  }
})
