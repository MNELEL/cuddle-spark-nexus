/** לוגיקה טהורה של מסך "היום": החלפת סטטוס, הפעילות הבאה וכותרת היום. */
import { HDate, HebrewCalendar, flags } from "@hebcal/core";
import { hebrewDayInfo } from "@/lib/hebrew-calendar";
import type { AttendanceStatus } from "@/lib/offline-queue";

export const PLUS_REASONS = ["השתתפות מצוינת", "עבודה טובה", "עזרה לחבר", "שיפור ניכר", "עמידה במשימה",
  "הקשבה וריכוז", "שאלה מצוינת", "מאמץ יפה", "התמדה"];

const CYCLE: AttendanceStatus[] = ["present", "absent", "late"];

/** הסטטוס הבא בהקשה. מי שעוד לא סומן, או שחיסורו אושר, עובר ל"נוכח". */
export function nextStatus(current: AttendanceStatus | undefined): AttendanceStatus {
  return CYCLE[(CYCLE.indexOf(current as AttendanceStatus) + 1) % CYCLE.length]!;
}

export function countStatuses(ids: string[], statusOf: (id: string) => AttendanceStatus | undefined) {
  const counts = { present: 0, absent: 0, late: 0, excused: 0, unmarked: 0 };
  for (const id of ids) counts[statusOf(id) ?? "unmarked"] += 1;
  return counts;
}

export type AgendaItem = { label: string; time: string };

const toMinutes = (time: string) => {
  const m = /^(\d{1,2}):(\d{2})/.exec(time);
  return m ? Number(m[1]) * 60 + Number(m[2]) : null;
};

/** מה עכשיו ומה הבא, מתוך צלצולים או שיעורים של היום. */
export function agendaStatus(items: AgendaItem[], now: Date) {
  const minutesNow = now.getHours() * 60 + now.getMinutes();
  const today = items
    .flatMap((i) => { const minutes = toMinutes(i.time); return minutes === null ? [] : [{ ...i, minutes }]; })
    .sort((a, b) => a.minutes - b.minutes);
  const last = today.filter((i) => i.minutes <= minutesNow).pop() ?? null;
  const next = today.find((i) => i.minutes > minutesNow) ?? null;
  return { last, next, minutesToNext: next ? next.minutes - minutesNow : null };
}

/** שיעורי היום מתוך עמודות הדשבורד; לכל מקצוע יכולות להיות כמה שעות ("08:30, 10:15"). */
export function lessonAgenda(slots: { label: string; times?: string }[]): AgendaItem[] {
  return slots.flatMap((s) => (s.times ?? "").split(",").map((t) => t.trim()).filter(Boolean)
    .map((time) => ({ label: s.label, time })));
}

/** הצלצולים שהוגדרו במכשיר הזה במסך "לוח צלצולים" (ריק אם לא הוגדרו). */
export function savedBells(): AgendaItem[] {
  try {
    const rows = JSON.parse(localStorage.getItem("ca_bell_schedule_v1") ?? "[]") as
      { label: string; time: string; enabled: boolean }[];
    return rows.filter((r) => r.enabled).map(({ label, time }) => ({ label, time }));
  } catch {
    return [];
  }
}

export function formatMinutes(total: number): string {
  if (total === 1) return "דקה";
  if (total < 60) return `${total} דק׳`;
  const h = Math.floor(total / 60);
  const m = total % 60;
  const hours = h === 1 ? "שעה" : h === 2 ? "שעתיים" : `${h} שעות`;
  return m ? `${hours} ו־${m} דק׳` : hours;
}

const plain = (s: string) => s.replace(/[\u0591-\u05BD\u05BF-\u05C7]/g, "");

export function dayHeading(now: Date) {
  const info = hebrewDayInfo(now);
  const holidays = (HebrewCalendar.getHolidaysOnDate(new HDate(now), true) ?? [])
    .filter((e) => !(e.getFlags() & flags.MODERN_HOLIDAY))
    .map((e) => plain(e.render("he")));
  return {
    weekday: info.weekday,
    hebrewDate: plain(info.full),
    parasha: plain(info.parasha),
    holidays: [...new Set(holidays)],
  };
}
