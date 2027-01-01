import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useMemo, useState } from "react";
import { ArrowRight, Check, ChevronDown, Copy, Loader2, MessageCircle, Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { HebrewDateInput } from "@/components/hebrew-date-input";
import { StudentOrderControl } from "@/components/student-order-control";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useNameFormat } from "@/hooks/use-name-format";
import { useStudentOrder } from "@/hooks/use-student-order";
import { getClass } from "@/lib/classes.functions";
import { hebrewDateWithWeekday } from "@/lib/hebrew-date";
import { isoOf } from "@/lib/hebrew-months";
import { HOMEWORK_TYPES, HOMEWORK_TYPE_LABELS, homeworkProgress, reminderText, type Homework, type HomeworkType } from "@/lib/homework";
import { deleteHomework, listHomework, saveHomework, setHomeworkSubmitted } from "@/lib/homework.functions";
import { orderedLabel, type OrderableStudent } from "@/lib/student-order";
import { listStudents } from "@/lib/students.functions";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/homework/$classId")({
  component: HomeworkPage,
  head: () => ({
    meta: [
      { title: "שיעורי בית ומטלות · הכיתה שלי" },
      { name: "description", content: "מעקב הגשת שיעורי בית ומטלות לכל תלמיד, עם תזכורת מוכנה לשליחה." },
      { name: "robots", content: "noindex" },
    ],
  }),
});

type Draft = { id?: string; title: string; subject: string; type: HomeworkType; dueDate: string; description: string };
type ListData = { ready: boolean; items: Homework[] };
const NO_STUDENTS: OrderableStudent[] = [];
const errorText = (e: unknown) => (e instanceof Error ? e.message : "הפעולה נכשלה. נסה שוב.");

function newDraft(): Draft {
  const due = new Date();
  due.setDate(due.getDate() + (due.getDay() === 5 ? 2 : 1)); // ביום שישי: ליום ראשון, לא לשבת
  return { title: "", subject: "", type: "homework", dueDate: isoOf(due), description: "" };
}

function HomeworkPage() {
  const { classId } = Route.useParams();
  const qc = useQueryClient();
  const getCls = useServerFn(getClass);
  const studentsFn = useServerFn(listStudents);
  const listFn = useServerFn(listHomework);
  const saveFn = useServerFn(saveHomework);
  const deleteFn = useServerFn(deleteHomework);
  const submitFn = useServerFn(setHomeworkSubmitted);
  const [nameFormat] = useNameFormat();
  const [openId, setOpenId] = useState<string | null>(null);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [toDelete, setToDelete] = useState<Homework | null>(null);

  const key = ["homework", classId];
  const cls = useQuery({ queryKey: ["class", classId], queryFn: () => getCls({ data: { id: classId } }) });
  const students = useQuery({ queryKey: ["students", classId], queryFn: () => studentsFn({ data: { classId } }) });
  const homework = useQuery<ListData>({ queryKey: key, queryFn: () => listFn({ data: { classId } }) });
  const order = useStudentOrder<OrderableStudent>(students.data ?? NO_STUDENTS);
  const ids = useMemo(() => order.ordered.map((s) => s.id), [order.ordered]);
  const today = isoOf(new Date());

  const save = useMutation({
    mutationFn: (d: Draft) => saveFn({ data: { ...d, classId } }),
    onSuccess: () => { setDraft(null); toast.success("נשמר"); return qc.invalidateQueries({ queryKey: key }); },
    onError: (e) => toast.error(errorText(e)),
  });
  const remove = useMutation({
    mutationFn: (id: string) => deleteFn({ data: { id } }),
    onSuccess: () => { toast.success("נמחק"); return qc.invalidateQueries({ queryKey: key }); },
    onError: (e) => toast.error(errorText(e)),
  });
  const mark = useMutation({
    mutationKey: ["homework-mark", classId],
    mutationFn: (v: { assignmentId: string; studentIds: string[]; submitted: boolean }) => submitFn({ data: v }),
    onMutate: async (v) => {
      await qc.cancelQueries({ queryKey: key });
      qc.setQueryData<ListData>(key, (d) => d && {
        ...d,
        items: d.items.map((h) => h.id !== v.assignmentId ? h : {
          ...h,
          submitted: v.submitted
            ? [...new Set([...h.submitted, ...v.studentIds])]
            : h.submitted.filter((id) => !v.studentIds.includes(id)),
        }),
      });
    },
    onError: (e) => toast.error(errorText(e)),
    // כמה סימונים מהירים: מרעננים רק אחרי האחרון, כדי שתשובה ישנה לא תמחק סימון חדש.
    onSettled: () => {
      if (qc.isMutating({ mutationKey: ["homework-mark", classId] }) === 1) void qc.invalidateQueries({ queryKey: key });
    },
  });

  const reminder = (h: Homework) => {
    const done = new Set(h.submitted);
    return reminderText(h, h.submitted.length ? order.ordered.filter((s) => !done.has(s.id)).map((s) => s.name) : []);
  };
  const items = homework.data?.items ?? [];

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <Link to="/classes/$classId" params={{ classId }} className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:underline">
        <ArrowRight className="h-4 w-4" aria-hidden /> חזרה לכיתה {cls.data?.name ?? ""}
      </Link>
      <div className="flex items-center justify-between gap-2">
        <h1 className="text-2xl font-bold">שיעורי בית ומטלות</h1>
        {homework.data?.ready && (
          <Button onClick={() => setDraft(newDraft())}><Plus className="ms-1 h-4 w-4" aria-hidden /> מטלה חדשה</Button>
        )}
      </div>

      {homework.isLoading || students.isLoading ? (
        <div className="flex justify-center py-12" role="status" aria-label="טוען"><Loader2 className="h-6 w-6 animate-spin text-muted-foreground" /></div>
      ) : homework.isError || students.isError ? (
        <div className="space-y-3 py-12 text-center">
          <p className="text-sm text-muted-foreground">לא הצלחנו לטעון את המטלות. בדקו את החיבור ונסו שוב.</p>
          <Button variant="outline" onClick={() => { void homework.refetch(); void students.refetch(); }}>ניסיון נוסף</Button>
        </div>
      ) : !homework.data?.ready ? (
        <div className="space-y-2 rounded-xl border bg-card p-6 text-center">
          <p className="font-bold">המסך עוד לא הופעל</p>
          <p className="text-sm text-muted-foreground">
            צריך להריץ פעם אחת את הקובץ <code dir="ltr">docs/sql/2027-01-01-homework.sql</code> בעורך ה-SQL של Lovable Cloud, ואז לרענן את הדף.
          </p>
        </div>
      ) : items.length === 0 ? (
        <p className="py-12 text-center text-sm text-muted-foreground">עוד אין מטלות. "מטלה חדשה" פותחת את הראשונה.</p>
      ) : (
        <ul className="space-y-3">
          {items.map((h) => {
            const p = homeworkProgress(h.submitted, ids);
            const open = openId === h.id;
            const done = new Set(h.submitted);
            const missing = ids.filter((id) => !done.has(id));
            return (
              <li key={h.id} className="rounded-xl border bg-card">
                <button type="button" aria-expanded={open} onClick={() => setOpenId(open ? null : h.id)} className="w-full space-y-2 p-4 text-start">
                  <span className="flex items-start justify-between gap-2">
                    <span className="min-w-0">
                      <span className="block font-bold">{h.title}</span>
                      <span className="block text-xs text-muted-foreground">
                        {[HOMEWORK_TYPE_LABELS[h.type], h.subject, hebrewDateWithWeekday(h.due_date)].filter(Boolean).join(" · ")}
                        {h.due_date < today && missing.length > 0 && <span className="font-bold text-red-700 dark:text-red-400"> · עבר המועד</span>}
                      </span>
                    </span>
                    <span className="flex shrink-0 items-center gap-1 text-sm tabular-nums">
                      {p.done} מתוך {p.total}
                      <ChevronDown className={cn("h-4 w-4 transition-transform", open && "rotate-180")} aria-hidden />
                    </span>
                  </span>
                  <Progress value={p.percent} aria-label={`${p.percent}% הגישו`} />
                </button>
                {open && (
                  <div className="space-y-3 border-t p-4">
                    {h.description && <p className="whitespace-pre-wrap text-sm">{h.description}</p>}
                    <StudentOrderControl order={order} />
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                      {order.ordered.map((s) => {
                        const on = done.has(s.id);
                        return (
                          <button
                            key={s.id} type="button" aria-pressed={on}
                            onClick={() => mark.mutate({ assignmentId: h.id, studentIds: [s.id], submitted: !on })}
                            className={cn(
                              "flex min-h-11 items-center justify-between rounded-lg border px-3 text-sm",
                              on && "border-emerald-300 bg-emerald-100 text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950 dark:text-emerald-200",
                            )}
                          >
                            <span className="truncate">{orderedLabel(s, order.by, nameFormat)}</span>
                            {on ? <span className="flex items-center gap-1 font-bold"><Check className="h-4 w-4" aria-hidden /> הגיש</span> : <span className="text-muted-foreground">לא הגיש</span>}
                          </button>
                        );
                      })}
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {missing.length > 0 && (
                        <Button variant="outline" size="sm" onClick={() => mark.mutate({ assignmentId: h.id, studentIds: missing, submitted: true })}>
                          <Check className="ms-1 h-4 w-4" aria-hidden /> השאר הגישו ({missing.length})
                        </Button>
                      )}
                      <Button variant="outline" size="sm" onClick={() => {
                        navigator.clipboard.writeText(reminder(h)).then(() => toast.success("התזכורת הועתקה"), () => toast.error("ההעתקה נכשלה"));
                      }}>
                        <Copy className="ms-1 h-4 w-4" aria-hidden /> העתקת תזכורת
                      </Button>
                      <Button variant="outline" size="sm" asChild>
                        {/* בהודעה קבוצתית אין שמות של תלמידים שלא הגישו. */}
                        <a href={`https://wa.me/?text=${encodeURIComponent(reminderText(h))}`} target="_blank" rel="noopener noreferrer">
                          <MessageCircle className="ms-1 h-4 w-4" aria-hidden /> וואטסאפ בלי שמות
                        </a>
                      </Button>
                      <Button variant="ghost" size="sm" onClick={() => setDraft({ id: h.id, title: h.title, subject: h.subject, type: h.type, dueDate: h.due_date, description: h.description })}>
                        <Pencil className="ms-1 h-4 w-4" aria-hidden /> עריכה
                      </Button>
                      <Button variant="ghost" size="sm" className="text-destructive" onClick={() => setToDelete(h)}>
                        <Trash2 className="ms-1 h-4 w-4" aria-hidden /> מחיקה
                      </Button>
                    </div>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}

      <Dialog open={!!draft} onOpenChange={(o) => { if (!o) setDraft(null); }}>
        <DialogContent dir="rtl" className="max-h-[90vh] overflow-y-auto">
          <DialogHeader><DialogTitle>{draft?.id ? "עריכת מטלה" : "מטלה חדשה"}</DialogTitle></DialogHeader>
          {draft && (
            <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); save.mutate(draft); }}>
              <div><Label htmlFor="hw-title">מה צריך לעשות</Label>
                <Input id="hw-title" required maxLength={200} value={draft.title} onChange={(e) => setDraft({ ...draft, title: e.target.value })} /></div>
              <div className="grid grid-cols-2 gap-3">
                <div><Label htmlFor="hw-subject">מקצוע</Label>
                  <Input id="hw-subject" maxLength={80} value={draft.subject} onChange={(e) => setDraft({ ...draft, subject: e.target.value })} /></div>
                <div><Label htmlFor="hw-type">סוג</Label>
                  <Select dir="rtl" value={draft.type} onValueChange={(v) => setDraft({ ...draft, type: v as HomeworkType })}>
                    <SelectTrigger id="hw-type"><SelectValue /></SelectTrigger>
                    <SelectContent>{HOMEWORK_TYPES.map((t) => <SelectItem key={t} value={t}>{HOMEWORK_TYPE_LABELS[t]}</SelectItem>)}</SelectContent>
                  </Select></div>
              </div>
              <HebrewDateInput label="מועד הגשה" value={draft.dueDate} onChange={(dueDate) => setDraft({ ...draft, dueDate })} />
              <div><Label htmlFor="hw-desc">פרטים (לא חובה)</Label>
                <Textarea id="hw-desc" maxLength={2000} value={draft.description} onChange={(e) => setDraft({ ...draft, description: e.target.value })} /></div>
              <Button type="submit" className="w-full" disabled={save.isPending || !draft.title.trim() || !draft.dueDate}>{save.isPending ? "שומר…" : "שמירה"}</Button>
            </form>
          )}
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!toDelete} onOpenChange={(o) => { if (!o) setToDelete(null); }}>
        <AlertDialogContent dir="rtl">
          <AlertDialogHeader>
            <AlertDialogTitle>למחוק את "{toDelete?.title}"?</AlertDialogTitle>
            <AlertDialogDescription>גם סימוני ההגשה של המטלה יימחקו. אי אפשר לשחזר.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>ביטול</AlertDialogCancel>
            <AlertDialogAction onClick={() => { if (toDelete) remove.mutate(toDelete.id); }}>מחיקה</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
