import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

const statusEnum = z.enum(["present", "absent", "late", "excused"]);

/* -------- attendance -------- */

export const listAttendanceByDate = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({
    class_id: z.string().uuid(),
    date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  }).parse(d))
  .handler(async ({ data, context }) => {
    const { data: rows, error } = await context.supabase
      .from("attendance").select("*")
      .eq("class_id", data.class_id).eq("date", data.date);
    if (error) { console.error("[DB Error]", error); throw new Error("הפעולה נכשלה. נסה שוב."); }
    return rows ?? [];
  });

export const listAttendanceByStudent = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ student_id: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    const { data: rows, error } = await context.supabase
      .from("attendance").select("*")
      .eq("student_id", data.student_id).order("date", { ascending: false });
    if (error) { console.error("[DB Error]", error); throw new Error("הפעולה נכשלה. נסה שוב."); }
    return rows ?? [];
  });

/** כל סימוני הנוכחות בטווח. נקרא בדפים, כי השרת מחזיר עד 1,000 שורות בכל פעם. */
export const listAttendanceRange = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({
    classId: z.string().uuid(),
    from: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    to: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  }).parse(d))
  .handler(async ({ data, context }) => {
    const PAGE = 1000;
    const all: { student_id: string; date: string; status: string }[] = [];
    for (;;) {
      const { data: rows, error } = await context.supabase
        .from("attendance").select("student_id,date,status")
        .eq("class_id", data.classId).gte("date", data.from).lte("date", data.to)
        .order("date").order("id").range(all.length, all.length + PAGE - 1);
      if (error) { console.error("[DB Error]", error); throw new Error("הפעולה נכשלה. נסה שוב."); }
      all.push(...(rows ?? []));
      if ((rows?.length ?? 0) < PAGE) return all;
    }
  });

export const upsertAttendance = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({
    class_id: z.string().uuid(),
    student_id: z.string().uuid(),
    date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    status: statusEnum,
    notes: z.string().max(500).optional().default(""),
  }).parse(d))
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase
      .from("attendance")
      .upsert(data, { onConflict: "student_id,date" });
    if (error) { console.error("[DB Error]", error); throw new Error("הפעולה נכשלה. נסה שוב."); }
    return { ok: true };
  });

export const bulkMarkAttendance = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({
    class_id: z.string().uuid(),
    date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    status: statusEnum,
  }).parse(d))
  .handler(async ({ data, context }) => {
    const { data: students, error: e1 } = await context.supabase
      .from("students").select("id").eq("class_id", data.class_id);
    if (e1) throw new Error(e1.message);
    const rows = (students ?? []).map((s) => ({
      class_id: data.class_id, student_id: s.id, date: data.date, status: data.status,
    }));
    if (!rows.length) return { ok: true };
    const { error } = await context.supabase.from("attendance")
      .upsert(rows, { onConflict: "student_id,date" });
    if (error) { console.error("[DB Error]", error); throw new Error("הפעולה נכשלה. נסה שוב."); }
    return { ok: true };
  });

/* -------- grades -------- */

export const listGrades = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ classId: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    const { data: rows, error } = await context.supabase
      .from("grades").select("*")
      .eq("class_id", data.classId).order("date", { ascending: false });
    if (error) { console.error("[DB Error]", error); throw new Error("הפעולה נכשלה. נסה שוב."); }
    return rows ?? [];
  });

export const upsertGrade = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({
    id: z.string().uuid().optional(),
    /** מזהה לציון חדש שנוצר במכשיר, כדי ששליחה חוזרת לא תיצור ציון כפול. */
    client_id: z.string().uuid().optional(),
    class_id: z.string().uuid(),
    student_id: z.string().uuid(),
    subject: z.string().max(60).default(""),
    value: z.number(),
    max_value: z.number().positive().default(100),
    date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    notes: z.string().max(500).optional().default(""),
  }).parse(d))
  .handler(async ({ data: { id, client_id, ...row }, context }) => {
    if (id) {
      const { error } = await context.supabase.from("grades").update(row).eq("id", id);
      if (error) { console.error("[DB Error]", error); throw new Error("הפעולה נכשלה. נסה שוב."); }
    } else {
      const { error } = await context.supabase.from("grades").insert({ ...row, ...(client_id ? { id: client_id } : {}) });
      if (error && !(client_id && error.code === "23505")) { console.error("[DB Error]", error); throw new Error("הפעולה נכשלה. נסה שוב."); }
    }
    return { ok: true };
  });

export const deleteGrade = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ id: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase.from("grades").delete().eq("id", data.id);
    if (error) { console.error("[DB Error]", error); throw new Error("הפעולה נכשלה. נסה שוב."); }
    return { ok: true };
  });

/* -------- grade weights -------- */

export const listGradeWeights = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ classId: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    const { data: rows, error } = await context.supabase
      .from("grade_weights").select("id,class_id,subject,weight")
      .eq("class_id", data.classId).order("subject", { ascending: true });
    if (error) { console.error("[DB Error]", error); throw new Error("הפעולה נכשלה. נסה שוב."); }
    return rows ?? [];
  });

export const upsertGradeWeight = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({
    classId: z.string().uuid(),
    subject: z.string().min(1).max(60),
    weight: z.number().min(0.1).max(10),
  }).parse(d))
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase
      .from("grade_weights")
      .upsert(
        { class_id: data.classId, subject: data.subject.trim(), weight: data.weight },
        { onConflict: "class_id,subject" },
      );
    if (error) { console.error("[DB Error]", error); throw new Error("הפעולה נכשלה. נסה שוב."); }
    return { ok: true };
  });

export const deleteGradeWeight = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ id: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase.from("grade_weights").delete().eq("id", data.id);
    if (error) { console.error("[DB Error]", error); throw new Error("הפעולה נכשלה. נסה שוב."); }
    return { ok: true };
  });