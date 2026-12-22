// 오운완 챌린지 — 앱 껍데기 캐시 + Web Push 알림 서비스 워커
// 데이터(Firebase 등 외부 요청)는 항상 네트워크로 보내고, 인터넷이 끊겼을 때만 마지막 화면을 보여 줍니다.
const VERSION = '20261222c';
const CACHE = 'workout-challenge-' + VERSION;
const DEFAULT_NOTIFY_TITLE = '오운완 챌린지';
const DEFAULT_NOTIFY_BODY = '오늘의 8세트, 지금 시작해요! 💪';
const NOTIFY_ICON = './icon-192.png?v=20261222c';
const NOTIFY_BADGE = './favicon-32.png?v=20261222c';
const SHELL = [
  './',
  './index.html',
  './manifest.webmanifest',
  './icon-192.png',
  './icon-512.png',
  './icon-maskable-512.png',
  './apple-touch-icon.png',
  './favicon-32.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE).then((cache) => cache.addAll(SHELL)).catch(() => {})
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k.startsWith('workout-challenge-') && k !== CACHE).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  let url;
  try { url = new URL(req.url); } catch (_) { return; }
  if (url.origin !== self.location.origin) return; // 외부 요청(동기화 서버 등)은 그대로 통과

  event.respondWith(
    fetch(req, { cache: 'no-store' })
      .then((res) => {
        if (res && res.ok && res.type === 'basic') {
          const copy = res.clone();
          caches.open(CACHE).then((cache) => cache.put(req, copy)).catch(() => {});
        }
        return res;
      })
      .catch(() =>
        caches.match(req).then((hit) => {
          if (hit) return hit;
          if (req.mode === 'navigate') return caches.match('./index.html');
          return new Response('오프라인 상태예요.', { status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
        })
      )
  );
});

self.addEventListener('message', (event) => {
  if (event.data === 'SKIP_WAITING') self.skipWaiting();
});

/* ---------- Web Push 운동 알림 ---------- */
// 서버(scripts/send_challenge_push.py)가 보내는 payload: { title, body, url?, tag? }
self.addEventListener('push', (event) => {
  let data = {};
  if (event.data) {
    try {
      data = event.data.json();
    } catch (_) {
      data = { body: event.data.text() };
    }
  }
  if (!data || typeof data !== 'object') data = {};

  const title = (typeof data.title === 'string' && data.title.trim()) ? data.title.trim() : DEFAULT_NOTIFY_TITLE;
  const body = (typeof data.body === 'string' && data.body.trim()) ? data.body.trim() : DEFAULT_NOTIFY_BODY;
  const tag = (typeof data.tag === 'string' && data.tag.trim()) ? data.tag.trim() : 'workout-challenge-reminder';

  // 클릭하면 열 앱 주소 — 같은 앱(scope: /-/workout-challenge/) 안의 주소만 허용
  let target = self.registration.scope;
  if (typeof data.url === 'string' && data.url) {
    try {
      const u = new URL(data.url, self.registration.scope);
      const scopePath = new URL(self.registration.scope).pathname;
      if (u.origin === self.location.origin && u.pathname.indexOf(scopePath) === 0) target = u.href;
    } catch (_) {}
  }

  const options = {
    body,
    icon: NOTIFY_ICON,
    badge: NOTIFY_BADGE,
    tag,
    renotify: true,
    vibrate: [180, 80, 180],
    data: { url: target, receivedAt: Date.now() },
    actions: [{ action: 'open', title: '운동하러 가기' }]
  };

  event.waitUntil(self.registration.showNotification(title, options));
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const data = event.notification.data || {};
  let target = self.registration.scope;
  if (typeof data.url === 'string' && data.url) {
    try {
      const u = new URL(data.url, self.registration.scope);
      const scopePath = new URL(self.registration.scope).pathname;
      if (u.origin === self.location.origin && (u.pathname + u.search).indexOf(scopePath) === 0) target = u.href;
    } catch (_) {}
  }

  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientList) => {
      for (const client of clientList) {
        if (client.url.indexOf(self.registration.scope) === 0 && 'focus' in client) {
          if (typeof client.focus === 'function') return client.focus();
          return client;
        }
      }
      if (self.clients.openWindow) return self.clients.openWindow(target);
      return undefined;
    })
  );
});
