import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  adminClient,
  createClassFor,
  createInstitution,
  createStudentFor,
  createTestUser,
  deleteInstitution,
  deleteTestUser,
  hasTestEnv,
  type TestUser,
} from "./helpers";

/**
 * Rules enforced in the database itself, so they hold even when a signed-in
 * user writes rows directly instead of going through the app's screens.
 */
describe.skipIf(!hasTestEnv)("RLS: direct writes cannot forge or cross-link records", () => {
  let owner: TestUser;
  let other: TestUser;
  let ownClassId: string;
  let otherClassId: string;
  let ownStudentId: string;
  let otherStudentId: string;
  let institutionId: string;

  beforeAll(async () => {
    owner = await createTestUser("hard-owner");
    other = await createTestUser("hard-other");
    ownClassId = (await createClassFor(owner, "כיתת בדיקה א")).id;
    otherClassId = (await createClassFor(other, "כיתת בדיקה ב")).id;
    ownStudentId = (await createStudentFor(owner, ownClassId, "תלמיד שלי")).id;
    otherStudentId = (await createStudentFor(other, otherClassId, "תלמיד אחר")).id;
    institutionId = (await createInstitution(`מוסד זר ${crypto.randomUUID()}`)).id;
  });

  afterAll(async () => {
    const admin = adminClient();
    await admin.from("access_requests").delete().in("user_id", [owner.id, other.id]);
    await admin.from("trial_extension_requests").delete().in("user_id", [owner.id, other.id]);
    await admin.from("classes").delete().in("id", [ownClassId, otherClassId]);
    await deleteInstitution(institutionId);
    await deleteTestUser(owner);
    await deleteTestUser(other);
  });

  it("a new access request cannot arrive already reviewed", async () => {
    const forged = await owner.client.from("access_requests").insert({
      user_id: owner.id, requested_role: "teacher", status: "approved",
      reviewed_by: owner.id, reviewed_at: "2020-01-01T00:00:00Z",
    }).select("id");
    expect(forged.error).not.toBeNull();

    const honest = await owner.client.from("access_requests")
      .insert({ user_id: owner.id, requested_role: "teacher" }).select("id, status, reviewed_at");
    expect(honest.error).toBeNull();
    expect(honest.data?.[0]?.status).toBe("pending");
    expect(honest.data?.[0]?.reviewed_at).toBeNull();
  });

  it("a new trial extension request cannot arrive already reviewed", async () => {
    const forged = await owner.client.from("trial_extension_requests").insert({
      user_id: owner.id, requested_days: 30, status: "approved", granted_days: 365,
      reviewed_by: owner.id, reviewed_at: "2020-01-01T00:00:00Z",
    }).select("id");
    expect(forged.error).not.toBeNull();

    const honest = await owner.client.from("trial_extension_requests")
      .insert({ user_id: owner.id, requested_days: 30 }).select("id, status");
    expect(honest.error).toBeNull();
    expect(honest.data?.[0]?.status).toBe("pending");
  });

  it("attendance and points are only recorded for a student of that class", async () => {
    const date = "2026-01-05";
    const badAttendance = await owner.client.from("attendance")
      .insert({ class_id: ownClassId, student_id: otherStudentId, date, status: "present" }).select("id");
    expect(badAttendance.error).not.toBeNull();
    const goodAttendance = await owner.client.from("attendance")
      .insert({ class_id: ownClassId, student_id: ownStudentId, date, status: "present" }).select("id");
    expect(goodAttendance.error).toBeNull();

    const badPoints = await owner.client.from("behavior_points")
      .insert({ class_id: ownClassId, student_id: otherStudentId, points: 1 }).select("id");
    expect(badPoints.error).not.toBeNull();
    const goodPoints = await owner.client.from("behavior_points")
      .insert({ class_id: ownClassId, student_id: ownStudentId, points: 1 }).select("id");
    expect(goodPoints.error).toBeNull();
  });

  it("grades and discipline records are only saved for a student of that class", async () => {
    const date = "2026-01-06";
    const badGrade = await owner.client.from("grades")
      .insert({ class_id: ownClassId, student_id: otherStudentId, subject: "גמרא", value: 90, max_value: 100, date }).select("id");
    expect(badGrade.error).not.toBeNull();
    const goodGrade = await owner.client.from("grades")
      .insert({ class_id: ownClassId, student_id: ownStudentId, subject: "גמרא", value: 90, max_value: 100, date }).select("id");
    expect(goodGrade.error).toBeNull();
    const moved = await owner.client.from("grades")
      .update({ student_id: otherStudentId }).eq("id", goodGrade.data![0]!.id).select("id");
    expect(moved.error).not.toBeNull();

    const event = { type: "negative", category: "התנהגות", severity: 1, description: "בדיקה", date };
    const badEvent = await owner.client.from("discipline_events")
      .insert({ class_id: ownClassId, student_id: otherStudentId, ...event }).select("id");
    expect(badEvent.error).not.toBeNull();
    const goodEvent = await owner.client.from("discipline_events")
      .insert({ class_id: ownClassId, student_id: ownStudentId, ...event }).select("id");
    expect(goodEvent.error).toBeNull();
  });

  it("a student file where only some rows set seating details is saved in one go", async () => {
    const ins = await owner.client.from("students").insert([
      { class_id: ownClassId, name: "ייבוא עם פינה", corner_pref: true, height: "high" },
      { class_id: ownClassId, name: "ייבוא בלי פרטים" },
    ] as never, { defaultToNull: false }).select("name, height, corner_pref");
    expect(ins.error).toBeNull();
    const plain = ins.data?.find((s) => s.name === "ייבוא בלי פרטים");
    expect(plain?.height).toBe("mid");
    expect(plain?.corner_pref).toBe(false);
  });

  it("a class cannot be attached to an institution its owner does not belong to", async () => {
    const upd = await owner.client.from("classes")
      .update({ institution_id: institutionId }).eq("id", ownClassId).select("id");
    expect(upd.error).not.toBeNull();
    const check = await adminClient().from("classes").select("institution_id").eq("id", ownClassId).single();
    expect(check.data?.institution_id).toBeNull();

    const rename = await owner.client.from("classes")
      .update({ name: "כיתת בדיקה א — שם חדש" }).eq("id", ownClassId).select("id");
    expect(rename.error).toBeNull();
    expect(rename.data).toHaveLength(1);
  });

  it("an announcement is always authored by the signed-in writer", async () => {
    const ins = await owner.client.from("class_announcements")
      .insert({ class_id: ownClassId, title: "הודעת בדיקה", created_by: other.id }).select("id, created_by");
    expect(ins.error).toBeNull();
    expect(ins.data?.[0]?.created_by).toBe(owner.id);

    const upd = await owner.client.from("class_announcements")
      .update({ created_by: other.id }).eq("id", ins.data![0]!.id).select("created_by");
    expect(upd.data?.[0]?.created_by).toBe(owner.id);
  });
});
