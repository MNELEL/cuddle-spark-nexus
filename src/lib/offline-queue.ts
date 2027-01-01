/**
 * תור כתיבה מקומי: כל שינוי נרשם קודם במכשיר ורק אז נשלח לשרת, ונמחק מהמכשיר
 * רק אחרי שהשרת אישר. כך שום סימון לא הולך לאיבוד כשהחיבור נופל.
 *
 * כל סוגי הכתיבה כאן בטוחים לשליחה חוזרת: נוכחות ודירוגים נשמרים לפי תלמיד ויום,
 * ובונוס, אירוע וציון חדש נשלחים עם מזהה שנוצר במכשיר (`id`), ולכן תשובה שאבדה
 * בדרך לא יוצרת רשומה כפולה.
 */
export type AttendanceStatus = "present" | "absent" | "late" | "excused";

export type QueuePayloads = {
  attendance: { classId: string; date: string; rows: { studentId: string; status: AttendanceStatus }[] };
  ratings: { classId: string; date: string; rows: { studentId: string; slotId: string; scores: Record<string, number> }[] };
  bonus: { id: string; classId: string; date: string; studentId: string; points: number; note: string };
  event: {
    id: string; classId: string; date: string; studentId: string;
    kind: "missing_writing" | "missing_books" | "exceptional"; note: string;
  };
  grade: {
    client_id: string; class_id: string; student_id: string; subject: string;
    value: number; max_value: number; date: string; notes: string;
  };
};
export type QueueKind = keyof QueuePayloads;

export type QueueEntry<K extends QueueKind = QueueKind> = {
  [P in K]: {
    id: string;
    /** מי ביצע את השינוי. במכשיר משותף נשלחות רק הפעולות של המשתמש המחובר. */
    userId: string;
    kind: P;
    payload: QueuePayloads[P];
    /** עולה בכל מיזוג, כדי שלא תימחק פעולה שהשתנתה בזמן שנשלחה. */
    rev: number;
    /** הודעת השרת כשהוא דחה את הפעולה. נפילת רשת אינה דחייה. */
    error?: string;
  };
}[K];

export type Executors = { [K in QueueKind]: (payload: QueuePayloads[K]) => Promise<unknown> };

const STORAGE_KEY = "offline-writes:v1";
const LOCK = "offline-writes";
const EMPTY: QueueEntry[] = [];

let cachedRaw: string | null = null;
let cached: QueueEntry[] = EMPTY;
/** עותק בזיכרון למקרה שהאחסון במכשיר חסום או מלא. */
let memory: QueueEntry[] | null = null;
const listeners = new Set<() => void>();

/** כל הפעולות שבמכשיר. מוחזר אותו מערך כל עוד לא היה שינוי. */
export function readQueue(): QueueEntry[] {
  if (memory) return memory;
  if (typeof localStorage === "undefined") return EMPTY;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw === cachedRaw) return cached;
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    cachedRaw = raw;
    cached = Array.isArray(parsed) ? (parsed as QueueEntry[]) : EMPTY;
    return cached;
  } catch {
    return EMPTY;
  }
}

function writeQueue(next: QueueEntry[]) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    memory = null;
  } catch {
    memory = next;
  }
  listeners.forEach((fn) => fn());
}

export function subscribeQueue(fn: () => void): () => void {
  listeners.add(fn);
  const onStorage = (e: StorageEvent) => { if (e.key === STORAGE_KEY) fn(); };
  if (typeof window !== "undefined") window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(fn);
    if (typeof window !== "undefined") window.removeEventListener("storage", onStorage);
  };
}

export function isOnline(): boolean {
  return typeof navigator === "undefined" || navigator.onLine !== false;
}

/** נפילת רשת (להבדיל מדחייה של השרת). כל דפדפן מנסח אותה אחרת. */
export function isNetworkError(err: unknown): boolean {
  if (!isOnline()) return true;
  const message = err instanceof Error ? err.message : String(err ?? "");
  return /failed to fetch|networkerror|load failed|network request failed|network connection|err_network|timed? ?out/i.test(message);
}

export function newId(): string {
  return crypto.randomUUID();
}

export function enqueue<K extends QueueKind>(userId: string, kind: K, payload: QueuePayloads[K]): string {
  const queue = readQueue();
  // סימוני נוכחות חוזרים לאותו יום מתמזגים לפעולה אחת, והסימון האחרון קובע.
  if (kind === "attendance") {
    const next = payload as QueuePayloads["attendance"];
    const at = queue.findIndex(
      (e) => e.kind === "attendance" && e.userId === userId &&
        e.payload.classId === next.classId && e.payload.date === next.date,
    );
    const old = queue[at];
    if (old?.kind === "attendance") {
      const rows = new Map(old.payload.rows.map((r) => [r.studentId, r]));
      for (const r of next.rows) rows.set(r.studentId, r);
      const merged: QueueEntry = {
        ...old, rev: old.rev + 1, error: undefined, payload: { ...old.payload, rows: [...rows.values()] },
      };
      writeQueue(queue.map((e, i) => (i === at ? merged : e)));
      return old.id;
    }
  }
  const entry = { id: newId(), userId, kind, payload, rev: 0 } as QueueEntry;
  writeQueue([...queue, entry]);
  return entry.id;
}

export function removeEntry(id: string) {
  writeQueue(readQueue().filter((e) => e.id !== id));
}

/** מבטל פעולה שעוד לא נשלחה, לפי המזהה שבתוך התוכן. מחזיר האם נמצאה כזו. */
export function cancelQueued(payloadId: string): boolean {
  const hit = readQueue().find((e) => "id" in e.payload && e.payload.id === payloadId);
  if (hit) removeEntry(hit.id);
  return !!hit;
}

export function discardRejected(userId: string) {
  writeQueue(readQueue().filter((e) => e.userId !== userId || !e.error));
}

type FlushResult = { sent: number; offline: boolean; blocked: Set<QueueKind> };
type FlushOptions = {
  executors: Executors;
  /** נקרא אחרי אישור השרת ולפני המחיקה מהתור, כדי שהמסך לא יהבהב לערך הישן. */
  onSent?: (entry: QueueEntry) => void;
};

/** ריצה אחת בכל רגע, גם כשפתוחים כמה חלונות. */
function exclusive<T>(run: () => Promise<T>): Promise<T> {
  if (typeof navigator !== "undefined" && navigator.locks) {
    return navigator.locks.request(LOCK, run) as Promise<T>;
  }
  const next = tail.then(run, run);
  tail = next.catch(() => undefined);
  return next;
}
let tail: Promise<unknown> = Promise.resolve();

export function flushQueue(userId: string, options: FlushOptions): Promise<FlushResult> {
  return exclusive(async () => {
    const result: FlushResult = { sent: 0, offline: false, blocked: new Set() };
    for (;;) {
      if (!isOnline()) { result.offline = true; break; }
      // התור נקרא מחדש בכל סיבוב, כדי לכלול פעולות שנוספו בזמן השליחה.
      const entry = readQueue().find((e) => e.userId === userId && !result.blocked.has(e.kind));
      if (!entry) break;
      try {
        await (options.executors[entry.kind] as (p: unknown) => Promise<unknown>)(entry.payload);
      } catch (err) {
        if (isNetworkError(err)) { result.offline = true; break; }
        // השרת דחה: עוצרים רק את הסוג הזה, כדי לשמור על הסדר בתוכו.
        result.blocked.add(entry.kind);
        const error = err instanceof Error && err.message ? err.message : "השמירה נכשלה";
        writeQueue(readQueue().map((e) => (e.id === entry.id ? { ...e, error } : e)));
        continue;
      }
      result.sent += 1;
      options.onSent?.(entry);
      const now = readQueue().find((e) => e.id === entry.id);
      if (now && now.rev === entry.rev) removeEntry(entry.id);
    }
    return result;
  });
}

/**
 * רושם פעולה ושולח אותה. `queued: true` = נשמרה במכשיר ותישלח כשיחזור החיבור.
 * אם השרת דחה את הפעולה, השגיאה נזרקת כדי שהמסך יציג אותה.
 */
export async function submitWrite<K extends QueueKind>(
  userId: string, kind: K, payload: QueuePayloads[K], options: FlushOptions,
): Promise<{ queued: boolean }> {
  const id = enqueue(userId, kind, payload);
  for (;;) {
    const result = await flushQueue(userId, options);
    const entry = readQueue().find((e) => e.id === id);
    if (!entry) return { queued: false };
    if (entry.error) {
      // פעולה שמוזגו לתוכה סימונים קודמים נשארת במכשיר, כדי שלא יימחקו יחד איתה.
      if (entry.rev === 0) removeEntry(id);
      throw new Error(entry.error);
    }
    if (result.offline || result.blocked.has(kind)) return { queued: true };
  }
}

/* ---------- מה שעוד לא הגיע לשרת, להצגה במסכים ---------- */

export function pendingAttendance(queue: QueueEntry[], classId: string, date: string | null) {
  const out = new Map<string, AttendanceStatus>();
  for (const e of queue) {
    if (e.kind !== "attendance" || e.payload.classId !== classId || e.payload.date !== date) continue;
    for (const r of e.payload.rows) out.set(r.studentId, r.status);
  }
  return out;
}

/** פעולות ממתינות מסוג אחד לכיתה וליום. */
export function pendingFor<K extends "ratings" | "bonus" | "event">(
  queue: QueueEntry[], kind: K, classId: string, date: string | null,
): QueuePayloads[K][] {
  return queue
    .filter((e) => e.kind === kind)
    .map((e) => e.payload as QueuePayloads[K])
    .filter((p) => p.classId === classId && p.date === date);
}
