/** ניתוח מבחן אחד: כל הציונים מאותו מקצוע ומאותו יום, באחוזים. */
export type GradeLike = { student_id: string; subject: string | null; value: number; max_value: number; date: string };
export type ExamKey = { id: string; subject: string; date: string; count: number };

export const PASS_MARK = 60;
export const BUCKETS = [
  { label: "90 ומעלה", min: 90 },
  { label: "80 עד 89", min: 80 },
  { label: "70 עד 79", min: 70 },
  { label: "60 עד 69", min: 60 },
  { label: "מתחת ל-60", min: -Infinity },
] as const;

const subjectOf = (g: GradeLike) => g.subject?.trim() || "ללא מקצוע";
const keyOf = (g: GradeLike) => `${g.date}|${subjectOf(g)}`;
const round = (n: number) => Math.round(n * 10) / 10;

/** מבחנים עם שלושה תלמידים לפחות, מהחדש לישן. */
export function listExams(grades: GradeLike[]): ExamKey[] {
  const groups = new Map<string, { subject: string; date: string; students: Set<string> }>();
  for (const g of grades) {
    if (!(g.max_value > 0)) continue;
    const group = groups.get(keyOf(g)) ?? { subject: subjectOf(g), date: g.date, students: new Set<string>() };
    group.students.add(g.student_id);
    groups.set(keyOf(g), group);
  }
  return [...groups].map(([id, { students, ...g }]) => ({ id, ...g, count: students.size }))
    .filter((e) => e.count >= 3)
    .sort((a, b) => b.date.localeCompare(a.date) || a.subject.localeCompare(b.subject, "he"));
}

/** ציון לכל תלמיד; אם נרשמו לו כמה ציונים באותו מבחן, הממוצע שלהם. */
function percentByStudent(grades: GradeLike[], examId: string): Map<string, number> {
  const all = new Map<string, number[]>();
  for (const g of grades) {
    if (keyOf(g) !== examId || !(g.max_value > 0)) continue;
    all.set(g.student_id, [...(all.get(g.student_id) ?? []), (g.value / g.max_value) * 100]);
  }
  return new Map([...all].map(([id, v]) => [id, v.reduce((a, b) => a + b, 0) / v.length]));
}

const mean = (v: number[]) => v.reduce((a, b) => a + b, 0) / v.length;

export function analyzeExam(grades: GradeLike[], examId: string, studentIds: string[]) {
  const exams = listExams(grades);
  const exam = exams.find((e) => e.id === examId);
  if (!exam) return null;
  const scores = percentByStudent(grades, examId);
  const sorted = [...scores.values()].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  const average = mean(sorted);
  const previous = exams.find((e) => e.subject === exam.subject && e.date < exam.date);
  const failed = [...scores].filter(([, p]) => p < PASS_MARK).sort((a, b) => a[1] - b[1]);
  return {
    exam,
    average: round(average),
    median: round(sorted.length % 2 ? sorted[mid]! : (sorted[mid - 1]! + sorted[mid]!) / 2),
    highest: round(sorted.at(-1)!),
    lowest: round(sorted[0]!),
    /** ההפרש מהמבחן הקודם באותו מקצוע. */
    change: previous ? round(average - mean([...percentByStudent(grades, previous.id).values()])) : null,
    buckets: BUCKETS.map((b, i) => ({
      label: b.label,
      count: sorted.filter((p) => p >= b.min && (i === 0 || p < BUCKETS[i - 1]!.min)).length,
    })),
    needHelp: failed.map(([id, p]) => ({ id, percent: round(p) })),
    missing: studentIds.filter((id) => !scores.has(id)),
  };
}

/** משפט אחד שאומר מה כדאי לעשות. */
export function examAdvice(a: NonNullable<ReturnType<typeof analyzeExam>>): string {
  const share = a.needHelp.length / a.exam.count;
  if (share >= 1 / 3) return "שליש מהכיתה או יותר מתחת ל-60. כדאי לחזור על החומר עם כולם.";
  if (a.average - a.median <= -5) return "רוב הכיתה הצליחה, וכמה ציונים נמוכים הורידו את הממוצע. כדאי חיזוק אישי.";
  if (a.needHelp.length) return "רוב הכיתה הבינה את החומר. כדאי חיזוק אישי למי שמתחת ל-60.";
  if (a.average >= 90) return "הכיתה שולטת בחומר. אפשר להתקדם.";
  return "כל הכיתה עברה. אפשר להתקדם, עם חזרה קצרה.";
}

/** מתאים שם שזוהה בצילום לתלמיד. רק כשיש התאמה אחת ויחידה, כדי לא לשייך ציון לתלמיד אחר. */
export function matchStudentByName(name: string, students: { id: string; name: string }[]): string | null {
  const words = (s: string) => s.replace(/["'״׳.,-]/g, " ").split(/\s+/).filter(Boolean);
  const target = words(name);
  if (!target.length) return null;
  const same = (a: string[], b: string[]) => a.length === b.length && a.every((w) => b.includes(w));
  const inside = (a: string[], b: string[]) => a.every((w) => b.includes(w));
  const exact = students.filter((s) => same(words(s.name), target));
  const hits = exact.length ? exact : students.filter((s) => inside(target, words(s.name)) || inside(words(s.name), target));
  return hits.length === 1 ? hits[0]!.id : null;
}
