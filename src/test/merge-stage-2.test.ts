import { describe, expect, it } from "vitest";
import { attendanceRate, buildAttendanceReport } from "@/lib/attendance-report";
import { homeworkProgress, reminderText, type Homework } from "@/lib/homework";
import { studentVersion, taskPrintBody } from "@/lib/task-print";

const row = (student_id: string, date: string, status: string) => ({ student_id, date, status });

describe("attendance report", () => {
  it("counts each student, ignoring students who left the class", () => {
    const r = buildAttendanceReport(["a", "b"], [
      row("a", "2026-12-01", "present"), row("a", "2026-12-02", "late"), row("a", "2026-12-03", "absent"), row("a", "2026-12-04", "excused"),
      row("gone", "2026-12-05", "absent"),
    ]);
    expect(r.byStudent.get("a")).toEqual({ present: 1, late: 1, absent: 1, excused: 1 });
    expect(r.days).toBe(4);
    expect(r.rate).toBe(50);
    expect(attendanceRate(r.byStudent.get("b")!)).toBeNull();
  });
});

describe("homework", () => {
  const h: Homework = { id: "1", title: "חזרה על השיעור", subject: "גמרא", type: "homework", due_date: "2027-01-04", description: "", submitted: ["a", "gone"] };
  it("counts only current students", () => {
    expect(homeworkProgress(h.submitted, ["a", "b", "c"])).toEqual({ done: 1, total: 3, percent: 33 });
    expect(homeworkProgress([], [])).toEqual({ done: 0, total: 0, percent: 0 });
  });
  it("names students in a reminder only when asked to", () => {
    expect(reminderText(h)).not.toContain("טרם הגישו");
    expect(reminderText(h, ["דוגמה"])).toContain("טרם הגישו: דוגמה");
  });
});

describe("printing tasks for students", () => {
  const text = "## שאלות\n1. מה **למדנו**?\n\n**תשובות:**\n1. סוד";
  it("leaves out the answers and the markdown", () => {
    expect(studentVersion(text)).toBe("שאלות\n1. מה למדנו?");
    expect(studentVersion("1. אילו תשובות נתן?")).toBe("1. אילו תשובות נתן?");
  });
  it("escapes html and prints two cards", () => {
    const html = taskPrintBody("כרטיס", "<img src=x>", true);
    expect(html).not.toContain("<img");
    expect(html.match(/class="sheet"/g)).toHaveLength(2);
  });
});
