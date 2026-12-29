/**
 * קובץ תלמידים (Excel / CSV): אותן עמודות בייצוא ובייבוא, כך שקובץ שיוצא מהמערכת
 * נקרא בחזרה כמו שהוא — כולל עמודת "כיתה" שמאפשרת להקים כמה כיתות מקובץ אחד.
 */
import { parseRosterDate } from "./roster-import";

export type StudentFileStudent = {
  name: string;
  first_name: string | null;
  middle_name: string | null;
  last_name: string | null;
  national_id: string | null;
  birth_date: string | null;
  start_date: string | null;
  gender: string | null;
  address: string | null;
  father_name: string | null;
  father_id: string | null;
  father_phone: string | null;
  mother_name: string | null;
  mother_id: string | null;
  mother_phone: string | null;
  height: "low" | "mid" | "high" | null;
  row_pref: "front" | "mid" | "back" | "any" | null;
  corner_pref: boolean | null;
  notes: string | null;
};

export type StudentFileGroup = { className: string; students: StudentFileStudent[] };

type Field = keyof StudentFileStudent | "class";

/** כותרת הייצוא לכל שדה, ואחריה כינויים מקובלים שמזוהים בייבוא. */
const COLUMNS: { field: Field; header: string; aliases: string[] }[] = [
  { field: "class", header: "כיתה", aliases: ["שם הכיתה", "שם כיתה", "class", "grade"] },
  { field: "name", header: "שם מלא", aliases: ["שם", "שם התלמיד", "תלמיד", "name", "full name", "student"] },
  { field: "first_name", header: "שם פרטי", aliases: ["first name", "firstname"] },
  { field: "middle_name", header: "שם אמצעי", aliases: ["שם נוסף", "middle name"] },
  { field: "last_name", header: "שם משפחה", aliases: ["משפחה", "last name", "lastname", "surname"] },
  { field: "national_id", header: "תעודת זהות", aliases: ["ת.ז.", "ת.ז", "תז", "מספר זהות", "id", "national id"] },
  { field: "birth_date", header: "תאריך לידה", aliases: ["לידה", "birth date", "birthday", "dob"] },
  { field: "start_date", header: "תאריך תחילת לימוד", aliases: ["תחילת לימוד", "תאריך הצטרפות", "start date"] },
  { field: "gender", header: "מגדר", aliases: ["מין", "gender"] },
  { field: "address", header: "כתובת", aliases: ["address"] },
  { field: "father_name", header: "שם האב", aliases: ["אב", "father", "father name"] },
  { field: "father_id", header: "ת.ז. האב", aliases: ["תז האב", "father id"] },
  { field: "father_phone", header: "טלפון האב", aliases: ["נייד האב", "טלפון אב", "father phone"] },
  { field: "mother_name", header: "שם האם", aliases: ["אם", "mother", "mother name"] },
  { field: "mother_id", header: "ת.ז. האם", aliases: ["תז האם", "mother id"] },
  { field: "mother_phone", header: "טלפון האם", aliases: ["נייד האם", "טלפון אם", "mother phone"] },
  { field: "height", header: "גובה", aliases: ["height"] },
  { field: "row_pref", header: "העדפת שורה", aliases: ["שורה מועדפת", "row"] },
  { field: "corner_pref", header: "פינה", aliases: ["corner"] },
  { field: "notes", header: "הערות", aliases: ["הערה", "notes", "note"] },
];

export const STUDENT_FILE_HEADERS = COLUMNS.map((c) => c.header);

const norm = (s: string) => s.replace(/["״'׳]/g, "").replace(/\s+/g, " ").trim().toLowerCase();

const HEADER_TO_FIELD = new Map<string, Field>();
for (const c of COLUMNS) {
  for (const h of [c.header, ...c.aliases]) if (!HEADER_TO_FIELD.has(norm(h))) HEADER_TO_FIELD.set(norm(h), c.field);
}

const HEIGHT_LABEL = { low: "נמוך", mid: "בינוני", high: "גבוה" } as const;
const ROW_LABEL = { front: "קדמית", mid: "אמצעית", back: "אחורית", any: "לא משנה" } as const;
const HEIGHT_VALUE: Record<string, StudentFileStudent["height"]> = {
  low: "low", mid: "mid", high: "high", "נמוך": "low", "בינוני": "mid", "גבוה": "high",
};
const ROW_VALUE: Record<string, StudentFileStudent["row_pref"]> = {
  front: "front", mid: "mid", back: "back", any: "any",
  "קדמית": "front", "אמצעית": "mid", "אחורית": "back", "לא משנה": "any",
};
const TRUE_VALUES = ["1", "true", "כן", "yes", "v", "✓", "x"];
const FALSE_VALUES = ["0", "false", "לא", "no"];

type ExportStudent = Partial<Record<keyof StudentFileStudent, unknown>> & { name: string };

/** שורות לייצוא — שורה לכל תלמיד, בעמודות קבועות ובעברית. */
export function buildStudentFileRows(className: string, students: ExportStudent[]): Record<string, string>[] {
  return students.map((s) => {
    const row: Record<string, string> = {};
    for (const c of COLUMNS) {
      let value = "";
      if (c.field === "class") value = className;
      else if (c.field === "height") value = HEIGHT_LABEL[s.height as keyof typeof HEIGHT_LABEL] ?? "";
      else if (c.field === "row_pref") value = ROW_LABEL[s.row_pref as keyof typeof ROW_LABEL] ?? "";
      else if (c.field === "corner_pref") value = s.corner_pref ? "כן" : "";
      else value = s[c.field] === null || s[c.field] === undefined ? "" : String(s[c.field]);
      row[c.header] = value;
    }
    return row;
  });
}

function text(value: unknown, max: number): string | null {
  if (value === null || value === undefined) return null;
  const s = String(value).replace(/\s+/g, " ").trim().slice(0, max);
  return s || null;
}

export type StudentFileParse = {
  groups: StudentFileGroup[];
  /** האם יש בקובץ עמודת כיתה עם ערכים. */
  hasClassColumn: boolean;
  skipped: number;
  duplicates: number;
  total: number;
};

/**
 * קורא שורות גולמיות מהגיליון ומקבץ אותן לפי כיתה.
 * שורות בלי שם נדלגות; אותו תלמיד פעמיים באותה כיתה נספר פעם אחת.
 * שורה בלי כיתה משויכת ל-fallbackClassName.
 */
export function parseStudentFile(rows: Record<string, unknown>[], fallbackClassName: string): StudentFileParse {
  const groups = new Map<string, StudentFileGroup>();
  const seen = new Set<string>();
  let skipped = 0;
  let duplicates = 0;
  let hasClassColumn = false;
  const fallback = fallbackClassName.replace(/\s+/g, " ").trim().slice(0, 100);

  for (const raw of rows) {
    const byField = new Map<Field, unknown>();
    for (const [header, value] of Object.entries(raw)) {
      const field = HEADER_TO_FIELD.get(norm(header));
      if (!field || byField.has(field)) continue;
      if (value === null || value === undefined || String(value).trim() === "") continue;
      byField.set(field, value);
    }
    const first = text(byField.get("first_name"), 60);
    const middle = text(byField.get("middle_name"), 60);
    const last = text(byField.get("last_name"), 60);
    const name = text(byField.get("name"), 100) ?? text([first, middle, last].filter(Boolean).join(" "), 100);
    if (!name) { skipped += 1; continue; }

    const fileClass = text(byField.get("class"), 100);
    if (fileClass) hasClassColumn = true;
    const className = fileClass ?? fallback;
    const key = `${className}\u0000${name}`;
    if (seen.has(key)) { duplicates += 1; continue; }
    seen.add(key);

    const corner = text(byField.get("corner_pref"), 10)?.toLowerCase();
    const student: StudentFileStudent = {
      name,
      first_name: first,
      middle_name: middle,
      last_name: last,
      national_id: text(byField.get("national_id"), 20),
      birth_date: parseRosterDate(byField.get("birth_date")),
      start_date: parseRosterDate(byField.get("start_date")),
      gender: text(byField.get("gender"), 20),
      address: text(byField.get("address"), 200),
      father_name: text(byField.get("father_name"), 100),
      father_id: text(byField.get("father_id"), 20),
      father_phone: text(byField.get("father_phone"), 20),
      mother_name: text(byField.get("mother_name"), 100),
      mother_id: text(byField.get("mother_id"), 20),
      mother_phone: text(byField.get("mother_phone"), 20),
      height: HEIGHT_VALUE[(text(byField.get("height"), 20) ?? "").toLowerCase()] ?? null,
      row_pref: ROW_VALUE[(text(byField.get("row_pref"), 20) ?? "").toLowerCase()] ?? null,
      corner_pref: corner ? (TRUE_VALUES.includes(corner) ? true : FALSE_VALUES.includes(corner) ? false : null) : null,
      notes: text(byField.get("notes"), 2000),
    };
    const group = groups.get(className) ?? { className, students: [] };
    group.students.push(student);
    groups.set(className, group);
  }

  const list = Array.from(groups.values());
  return { groups: list, hasClassColumn, skipped, duplicates, total: list.reduce((n, g) => n + g.students.length, 0) };
}

/** שם ברירת מחדל לכיתה חדשה לפי שם הקובץ. */
export function classNameFromFile(fileName: string): string {
  return fileName.replace(/\.[^.]+$/, "").replace(/[_-]+/g, " ").replace(/\s+/g, " ").trim().slice(0, 100);
}
