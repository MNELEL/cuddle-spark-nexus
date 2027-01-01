import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useRef, useState } from "react";
import { Bell, Check, Clock, FileCheck, Loader2, Plus, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Drawer, DrawerContent, DrawerDescription, DrawerHeader, DrawerTitle } from "@/components/ui/drawer";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { InstallAppCard } from "@/components/install-app-card";
import { StudentFileSheet } from "@/components/student-file-sheet";
import { StudentOrderControl } from "@/components/student-order-control";
import { useNameFormat } from "@/hooks/use-name-format";
import { useSessionUser } from "@/hooks/use-session-user";
import { useStudentOrder } from "@/hooks/use-student-order";
import { useOwnClasses, useTodayBoard } from "@/hooks/use-today-board";
import type { AttendanceStatus } from "@/lib/offline-queue";
import { getRecentClassIds, recordClassVisit } from "@/lib/recent-classes";
import { isoDate } from "@/lib/schedule-view";
import { orderedLabel, type OrderableStudent } from "@/lib/student-order";
import {
  agendaStatus, countStatuses, dayHeading, formatMinutes, nextStatus, PLUS_REASONS, savedBells,
} from "@/lib/today-screen";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/today")({
  component: TodayPage,
  head: () => ({
    meta: [
      { title: "היום · הכיתה שלי" },
      { name: "description", content: "נוכחות ונקודות בהקשה אחת, עם התאריך העברי והצלצול הבא. עובד גם בלי חיבור לאינטרנט." },
      { name: "robots", content: "noindex" },
    ],
  }),
});

const STATUS: Record<AttendanceStatus, { label: string; icon: typeof Check; cls: string }> = {
  present: { label: "נוכח", icon: Check, cls: "border-emerald-300 bg-emerald-100 text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950 dark:text-emerald-200" },
  absent: { label: "נעדר", icon: X, cls: "border-red-300 bg-red-100 text-red-900 dark:border-red-800 dark:bg-red-950 dark:text-red-200" },
  late: { label: "איחור", icon: Clock, cls: "border-amber-300 bg-amber-100 text-amber-900 dark:border-amber-800 dark:bg-amber-950 dark:text-amber-200" },
  excused: { label: "מוצדק", icon: FileCheck, cls: "border-sky-300 bg-sky-100 text-sky-900 dark:border-sky-800 dark:bg-sky-950 dark:text-sky-200" },
};
const LONG_PRESS_MS = 450;
const NO_STUDENTS: OrderableStudent[] = [];

/** מתעדכן לבד, וגם מיד כשחוזרים לאפליקציה אחרי שהטלפון היה נעול. */
function useNow() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const tick = () => setNow(new Date());
    const timer = setInterval(tick, 15_000);
    document.addEventListener("visibilitychange", tick);
    return () => { clearInterval(timer); document.removeEventListener("visibilitychange", tick); };
  }, []);
  return now;
}

function TodayPage() {
  const user = useSessionUser();
  const classes = useOwnClasses(user.id);
  const [picked, setPicked] = useState("");
  const list = classes.data ?? [];
  const current = list.find((c) => c.id === picked)
    ?? getRecentClassIds().map((id) => list.find((c) => c.id === id)).find(Boolean)
    ?? list[0];

  if (classes.isLoading) return <Spinner />;
  if (!current) {
    return (
      <div className="space-y-3 py-12 text-center">
        <p className="text-sm text-muted-foreground">
          {classes.isError ? "לא הצלחנו לטעון את הכיתות. בדקו את החיבור ונסו שוב." : "עוד אין כיתה פעילה."}
        </p>
        {classes.isError
          ? <Button variant="outline" onClick={() => void classes.refetch()}>ניסיון נוסף</Button>
          : <Button asChild><Link to="/classes">פתיחת כיתה</Link></Button>}
      </div>
    );
  }
  return (
    <TodayBoard
      key={current.id}
      classId={current.id}
      classPicker={list.length > 1 ? (
        <Select dir="rtl" value={current.id} onValueChange={(id) => { setPicked(id); recordClassVisit(id); }}>
          <SelectTrigger className="h-9 w-auto max-w-40 gap-2 border-primary-foreground/25 bg-transparent" aria-label="בחירת כיתה">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>{list.map((c) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}</SelectContent>
        </Select>
      ) : <span className="text-sm font-medium">{current.name}</span>}
    />
  );
}

function Spinner() {
  return (
    <div className="flex justify-center py-16" role="status" aria-label="טוען">
      <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
    </div>
  );
}

function TodayBoard({ classId, classPicker }: { classId: string; classPicker: React.ReactNode }) {
  const now = useNow();
  const date = isoDate(now);
  const heading = useMemo(() => dayHeading(new Date(`${date}T12:00:00`)), [date]);
  const board = useTodayBoard(classId, date);
  const order = useStudentOrder(board.students.data ?? NO_STUDENTS);
  const [nameFormat] = useNameFormat();
  const [bells] = useState(savedBells);
  const [menuFor, setMenuFor] = useState<OrderableStudent | null>(null);
  const [freeNote, setFreeNote] = useState("");
  const [fileFor, setFileFor] = useState<OrderableStudent | null>(null);

  const lessons = board.day.data?.lessons ?? [];
  const agenda = agendaStatus(bells.length ? bells : lessons, now);
  const ids = order.ordered.map((s) => s.id);
  const counts = countStatuses(ids, (id) => board.status.get(id));
  const failed = (board.students.isError && !board.students.data) || (board.day.isError && !board.day.data);
  const firstName = (s: OrderableStudent) => s.first_name?.trim() || s.name;
  const closeMenu = () => { setMenuFor(null); setFreeNote(""); };
  const choose = (run: (s: OrderableStudent) => void) => () => { if (menuFor) run(menuFor); closeMenu(); };

  return (
    <div className="mx-auto max-w-2xl space-y-3">
      <section className="rounded-2xl bg-primary p-4 text-primary-foreground">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-sm opacity-80">{heading.weekday} · {now.toLocaleDateString("he-IL")}</p>
            <h1 className="text-2xl font-bold leading-snug">{heading.hebrewDate}</h1>
          </div>
          {classPicker}
        </div>
        {(heading.parasha || heading.holidays.length > 0) && (
          <div className="mt-1 flex flex-wrap items-center gap-2 text-sm">
            {heading.parasha && <span className="opacity-80">{heading.parasha}</span>}
            {heading.holidays.map((h) => (
              <span key={h} className="rounded-full bg-accent px-2.5 py-0.5 text-xs font-bold text-accent-foreground">{h}</span>
            ))}
          </div>
        )}
        <Link to="/bell-schedule" className="mt-3 flex min-h-11 items-center gap-3 border-t border-primary-foreground/20 pt-3">
          <Bell className="h-5 w-5 shrink-0" aria-hidden="true" />
          <span className="min-w-0 flex-1">
            <span className="block truncate font-bold">
              {board.day.data?.closure
                ? `אין לימודים היום: ${board.day.data.closure}`
                : agenda.next?.label ?? (agenda.last ? "אין עוד פעילות היום" : "לא הוגדרו צלצולים")}
            </span>
            {agenda.last && <span className="block truncate text-xs opacity-80">קודם: {agenda.last.time} {agenda.last.label}</span>}
          </span>
          {agenda.next && agenda.minutesToNext !== null && !board.day.data?.closure && (
            <span className="shrink-0 text-end">
              <span className="block font-bold">בעוד {formatMinutes(agenda.minutesToNext)}</span>
              <span className="block text-xs tabular-nums opacity-80">{agenda.next.time}</span>
            </span>
          )}
        </Link>
      </section>

      {board.students.isLoading || board.day.isLoading ? <Spinner /> : failed ? (
        <div className="space-y-3 py-12 text-center">
          <p className="text-sm text-muted-foreground">לא הצלחנו לטעון את הכיתה. בדקו את החיבור ונסו שוב.</p>
          <Button variant="outline" onClick={() => { void board.students.refetch(); void board.day.refetch(); }}>ניסיון נוסף</Button>
        </div>
      ) : ids.length === 0 ? (
        <div className="space-y-3 py-12 text-center">
          <p className="text-sm text-muted-foreground">עוד אין תלמידים בכיתה.</p>
          <Button asChild><Link to="/classes/$classId" params={{ classId }} search={{ tab: "students" }}>הוספת תלמידים</Link></Button>
        </div>
      ) : (
        <>
          <section className="flex items-center gap-4 px-1" aria-label="סיכום נוכחות">
            {([["present", "נוכחים"], ["absent", "נעדרים"], ["late", "איחורים"]] as const).map(([key, label]) => (
              <div key={key} className="text-center">
                <p className="text-2xl font-bold leading-none tabular-nums">{counts[key]}</p>
                <p className="mt-1 text-xs text-muted-foreground">{label}</p>
              </div>
            ))}
            <div className="flex flex-1 justify-end">
              {counts.unmarked > 0 ? (
                <Button className="h-11" onClick={() => board.mark(ids.filter((id) => !board.status.has(id)), "present")}>
                  <Check className="ms-1 h-4 w-4" aria-hidden="true" />
                  {counts.unmarked === ids.length ? "כולם נוכחים" : `השאר נוכחים (${counts.unmarked})`}
                </Button>
              ) : (
                <span className="flex items-center gap-1 text-sm font-bold text-emerald-700 dark:text-emerald-400">
                  <Check className="h-4 w-4" aria-hidden="true" /> כולם סומנו
                </span>
              )}
            </div>
          </section>

          <p className="px-1 text-xs text-muted-foreground">
            הקשה על הסטטוס מחליפה אותו. + נותן נקודה, ולחיצה ארוכה עליו פותחת סיבות וחוסרים.
          </p>
          <StudentOrderControl order={order} />

          <ul className="divide-y rounded-2xl border bg-card">
            {order.ordered.map((s) => (
              <StudentRow
                key={s.id}
                label={orderedLabel(s, order.by, nameFormat)}
                father={order.by === "father" ? s.father_name?.trim() : undefined}
                status={board.status.get(s.id)}
                points={board.points.get(s.id) ?? 0}
                onOpen={() => setFileFor(s)}
                onCycle={() => board.mark([s.id], nextStatus(board.status.get(s.id)))}
                onPoint={() => board.give(s.id, firstName(s), PLUS_REASONS[0]!)}
                onMenu={() => setMenuFor(s)}
              />
            ))}
          </ul>

          <Button variant="ghost" asChild className="h-11 w-full">
            <Link to="/classes/$classId" params={{ classId }} search={{ tab: "day" }}>דירוג לפי שעות וימים קודמים</Link>
          </Button>
          <InstallAppCard />
        </>
      )}

      <Drawer open={!!menuFor} onOpenChange={(open) => { if (!open) closeMenu(); }}>
        <DrawerContent dir="rtl">
          <DrawerHeader className="text-start sm:text-start">
            <DrawerTitle>{menuFor?.name}</DrawerTitle>
            <DrawerDescription>נקודה עם סיבה, או רישום חוסר</DrawerDescription>
          </DrawerHeader>
          <div className="space-y-3 px-4 pb-[calc(1.5rem+env(safe-area-inset-bottom))]">
            <div className="flex flex-wrap gap-2">
              {PLUS_REASONS.map((r) => (
                <Button key={r} variant="outline" className="h-11" onClick={choose((s) => board.give(s.id, firstName(s), r))}>
                  <Plus className="ms-1 h-4 w-4" aria-hidden="true" />{r}
                </Button>
              ))}
            </div>
            <div className="flex flex-wrap gap-2 border-t pt-3">
              {([
                ["missing_writing", "", "חסר כלי כתיבה"],
                ["missing_books", "", "חסרים ספרים"],
                ["exceptional", "הגיע לא מוכן", "הגיע לא מוכן"],
                ["exceptional", "צריך להשקיע יותר", "צריך להשקיע יותר"],
                ["exceptional", "הפרעה בשיעור", "הפרעה בשיעור"],
              ] as const).map(([kind, note, label]) => (
                <Button key={label} variant="outline" className="h-11" onClick={choose((s) => board.addEvent({ studentId: s.id, kind, note }))}>
                  {label}
                </Button>
              ))}
            </div>
            <div className="space-y-2 border-t pt-3">
              <Input
                className="h-11" value={freeNote} onChange={(e) => setFreeNote(e.target.value)} maxLength={200}
                placeholder="משהו אחר במילים שלך" aria-label="משוב במילים שלך"
              />
              <div className="flex gap-2">
                <Button className="h-11 flex-1" disabled={!freeNote.trim()} onClick={choose((s) => board.give(s.id, firstName(s), freeNote.trim()))}>
                  <Plus className="ms-1 h-4 w-4" aria-hidden="true" />נקודה
                </Button>
                <Button
                  variant="outline" className="h-11 flex-1" disabled={!freeNote.trim()}
                  onClick={choose((s) => board.addEvent({ studentId: s.id, kind: "exceptional", note: freeNote.trim() }))}
                >
                  הערה בלי נקודה
                </Button>
              </div>
            </div>
          </div>
        </DrawerContent>
      </Drawer>
      {fileFor && (
        <StudentFileSheet
          open onOpenChange={(o) => { if (!o) setFileFor(null); }}
          classId={classId} studentId={fileFor.id} studentName={fileFor.name}
        />
      )}
    </div>
  );
}

function StudentRow({ label, father, status, points, onOpen, onCycle, onPoint, onMenu }: {
  label: string; father?: string; status?: AttendanceStatus; points: number;
  onOpen: () => void; onCycle: () => void; onPoint: () => void; onMenu: () => void;
}) {
  const current = status && STATUS[status];
  const Icon = current?.icon;
  return (
    <li className="flex min-h-[60px] items-center gap-2 py-1.5 pe-2 ps-3">
      <button type="button" onClick={onOpen} aria-label={`פתח תיק תלמיד: ${label}`} className="flex min-h-11 min-w-0 flex-1 flex-col justify-center text-start">
        <span className="w-full truncate text-[15px] font-semibold leading-tight">{label}</span>
        {father && <span className="w-full truncate text-xs text-muted-foreground">בן {father}</span>}
        {points > 0 && (
          <span className="text-xs font-medium text-emerald-700 dark:text-emerald-400">היום: <span dir="ltr">+{points}</span></span>
        )}
      </button>
      <button
        type="button" onClick={onCycle}
        aria-label={`נוכחות של ${label}: ${current?.label ?? "לא סומן"}. הקשה להחלפה`}
        className={cn(
          "flex h-11 w-[88px] shrink-0 select-none items-center justify-center gap-1 rounded-full border text-sm font-bold transition-colors",
          current?.cls ?? "border-dashed bg-background text-muted-foreground",
        )}
      >
        {Icon && <Icon className="h-4 w-4" aria-hidden="true" />}
        {current?.label ?? "סימון"}
      </button>
      <PointButton name={label} onTap={onPoint} onHold={onMenu} />
    </li>
  );
}

/** הקשה = נקודה. לחיצה ארוכה (או מקש התפריט במקלדת) = בחירת סיבה. */
function PointButton({ name, onTap, onHold }: { name: string; onTap: () => void; onHold: () => void }) {
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const held = useRef(false);
  const cancel = () => clearTimeout(timer.current);
  const hold = () => { if (!held.current) { held.current = true; onHold(); } };
  useEffect(() => cancel, []);
  return (
    <button
      type="button"
      aria-label={`נקודה ל${name}. לחיצה ארוכה לסיבות ולחוסרים`}
      onPointerDown={() => { held.current = false; cancel(); timer.current = setTimeout(hold, LONG_PRESS_MS); }}
      onPointerUp={cancel} onPointerLeave={cancel} onPointerCancel={cancel}
      onContextMenu={(e) => { e.preventDefault(); cancel(); hold(); }}
      onKeyDown={() => { held.current = false; }}
      onClick={() => { if (held.current) { held.current = false; return; } onTap(); }}
      className="flex h-11 w-11 shrink-0 select-none items-center justify-center rounded-full bg-primary/10 text-primary transition-colors [-webkit-touch-callout:none] active:bg-primary/25"
    >
      <Plus className="h-5 w-5" aria-hidden="true" />
    </button>
  );
}
