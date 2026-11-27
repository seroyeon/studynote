// 서비스 워커: 앱 파일을 기기에 보관해서 오프라인에서도 열리게 해요
const CACHE = 'study-note-v1';
const FILES = ['./', 'index.html', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'apple-touch-icon.png'];

// 설치할 때: 필요한 파일을 미리 저장
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});

// 새 버전이 켜질 때: 이 앱의 옛날 저장본 삭제
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith('study-note-') && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

// 파일을 요청할 때: 인터넷에서 먼저 받고, 안 되면 저장본 사용
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  const mine = url.origin === location.origin;
  const font = url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com';
  if (e.request.method !== 'GET' || (!mine && !font)) return;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    try {
      const res = await fetch(e.request);
      if (res.ok || res.type === 'opaque') await cache.put(e.request, res.clone());
      return res;
    } catch (err) {
      const saved = await cache.match(e.request, { ignoreSearch: mine });
      if (saved) return saved;
      throw err;
    }
  })());
});
