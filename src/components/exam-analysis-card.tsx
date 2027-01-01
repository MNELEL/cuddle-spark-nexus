import { useMemo, useState } from "react";
import { ClipboardList } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { analyzeExam, examAdvice, listExams, type GradeLike } from "@/lib/exam-stats";
import { hebrewDate } from "@/lib/hebrew-date";

/** ניתוח מבחן: ממוצע, חציון, התפלגות ומי צריך חיזוק. */
export function ExamAnalysisCard({ grades, students }: { grades: GradeLike[]; students: { id: string; name: string }[] }) {
  const exams = useMemo(() => listExams(grades), [grades]);
  const [picked, setPicked] = useState("");
  const examId = exams.some((e) => e.id === picked) ? picked : exams[0]?.id;
  const a = useMemo(() => (examId ? analyzeExam(grades, examId, students.map((s) => s.id)) : null), [grades, examId, students]);
  const nameOf = (id: string) => students.find((s) => s.id === id)?.name ?? "תלמיד שעזב";
  const most = Math.max(1, ...(a?.buckets.map((b) => b.count) ?? []));

  return (
    <Card>
      <CardHeader><CardTitle className="flex items-center gap-2 text-base">
        <ClipboardList className="h-4 w-4 text-primary" aria-hidden /> ניתוח מבחן
      </CardTitle></CardHeader>
      <CardContent className="space-y-4">
        {!a ? (
          <p className="text-sm text-muted-foreground">הניתוח יופיע כשיהיו ציונים של שלושה תלמידים לפחות באותו מקצוע ובאותו יום.</p>
        ) : (
          <>
            <Select dir="rtl" value={examId} onValueChange={setPicked}>
              <SelectTrigger aria-label="בחירת מבחן"><SelectValue /></SelectTrigger>
              <SelectContent>
                {exams.map((e) => <SelectItem key={e.id} value={e.id}>{e.subject} · {hebrewDate(e.date)} ({e.count})</SelectItem>)}
              </SelectContent>
            </Select>
            <p className="rounded-lg bg-primary/10 p-3 text-sm font-medium">{examAdvice(a)}</p>
            <dl className="grid grid-cols-3 gap-2 text-center sm:grid-cols-5">
              {([
                ["ממוצע", a.average], ["חציון", a.median], ["הגבוה", a.highest], ["הנמוך", a.lowest],
                ["מול הקודם", a.change === null ? "אין" : a.change > 0 ? `+${a.change}` : a.change],
              ] as const).map(([label, value]) => (
                <div key={label} className="flex flex-col-reverse">
                  <dt className="text-xs text-muted-foreground">{label}</dt>
                  <dd className="text-xl font-bold tabular-nums" dir="ltr">{value}</dd>
                </div>
              ))}
            </dl>
            <ul className="space-y-1.5" aria-label="התפלגות הציונים">
              {a.buckets.map((b) => (
                <li key={b.label} className="grid grid-cols-[6rem_1fr_2rem] items-center gap-2 text-sm">
                  <span>{b.label}</span>
                  <span className="h-3 overflow-hidden rounded-full bg-muted" aria-hidden>
                    <span className="block h-full rounded-full bg-primary" style={{ width: `${(b.count / most) * 100}%` }} />
                  </span>
                  <span className="text-end tabular-nums">{b.count}</span>
                </li>
              ))}
            </ul>
            {a.needHelp.length > 0 && (
              <p className="text-sm"><b>לחיזוק:</b> {a.needHelp.map((s) => `${nameOf(s.id)} (${s.percent})`).join(", ")}</p>
            )}
            {a.missing.length > 0 && (
              <p className="text-sm text-muted-foreground"><b>אין ציון:</b> {a.missing.map(nameOf).join(", ")}</p>
            )}
          </>
        )}
      </CardContent>
    </Card>
  );
}
