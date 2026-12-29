import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import { defaultAcademicYear } from "@/lib/year-rollover";

/** המוסד שהמשתמש משויך אליו (אם יש) — כיתה חדשה נפתחת בו. */
export async function resolveInstitutionId(supabase: SupabaseClient<Database>, userId: string) {
  const { data } = await supabase
    .from("user_roles")
    .select("institution_id")
    .eq("user_id", userId)
    .not("institution_id", "is", null)
    .limit(1);
  return data?.[0]?.institution_id ?? null;
}

/** מקים כיתה חדשה בבעלות המשתמש, עם שנת הלימודים הנוכחית והמוסד שלו. */
export async function createOwnedClass(
  supabase: SupabaseClient<Database>,
  userId: string,
  name: string,
): Promise<{ id: string; name: string }> {
  const clean = name.replace(/\s+/g, " ").trim().slice(0, 100);
  if (!clean) throw new Error("חסר שם לכיתה החדשה");
  const institutionId = await resolveInstitutionId(supabase, userId);
  const { data: row, error } = await supabase
    .from("classes")
    .insert({
      name: clean,
      owner_id: userId,
      academic_year: defaultAcademicYear(),
      institution_id: institutionId,
    })
    .select("id, name")
    .single();
  if (error || !row) { console.error("[DB Error]", error); throw new Error("הקמת הכיתה נכשלה. נסה שוב."); }
  return row;
}
