/** התקנה כאפליקציה ופתיחה בלי חיבור. ה-service worker עצמו ב-`public/sw.js`. */
type InstallPrompt = Event & { prompt: () => Promise<unknown>; userChoice: Promise<{ outcome: string }> };

let installPrompt: InstallPrompt | null = null;
const listeners = new Set<() => void>();
const setPrompt = (p: InstallPrompt | null) => { installPrompt = p; listeners.forEach((fn) => fn()); };

/** רק באתר שפורסם: לא בפיתוח, לא בתוך מסגרת ולא בתצוגה המקדימה של העורך, שם עותק שמור יסתיר שינויים. */
function shouldRegister() {
  return import.meta.env.PROD && "serviceWorker" in navigator && window.top === window.self
    && !/preview|lovableproject\.com$/.test(location.hostname);
}

export function startPwa() {
  const onPrompt = (e: Event) => { e.preventDefault(); setPrompt(e as InstallPrompt); };
  const onInstalled = () => setPrompt(null);
  window.addEventListener("beforeinstallprompt", onPrompt);
  window.addEventListener("appinstalled", onInstalled);
  if (shouldRegister()) {
    navigator.serviceWorker.register("/sw.js").catch((e) => console.warn("[pwa]", e));
  }
  return () => {
    window.removeEventListener("beforeinstallprompt", onPrompt);
    window.removeEventListener("appinstalled", onInstalled);
  };
}

export const getInstallPrompt = () => installPrompt;
export function subscribeInstallPrompt(fn: () => void) {
  listeners.add(fn);
  return () => { listeners.delete(fn); };
}

export function isInstalled() {
  return window.matchMedia("(display-mode: standalone)").matches
    || (navigator as Navigator & { standalone?: boolean }).standalone === true;
}
export const isIos = () => /iphone|ipad|ipod/i.test(navigator.userAgent);
