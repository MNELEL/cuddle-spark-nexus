import { describe, expect, it } from "vitest";
import { availableOrders, orderedLabel, orderStudents } from "@/lib/student-order";
import { agendaStatus, dayHeading, formatMinutes, lessonAgenda, nextStatus } from "@/lib/today-screen";

const s = (id: string, first: string, last: string, extra = {}) =>
  ({ id, name: `${first} ${last}`.trim(), first_name: first, last_name: last, ...extra });
const A = s("a", "משה", "אדלר", { father_name: "יצחק", birth_date: "2016-05-01" });
const B = s("b", "אברהם", "כהן", { father_name: "", birth_date: "2016-02-01" });
const C = s("c", "יוסף", "לוי", { father_name: "אהרן", birth_date: null });
const all = [A, B, C];
const ids = (rows: { id: string }[]) => rows.map((r) => r.id).join("");

describe("student order", () => {
  it("sorts by first name, family, father and age", () => {
    expect(ids(orderStudents(all, "first", false))).toBe("bca");
    expect(ids(orderStudents(all, "family", false))).toBe("abc");
    expect(ids(orderStudents(all, "father", false))).toBe("cab");
    expect(ids(orderStudents(all, "age", false))).toBe("bac");
  });
  it("reverses the list but keeps missing data at the end", () => {
    expect(ids(orderStudents(all, "family", true))).toBe("cba");
    expect(ids(orderStudents(all, "father", true))).toBe("acb");
    expect(ids(orderStudents(all, "age", true))).toBe("abc");
  });
  it("offers only orders that have data, the manual one first", () => {
    expect(availableOrders(all).map((o) => o.key)).toEqual(["first", "family", "father", "age"]);
    expect(availableOrders([{ ...B, birth_date: null, sort_order: 1 }]).map((o) => o.key)).toEqual(["manual", "first", "family"]);
  });
  it("shows the family name first when sorted by it", () => {
    expect(orderedLabel(A, "family", "first_last")).toBe("אדלר משה");
    expect(orderedLabel(A, "first", "first_last")).toBe("משה אדלר");
  });
});

describe("today screen", () => {
  it("cycles attendance, starting from present", () => {
    expect([undefined, "present", "absent", "late", "excused"].map((x) => nextStatus(x as never)))
      .toEqual(["present", "absent", "late", "present", "present"]);
  });
  it("finds the previous and next item of the day", () => {
    const items = lessonAgenda([{ label: "גמרא", times: "10:15, 08:30" }, { label: "חומש", times: "09:30" }, { label: "ידני" }]);
    const at = agendaStatus(items, new Date(2027, 0, 3, 9, 50));
    expect([at.last?.label, at.next?.time, at.minutesToNext]).toEqual(["חומש", "10:15", 25]);
    expect(agendaStatus(items, new Date(2027, 0, 3, 18, 0)).next).toBeNull();
  });
  it("formats the remaining time", () => {
    expect([1, 25, 60, 135].map(formatMinutes)).toEqual(["דקה", "25 דק׳", "שעה", "שעתיים ו־15 דק׳"]);
  });
  it("shows the Hebrew date, parasha and holidays without vowel signs", () => {
    const day = dayHeading(new Date(2026, 11, 6, 12));
    expect(day.weekday).toBe("יום ראשון");
    expect(day.hebrewDate).toMatch(/כסלו תשפ״ז$/);
    expect(day.parasha).not.toMatch(/[\u05B0-\u05BC]/);
    expect(day.holidays.join()).toContain("חנוכה");
  });
});
