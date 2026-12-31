/**
 * החלת הכללים הקבועים ("יום שישי מסתיים ב-12:00", "ראש חודש ב-13:00") בזמן קריאת המערכת.
 * כך כלל חדש משפיע מיד גם על שבועות שכבר מולאו, ומחיקת הכלל מחזירה את השיעורים. שום שיעור לא נמחק.
 */
import { effectiveRulesFor, slotAllowed, type DayRuleEffect, type RecurringRule } from "@/lib/recurring-rules";
import { addDaysIso, type ScheduleClosure } from "@/lib/schedule-view";

export async function loadActiveRules(supabase: any, classId: string): Promise<RecurringRule[]> {
  const { data, error } = await supabase
    .from("recurring_schedule_rules")
    .select("id,class_id,kind,day_key,effect,hour,minute,label,active")
    .eq("class_id", classId)
    .eq("active", true);
  if (error) {
    console.error("[DB Error]", error);
    throw new Error("טעינת הכללים הקבועים נכשלה.");
  }
  return (data ?? []) as RecurringRule[];
}

export type RuleFilter = {
  /** האם שיעור שמתחיל בשעה הזו מתקיים בתאריך הזה */
  allows: (date: string, hour: number, minute: number) => boolean;
  /** ימים בטווח שכלל קבוע מסמן "אין לימודים", במבנה של חופשה */
  closures: (from: string, to: string) => ScheduleClosure[];
};

/** overrides: חריגי לוח השנה. יום שסומן "יום לימודים נוסף" גובר על כלל "אין לימודים", כמו במסך המערכת. */
export function makeRuleFilter(rules: RecurringRule[], overrides: ScheduleClosure[] = []): RuleFilter {
  const cache = new Map<string, DayRuleEffect>();
  const effectOf = (date: string): DayRuleEffect => {
    let eff = cache.get(date);
    if (!eff) {
      eff = effectiveRulesFor(rules, date);
      if (eff.noSchool && overrides.some((o) => o.type === "extra_session" && o.start_date <= date && date <= o.end_date)) {
        eff = { ...eff, noSchool: false };
      }
      cache.set(date, eff);
    }
    return eff;
  };
  return {
    allows: (date, hour, minute) => slotAllowed(effectOf(date), hour, minute),
    closures: (from, to) => {
      const out: ScheduleClosure[] = [];
      for (let d = from; d <= to; d = addDaysIso(d, 1)) {
        const eff = effectOf(d);
        if (eff.noSchool) out.push({ start_date: d, end_date: d, type: "institution_break", label: eff.labels.join(" · ") });
      }
      return out;
    },
  };
}
