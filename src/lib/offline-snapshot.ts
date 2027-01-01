/**
 * עותק קריאה קטן לפתיחת מסך "היום" בלי חיבור: שמות התלמידים והנוכחות של היום.
 * נשמר רק במכשיר, נמחק ביציאה מהחשבון, ולא נשמר כלל כשמוגדר קוד PIN,
 * כי בלי חיבור אי אפשר לאמת את הקוד.
 */
import { isNetworkError, isOnline } from "@/lib/offline-queue";

const PREFIX = "offline-copy:v1:";
const USER_KEY = `${PREFIX}user`;
export type OfflineUser = { id: string; email: string };

let allowed = false;

function load<T>(key: string): T | null {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

function save(key: string, value: unknown) {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* אחסון חסום או מלא */ }
}

export function clearOfflineCopy() {
  allowed = false;
  try {
    for (const key of Object.keys(localStorage)) if (key.startsWith(PREFIX)) localStorage.removeItem(key);
  } catch { /* אחסון חסום */ }
}

/** נקרא אחרי שהשרת אישר שלחשבון אין קוד PIN. */
export function allowOfflineCopy(user: OfflineUser) {
  if (loadOfflineUser()?.id !== user.id) clearOfflineCopy();
  allowed = true;
  save(USER_KEY, user);
}

export const loadOfflineUser = () => load<OfflineUser>(USER_KEY);

/**
 * מביא מהשרת ושומר עותק. בלי חיבור מחזיר את העותק האחרון.
 * מפתח אחד לכל סוג: העותק החדש מחליף את הקודם ולא נערם עם הימים.
 */
export async function withOfflineCopy<T>(slot: string, key: string, fetcher: () => Promise<T>): Promise<T> {
  const copy = () => {
    const stored = load<{ key: string; value: T }>(PREFIX + slot);
    return stored?.key === key ? stored : null;
  };
  if (!isOnline()) {
    const stored = copy();
    if (stored) return stored.value;
  }
  try {
    const value = await fetcher();
    if (allowed) save(PREFIX + slot, { key, value });
    return value;
  } catch (err) {
    const stored = isNetworkError(err) ? copy() : null;
    if (stored) return stored.value;
    throw err;
  }
}
