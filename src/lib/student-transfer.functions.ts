import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import {
  buildMatchIndex, mergePatch, normalizeName, rememberMatch, resolveMatch, studentFieldsFromRow,
} from "./roster-merge";

const uuid = z.string().uuid();
const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable().optional();
const optText = (max: number) => z.string().max(max).nullable().optional();

const EXPORT_COLUMNS =
  "id,class_id,name,first_name,middle_name,last_name,national_id,birth_date,start_date,gender,address," +
  "father_name,father_id,father_phone,mother_name,mother_id,mother_phone,height,row_pref,corner_pref,notes";

/** כל פרטי התלמידים לייצוא — לכיתה אחת או לכל הכיתות של המשתמש. */
export const exportStudentFiles = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ classId: uuid.optional() }).parse(d))
  .handler(async ({ data, context }) => {
    let q = context.supabase.from("classes").select("id, name")
      .eq("owner_id", context.userId).order("name");
    if (data.classId) q = q.eq("id", data.classId);
    const { data: classes, error } = await q;
    if (error) { console.error("[DB Error]", error); throw new Error("הייצוא נכשל. נסה שוב."); }

    const out: { class_id: string; class_name: string; students: Record<string, string | number | boolean | null>[] }[] = [];
    for (const c of classes ?? []) {
      const students: Record<string, string | number | boolean | null>[] = [];
      for (let from = 0; ; from += 1000) {
        const { data: rows, error: se } = await context.supabase
          .from("students").select(EXPORT_COLUMNS)
          .eq("class_id", c.id).order("name").order("id").range(from, from + 999);
        if (se) { console.error("[DB Error]", se); throw new Error("הייצוא נכשל. נסה שוב."); }
        students.push(...((rows ?? []) as unknown as Record<string, string | number | boolean | null>[]));
        if (!rows || rows.length < 1000) break;
      }
      out.push({ class_id: c.id, class_name: c.name, students });
    }
    return out;
  });

const studentSchema = z.object({
  name: z.string().min(1).max(100),
  first_name: optText(60), middle_name: optText(60), last_name: optText(60),
  national_id: optText(20), birth_date: isoDate, start_date: isoDate,
  gender: optText(20), address: optText(200),
  father_name: optText(100), father_id: optText(20), father_phone: optText(20),
  mother_name: optText(100), mother_id: optText(20), mother_phone: optText(20),
  height: z.enum(["low", "mid", "high"]).nullable().optional(),
  row_pref: z.enum(["front", "mid", "back", "any"]).nullable().optional(),
  corner_pref: z.boolean().nullable().optional(),
  notes: optText(2000),
});

/**
 * ייבוא קובץ תלמידים: לכל קבוצה — כיתה קיימת (לפי מזהה או לפי שם) או כיתה חדשה שמוקמת.
 * תלמיד שכבר קיים בכיתה (לפי ת.ז. או שם) מתעדכן ולא נוסף שוב, ולכן ייבוא חוזר של אותו קובץ לא יוצר כפילויות.
 */
export const importStudentFiles = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({
    groups: z.array(z.object({
      class_id: uuid.nullable().optional(),
      class_name: z.string().trim().min(1).max(100),
      students: z.array(studentSchema).min(1).max(500),
    })).min(1).max(40),
  }).parse(d))
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const total = data.groups.reduce((n, g) => n + g.students.length, 0);
    if (total > 3000) throw new Error("אפשר לייבא עד 3,000 תלמידים בקובץ אחד");

    const { data: owned, error: ce } = await supabase
      .from("classes").select("id, name, status").eq("owner_id", userId);
    if (ce) { console.error("[DB Error]", ce); throw new Error("הייבוא נכשל. נסה שוב."); }
    const active = (owned ?? []).filter((c) => c.status !== "archived");
    const byId = new Map(active.map((c) => [c.id, c]));
    const byName = new Map<string, string>();
    for (const c of active) if (!byName.has(normalizeName(c.name))) byName.set(normalizeName(c.name), c.id);

    const results: { class_id: string; class_name: string; created: boolean; inserted: number; updated: number }[] = [];
    for (const g of data.groups) {
      let classId: string | undefined;
      let created = false;
      if (g.class_id) {
        if (!byId.has(g.class_id)) throw new Error("הכיתה לא נמצאה או שהיא בארכיון");
        classId = g.class_id;
      } else {
        classId = byName.get(normalizeName(g.class_name));
      }
      if (!classId) {
        const { createOwnedClass } = await import("./class-create.server");
        classId = (await createOwnedClass(supabase, userId, g.class_name)).id;
        byName.set(normalizeName(g.class_name), classId);
        created = true;
      }

      const { data: existing, error: ee } = await supabase
        .from("students").select("id, name, national_id").eq("class_id", classId);
      if (ee) { console.error("[DB Error]", ee); throw new Error("הייבוא נכשל. נסה שוב."); }
      const index = buildMatchIndex(existing);

      let updated = 0;
      const inserts: Record<string, unknown>[] = [];
      const pending = new Set<string>();
      for (const s of g.students) {
        const extras: Record<string, unknown> = {};
        if (s.start_date) extras["start_date"] = s.start_date;
        if (s.gender) extras["gender"] = s.gender;
        if (s.height) extras["height"] = s.height;
        if (s.row_pref) extras["row_pref"] = s.row_pref;
        if (typeof s.corner_pref === "boolean") extras["corner_pref"] = s.corner_pref;
        if (s.notes) extras["notes"] = s.notes;
        const fields = studentFieldsFromRow(s);
        const matchId = resolveMatch(index, s);
        if (matchId) {
          const patch = { ...mergePatch(fields), ...extras };
          const { error: ue } = await supabase.from("students").update(patch as never).eq("id", matchId);
          if (ue) { console.error("[DB Error]", ue); throw new Error("הייבוא נכשל. נסה שוב."); }
          updated += 1;
        } else {
          const key = normalizeName(s.name);
          if (pending.has(key)) continue;
          pending.add(key);
          inserts.push({ class_id: classId, ...fields, ...extras });
        }
      }
      if (inserts.length > 0) {
        const { data: ins, error: ie } = await supabase
          // defaultToNull: false — שורה בלי גובה/שורה/פינה מקבלת את ברירת המחדל ולא NULL
          .from("students").insert(inserts as never, { defaultToNull: false }).select("id, name, national_id");
        if (ie) { console.error("[DB Error]", ie); throw new Error("הייבוא נכשל. נסה שוב."); }
        for (const r of ins ?? []) rememberMatch(index, { name: r.name, national_id: r.national_id }, r.id);
      }
      results.push({ class_id: classId, class_name: g.class_name, created, inserted: inserts.length, updated });
    }
    return {
      ok: true,
      classes: results,
      createdClasses: results.filter((r) => r.created).length,
      inserted: results.reduce((n, r) => n + r.inserted, 0),
      updated: results.reduce((n, r) => n + r.updated, 0),
    };
  });
