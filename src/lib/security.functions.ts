import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { createHash, randomBytes, timingSafeEqual } from "crypto";

const PIN = z.string().regex(/^\d{4}$/, "PIN חייב להיות 4 ספרות");
const pinSchema = z.object({ pin: PIN });
const setPinSchema = z.object({ pin: PIN, current_pin: PIN.optional() });

function hashPin(pin: string, salt: string) {
  return createHash("sha256").update(`${salt}:${pin}`).digest("hex");
}

// Session unlock token derived server-side from the stored PIN hash.
// A client cannot forge it without knowing the hash, so a hand-set
// sessionStorage flag no longer unlocks the dashboard.
function unlockToken(userId: string, pinHash: string, salt: string) {
  return createHash("sha256").update(`unlock:${userId}:${salt}:${pinHash}`).digest("hex");
}

function sameText(a: string, b: string) {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

// The PIN row has no client access at all: the signed-in user can neither read
// the hash nor clear the lock directly. Every read and write goes through these
// functions, always scoped to the verified caller's own row.
async function readPinRow(userId: string) {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data, error } = await supabaseAdmin
    .from("app_security")
    .select("pin_enabled, pin_hash, pin_salt")
    .eq("user_id", userId)
    .maybeSingle();
  if (error) { console.error("[DB]", error); throw new Error("הפעולה נכשלה. נסה שוב."); }
  return data;
}

async function writePinRow(row: { user_id: string; pin_enabled: boolean; pin_hash: string | null; pin_salt: string | null }) {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { error } = await supabaseAdmin.from("app_security").upsert(row);
  if (error) { console.error("[DB]", error); throw new Error("הפעולה נכשלה. נסה שוב."); }
}

function pinMatches(row: { pin_hash: string | null; pin_salt: string | null } | null, pin: string | undefined) {
  if (!row?.pin_hash || !row.pin_salt || !pin) return false;
  return sameText(row.pin_hash, hashPin(pin, row.pin_salt));
}

export const getSecurity = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const data = await readPinRow(context.userId);
    return {
      pin_enabled: Boolean(data?.pin_enabled),
      has_pin: Boolean(data?.pin_hash),
    };
  });

export const setPin = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => setPinSchema.parse(d))
  .handler(async ({ data, context }) => {
    const { userId } = context;
    // Changing an existing PIN requires knowing it; otherwise anyone at an
    // open session could replace the PIN and unlock the dashboard.
    const existing = await readPinRow(userId);
    if (existing?.pin_enabled && existing.pin_hash && !pinMatches(existing, data.current_pin)) {
      return { ok: false as const };
    }
    const salt = randomBytes(16).toString("hex");
    const hash = hashPin(data.pin, salt);
    await writePinRow({ user_id: userId, pin_enabled: true, pin_hash: hash, pin_salt: salt });

    // Audit only that the action happened — never the PIN, its hash, its salt
    // or its length.
    const { logInfo } = await import("@/lib/logger.server");
    await logInfo("קוד אבטחה (PIN) הוגדר", {
      source: "settings_update",
      userId,
      context: { tab: "security", action: "pin_set" },
    });
    return { ok: true as const, token: unlockToken(userId, hash, salt) };
  });

export const disablePin = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => pinSchema.parse(d))
  .handler(async ({ data, context }) => {
    const { userId } = context;
    const existing = await readPinRow(userId);
    if (existing?.pin_hash && !pinMatches(existing, data.pin)) return { ok: false as const };
    await writePinRow({ user_id: userId, pin_enabled: false, pin_hash: null, pin_salt: null });

    const { logInfo } = await import("@/lib/logger.server");
    await logInfo("קוד אבטחה (PIN) בוטל", {
      source: "settings_update",
      userId,
      context: { tab: "security", action: "pin_disabled" },
    });
    return { ok: true as const };
  });

export const verifyPin = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => pinSchema.parse(d))
  .handler(async ({ data, context }) => {
    const { userId } = context;
    const row = await readPinRow(userId);
    if (!row?.pin_hash || !row.pin_salt) return { ok: false as const };
    if (!pinMatches(row, data.pin)) return { ok: false as const };
    return { ok: true as const, token: unlockToken(userId, row.pin_hash, row.pin_salt) };
  });

export const verifyUnlockToken = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ token: z.string().max(256) }).parse(d))
  .handler(async ({ data, context }) => {
    const { userId } = context;
    const row = await readPinRow(userId);
    if (!row?.pin_hash || !row.pin_salt) return { ok: false };
    return { ok: sameText(unlockToken(userId, row.pin_hash, row.pin_salt), data.token) };
  });
