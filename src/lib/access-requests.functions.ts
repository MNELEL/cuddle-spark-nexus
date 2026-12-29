import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { roleSchema } from "@/lib/user-roles.functions";
import { AUDIT_SOURCE_ROLES } from "@/lib/audit-sources";

const submitSchema = z.object({
  requested_role: roleSchema.default("teacher"),
  institution_name: z.string().trim().max(120).optional(),
  message: z.string().trim().max(500).optional(),
});

export const submitAccessRequest = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => submitSchema.parse(d))
  .handler(async ({ data, context }) => {
    const { supabase, userId, claims } = context;

    const { data: pending } = await supabase
      .from("access_requests")
      .select("id")
      .eq("user_id", userId)
      .eq("status", "pending")
      .limit(1)
      .maybeSingle();
    if (pending) return { ok: false as const, message: "כבר קיימת בקשה ממתינה לטיפול" };

    const { error } = await supabase.from("access_requests").insert({
      user_id: userId,
      email: (claims as { email?: string } | null)?.email ?? null,
      requested_role: data.requested_role,
      institution_name: data.institution_name ?? null,
      message: data.message ?? null,
    });
    if (error) throw new Error(error.message);

    const { logInfo } = await import("@/lib/logger.server");
    await logInfo(`בקשת הרשאה חדשה (${data.requested_role})`, {
      source: AUDIT_SOURCE_ROLES,
      userId,
      context: { action: "access_request.create", requested_role: data.requested_role },
    });

    return { ok: true as const, message: "הבקשה נשלחה למנהל המערכת" };
  });

export const myAccessRequests = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabase, userId } = context;
    const { data, error } = await supabase
      .from("access_requests")
      .select(
        "id, requested_role, institution_name, message, status, created_at, granted_role, granted_institution_name, review_note, reviewed_at, seen_by_requester_at",
      )
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .limit(10);
    if (error) throw new Error(error.message);
    return data ?? [];
  });

/** The requester marks the approval/denial notice as seen. */
export const acknowledgeAccessRequestResult = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ request_id: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const { error } = await supabase
      .from("access_requests")
      .update({ seen_by_requester_at: new Date().toISOString() })
      .eq("id", data.request_id)
      .eq("user_id", userId);
    if (error) throw new Error(error.message);
    return { ok: true as const };
  });

/** Admins and principals may review the queue (enforced by RLS as well). */
export const listAccessRequests = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabase, userId } = context;
    const { data: roles, error: rolesError } = await supabase
      .from("user_roles")
      .select("role")
      .eq("user_id", userId)
      .in("role", ["admin", "principal"]);
    if (rolesError) throw new Error(rolesError.message);
    if ((roles ?? []).length === 0) throw new Error("אין הרשאה לצפות בבקשות הרשאה");

    // Direct reads of the queue are admin-only; the role was verified above, and
    // only these columns (never review notes or reviewer ids) are returned.
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data, error } = await supabaseAdmin
      .from("access_requests")
      .select("id, user_id, email, requested_role, institution_name, message, status, created_at")
      .order("created_at", { ascending: false })
      .limit(100);
    if (error) throw new Error(error.message);
    return data ?? [];
  });

/** True only for system admins. Principals are read-only reviewers. */
export const canResolveAccessRequests = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabase, userId } = context;
    const { data, error } = await supabase
      .from("user_roles")
      .select("role")
      .eq("user_id", userId)
      .eq("role", "admin")
      .limit(1);
    if (error) throw new Error(error.message);
    return { canResolve: (data ?? []).length > 0 };
  });

const resolveSchema = z.object({
  request_id: z.string().uuid(),
  status: z.enum(["approved", "denied"]),
  review_note: z.string().trim().max(500).optional(),
});

export const resolveAccessRequest = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => resolveSchema.parse(d))
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;

    const { data: adminRole, error: roleError } = await supabase
      .from("user_roles")
      .select("role")
      .eq("user_id", userId)
      .eq("role", "admin")
      .maybeSingle();
    if (roleError) throw new Error(roleError.message);
    if (!adminRole) throw new Error("אין הרשאות מנהל");

    const { data: updated, error } = await supabase
      .from("access_requests")
      .update({
        status: data.status,
        reviewed_by: userId,
        reviewed_at: new Date().toISOString(),
        review_note: data.review_note ?? null,
        seen_by_requester_at: null,
      })
      .eq("id", data.request_id)
      .eq("status", "pending")
      .select("id");
    if (error) throw new Error(error.message);
    if ((updated ?? []).length === 0) throw new Error("הבקשה כבר טופלה");

    const { logInfo } = await import("@/lib/logger.server");
    await logInfo(`בקשת הרשאה ${data.status === "approved" ? "אושרה" : "נדחתה"}`, {
      source: AUDIT_SOURCE_ROLES,
      userId,
      context: { action: "access_request.resolve", request_id: data.request_id, status: data.status },
    });

    return { ok: true as const };
  });

const approveAndAssignSchema = z.object({
  request_id: z.string().uuid(),
  role: roleSchema,
  institution_id: z.string().uuid().optional(),
  review_note: z.string().trim().max(500).optional(),
});

/** Approve the request and assign the requested role in a single action. */
export const approveAndAssignRole = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => approveAndAssignSchema.parse(d))
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;

    const { data: adminRole, error: roleError } = await supabase
      .from("user_roles")
      .select("role")
      .eq("user_id", userId)
      .eq("role", "admin")
      .maybeSingle();
    if (roleError) throw new Error(roleError.message);
    if (!adminRole) throw new Error("אין הרשאות מנהל");

    const { data: request, error: requestError } = await supabase
      .from("access_requests")
      .select("id, user_id, requested_role, status")
      .eq("id", data.request_id)
      .single();
    if (requestError) throw new Error(requestError.message);
    if (request.status !== "pending") throw new Error("הבקשה כבר טופלה");

    const { error: roleInsertError } = await supabase.from("user_roles").insert({
      user_id: request.user_id,
      role: data.role,
      institution_id: data.institution_id ?? null,
    });
    if (roleInsertError) throw new Error(roleInsertError.message);

    let institutionName: string | null = null;
    if (data.institution_id) {
      const { data: inst } = await supabase
        .from("institutions")
        .select("name")
        .eq("id", data.institution_id)
        .maybeSingle();
      institutionName = inst?.name ?? null;
    }

    const { error: updateError } = await supabase
      .from("access_requests")
      .update({
        status: "approved",
        reviewed_by: userId,
        reviewed_at: new Date().toISOString(),
        granted_role: data.role,
        granted_institution_name: institutionName,
        review_note: data.review_note ?? null,
        seen_by_requester_at: null,
      })
      .eq("id", data.request_id);
    if (updateError) throw new Error(updateError.message);

    const { logInfo } = await import("@/lib/logger.server");
    await logInfo(`בקשת הרשאה אושרה ותפקיד ${data.role} שוייך`, {
      source: AUDIT_SOURCE_ROLES,
      userId,
      context: {
        action: "access_request.approve_and_assign",
        request_id: data.request_id,
        target_user_id: request.user_id,
        role: data.role,
        institution_id: data.institution_id ?? null,
      },
    });

    return { ok: true as const };
  });

