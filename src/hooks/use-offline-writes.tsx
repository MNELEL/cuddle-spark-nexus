import { createContext, useCallback, useContext, useEffect, useMemo, useSyncExternalStore, type ReactNode } from "react";
import { useQueryClient, type QueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import {
  addDayBonus, addDayEvent, saveDayAttendance, saveDayRatings, type DayData,
} from "@/lib/day-tracking.functions";
import type { TodayData } from "@/hooks/use-today-board";
import { upsertGrade } from "@/lib/tracking.functions";
import {
  discardRejected, flushQueue, isOnline, readQueue, submitWrite, subscribeQueue,
  type Executors, type QueueEntry, type QueueKind, type QueuePayloads,
} from "@/lib/offline-queue";

const NO_ENTRIES: QueueEntry[] = [];

export function useOnline(): boolean {
  return useSyncExternalStore(
    (fn) => {
      window.addEventListener("online", fn);
      window.addEventListener("offline", fn);
      return () => {
        window.removeEventListener("online", fn);
        window.removeEventListener("offline", fn);
      };
    },
    isOnline,
    () => true,
  );
}

/** מעדכן את המסכים הפתוחים במה שהשרת כבר אישר, בלי לחכות לטעינה חוזרת. */
export function applySentWrite(qc: QueryClient, entry: QueueEntry) {
  if (entry.kind === "grade") {
    void qc.invalidateQueries({ queryKey: ["grades", entry.payload.class_id] });
    void qc.invalidateQueries({ queryKey: ["score-inputs", entry.payload.class_id] });
    return;
  }
  const { classId, date } = entry.payload;
  const patchToday = (patch: (day: TodayData) => TodayData) =>
    qc.setQueryData<TodayData>(["today", classId, date], (day) => day && patch(day));
  const patchDay = (patch: (day: DayData) => DayData) =>
    qc.setQueryData<DayData>(["day", classId, date], (day) => day && patch(day));

  if (entry.kind === "attendance") {
    const ids = new Set(entry.payload.rows.map((r) => r.studentId));
    const rows = entry.payload.rows.map((r) => ({ student_id: r.studentId, status: r.status }));
    const merge = (old: DayData["attendance"]) => [...old.filter((a) => !ids.has(a.student_id)), ...rows];
    patchDay((day) => ({ ...day, attendance: merge(day.attendance) }));
    patchToday((day) => ({ ...day, attendance: merge(day.attendance) }));
    qc.setQueryData<{ student_id: string; status: string; notes?: string | null }[]>(
      ["attendance", classId, date],
      (old) => old && [
        ...old.filter((a) => !ids.has(a.student_id)),
        ...rows.map((r) => ({ ...old.find((a) => a.student_id === r.student_id), ...r })),
      ],
    );
  } else if (entry.kind === "ratings") {
    const key = (student: string, slot: string) => `${student}|${slot}`;
    const sent = new Set(entry.payload.rows.map((r) => key(r.studentId, r.slotId)));
    patchDay((day) => ({
      ...day,
      ratings: [
        ...day.ratings.filter((r) => !sent.has(key(r.student_id, r.slot_id))),
        ...entry.payload.rows.map((r) => ({ student_id: r.studentId, slot_id: r.slotId, scores: r.scores })),
      ],
    }));
  } else if (entry.kind === "bonus") {
    const { id, studentId, points, note } = entry.payload;
    patchDay((day) => ({
      ...day, bonuses: [...day.bonuses.filter((b) => b.id !== id), { id, student_id: studentId, points, note }],
    }));
    patchToday((day) => ({
      ...day, bonuses: [...day.bonuses.filter((b) => b.id !== id), { id, student_id: studentId, points }],
    }));
  } else {
    const { id, studentId, kind, note } = entry.payload;
    patchDay((day) => ({
      ...day, events: [...day.events.filter((e) => e.id !== id), { id, student_id: studentId, kind, note }],
    }));
  }
  // הנוכחות והנקודות משותפות למסכי הציונים, הדוחות והתובנות.
  void qc.invalidateQueries({ queryKey: ["score-inputs", classId] });
}

type Ctx = {
  /** פעולות של המשתמש הזה שעוד לא אושרו בשרת. */
  pending: QueueEntry[];
  submit: <K extends QueueKind>(kind: K, payload: QueuePayloads[K]) => Promise<{ queued: boolean }>;
  flush: () => Promise<void>;
  discard: () => void;
};
const OfflineWritesContext = createContext<Ctx | null>(null);

export function OfflineWritesProvider({ userId, children }: { userId: string; children: ReactNode }) {
  const qc = useQueryClient();
  const attendance = useServerFn(saveDayAttendance);
  const ratings = useServerFn(saveDayRatings);
  const bonus = useServerFn(addDayBonus);
  const event = useServerFn(addDayEvent);
  const grade = useServerFn(upsertGrade);

  const options = useMemo(() => {
    const executors: Executors = {
      attendance: (data) => attendance({ data }),
      ratings: (data) => ratings({ data }),
      bonus: (data) => bonus({ data }),
      event: (data) => event({ data }),
      grade: (data) => grade({ data }),
    };
    return { executors, onSent: (entry: QueueEntry) => applySentWrite(qc, entry) };
  }, [attendance, ratings, bonus, event, grade, qc]);

  const all = useSyncExternalStore(subscribeQueue, readQueue, () => NO_ENTRIES);
  const pending = useMemo(() => all.filter((e) => e.userId === userId), [all, userId]);

  const flush = useCallback(async () => {
    if (!readQueue().some((e) => e.userId === userId)) return;
    const { sent } = await flushQueue(userId, options);
    if (sent > 0) toast.success(sent === 1 ? "שינוי שחיכה במכשיר נשלח" : `${sent} שינויים שחיכו במכשיר נשלחו`);
  }, [userId, options]);

  // שליחה בפתיחה, כשהחיבור חוזר וכשחוזרים לאפליקציה. הבדיקה החוזרת מכסה רשת שנתקעה בלי שהדפדפן הודיע.
  useEffect(() => {
    const run = () => { if (document.visibilityState === "visible") void flush(); };
    run();
    window.addEventListener("online", run);
    document.addEventListener("visibilitychange", run);
    const timer = setInterval(run, 60_000);
    return () => {
      window.removeEventListener("online", run);
      document.removeEventListener("visibilitychange", run);
      clearInterval(timer);
    };
  }, [flush]);

  const value = useMemo<Ctx>(() => ({
    pending,
    submit: (kind, payload) => submitWrite(userId, kind, payload, options),
    flush,
    discard: () => discardRejected(userId),
  }), [pending, userId, options, flush]);

  return <OfflineWritesContext.Provider value={value}>{children}</OfflineWritesContext.Provider>;
}

export function useOfflineWrites(): Ctx {
  const ctx = useContext(OfflineWritesContext);
  if (!ctx) throw new Error("useOfflineWrites must be used within OfflineWritesProvider");
  return ctx;
}
