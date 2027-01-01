import { createServerFn } from "@tanstack/react-start";
import type { SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { HOMEWORK_TYPES, type Homework } from "./homework";

const uuid = z.string().uuid();

/** הטבלאות נוצרות בהרצה ידנית של docs/sql/2027-01-01-homework.sql, ולכן אינן בטיפוסים שנוצרו אוטומטית. */
const untyped = (client: unknown) => client as SupabaseClient;
const tableMissing = (code: string | undefined) => code === "PGRST205" || code === "42P01";

function fail(error: { code?: string }): never {
  console.error("[homework]", error);
  throw new Error("הפעולה נכשלה. נסה שוב.");
}

export const listHomework = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ classId: uuid }).parse(d))
  .handler(async ({ data, context }): Promise<{ ready: boolean; items: Homework[] }> => {
    const { data: rows, error } = await untyped(context.supabase)
      .from("homework_assignments")
      .select("id,title,subject,type,due_date,description,homework_submissions(student_id)")
      .eq("class_id", data.classId)
      .order("due_date", { ascending: false })
      .limit(200);
    if (error) {
      if (tableMissing(error.code)) return { ready: false, items: [] };
      fail(error);
    }
    return {
      ready: true,
      items: ((rows ?? []) as unknown as (Omit<Homework, "submitted"> & { homework_submissions?: { student_id: string }[] })[])
        .map(({ homework_submissions, ...h }) => ({ ...h, submitted: (homework_submissions ?? []).map((s) => s.student_id) })),
    };
  });

export const saveHomework = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({
    id: uuid.optional(),
    classId: uuid,
    title: z.string().trim().min(1).max(200),
    subject: z.string().trim().max(80),
    type: z.enum(HOMEWORK_TYPES),
    dueDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    description: z.string().trim().max(2000),
  }).parse(d))
  .handler(async ({ data, context }) => {
    const row = {
      class_id: data.classId, title: data.title, subject: data.subject,
      type: data.type, due_date: data.dueDate, description: data.description,
    };
    const table = untyped(context.supabase).from("homework_assignments");
    const { error } = data.id
      ? await table.update(row).eq("id", data.id).eq("class_id", data.classId)
      : await table.insert(row);
    if (error) fail(error);
    return { ok: true };
  });

export const deleteHomework = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ id: uuid }).parse(d))
  .handler(async ({ data, context }) => {
    const { error } = await untyped(context.supabase).from("homework_assignments").delete().eq("id", data.id);
    if (error) fail(error);
    return { ok: true };
  });

export const setHomeworkSubmitted = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({
    assignmentId: uuid, studentIds: z.array(uuid).min(1).max(200), submitted: z.boolean(),
  }).parse(d))
  .handler(async ({ data, context }) => {
    const table = untyped(context.supabase).from("homework_submissions");
    const { error } = data.submitted
      ? await table.upsert(
        data.studentIds.map((student_id) => ({ assignment_id: data.assignmentId, student_id })),
        { onConflict: "assignment_id,student_id", ignoreDuplicates: true },
      )
      : await table.delete().eq("assignment_id", data.assignmentId).in("student_id", data.studentIds);
    if (error) fail(error);
    return { ok: true };
  });
