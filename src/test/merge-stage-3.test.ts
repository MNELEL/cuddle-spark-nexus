import { describe, expect, it } from "vitest";
import { analyzeExam, examAdvice, listExams, matchStudentByName } from "@/lib/exam-stats";
import {
  computeViolations, explainSeating, repairPlacements, scoreAssignment, smartAssign,
  type ScoringRelation, type ScoringStudent,
} from "@/lib/seating-logic";

const st = (id: string, extra: Partial<ScoringStudent> = {}): ScoringStudent =>
  ({ id, height: "mid", row_pref: "any", corner_pref: false, seat_row: null, seat_col: null, seat_locked: false, ...extra });
const place = (students: ScoringStudent[], assign: Map<string, { row: number; col: number } | null>) =>
  students.map((s) => (assign.get(s.id) ? { ...s, seat_row: assign.get(s.id)!.row, seat_col: assign.get(s.id)!.col } : s));

describe("seating", () => {
  const students = [
    st("lock", { seat_locked: true, seat_row: 0, seat_col: 0 }),
    ...Array.from({ length: 23 }, (_, i) => st(`s${i}`, {
      row_pref: i < 5 ? "front" : i < 10 ? "back" : "any", height: i >= 10 && i < 14 ? "high" : "mid",
    })),
  ];
  const relations: ScoringRelation[] = [
    { student_a: "lock", student_b: "s0", kind: "avoid" }, { student_a: "s1", student_b: "s2", kind: "friend" },
    { student_a: "s6", student_b: "s7", kind: "distance" }, { student_a: "s11", student_b: "s12", kind: "friend" },
  ];
  const seatsAreUnique = (rows: ScoringStudent[]) => new Set(rows.map((s) => `${s.seat_row}:${s.seat_col}`)).size === rows.length;

  it("swapping reaches a much better plan than random tries, with unique seats", () => {
    const hidden = new Set(["4:5"]);
    const out = place(students, smartAssign(students, relations, 5, 6, hidden, 20));
    expect(seatsAreUnique(out)).toBe(true);
    expect(out[0]).toMatchObject({ seat_row: 0, seat_col: 0 });
    expect(out.some((s) => s.seat_row === 4 && s.seat_col === 5)).toBe(false);
    expect(scoreAssignment(out, relations, 5, 6)).toBeGreaterThanOrEqual(-10);
  });

  it("repairs an AI plan: locked stays, forgotten get a seat, hard rules hold", () => {
    const proposed = [
      { studentId: "lock", row: 3, col: 3 }, { studentId: "s0", row: 0, col: 1 },
      { studentId: "s1", row: 0, col: 0 }, { studentId: "s2", row: 0, col: 1 }, { studentId: "ghost", row: 2, col: 2 },
    ];
    const { assign, accepted } = repairPlacements(students, relations, 5, 6, new Set(), proposed);
    const out = place(students, assign);
    expect(accepted).toBe(1);
    expect(assign.has("lock")).toBe(false);
    expect(out.every((s) => s.seat_row !== null)).toBe(true);
    expect(seatsAreUnique(out)).toBe(true);
    expect(computeViolations(out, relations, 5, 6).filter((v) => v.severity === "hard")).toEqual([]);
  });

  it("explains what holds and what does not", () => {
    const seated = [st("a", { seat_row: 0, seat_col: 0, row_pref: "front" }), st("b", { seat_row: 0, seat_col: 1, row_pref: "back" })];
    const r = explainSeating(seated, [{ student_a: "a", student_b: "b", kind: "avoid" }], 5, 6, (id) => id);
    expect([r.met, r.total]).toEqual([1, 3]);
    expect(r.byStudent.get("a")).toEqual([{ ok: false, text: "קרוב מדי לb" }, { ok: true, text: "יושב מקדימה כפי שהוגדר" }]);
  });
});

describe("exam analysis", () => {
  const g = (student_id: string, value: number, date = "2026-12-20", subject = "גמרא", max_value = 100) => ({ student_id, value, date, subject, max_value });
  const grades = [g("a", 100), g("b", 90), g("c", 45, undefined, undefined, 50), g("d", 50), g("a", 70, "2026-12-01"), g("b", 70, "2026-12-01"), g("c", 70, "2026-12-01"), g("a", 80, "2026-12-20", "חומש")];
  it("lists only real exams, newest first", () => {
    expect(listExams(grades).map((e) => e.date)).toEqual(["2026-12-20", "2026-12-01"]);
  });
  it("computes the numbers in percent", () => {
    const a = analyzeExam(grades, "2026-12-20|גמרא", ["a", "b", "c", "d", "e"])!;
    expect(a).toMatchObject({ average: 82.5, median: 90, highest: 100, lowest: 50, change: 12.5, missing: ["e"] });
    expect(a.buckets.map((b) => b.count)).toEqual([3, 0, 0, 0, 1]);
    expect(a.needHelp).toEqual([{ id: "d", percent: 50 }]);
    expect(examAdvice(a)).toContain("חיזוק אישי");
  });
  it("never guesses between two students", () => {
    const list = [{ id: "1", name: "יוסף כהן" }, { id: "2", name: "יוסף לוי" }, { id: "3", name: "דוד אדלר" }];
    expect(matchStudentByName("יוסף", list)).toBeNull();
    expect(matchStudentByName("לוי יוסף", list)).toBe("2");
    expect(matchStudentByName("דוד", list)).toBe("3");
    expect(matchStudentByName("", list)).toBeNull();
  });
});
