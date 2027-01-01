import { describe, expect, it } from "vitest";
import { birthDateOf, chunk, dayOf, matchStudents, parseClassFlow } from "@/lib/class-flow-import";

// כל השמות והפרטים מומצאים
const file = {
  exported_at: "2027-01-01T08:00:00Z",
  data: {
    Student: [
      { id: "a", name: "כהן  אברהם", height: "tall", row_preference: "front", friends: ["b"], avoid: ["zzz"], notes: "פרטי רישום התלמיד עודכנו לפי הטבלה", custom_fields: { id_number: "12-345-678", birth_date: "1.2.16", "שם האב": "----", parent_phone: "050-0000000" } },
      { id: "b", name: "יצחק לוי", friends: ["a"] },
      { id: "s", name: "דוגמה", is_sample: true },
    ],
    Attendance: [
      { student_id: "a", date: "2026-09-01", status: "present", updated_date: "2026-09-01T08:00:00" },
      { student_id: "a", date: "2026-09-01", status: "absent", justified: true, justification_reason: "רופא", updated_date: "2026-09-01T09:00:00" },
      { student_id: "b", date: "2026-09-01", status: "late", justified: true },
      { student_id: "gone", date: "2026-09-01", status: "absent" },
    ],
    Grade: [{ student_id: "a", subject: "גמרא", test_name: "חידון", score: 0, date: "2026-09-02" }, { student_id: "a", subject: "גמרא", score: null, date: "2026-09-02" }],
    BehaviorEvent: [{ student_id: "a", type: "negative", category: "behavior", description: "הפריע", action_taken: "שיחה", date: "2026-08-24T22:30:00.000Z" }],
    SchoolEvent: [{ title: "טיול", type: "trip", start_date: "2026-09-08T09:00:00", end_date: "2026-09-08T12:00:00" }, { title: "טיול", type: "trip", start_date: "2026-09-08T10:00:00" }],
    HomeworkAssignment: [{ title: "דף 1", due_date: "2026-09-03", submissions: [{ student_id: "a", submitted: true }, { student_id: "b", submitted: false }] }],
    LibraryItem: [{ id: "x1", title: "דף", source_type: "pdf", external_url: "https://example.com/a", transcript: "טקסט" }, { id: "x2", title: "ישן", is_archived: true }],
    LessonPlan: [{}, {}],
  },
};

describe("קריאת קובץ Class-Flow", () => {
  const d = parseClassFlow(file);
  it("תלמידים: פרטים, תאריך לידה, בלי מילוי מקום ובלי דוגמאות", () => {
    expect(d.students).toHaveLength(2);
    expect(d.students[0]).toMatchObject({ name: "כהן אברהם", height: "high", row_pref: "front" });
    expect(d.students[0]!.fields).toEqual({ national_id: "12345678", birth_date: "2016-02-01", father_phone: "050-0000000" });
  });
  it("נוכחות: הרשומה האחרונה קובעת, ומוצדק נשמר", () => {
    expect(d.attendance).toEqual([
      { oldStudent: "b", date: "2026-09-01", status: "late", notes: "מוצדק" },
      { oldStudent: "a", date: "2026-09-01", status: "excused", notes: "רופא" },
    ].sort((x, y) => d.attendance.findIndex((r) => r.oldStudent === x.oldStudent) - d.attendance.findIndex((r) => r.oldStudent === y.oldStudent)));
  });
  it("ציון 0 נשמר, ציון חסר לא הופך ל-0", () => {
    expect(d.grades).toHaveLength(1);
    expect(d.grades[0]).toMatchObject({ value: 0, max_value: 100, notes: "חידון" });
  });
  it("אירועים, קשרים, שיעורי בית וספרייה", () => {
    expect(d.behavior[0]).toMatchObject({ date: "2026-08-25", points: -1, note: "הפריע · טיפול: שיחה" });
    expect(d.relations).toEqual([expect.objectContaining({ kind: "friend" })]);
    expect(d.events).toHaveLength(1);
    expect(d.homework[0]!.submittedOld).toEqual(["a"]);
    expect(d.library).toHaveLength(1);
    expect(d.library[0]).toMatchObject({ source_prompt: "מקור: Class-Flow x1", content: { original_text: "טקסט", body: "קישור למקור: https://example.com/a" } });
    expect(d.skipped).toBe(3);
    expect(d.failed).toBe(0);
    expect(parseClassFlow({ ...file, errors: { Grade: "x" } }).failed).toBe(1);
    expect(d.notImported).toEqual(["מערכי שיעור (2)"]);
  });
  it("קובץ אחר נדחה", () => {
    expect(() => parseClassFlow({ foo: 1 })).toThrow(/Class-Flow/);
    expect(() => parseClassFlow(null)).toThrow();
  });
  it("תאריכים", () => {
    expect(birthDateOf("31.2.2016")).toBeNull();
    expect(birthDateOf("----")).toBeNull();
    expect(dayOf("2026-08-25")).toBe("2026-08-25");
    expect(dayOf("אתמול")).toBeNull();
  });
  it("התאמה: ת.ז. קודמת לשם, סדר מילים לא משנה, וספק נשאר פתוח", () => {
    expect(matchStudents(d.students, [{ id: "1", name: "שם אחר", national_id: "012345678".slice(1) }, { id: "2", name: "לוי יצחק" }])).toEqual({ a: "1", b: "2" });
    expect(matchStudents(d.students, [{ id: "1", name: "אברהם כהן משה" }, { id: "2", name: "אברהם כהן דוד" }])).toEqual({ a: null, b: null });
  });
  it("חלוקה לפי כמות וגודל", () => {
    expect(chunk([1, 2, 3, 4, 5], 2).map((c) => c.length)).toEqual([2, 2, 1]);
    expect(chunk(["x".repeat(60), "y".repeat(60)], 10, 100)).toHaveLength(2);
  });
});
