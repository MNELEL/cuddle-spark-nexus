import { createServerFn } from "@tanstack/react-start";
import type { SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { RESOURCE_MARK, STUDENT_TEXT_FIELDS } from "./class-flow-import";

/** הכתיבה נעשית בהרשאות המשתמש (RLS). כל חלק מדלג על מה שכבר קיים, ולכן אפשר להריץ שוב בבטחה. */
const uuid = z.string().uuid();
const day = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const str = (max: number) => z.string().max(max);

function fail(error: { code?: string; message?: string }): never {
  console.error("[class-flow-import]", error.code, error.message);
  throw new Error("הייבוא נעצר באמצע. אפשר ללחוץ שוב, ומה שכבר נשמר לא יוכפל.");
}

async function readAll(client: SupabaseClient, table: string, columns: string, filter: [string, string]): Promise<Record<string, unknown>[]> {
  const out: Record<string, unknown>[] = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await client.from(table).select(columns).eq(filter[0], filter[1]).order("id").range(from, from + 999);
    if (error) fail(error);
    out.push(...((data ?? []) as unknown as Record<string, unknown>[]));
    if ((data ?? []).length < 1000) return out;
  }
}

/** מוסיף רק שורות שהמפתח שלהן עדיין לא קיים, גם בתוך אותה שליחה. */
function onlyNew<T extends object>(rows: T[], existing: Record<string, unknown>[], keys: string[]): T[] {
  const key = (r: object) => JSON.stringify(keys.map((k) => String((r as Record<string, unknown>)[k] ?? "")));
  const seen = new Set(existing.map(key));
  return rows.filter((r) => { const k = key(r); if (seen.has(k)) return false; seen.add(k); return true; });
}

export const importClassFlowStudents = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({
    classId: uuid,
    rows: z.array(z.object({
      oldId: str(64), targetId: uuid.nullable(), name: z.string().min(1).max(120),
      height: z.enum(["low", "mid", "high"]), row_pref: z.enum(["front", "mid", "back", "any"]),
      fields: z.partialRecord(z.enum(STUDENT_TEXT_FIELDS), str(2000)),
    })).max(200),
  }).parse(d))
  .handler(async ({ data, context }): Promise<{ ids: Record<string, string>; created: number; updated: number }> => {
    const db = context.supabase as unknown as SupabaseClient;
    const current = new Map((await readAll(db, "students", "*", ["class_id", data.classId])).map((s) => [String(s.id), s]));
    const ids: Record<string, string> = {};
    const fresh: Record<string, unknown>[] = [];
    let updated = 0;
    for (const r of data.rows) {
      if (!r.targetId) {
        const id = crypto.randomUUID();
        ids[r.oldId] = id;
        fresh.push({ id, class_id: data.classId, name: r.name, height: r.height, row_pref: r.row_pref, ...r.fields });
        continue;
      }
      const row = current.get(r.targetId);
      if (!row) throw new Error("רשימת התלמידים השתנתה. רענן את הדף ונסה שוב.");
      ids[r.oldId] = r.targetId;
      // ממלאים רק מה שחסר. מידע שכבר נשמר כאן לא נדרס.
      const patch: Record<string, string> = {};
      for (const [k, v] of Object.entries(r.fields)) if (v && !String(row[k] ?? "").trim()) patch[k] = v;
      if (r.height !== "mid" && (row.height ?? "mid") === "mid") patch.height = r.height;
      if (r.row_pref !== "any" && (row.row_pref ?? "any") === "any") patch.row_pref = r.row_pref;
      if (!Object.keys(patch).length) continue;
      const { error } = await db.from("students").update(patch).eq("id", r.targetId).eq("class_id", data.classId);
      if (error) fail(error);
      updated++;
    }
    // שליחה אחת לכל תלמיד חדש: לשורות יש שדות שונים
    for (const row of fresh) {
      const { error } = await db.from("students").insert(row);
      if (error) fail(error);
    }
    return { ids, created: fresh.length, updated };
  });

const student_id = uuid;
const partSchema = z.discriminatedUnion("part", [
  z.object({ part: z.literal("attendance"), rows: z.array(z.object({ student_id, date: day, status: z.enum(["present", "absent", "late", "excused"]), notes: str(500) })).max(500) }),
  z.object({ part: z.literal("grades"), rows: z.array(z.object({ student_id, subject: str(60), value: z.number(), max_value: z.number().positive(), date: day, notes: str(500) })).max(500) }),
  z.object({ part: z.literal("behavior"), rows: z.array(z.object({ student_id, category: z.enum(["participation", "academic", "other"]), points: z.number().int().min(-1).max(1), note: str(600), date: day })).max(500) }),
  z.object({ part: z.literal("contacts"), rows: z.array(z.object({ student_id, date: day, channel: z.enum(["phone", "whatsapp", "meeting", "email", "other"]), subject: str(200), summary: str(4000), follow_up_date: day.nullable() })).max(500) }),
  z.object({ part: z.literal("relations"), rows: z.array(z.object({ student_a: uuid, student_b: uuid, kind: z.enum(["friend", "avoid", "distance"]) })).max(500) }),
  z.object({ part: z.literal("events"), rows: z.array(z.object({ title: str(200), type: z.enum(["exam", "trip", "holiday", "meeting", "other"]), date: day, end_date: day.nullable(), notes: str(3000) })).max(500) }),
  z.object({ part: z.literal("homework"), rows: z.array(z.object({ title: str(200), subject: str(80), type: z.enum(["homework", "exam", "project", "quiz"]), due_date: day, description: str(2000), submitted: z.array(uuid).max(200) })).max(200) }),
]);
export type ImportPart = z.infer<typeof partSchema>;

const TABLES = {
  attendance: ["attendance", ["student_id", "date"]],
  grades: ["grades", ["student_id", "subject", "date", "value", "notes"]],
  behavior: ["behavior_points", ["student_id", "date", "note"]],
  contacts: ["parent_communications", ["student_id", "date", "summary"]],
  relations: ["student_relations", ["student_a", "student_b", "kind"]],
  events: ["class_events", ["title", "date"]],
  homework: ["homework_assignments", ["title", "due_date"]],
} as const;

export const importClassFlowPart = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ classId: uuid, payload: partSchema }).parse(d))
  .handler(async ({ data: { classId, payload }, context }): Promise<{ added: number; missingTable?: boolean }> => {
    const db = context.supabase as unknown as SupabaseClient;
    const [table, keys] = TABLES[payload.part];
    if (payload.part === "homework") {
      const { error } = await db.from(table).select("id").limit(1);
      if (error && (error.code === "PGRST205" || error.code === "42P01")) return { added: 0, missingTable: true };
    }
    const mine = new Set((await readAll(db, "students", "id", ["class_id", classId])).map((s) => String(s.id)));
    const existing = await readAll(db, table, ["id", ...keys].join(","), ["class_id", classId]);

    if (payload.part === "homework") {
      const rows = onlyNew(payload.rows, existing, [...keys]).map((r) => ({ ...r, id: crypto.randomUUID() }));
      if (!rows.length) return { added: 0 };
      const { error } = await db.from(table).insert(rows.map(({ submitted: _s, ...r }) => ({ ...r, class_id: classId })));
      if (error) fail(error);
      const subs = rows.flatMap((r) => r.submitted.filter((s) => mine.has(s)).map((s) => ({ assignment_id: r.id, student_id: s })));
      if (subs.length) {
        const { error: e2 } = await db.from("homework_submissions").upsert(subs, { onConflict: "assignment_id,student_id", ignoreDuplicates: true });
        if (e2) fail(e2);
      }
      return { added: rows.length };
    }

    let rows: object[];
    if (payload.part === "relations") {
      // קשר נשמר פעם אחת, בלי חשיבות לסדר התלמידים
      const both = existing.flatMap((r) => [r, { ...r, student_a: r.student_b, student_b: r.student_a }]);
      rows = onlyNew(payload.rows.filter((r) => mine.has(r.student_a) && mine.has(r.student_b) && r.student_a !== r.student_b), both, [...keys]);
    } else if (payload.part === "events") {
      rows = onlyNew(payload.rows, existing, [...keys]);
    } else {
      rows = onlyNew((payload.rows as { student_id: string }[]).filter((r) => mine.has(r.student_id)), existing, [...keys]);
    }
    if (!rows.length) return { added: 0 };
    const full = rows.map((r) => ({ ...r, class_id: classId, ...(payload.part === "events" ? { created_by: context.userId } : {}) }));
    const { error } = payload.part === "attendance"
      ? await db.from(table).upsert(full, { onConflict: "student_id,date", ignoreDuplicates: true })
      : await db.from(table).insert(full);
    if (error) fail(error);
    return { added: rows.length };
  });

/** ספרייה: בלי אינדוקס AI בזמן הייבוא, כדי לא לצרוך קרדיטים על מאות פריטים. */
export const importClassFlowLibrary = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({
    rows: z.array(z.object({
      title: z.string().min(1).max(200), description: str(2000), subject: str(80),
      resource_type: z.enum(["worksheet", "question_bank", "lesson_plan", "summary", "visual_aid", "other"]),
      tags: z.array(str(40)).max(20), difficulty: z.enum(["easy", "medium", "hard"]), is_favorite: z.boolean(),
      source_prompt: z.string().startsWith(RESOURCE_MARK).max(200),
      content: z.object({ source_kind: z.literal("upload"), body: str(20_000).optional(), original_text: str(200_000).optional() }),
    })).max(50),
  }).parse(d))
  .handler(async ({ data, context }): Promise<{ added: number }> => {
    const db = context.supabase as unknown as SupabaseClient;
    const { data: existing, error: readError } = await db.from("teaching_resources").select("source_prompt")
      .eq("owner_id", context.userId).in("source_prompt", data.rows.map((r) => r.source_prompt));
    if (readError) fail(readError);
    const rows = onlyNew(data.rows, existing ?? [], ["source_prompt"]);
    if (!rows.length) return { added: 0 };
    const { error } = await db.from("teaching_resources").insert(rows.map((r) => ({ ...r, owner_id: context.userId, ai_generated: false })));
    if (error) fail(error);
    return { added: rows.length };
  });
