// ToDo บ้าน – เก็บไฟล์แอปไว้ในเครื่อง ให้เปิดได้แม้ไม่มีเน็ต
// ใช้แบบ "ลองโหลดจากเน็ตก่อน" เพื่อให้ได้เวอร์ชันใหม่เสมอ ถ้าเน็ตช้าเกิน 3 วินาทีหรือไม่มีเน็ต จะใช้ไฟล์ที่เก็บไว้
const CACHE = 'ft-v1.0.0';
const ASSETS = ['./', 'index.html', 'app.js', 'style.css', 'config.js', 'icon-180.png', 'cat/0.png', 'cat/1.png', 'cat/2.png', 'cat/3.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k.startsWith('ft-') && k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return; // ไม่ยุ่งกับ Google Apps Script / ฟอนต์
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const fromCache = () => cache.match(req, { ignoreSearch: true })
      .then(r => r || (req.mode === 'navigate' ? cache.match('./') : undefined));
    const net = fetch(req).then(res => {
      if (res && res.ok) cache.put(req, res.clone()).catch(() => {});
      return res;
    });
    const timeout = new Promise(resolve => setTimeout(resolve, 3000, null));
    try {
      const res = await Promise.race([net, timeout]);
      if (res) return res;
      const cached = await fromCache();
      return cached || await net;
    } catch (err) {
      const cached = await fromCache();
      if (cached) return cached;
      throw err;
    }
  })());
});
