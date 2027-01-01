// 새 버전이 있으면 받아 쓰고, 인터넷이 없으면 저장해 둔 화면을 보여줘요.
const CACHE = 'card-price-app-v12';
// 글자 읽기 도구(약 3MB)는 처음 쓸 때 저장하고, 그다음부터는 다시 받지 않아요. ocr/ 파일을 바꾸면 숫자를 올려요.
const OCR = 'cpa-ocr-v1';
const FILES = ['./', './index.html', './privacy.html', './manifest.webmanifest', './icon-192.png', './icon-512.png', './icon-maskable-512.png'];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES))); self.skipWaiting(); });
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => (k.startsWith('card-price-app') && k !== CACHE) || (k.startsWith('cpa-ocr') && k !== OCR)).map((k) => caches.delete(k)))));
  self.clients.claim();
});
// 다른 앱에서 '공유'로 보낸 캡처와 글(주소에 담으면 서버로 가요): 기기 안에 잠깐 두었다가 화면이 꺼내 가면 지워요
async function shared(req) {
  const to = new URL('./', location.href);
  try {
    const f = await req.formData(), shot = f.get('shot'), box = await caches.open('cpa-share'), words = ['title', 'text', 'url'].map((k) => String(f.get(k) || '').slice(0, 1000));
    await box.delete('shot'); await box.delete('words');
    if (shot && shot.size) { await box.put('shot', new Response(shot, { headers: { 'content-type': shot.type || 'image/png' } })); to.searchParams.set('shot', '1'); }
    else if (words.some(Boolean)) { await box.put('words', new Response(JSON.stringify(words))); to.searchParams.set('share', '1'); }
  } catch (err) {}
  return Response.redirect(to.href, 303);
}
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  if (u.origin !== location.origin) return;
  if (e.request.method === 'POST' && u.pathname.endsWith('/share')) return e.respondWith(shared(e.request));
  if (e.request.method !== 'GET') return;
  if (u.pathname.includes('/ocr/')) {
    return e.respondWith(caches.match(e.request).then((hit) => hit || fetch(e.request).then((r) => { if (r.ok) { const copy = r.clone(); caches.open(OCR).then((c) => c.put(e.request, copy)); } return r; })));
  }
  e.respondWith(fetch(e.request).then((r) => {
    // 정상 응답만, 공유로 들어온 주소(?share=1)는 빼고 저장해요
    if (r.ok && !u.search) { const copy = r.clone(); caches.open(CACHE).then((c) => c.put(e.request, copy)); }
    return r;
  }).catch(() => caches.match(e.request, { ignoreSearch: true }).then((r) => r || (e.request.mode === 'navigate' ? caches.match('./index.html') : Response.error()))));
});
