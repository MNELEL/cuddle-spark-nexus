import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { readDriveBytes } from "@/lib/drive.server";
import { requireActiveAITrial } from "@/lib/ai-entitlement.server";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import { checkStoredResourceFile } from "@/lib/upload-accept";

function client(endsAt: string | null, error: unknown = null) {
  const query = {
    select: () => query, eq: () => query,
    maybeSingle: async () => ({ data: { trial_ends_at: endsAt }, error }),
  };
  return { from: () => query } as unknown as SupabaseClient<Database>;
}

describe("selected AI trial enforcement", () => {
  it("allows an active trial", async () => {
    await expect(requireActiveAITrial(client(new Date(Date.now() + 60_000).toISOString()), "user")).resolves.toBeUndefined();
  });
  it("rejects expired and invalid dates", async () => {
    for (const end of ["2000-01-01", "invalid"]) {
      await expect(requireActiveAITrial(client(end), "user")).rejects.toThrow("תקופת הניסיון הסתיימה");
    }
  });
  it("fails closed on lookup errors", async () => {
    await expect(requireActiveAITrial(client("2099-01-01", new Error("offline")), "user")).rejects.toThrow("בדיקת תקופת הניסיון");
  });
  it("gates only the selected implemented actions before AI calls", () => {
    for (const file of ["ai-grades.functions.ts", "ai-daily-summary.functions.ts", "ai-poll.functions.ts"]) {
      const source = readFileSync(`src/lib/${file}`, "utf8");
      expect(source.indexOf("await requireActiveAITrial")).toBeLessThan(source.indexOf("await callLovableAI"));
    }
  });
  it("gates each certificate AI action before calling the provider", () => {
    const source = readFileSync("src/lib/ai-certificate.functions.ts", "utf8");
    for (const action of ["analyzeCertificatePhoto", "suggestCertificateNotes", "analyzeCertificateTemplate"]) {
      const body = source.split(`export const ${action} =`)[1].split("export const ")[0];
      expect(body.indexOf("await requireActiveAITrial")).toBeGreaterThan(0);
      expect(body.indexOf("await requireActiveAITrial")).toBeLessThan(body.indexOf("await callLovableAI"));
    }
  });
});

describe("bounded Drive downloads", () => {
  it("preserves supported bytes exactly", async () => {
    const bytes = await readDriveBytes(new Response(new Uint8Array([1, 2, 3])), 3);
    expect([...new Uint8Array(bytes)]).toEqual([1, 2, 3]);
  });
  it("rejects oversized declared responses", async () => {
    await expect(readDriveBytes(new Response("abc", { headers: { "content-length": "100" } }), 3)).rejects.toThrow("גדול");
  });
  it("rejects oversized streamed bytes without a size header", async () => {
    const stream = new ReadableStream<Uint8Array>({ start(c) { c.enqueue(new Uint8Array([1, 2])); c.enqueue(new Uint8Array([3, 4])); c.close(); } });
    await expect(readDriveBytes(new Response(stream), 3)).rejects.toThrow("גדול");
  });
  it("rejects empty files", async () => {
    await expect(readDriveBytes(new Response(""), 3)).rejects.toThrow("ריק");
  });
});

describe("server-owned prompts and private reminder logs", () => {
  it("never embeds selected free-form fields in system prompts", () => {
    const cases: Record<string, string[]> = {
      "seating-wizard.functions.ts": ["freeInstruction"],
      "ai-grades.functions.ts": ["data.defaultSubject", "data.defaultMax"],
      "ai-exam-generator.functions.ts": ["data.subjects", "data.feedback"],
      "lessons.functions.ts": ["data.extra_instructions", "styleCtx"],
    };
    for (const [file, fields] of Object.entries(cases)) {
      const src = readFileSync(`src/lib/${file}`, "utf8");
      const prompts = [...src.matchAll(/const system = `([\s\S]*?)`;/g)];
      expect(prompts.length).toBeGreaterThan(0);
      for (const [, prompt] of prompts) for (const field of fields) expect(prompt).not.toContain(field);
      for (const field of fields) expect(src).toContain(field);
    }
  });
  it("does not log recipient or unfiltered email provider errors", () => {
    const source = readFileSync("src/lib/reminder-alerts.server.ts", "utf8");
    expect(source).not.toContain("email: digest.email");
    expect(source).toContain('failure: "email_provider_error"');
    expect(source).toContain('failure: "email_send_failed"');
  });
});
describe("library upload is checked on the server", () => {
  it("accepts supported files and stores them under a type derived from the name", () => {
    expect(checkStoredResourceFile({ name: "דף עבודה.PDF", size: 1024 })).toEqual({ ok: true, contentType: "application/pdf" });
    expect(checkStoredResourceFile({ name: "a.docx", size: 20 * 1024 * 1024 }).ok).toBe(true);
  });
  it("rejects unsupported, oversized and empty files", () => {
    for (const name of ["page.html", "logo.svg", "run.exe", "noextension", "a.pdf.js"]) {
      expect(checkStoredResourceFile({ name, size: 10 }).ok).toBe(false);
    }
    expect(checkStoredResourceFile({ name: "a.pdf", size: 20 * 1024 * 1024 + 1 }).ok).toBe(false);
    expect(checkStoredResourceFile({ name: "a.pdf", size: 0 }).ok).toBe(false);
  });
  it("runs the check before the file is copied into the library", () => {
    const body = readFileSync("src/lib/ingest.functions.ts", "utf8").split("export const commitResource =")[1]!.split("export const ")[0]!;
    expect(body.indexOf("checkStoredResourceFile({ name: job.file_name, size: dl.data.size })")).toBeGreaterThan(0);
    expect(body.indexOf("checkStoredResourceFile({ name: job.file_name, size: dl.data.size })")).toBeLessThan(body.indexOf('.from("teaching-resources")'));
  });
});

describe("cross-institution admin actions need a system-wide admin", () => {
  it("creating and deleting an institution, class listing, class moves and the audit log check for an unscoped admin role", () => {
    const source = readFileSync("src/lib/institutions.functions.ts", "utf8");
    expect(source).not.toContain("verifyAdmin(");
    const create = source.split("export const createInstitution =")[1]!.split("export const ")[0]!;
    expect(create.indexOf("await verifyGlobalAdmin(supabase, userId)")).toBeGreaterThan(0);
    expect(create.indexOf("await verifyGlobalAdmin(supabase, userId)")).toBeLessThan(create.indexOf(".insert("));
    for (const action of ["deleteInstitution", "listInstitutionClasses", "attachTeacherClassesToInstitution", "listRoleAuditLog"]) {
      const body = source.split(`export const ${action} =`)[1]!.split("export const ")[0]!;
      expect(body.indexOf("await verifyGlobalAdmin(supabase, userId)")).toBeGreaterThan(0);
      expect(body.indexOf("await verifyGlobalAdmin(supabase, userId)")).toBeLessThan(body.indexOf("supabaseAdmin"));
    }
    expect(source.split("async function verifyGlobalAdmin")[1]!.split("export const ")[0]).toContain('.is("institution_id", null)');
  });
});

describe("dashboard PIN cannot be cleared without knowing it", () => {
  it("turning the PIN off or replacing it compares the current PIN on the server", () => {
    const source = readFileSync("src/lib/security.functions.ts", "utf8");
    const off = source.split("export const disablePin =")[1]!.split("export const ")[0]!;
    expect(off.indexOf("pinMatches(existing, data.pin)")).toBeLessThan(off.indexOf("writePinRow"));
    const set = source.split("export const setPin =")[1]!.split("export const ")[0]!;
    expect(set.indexOf("pinMatches(existing, data.current_pin)")).toBeLessThan(set.indexOf("writePinRow"));
  });
});

describe("saved imports cannot be saved a second time", () => {
  it("each save action claims the import before it writes anything", () => {
    const source = readFileSync("src/lib/ingest.functions.ts", "utf8");
    const claim = source.split("async function claimIngestJob")[1]!.split("export const ")[0]!;
    expect(claim).toContain('if (previous === "committed") throw new Error');
    expect(claim).toContain('.eq("status", previous)');
    for (const action of ["commitRoster", "commitResource", "commitLessonAudio", "commitAuto"]) {
      const body = source.split(`export const ${action} =`)[1]!.split("export const ")[0]!;
      const handler = body.split(".handler(")[1]!;
      const claimAt = handler.indexOf("await claimIngestJob(context.supabase, data.jobId, context.userId)");
      expect(claimAt, action).toBeGreaterThan(0);
      expect(claimAt, action).toBeLessThan(handler.indexOf(".insert("));
      expect(handler, action).toContain("await reopenJob();");
    }
  });
});

describe("a student list saved twice does not duplicate students", () => {
  it("the spreadsheet import skips students already in the class", () => {
    const source = readFileSync("src/lib/seating-configs.functions.ts", "utf8");
    const body = source.split("export const importStudents =")[1]!.split("export const ")[0]!;
    expect(body).toContain("if (taken.has(key)) continue;");
    expect(body.indexOf("if (taken.has(key)) continue;")).toBeLessThan(body.indexOf(".insert(rows)"));
  });
});

describe("institution staff see only their own institution's information", () => {
  it("request totals on the overview are counted only for a system-wide admin", () => {
    const source = readFileSync("src/lib/institution-dashboard.functions.ts", "utf8");
    expect(source.indexOf("if (canSeeSystemRequests) {")).toBeGreaterThan(0);
    expect(source.indexOf("if (canSeeSystemRequests) {")).toBeLessThan(source.indexOf('.from("access_requests")'));
    expect(source.indexOf("if (canSeeSystemRequests) {")).toBeLessThan(source.indexOf('.from("trial_extension_requests")'));
  });
  it("the daily log change history is read only by the class owner", () => {
    const body = readFileSync("src/lib/daily-log.functions.ts", "utf8")
      .split("export const listDailyLogHistory =")[1]!.split("export const ")[0]!;
    expect(body.indexOf('.eq("owner_id", context.userId)')).toBeGreaterThan(0);
    expect(body.indexOf('.eq("owner_id", context.userId)')).toBeLessThan(body.indexOf("supabaseAdmin"));
  });
  it("only a teacher can be renamed from the staff screen", () => {
    const body = readFileSync("src/lib/institution-staff.functions.ts", "utf8")
      .split("export const renameInstitutionTeacher =")[1]!.split("export const ")[0]!;
    expect(body.indexOf('roleNames.includes("admin") || roleNames.includes("principal")')).toBeGreaterThan(0);
    expect(body.indexOf('roleNames.includes("admin")')).toBeLessThan(body.indexOf("supabaseAdmin"));
  });
  it("a resolved access request cannot be decided again", () => {
    const body = readFileSync("src/lib/access-requests.functions.ts", "utf8")
      .split("export const resolveAccessRequest =")[1]!.split("export const ")[0]!;
    expect(body).toContain('.eq("status", "pending")');
    expect(body).toContain('throw new Error("הבקשה כבר טופלה")');
  });
});
