import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useMemo, useState } from "react";
import { ArrowRight, ChevronLeft, ChevronRight, Loader2, Printer } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { StudentOrderControl } from "@/components/student-order-control";
import { useNameFormat } from "@/hooks/use-name-format";
import { useStudentOrder } from "@/hooks/use-student-order";
import { attendanceRate, buildAttendanceReport, type AttendanceCounts } from "@/lib/attendance-report";
import { getClass } from "@/lib/classes.functions";
import { hebMonthBounds, hebMonthLabel, hebMonthOf, isoOf, nextHebMonth, prevHebMonth } from "@/lib/hebrew-months";
import { escapeHtml, printHtml } from "@/lib/print-html";
import { orderedLabel, type OrderableStudent } from "@/lib/student-order";
import { listStudents } from "@/lib/students.functions";
import { listAttendanceRange } from "@/lib/tracking.functions";

export const Route = createFileRoute("/_authenticated/attendance-report/$classId")({
  component: AttendanceReportPage,
  head: () => ({
    meta: [
      { title: "דוח נוכחות חודשי · הכיתה שלי" },
      { name: "description", content: "סיכום נוכחות, איחורים וחיסורים לכל תלמיד לפי חודש עברי, מוכן להדפסה." },
      { name: "robots", content: "noindex" },
    ],
  }),
});

const COLUMNS: { key: keyof AttendanceCounts; label: string }[] = [
  { key: "present", label: "נוכח" },
  { key: "late", label: "איחור" },
  { key: "absent", label: "נעדר" },
  { key: "excused", label: "מוצדק" },
];
const NO_STUDENTS: OrderableStudent[] = [];
const percent = (rate: number | null) => (rate === null ? "אין נתונים" : `${rate}%`);

function AttendanceReportPage() {
  const { classId } = Route.useParams();
  const getCls = useServerFn(getClass);
  const studentsFn = useServerFn(listStudents);
  const rangeFn = useServerFn(listAttendanceRange);
  const [month, setMonth] = useState(() => hebMonthOf(new Date()));
  const [nameFormat] = useNameFormat();

  const { from, to } = useMemo(() => {
    const b = hebMonthBounds(month);
    return { from: isoOf(b.start), to: isoOf(b.end) };
  }, [month]);
  const isLatest = to >= isoOf(new Date());

  const cls = useQuery({ queryKey: ["class", classId], queryFn: () => getCls({ data: { id: classId } }) });
  const students = useQuery({ queryKey: ["students", classId], queryFn: () => studentsFn({ data: { classId } }) });
  const rows = useQuery({
    queryKey: ["attendance-range", classId, from, to],
    queryFn: () => rangeFn({ data: { classId, from, to } }),
  });

  const order = useStudentOrder<OrderableStudent>(students.data ?? NO_STUDENTS);
  const report = useMemo(
    () => buildAttendanceReport(order.ordered.map((s) => s.id), rows.data ?? []),
    [order.ordered, rows.data],
  );
  const label = hebMonthLabel(month);
  const failed = students.isError || rows.isError;
  const loading = students.isLoading || rows.isLoading;

  const print = () => {
    const body = `<h1>דוח נוכחות · ${escapeHtml(label)}</h1>
      <p>${escapeHtml(cls.data?.name ?? "")} · ${report.days} ימים שסומנו · נוכחות כיתתית ${percent(report.rate)}</p>
      <table><thead><tr><th class="name">תלמיד</th>${COLUMNS.map((c) => `<th>${c.label}</th>`).join("")}<th>אחוז נוכחות</th></tr></thead><tbody>
      ${order.ordered.map((s) => {
        const c = report.byStudent.get(s.id)!;
        return `<tr><td class="name">${escapeHtml(orderedLabel(s, order.by, nameFormat))}</td>${COLUMNS.map((x) => `<td>${c[x.key]}</td>`).join("")}<td>${percent(attendanceRate(c))}</td></tr>`;
      }).join("")}</tbody></table>`;
    if (!printHtml(`דוח נוכחות ${label}`, body)) toast.error("ההדפסה לא זמינה בדפדפן הזה");
  };

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <Link to="/classes/$classId" params={{ classId }} className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:underline">
        <ArrowRight className="h-4 w-4" aria-hidden /> חזרה לכיתה {cls.data?.name ?? ""}
      </Link>
      <div className="flex items-center justify-between gap-2">
        <h1 className="text-2xl font-bold">דוח נוכחות חודשי</h1>
        <Button variant="outline" onClick={print} disabled={loading || failed || report.days === 0}>
          <Printer className="ms-1 h-4 w-4" aria-hidden /> הדפסה
        </Button>
      </div>

      <div className="flex items-center justify-between rounded-xl border bg-card p-2">
        <Button variant="outline" size="icon" aria-label="חודש קודם" onClick={() => setMonth(prevHebMonth)}><ChevronRight className="h-5 w-5" /></Button>
        <span className="text-lg font-bold" aria-live="polite">{label}</span>
        <Button variant="outline" size="icon" aria-label="חודש הבא" disabled={isLatest} onClick={() => setMonth(nextHebMonth)}><ChevronLeft className="h-5 w-5" /></Button>
      </div>

      {failed ? (
        <div className="space-y-3 py-12 text-center">
          <p className="text-sm text-muted-foreground">לא הצלחנו לטעון את הדוח. בדקו את החיבור ונסו שוב.</p>
          <Button variant="outline" onClick={() => { void students.refetch(); void rows.refetch(); }}>ניסיון נוסף</Button>
        </div>
      ) : loading ? (
        <div className="flex justify-center py-12" role="status" aria-label="טוען"><Loader2 className="h-6 w-6 animate-spin text-muted-foreground" /></div>
      ) : report.days === 0 ? (
        <p className="py-12 text-center text-sm text-muted-foreground">לא סומנה נוכחות בחודש הזה.</p>
      ) : (
        <>
          <Card><CardContent className="grid grid-cols-3 gap-2 py-4 text-center">
            {[[percent(report.rate), "נוכחות כיתתית"], [report.days, "ימים שסומנו"], [report.totals.absent, "חיסורים"]].map(([v, l]) => (
              <div key={l}><p className="text-2xl font-bold tabular-nums">{v}</p><p className="text-xs text-muted-foreground">{l}</p></div>
            ))}
          </CardContent></Card>
          <StudentOrderControl order={order} />
          <div className="overflow-x-auto rounded-xl border bg-card">
            <table className="w-full text-sm">
              <thead className="border-b bg-muted/50 text-xs">
                <tr>
                  <th scope="col" className="p-2 text-start">תלמיד</th>
                  {COLUMNS.map((c) => <th key={c.key} scope="col" className="p-2 text-center">{c.label}</th>)}
                  <th scope="col" className="p-2 text-center">אחוז</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {order.ordered.map((s) => {
                  const c = report.byStudent.get(s.id)!;
                  const rate = attendanceRate(c);
                  return (
                    <tr key={s.id}>
                      <th scope="row" className="p-2 text-start font-medium">{orderedLabel(s, order.by, nameFormat)}</th>
                      {COLUMNS.map((x) => <td key={x.key} className="p-2 text-center tabular-nums">{c[x.key] || <span className="text-muted-foreground">0</span>}</td>)}
                      <td className={`p-2 text-center font-bold tabular-nums ${rate !== null && rate < 85 ? "text-red-700 dark:text-red-400" : ""}`}>{rate === null ? "·" : `${rate}%`}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <p className="text-xs text-muted-foreground">האחוז: ימים של נוכחות או איחור, מתוך הימים שסומנו לתלמיד. מתחת ל-85% מודגש באדום.</p>
        </>
      )}
    </div>
  );
}
