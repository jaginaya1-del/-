// 흥장군 썸네일 만들기 — 최소 패스스루 서비스 워커
// 캐시에 가두지 않고 항상 네트워크에서 최신 파일을 받아오도록 합니다.
// (아이콘·매니페스트가 바뀌어도 이전 화면이 남지 않게 하기 위함)
const VERSION = '20261201a';

self.addEventListener('install', (event) => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
  // 이전 버전에서 만든 캐시가 남아 있으면 정리
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k)))
    )
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  event.respondWith(
    fetch(req, { cache: 'no-store' }).catch(() => caches.match(req))
  );
});

self.addEventListener('message', (event) => {
  if (event.data === 'SKIP_WAITING') self.skipWaiting();
});
