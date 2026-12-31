import { describe, expect, it } from "vitest";
import { makeRuleFilter } from "@/lib/schedule-rules-filter";
import { isRoshChodesh } from "@/lib/hebrew-months";
import { addDaysIso, parseIso } from "@/lib/schedule-view";
import type { RecurringRule } from "@/lib/recurring-rules";

const rule = (over: Partial<RecurringRule>): RecurringRule => ({
  id: "r", class_id: "c", kind: "weekly_day", day_key: "fri", effect: "early_end",
  hour: 12, minute: 0, label: null, active: true, ...over,
});
const FRI = "2027-01-01";

describe("recurring rules applied when the timetable is read", () => {
  it("ends every Friday at 12:00 and leaves other days alone", () => {
    const f = makeRuleFilter([rule({})]);
    expect(f.allows(FRI, 11, 45)).toBe(true);
    expect(f.allows(FRI, 12, 0)).toBe(false);
    expect(f.allows(addDaysIso(FRI, 7), 14, 15)).toBe(false);
    expect(f.allows(addDaysIso(FRI, -1), 14, 15)).toBe(true);
  });

  it("ends Rosh Chodesh at 13:00 without entering dates", () => {
    const f = makeRuleFilter([rule({ kind: "rosh_chodesh", day_key: null, hour: 13 })]);
    let found = 0;
    for (let i = 0, d = "2026-12-01"; i < 90; i++, d = addDaysIso(d, 1)) {
      const rc = isRoshChodesh(parseIso(d));
      if (rc) found++;
      expect(f.allows(d, 12, 45)).toBe(true);
      expect(f.allows(d, 14, 15)).toBe(!rc);
    }
    expect(found).toBeGreaterThanOrEqual(3);
  });

  it("uses the earlier end when Rosh Chodesh falls on a Friday", () => {
    let d = FRI;
    while (!isRoshChodesh(parseIso(d))) d = addDaysIso(d, 7);
    const f = makeRuleFilter([rule({}), rule({ kind: "rosh_chodesh", day_key: null, hour: 13 })]);
    expect(f.allows(d, 12, 15)).toBe(false);
  });

  it("reports no-school rules as closures, unless the day was marked as an extra session", () => {
    const none = rule({ effect: "no_school", hour: null, label: "יום צוות" });
    expect(makeRuleFilter([none]).closures(FRI, addDaysIso(FRI, 6))).toEqual([
      { start_date: FRI, end_date: FRI, type: "institution_break", label: "יום צוות" },
    ]);
    const extra = makeRuleFilter([none], [{ start_date: FRI, end_date: FRI, type: "extra_session", label: null }]);
    expect(extra.closures(FRI, FRI)).toEqual([]);
    expect(extra.allows(FRI, 9, 0)).toBe(true);
  });

  it("changes nothing when there are no rules", () => {
    const f = makeRuleFilter([]);
    expect(f.allows(FRI, 18, 0)).toBe(true);
    expect(f.closures(FRI, addDaysIso(FRI, 30))).toEqual([]);
  });
});
