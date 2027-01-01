/** קריאת קובץ הגיבוי של Class-Flow ("ייצוא כל הנתונים שלי") והמרתו למבנה של האפליקציה. ללא גישה לרשת. */
import { matchStudentByName } from "./exam-stats";
import { digitsOnly } from "./roster-merge";

type Raw = Record<string, unknown>;

export type ImportStudent = {
  oldId: string;
  name: string;
  height: "low" | "mid" | "high";
  row_pref: "front" | "mid" | "back" | "any";
  /** רק שדות שיש בהם ערך */
  fields: Partial<Record<(typeof STUDENT_TEXT_FIELDS)[number], string>>;
};
export const STUDENT_TEXT_FIELDS = [
  "national_id", "birth_date", "address", "father_name", "father_id", "father_phone",
  "mother_name", "mother_id", "mother_phone", "notes",
] as const;

export type ImportAttendance = { oldStudent: string; date: string; status: "present" | "absent" | "late" | "excused"; notes: string };
export type ImportGrade = { oldStudent: string; subject: string; value: number; max_value: number; date: string; notes: string };
export type ImportBehavior = { oldStudent: string; category: "participation" | "academic" | "other"; points: number; note: string; date: string };
export type ImportContact = { oldStudent: string; date: string; channel: "phone" | "meeting" | "whatsapp" | "email" | "other"; subject: string; summary: string; follow_up_date: string | null };
export type ImportRelation = { oldA: string; oldB: string; kind: "friend" | "avoid" | "distance" };
export type ImportHomework = { title: string; subject: string; type: "homework" | "exam" | "project" | "quiz"; due_date: string; description: string; submittedOld: string[] };
export type ImportEvent = { title: string; type: "exam" | "trip" | "holiday" | "meeting" | "other"; date: string; end_date: string | null; notes: string };
export type ImportResource = {
  title: string; description: string; subject: string; resource_type: "worksheet" | "question_bank" | "lesson_plan" | "summary" | "visual_aid" | "other";
  tags: string[]; difficulty: "easy" | "medium" | "hard"; is_favorite: boolean;
  /** מזהה קבוע של הפריט המקורי, כדי שייבוא חוזר לא ייצור כפילות */
  source_prompt: string;
  content: { body?: string; original_text?: string; source_kind: "upload" };
};

export type ClassFlowData = {
  exportedAt: string;
  students: ImportStudent[];
  attendance: ImportAttendance[];
  grades: ImportGrade[];
  behavior: ImportBehavior[];
  contacts: ImportContact[];
  relations: ImportRelation[];
  homework: ImportHomework[];
  events: ImportEvent[];
  library: ImportResource[];
  /** רשומות שיש בהן חוסר ולכן לא ייובאו */
  skipped: number;
  /** סוגי מידע שנמצאים בקובץ ואין להם ייבוא */
  notImported: string[];
  /** ישויות שהייצוא עצמו נכשל בהן, כך שהקובץ חלקי */
  failed: number;
};

export const RESOURCE_MARK = "מקור: Class-Flow ";
const MAX_TEXT = 200_000;

const text = (v: unknown, max = 2000) => (typeof v === "string" || typeof v === "number" ? String(v).trim() : "").slice(0, max);
const clean = (v: unknown, max?: number) => { const t = text(v, max); return /^[-–—\s]*$/.test(t) ? "" : t; };
const pick = <T extends string>(v: unknown, map: Record<string, T>, fallback: T): T => map[String(v)] ?? fallback;
const israelDay = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jerusalem" });

/** תאריך בלבד. שעה עם Z מומרת לשעון ישראל, כדי שאירוע של ערב לא יזוז ביום. */
export function dayOf(v: unknown): string | null {
  const s = text(v);
  if (!/^\d{4}-\d{2}-\d{2}/.test(s)) return null;
  const d = new Date(/(Z|[+-]\d{2}:?\d{2})$/.test(s.slice(10)) ? s : `${s.slice(0, 10)}T12:00:00Z`);
  return Number.isNaN(d.getTime()) ? null : israelDay.format(d);
}

/** "1.2.16" או "01/02/2016" (יום, חודש, שנה) או תאריך ISO. */
export function birthDateOf(v: unknown): string | null {
  const s = clean(v);
  const m = s.match(/^(\d{1,2})[./-](\d{1,2})[./-](\d{2}|\d{4})$/);
  const iso = m ? `${m[3]!.length === 2 ? `20${m[3]}` : m[3]}-${m[2]!.padStart(2, "0")}-${m[1]!.padStart(2, "0")}` : s;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) return null;
  const d = new Date(`${iso}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === iso ? iso : null;
}

function toStudent(r: Raw): ImportStudent | null {
  const name = text(r.name, 120).replace(/\s+/g, " ");
  if (!r.id || !name) return null;
  const c = (r.custom_fields ?? {}) as Raw;
  const notes = clean(r.notes, 1500);
  const all: Record<(typeof STUDENT_TEXT_FIELDS)[number], string> = {
    national_id: digitsOnly(text(c.id_number)),
    birth_date: birthDateOf(c.birth_date) ?? "",
    address: clean(c.address, 200),
    father_name: clean(c["שם האב"], 80),
    father_id: digitsOnly(text(c["מס' ת.ז. אב"])),
    father_phone: clean(c.parent_phone, 30),
    mother_name: clean(c["שם האם"], 80),
    mother_id: digitsOnly(text(c["מס' ת.ז. אם"])),
    mother_phone: clean(c["נייד אם"], 30),
    // הערות אוטומטיות של הייבוא הישן אינן מידע
    notes: [/^(פרטי רישום התלמיד עודכנו|תלמיד רשום ללא פרטים)/.test(notes) ? "" : notes, clean(r.custom_conditions, 400)].filter(Boolean).join("\n"),
  };
  return {
    oldId: String(r.id),
    name,
    height: pick(r.height, { short: "low", tall: "high" }, "mid"),
    row_pref: pick(r.row_preference, { front: "front", middle: "mid", back: "back" }, "any"),
    fields: Object.fromEntries(Object.entries(all).filter(([, v]) => v)),
  };
}

function toResource(r: Raw): ImportResource | null {
  const title = text(r.title, 200) || text(r.file_name, 200);
  if (!r.id || !title) return null;
  const full = clean(r.transcript, MAX_TEXT) || clean(r.original_text, MAX_TEXT);
  const links = [["קישור למקור", r.external_url], ["סרטון", r.youtube_url], ["קובץ", r.file_url]]
    .filter(([, u]) => /^https?:\/\//.test(text(u))).map(([label, u]) => `${label}: ${text(u)}`);
  const sections = Array.isArray(r.ai_summary_sections)
    ? (r.ai_summary_sections as Raw[]).map((s) => `${text(s?.heading)}\n${text(s?.content, 4000)}`.trim()).filter(Boolean) : [];
  const body = [clean(r.ai_summary, 6000), ...sections, links.join("\n")].filter(Boolean).join("\n\n").slice(0, 20_000);
  const tags = [r.category, ...(Array.isArray(r.tags) ? r.tags : [])].map((t) => text(t, 40)).filter(Boolean);
  return {
    title,
    description: clean(r.description, 2000),
    subject: text(r.subject, 80),
    resource_type: r.material_type === "exam" ? "question_bank" : r.material_type === "prep" ? "lesson_plan"
      : pick(r.source_type, { pdf: "worksheet", word_doc: "worksheet", image: "visual_aid", presentation: "visual_aid", audio_file: "summary", audio_recording: "summary" } as const, "other"),
    tags: [...new Set(tags)].slice(0, 20),
    difficulty: pick(r.difficulty, { "קל": "easy", "קשה": "hard" }, "medium"),
    is_favorite: r.is_favorite === true,
    source_prompt: `${RESOURCE_MARK}${String(r.id)}`,
    content: { source_kind: "upload", ...(body ? { body } : {}), ...(full ? { original_text: full } : {}) },
  };
}

const EXTRA: Record<string, string> = {
  SeatingArrangement: "סידורי ישיבה שמורים", LessonPlan: "מערכי שיעור", WeeklyPlan: "תכניות שבועיות",
  StudyPlan: "תכניות לימוד", Exam: "מבחנים שנבנו", Worksheet: "דפי עבודה", Task: "משימות",
  WeeklyBulletin: "עלונים שבועיים", FastFeedback: "משובים מהירים", StudentPortfolioItem: "תיקי עבודות",
  BellSchedule: "לוח צלצולים", CurriculumWeek: "תכנון שנתי", Campaign: "מבצעים", Reward: "פרסים",
};

export function parseClassFlow(json: unknown): ClassFlowData {
  const data = (json as { data?: Record<string, unknown> } | null)?.data;
  if (!data || typeof data !== "object" || !Array.isArray(data.Student)) {
    throw new Error('זה לא קובץ גיבוי של Class-Flow. יש להוריד אותו שם דרך הגדרות, "ייצוא כל הנתונים שלי".');
  }
  let skipped = 0;
  const rows = <T>(entity: string, map: (r: Raw) => T | null): T[] => {
    const src = Array.isArray(data[entity]) ? (data[entity] as Raw[]).filter((r) => r && r.is_sample !== true) : [];
    const out = src.map(map).filter((x): x is NonNullable<typeof x> => x !== null) as T[];
    skipped += src.length - out.length;
    return out;
  };

  const students = rows("Student", toStudent);
  const known = new Set(students.map((s) => s.oldId));
  const studentOf = (r: Raw) => (known.has(String(r.student_id)) ? String(r.student_id) : null);

  const attendance = rows("Attendance", (r) => {
    const oldStudent = studentOf(r), date = dayOf(r.date);
    if (!oldStudent || !date || !["present", "absent", "late"].includes(String(r.status))) return null;
    const justified = r.justified === true;
    const notes = [clean(r.justification_reason), clean(r.note), clean(r.description)];
    if (justified && r.status === "late") notes.unshift("מוצדק");
    return {
      oldStudent, date, notes: [...new Set(notes.filter(Boolean))].join(" · ").slice(0, 500),
      status: (justified && r.status === "absent" ? "excused" : r.status) as ImportAttendance["status"],
      at: text(r.updated_date),
    };
  });
  // ב-Class-Flow ייתכנו שתי רשומות לאותו תלמיד ויום: האחרונה שעודכנה קובעת
  const byDay = new Map<string, (typeof attendance)[number]>();
  for (const a of [...attendance].sort((x, y) => x.at.localeCompare(y.at))) byDay.set(`${a.oldStudent}|${a.date}`, a);

  const relations = new Map<string, ImportRelation>();
  for (const s of (data.Student as Raw[])) {
    for (const [field, kind] of [["friends", "friend"], ["avoid", "avoid"], ["separate", "distance"]] as const) {
      for (const other of Array.isArray(s?.[field]) ? (s[field] as unknown[]) : []) {
        const oldA = String(s.id), oldB = String(other);
        if (oldA !== oldB && known.has(oldA) && known.has(oldB)) relations.set(`${kind}|${[oldA, oldB].sort().join("|")}`, { oldA, oldB, kind });
      }
    }
  }

  const unique = <T>(list: T[], key: (x: T) => string) => [...new Map(list.map((x) => [key(x), x])).values()];
  return {
    exportedAt: text((json as { exported_at?: unknown }).exported_at),
    students,
    attendance: [...byDay.values()].map(({ at: _at, ...a }) => a),
    grades: rows("Grade", (r) => {
      const oldStudent = studentOf(r), value = Number(r.score), max = Number(r.max_score ?? 100);
      const date = dayOf(r.date) ?? dayOf(r.created_date);
      if (!oldStudent || !date || r.score == null || !Number.isFinite(value) || !(max > 0)) return null;
      return { oldStudent, subject: text(r.subject, 60), value, max_value: max, date, notes: [clean(r.test_name), clean(r.notes)].filter(Boolean).join(" · ").slice(0, 500) };
    }),
    behavior: rows("BehaviorEvent", (r) => {
      const oldStudent = studentOf(r), date = dayOf(r.date), note = clean(r.description, 400);
      if (!oldStudent || !date || !note) return null;
      const action = clean(r.action_taken, 90);
      return {
        oldStudent, date, note: action ? `${note} · טיפול: ${action}` : note,
        points: r.type === "negative" ? -1 : r.type === "positive" || r.type === "improvement" ? 1 : 0,
        category: pick(r.category, { participation: "participation", academic: "academic", homework: "academic" }, "other"),
      };
    }),
    contacts: rows("ParentContact", (r) => {
      const oldStudent = studentOf(r), date = dayOf(r.date), summary = clean(r.summary, 4000);
      if (!oldStudent || !date || !summary) return null;
      return {
        oldStudent, date, summary, follow_up_date: dayOf(r.follow_up_date),
        subject: clean(r.parent_name) ? `שיחה עם ${clean(r.parent_name, 60)}` : "",
        channel: pick(r.type, { call: "phone", meeting: "meeting", message: "whatsapp", email: "email" }, "other"),
      };
    }),
    relations: [...relations.values()],
    homework: unique(rows("HomeworkAssignment", (r) => {
      const title = text(r.title, 200), due_date = dayOf(r.due_date);
      if (!title || !due_date) return null;
      const subs = Array.isArray(r.submissions) ? (r.submissions as Raw[]) : [];
      return {
        title, due_date, subject: text(r.subject, 80), description: clean(r.description, 2000),
        type: pick(r.type, { exam: "exam", project: "project", quiz: "quiz" }, "homework"),
        submittedOld: [...new Set(subs.filter((s) => s?.submitted === true && known.has(String(s.student_id))).map((s) => String(s.student_id)))],
      };
    }), (h) => `${h.title}|${h.due_date}`),
    events: unique(rows("SchoolEvent", (r) => {
      const title = text(r.title, 200), date = dayOf(r.start_date), end = dayOf(r.end_date);
      if (!title || !date) return null;
      const about = clean(r.description), place = clean(r.location, 200);
      return {
        title, date, end_date: end && end > date ? end : null,
        notes: [about === title ? "" : about, place ? `מקום: ${place}` : ""].filter(Boolean).join("\n"),
        type: pick(r.type, { exam: "exam", trip: "trip", holiday: "holiday", meeting: "meeting" }, "other"),
      };
    }), (e) => `${e.title}|${e.date}`),
    library: rows("LibraryItem", (r) => (r.is_archived === true ? null : toResource(r))),
    skipped,
    failed: Object.keys((json as { errors?: object }).errors ?? {}).length,
    notImported: Object.entries(EXTRA).flatMap(([k, label]) => {
      const n = Array.isArray(data[k]) ? (data[k] as unknown[]).length : 0;
      return n ? [`${label} (${n})`] : [];
    }),
  };
}

/** תלמיד קיים לכל תלמיד בקובץ: קודם לפי תעודת זהות, אחר כך לפי שם בכל סדר מילים. ספק = null. */
export function matchStudents(
  incoming: ImportStudent[], existing: { id: string; name: string; national_id?: string | null }[],
): Record<string, string | null> {
  const out: Record<string, string | null> = {};
  for (const s of incoming) {
    const nid = s.fields.national_id ?? "";
    const byId = nid.length >= 5 ? existing.filter((e) => digitsOnly(e.national_id) === nid) : [];
    out[s.oldId] = byId.length === 1 ? byId[0]!.id : matchStudentByName(s.name, existing);
  }
  // שני תלמידים מהקובץ לא יכולים להיות אותו תלמיד כאן
  const uses = new Map<string, number>();
  for (const id of Object.values(out)) if (id) uses.set(id, (uses.get(id) ?? 0) + 1);
  for (const k of Object.keys(out)) if (out[k] && uses.get(out[k]!)! > 1) out[k] = null;
  return out;
}

/** מחלק לשליחות לפי מספר שורות וגודל, כי תמלולים ארוכים. */
export function chunk<T>(rows: T[], maxRows: number, maxChars = 400_000): T[][] {
  const out: T[][] = [];
  let cur: T[] = [], size = 0;
  for (const r of rows) {
    const n = JSON.stringify(r).length;
    if (cur.length && (cur.length >= maxRows || size + n > maxChars)) { out.push(cur); cur = []; size = 0; }
    cur.push(r); size += n;
  }
  if (cur.length) out.push(cur);
  return out;
}
