/** שיעורי בית: סוגים, התקדמות ונוסח התזכורת. בלי גישה לשרת. */
import { hebrewDateWithWeekday } from "@/lib/hebrew-date";

export const HOMEWORK_TYPES = ["homework", "exam", "project", "quiz"] as const;
export type HomeworkType = (typeof HOMEWORK_TYPES)[number];
export const HOMEWORK_TYPE_LABELS: Record<HomeworkType, string> = {
  homework: "שיעורי בית",
  exam: "מבחן",
  project: "עבודה",
  quiz: "בוחן",
};

export type Homework = {
  id: string;
  title: string;
  subject: string;
  type: HomeworkType;
  due_date: string;
  description: string;
  /** מזהי התלמידים שהגישו. */
  submitted: string[];
};

/** רק תלמידים שנמצאים כרגע בכיתה נספרים. */
export function homeworkProgress(submitted: string[], studentIds: string[]) {
  const set = new Set(submitted);
  const done = studentIds.filter((id) => set.has(id)).length;
  return { done, total: studentIds.length, percent: studentIds.length ? Math.round((done / studentIds.length) * 100) : 0 };
}

export function reminderText(h: Homework, missingNames: string[] = []): string {
  return [
    `תזכורת: ${HOMEWORK_TYPE_LABELS[h.type]}${h.subject ? ` ב${h.subject}` : ""}`,
    h.title,
    `מועד: ${hebrewDateWithWeekday(h.due_date)}`,
    h.description,
    missingNames.length ? `טרם הגישו: ${missingNames.join(", ")}` : "",
  ].filter(Boolean).join("\n");
}
