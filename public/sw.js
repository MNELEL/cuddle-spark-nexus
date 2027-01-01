/*
 * פתיחת האפליקציה בלי חיבור.
 * נשמרים רק קובצי האתר והמעטפת הריקה של מסך "היום". נתונים מהשרת (שמות, נוכחות, ציונים)
 * לא עוברים כאן ולא נשמרים: העותק של "היום" מנוהל ב-src/lib/offline-snapshot.ts.
 */
const CACHE = "hakita-app-v1";
const SHELL = "/today";
const MAX_ASSETS = 400;

/** שומר את המעטפת העדכנית ואת הקבצים שהיא צריכה כדי לעלות. */
async function saveShell(response) {
  const cache = await caches.open(CACHE);
  const html = await response.clone().text();
  const assets = [...new Set(html.match(/\/assets\/[\w.\-~$]+\.(?:js|css)/g) ?? [])];
  await Promise.all(assets.map(async (url) => {
    if (!(await cache.match(url))) await cache.add(url);
  }));
  await cache.put(SHELL, response);
}

async function refreshShell() {
  const response = await fetch(SHELL, { cache: "no-cache" });
  if (response.ok && !response.redirected) await saveShell(response);
}

self.addEventListener("install", (event) => {
  self.skipWaiting();
  event.waitUntil(refreshShell().catch(() => undefined));
});

self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    for (const key of await caches.keys()) if (key !== CACHE) await caches.delete(key);
    await self.clients.claim();
  })());
});

async function page(event) {
  try {
    const response = await fetch(event.request);
    // כל כניסה עם חיבור מרעננת את המעטפת, כדי שהגרסה השמורה לא תתיישן.
    event.waitUntil(refreshShell().catch(() => undefined));
    return response;
  } catch (error) {
    const shell = await (await caches.open(CACHE)).match(SHELL);
    if (!shell) throw error;
    // המעטפת שייכת לכתובת /today, ולכן כל כתובת אחרת מופנית לשם.
    return new URL(event.request.url).pathname === SHELL ? shell : Response.redirect(SHELL, 302);
  }
}

/** לקבצים האלה יש חתימת תוכן בשם, ולכן עותק שמור תמיד נכון. */
async function asset(event) {
  const cache = await caches.open(CACHE);
  const saved = await cache.match(event.request);
  if (saved) return saved;
  const response = await fetch(event.request);
  if (response.ok) {
    const copy = response.clone();
    event.waitUntil((async () => {
      await cache.put(event.request, copy);
      const old = (await cache.keys()).filter((r) => r.url.includes("/assets/"));
      await Promise.all(old.slice(0, Math.max(0, old.length - MAX_ASSETS)).map((r) => cache.delete(r)));
    })());
  }
  return response;
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== self.location.origin) return;
  if (request.mode === "navigate") event.respondWith(page(event));
  else if (url.pathname.startsWith("/assets/")) event.respondWith(asset(event));
});
