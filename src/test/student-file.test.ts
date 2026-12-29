import { describe, expect, it } from "vitest";
import { buildStudentFileRows, classNameFromFile, parseStudentFile } from "@/lib/student-file";

describe("student files: export and import", () => {
  it("a file exported from the app is read back unchanged", () => {
    const rows = buildStudentFileRows("כיתה ג׳", [{
      name: "יוסף כהן", first_name: "יוסף", last_name: "כהן", national_id: "123456789",
      birth_date: "2017-03-05", father_name: "משה", father_phone: "050-1234567",
      height: "high", row_pref: "front", corner_pref: true, notes: "משקפיים",
    }]);
    const parsed = parseStudentFile(rows, "ברירת מחדל");
    expect(parsed.hasClassColumn).toBe(true);
    expect(parsed.groups).toHaveLength(1);
    expect(parsed.groups[0]?.className).toBe("כיתה ג׳");
    expect(parsed.groups[0]?.students[0]).toMatchObject({
      name: "יוסף כהן", national_id: "123456789", birth_date: "2017-03-05",
      father_name: "משה", father_phone: "050-1234567",
      height: "high", row_pref: "front", corner_pref: true, notes: "משקפיים",
    });
  });

  it("one file with a class column sets up several classes", () => {
    const parsed = parseStudentFile([
      { "כיתה": "כיתה א", "שם": "דוד לוי" },
      { "כיתה": "כיתה ב", "שם פרטי": "אברהם", "שם משפחה": "פרידמן" },
      { "כיתה": "כיתה א", "שם": "דוד לוי" },
      { "כיתה": "כיתה א", "שם": "" },
    ], "קובץ");
    expect(parsed.groups.map((g) => [g.className, g.students.length])).toEqual([["כיתה א", 1], ["כיתה ב", 1]]);
    expect(parsed.groups[1]?.students[0]?.name).toBe("אברהם פרידמן");
    expect(parsed.duplicates).toBe(1);
    expect(parsed.skipped).toBe(1);
  });

  it("a file without a class column becomes one class named by the caller", () => {
    const parsed = parseStudentFile([{ name: "Shimon Katz" }], classNameFromFile("כיתה_ד-תשפז.xlsx"));
    expect(parsed.hasClassColumn).toBe(false);
    expect(parsed.groups[0]?.className).toBe("כיתה ד תשפז");
  });
});
