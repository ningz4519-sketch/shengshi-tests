/* 隐世庭院（六人线）离线缓存：壳、字体、头像与六人的表情脸先行；
   场景大图、语音和音乐播过/看过才缓存，不预下载那几十 MB。
   改版时把 VERSION 加一，旧缓存会在激活时清掉。 */
const VERSION = 'yinshe-six-v2'
const SHELL_CACHE = `${VERSION}-shell`
const RUNTIME_CACHE = `${VERSION}-runtime`

const SHELL_URLS = [
  '/yinshe/',
  '/yinshe/index.html',
  '/yinshe/manifest.webmanifest',
  '/yinshe/favicon.svg',
  '/yinshe/apple-touch-icon.png',
  '/yinshe/icons/icon-192.png',
  '/yinshe/icons/icon-512.png',
  '/yinshe/fonts/noto-serif-sc-regular.woff2',
  '/yinshe/fonts/noto-serif-sc-bold.woff2',
  '/yinshe/art/courtyard.jpg',
  '/yinshe/art/lumin-front.png',
  '/yinshe/art/lumin-calm.webp',
  '/yinshe/art/lumin-smile.webp',
  '/yinshe/art/lumin-shy.webp',
  '/yinshe/art/lumin-tired.webp',
  '/yinshe/art/chengchuan-calm.webp',
  '/yinshe/art/chengchuan-smile.webp',
  '/yinshe/art/chengchuan-shy.webp',
  '/yinshe/art/chengchuan-tired.webp',
  '/yinshe/art/chiye-calm.webp',
  '/yinshe/art/chiye-smile.webp',
  '/yinshe/art/chiye-shy.webp',
  '/yinshe/art/chiye-tired.webp',
  '/yinshe/art/wulv-calm.webp',
  '/yinshe/art/wulv-smile.webp',
  '/yinshe/art/wulv-shy.webp',
  '/yinshe/art/wulv-tired.webp',
  '/yinshe/art/mutang-calm.webp',
  '/yinshe/art/mutang-smile.webp',
  '/yinshe/art/mutang-shy.webp',
  '/yinshe/art/mutang-tired.webp',
  '/yinshe/art/weier-calm.webp',
  '/yinshe/art/weier-smile.webp',
  '/yinshe/art/weier-shy.webp',
  '/yinshe/art/weier-tired.webp',
  '/yinshe/art/face-chengchuan.jpg',
  '/yinshe/art/face-chiye.jpg',
  '/yinshe/art/face-lumin.jpg',
  '/yinshe/art/face-mutang.jpg',
  '/yinshe/art/face-weier.jpg',
  '/yinshe/art/face-wulv.jpg',
  '/yinshe/art/event-hero.jpg',
  '/yinshe/art/memory-book.jpg',
]

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(SHELL_CACHE)
      .then((cache) => cache.addAll(SHELL_URLS))
      .then(() => self.skipWaiting()),
  )
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((key) => !key.startsWith(VERSION)).map((key) => caches.delete(key))))
      .then(() => self.clients.claim()),
  )
})

self.addEventListener('fetch', (event) => {
  const { request } = event
  if (request.method !== 'GET') return
  const url = new URL(request.url)
  if (url.origin !== self.location.origin) return

  // 页面导航：先走网络（拿到新版本），断网时用缓存的壳
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((response) => {
          const copy = response.clone()
          void caches.open(SHELL_CACHE).then((cache) => cache.put('/yinshe/index.html', copy))
          return response
        })
        .catch(() => caches.match('/yinshe/index.html')),
    )
    return
  }

  // 带哈希的构建产物、图片、字体、音频：缓存优先，第一次取到就存下来
  if (
    url.pathname.startsWith('/yinshe/assets/') ||
    url.pathname.startsWith('/yinshe/art/') ||
    url.pathname.startsWith('/yinshe/fonts/') ||
    url.pathname.startsWith('/yinshe/audio/') ||
    url.pathname.startsWith('/yinshe/icons/')
  ) {
    event.respondWith(
      caches.match(request).then(
        (hit) =>
          hit ??
          fetch(request).then((response) => {
            if (response.ok) {
              const copy = response.clone()
              void caches.open(RUNTIME_CACHE).then((cache) => cache.put(request, copy))
            }
            return response
          }),
      ),
    )
    return
  }

  // 其余：网络优先，失败回缓存
  event.respondWith(fetch(request).catch(() => caches.match(request)))
})
