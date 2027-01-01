import { formatStudentName, splitStudentName, type NameFormat } from "@/lib/student-name";

/** סדר רשימת התלמידים במסכי הנוכחות, בשני הכיוונים. */
export type StudentOrderKey = "manual" | "first" | "family" | "father" | "age";

export const STUDENT_ORDERS: { key: StudentOrderKey; label: string }[] = [
  { key: "manual", label: "הסדר שקבעתי" },
  { key: "first", label: "שם פרטי" },
  { key: "family", label: "שם משפחה" },
  { key: "father", label: "שם האב" },
  { key: "age", label: "גיל (מהמבוגר)" },
];

export type OrderableStudent = {
  id: string;
  name: string;
  first_name?: string | null;
  last_name?: string | null;
  father_name?: string | null;
  birth_date?: string | null;
  sort_order?: number | null;
};

const KEY_OF: Record<StudentOrderKey, (s: OrderableStudent) => string | number | null> = {
  manual: (s) => s.sort_order ?? null,
  first: (s) => splitStudentName(s).first,
  family: (s) => splitStudentName(s).last,
  father: (s) => s.father_name?.trim() ?? "",
  age: (s) => s.birth_date?.slice(0, 10) ?? "",
};
const missing = (k: string | number | null) => k === null || k === "";

/** רק סדרים שיש להם נתונים בפועל. שם פרטי ומשפחה תמיד זמינים. */
export function availableOrders(students: OrderableStudent[]) {
  return STUDENT_ORDERS.filter(
    (o) => o.key === "first" || o.key === "family" || students.some((s) => !missing(KEY_OF[o.key](s))),
  );
}

/** מי שחסר לו הנתון נמצא תמיד בסוף, גם בסדר הפוך. */
export function orderStudents<T extends OrderableStudent>(students: T[], by: StudentOrderKey, desc: boolean): T[] {
  const key = KEY_OF[by];
  const byName = (a: T, b: T) => a.name.localeCompare(b.name, "he");
  const known = students.filter((s) => !missing(key(s))).sort((a, b) => {
    const x = key(a)!;
    const y = key(b)!;
    const diff = typeof x === "number" && typeof y === "number" ? x - y : String(x).localeCompare(String(y), "he");
    return diff || byName(a, b);
  });
  if (desc) known.reverse();
  return [...known, ...students.filter((s) => missing(key(s))).sort(byName)];
}

/** במיון לפי משפחה, המשפחה מופיעה ראשונה כדי שאפשר יהיה לעקוב אחרי הסדר. */
export function orderedLabel(s: OrderableStudent, by: StudentOrderKey, format: NameFormat): string {
  return formatStudentName(s, by === "family" ? "last_first" : format);
}
