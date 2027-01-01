import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useMemo, useState } from "react";
import { recordClassVisit } from "@/lib/recent-classes";
import { getClass, getClassChain, setClassStatus } from "@/lib/classes.functions";
import { useClassFallbackRedirect } from "@/hooks/use-class-fallback";
import {
  listStudents, upsertStudent, deleteStudent,
  listRelations, createRelation, deleteRelation,
} from "@/lib/students.functions";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { HebrewDatePanel } from "@/components/hebrew-date-panel";
import { HebrewWeeksCard } from "@/components/hebrew-weeks-card";
import { useHebrewAnchor } from "@/components/hebrew-anchor";
import { DailyLogEditor } from "@/components/daily-log-editor";
import { ClassRangeExportCard } from "@/components/class-range-export";
import { ClassAnnouncementsBanner } from "@/components/class-announcements-banner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Card, CardContent } from "@/components/ui/card";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter,
} from "@/components/ui/dialog";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ClassTeacherName } from "@/components/class-teacher-name";
import { ClassLibraryStatus } from "@/components/class-library-status";
import { Skeleton } from "@/components/ui/skeleton";
import { ArrowRight, Heart, Ban, MoveHorizontal, Pencil, Plus, Trash2, FolderOpen, FileText, Sparkles, Trophy, Users, Library, Monitor, Upload, Printer, Copy, Dices, Globe2, Award, ScanText, TrendingUp, CalendarDays, Wand2, MessageSquare, MoreHorizontal, LayoutGrid, Pin, Search, Megaphone, ChevronUp, ChevronDown, ListOrdered, Check, ClipboardList } from "lucide-react";
import { useShowGregorian } from "@/lib/date-display";
import { toast } from "sonner";
import { copyList, printList } from "@/lib/print-list";
import { listClassProfiles } from "@/lib/student-profiles.functions";
import { buildHandoffPdfBlob, handoffPdfFilename } from "@/lib/pdf/handoff-report-pdf";
import { downloadPdfBlob } from "@/lib/pdf/pdf-builder";
import { SeatingGrid } from "@/components/seating-grid";
import { GroupsTab } from "@/components/groups-tab";
import { ImportExportBar } from "@/components/import-export";
import { TrackingTab } from "@/components/tracking-tab";
import { CrmTab } from "@/components/crm-tab";
import { listClassScoreInputs } from "@/lib/scoring.functions";
import { computeStudentScore } from "@/lib/performance-score";
import { ScoreBadge } from "@/components/score-badge";
import { StudentFileSheet } from "@/components/student-file-sheet";
import { LessonsTab } from "@/components/lessons-tab";
import { DayTrackingPanel } from "@/components/day-tracking-panel";
import { reorderStudents } from "@/lib/student-order.functions";
import { formatStudentName, NAME_FORMAT_LABEL, type NameFormat } from "@/lib/student-name";
import { useNameFormat } from "@/hooks/use-name-format";
import { SeatFillGrid } from "@/components/seat-fill-grid";
import { openCommandPalette } from "@/components/global-command-palette";
import { isValidClassId } from "@/lib/class-id-guard";
import { nextHebrewBirthday, daysUntilLabel, toHebrewDateLabel } from "@/lib/hebrew-date";
import { phoneHref, whatsappHref } from "@/lib/student-field-validation";

/* ---------------- Action grid (responsive toolbar) ---------------- */

function ActionBtn({ icon: Icon, label, variant = "outline" }: { icon: typeof Upload; label: string; variant?: "default" | "outline" }) {
  return (
    <Button
      variant={variant}
      size="sm"
      className="w-full justify-start whitespace-normal text-start leading-tight transition-all duration-200 hover:-translate-y-0.5 hover:shadow-sm focus-visible:ring-2 focus-visible:ring-ring motion-reduce:transition-none motion-reduce:hover:translate-y-0"
    >
      <Icon className="ms-1 h-4 w-4 shrink-0" />
      <span className="truncate">{label}</span>
    </Button>
  );
}

/** כל כלי הכיתה בתפריט אחד, בפינת כותרת הכיתה (במקום שורת כפתורים נפרדת). */
function ClassToolsMenu({ classId, onAddAnnouncement }: { classId: string; onAddAnnouncement: () => void }) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="secondary" size="sm">
          <MoreHorizontal className="ms-1 h-4 w-4" /> כלי הכיתה
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-60 text-right">
        <DropdownMenuLabel>ספרייה וחומרים</DropdownMenuLabel>
        <DropdownMenuItem asChild>
          <Link to="/ingest" search={{ classId }}><Upload className="ms-1 h-4 w-4" /> העלאה חכמה</Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <Link to="/resources"><Library className="ms-1 h-4 w-4" /> ספריית חומרי הוראה</Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <Link to="/weekly-schedule/$classId" params={{ classId }}><CalendarDays className="ms-1 h-4 w-4" /> מערכת שבועית</Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <Link to="/pacing/$classId" params={{ classId }}><ListOrdered className="ms-1 h-4 w-4" /> תכנון קצב שנתי</Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <Link to="/homework/$classId" params={{ classId }}><ClipboardList className="ms-1 h-4 w-4" /> שיעורי בית ומטלות</Link>
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuLabel>דוחות וקשר עם הורים</DropdownMenuLabel>
        <DropdownMenuItem asChild>
          <Link to="/attendance-report/$classId" params={{ classId }}><CalendarDays className="ms-1 h-4 w-4" /> דוח נוכחות חודשי</Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <Link to="/daily/$classId" params={{ classId }}><FileText className="ms-1 h-4 w-4" /> סיכום יומי</Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <Link to="/reports/$classId" params={{ classId }}><TrendingUp className="ms-1 h-4 w-4" /> דוחות כיתה</Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <Link to="/bulletins/$classId" params={{ classId }}><MessageSquare className="ms-1 h-4 w-4" /> עלון להורים</Link>
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem onClick={onAddAnnouncement}>
          <Megaphone className="ms-1 h-4 w-4" /> הודעה חשובה לכיתה
        </DropdownMenuItem>
        <DropdownMenuItem onClick={openCommandPalette}>
          <Search className="ms-1 h-4 w-4" /> חיפוש כלים…
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

/** שינוי סדר הלשוניות: חצים, ואיפוס לסדר המקורי. */
function TabOrderDialog({ order, onChange }: { order: ClassTab[]; onChange: (o: ClassTab[]) => void }) {
  const move = (i: number, d: -1 | 1) => {
    const j = i + d;
    if (j < 0 || j >= order.length) return;
    const n = [...order];
    [n[i], n[j]] = [n[j]!, n[i]!];
    onChange(n);
  };
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="ghost" size="icon" aria-label="שינוי סדר הלשוניות" title="סדר הלשוניות">
          <ListOrdered className="h-4 w-4" />
        </Button>
      </DialogTrigger>
      <DialogContent dir="rtl" className="sm:max-w-sm">
        <DialogHeader><DialogTitle>סדר הלשוניות</DialogTitle></DialogHeader>
        <ol className="space-y-1.5">
          {order.map((t, i) => (
            <li key={t} className="flex items-center justify-between gap-2 rounded-lg border px-3 py-2">
              <span className="text-sm font-medium">{TAB_LABEL[t]}</span>
              <span className="flex gap-1">
                <Button type="button" variant="ghost" size="icon" aria-label={`הזז את ${TAB_LABEL[t]} קדימה`} disabled={i === 0} onClick={() => move(i, -1)}>
                  <ChevronUp className="h-4 w-4" />
                </Button>
                <Button type="button" variant="ghost" size="icon" aria-label={`הזז את ${TAB_LABEL[t]} אחורה`} disabled={i === order.length - 1} onClick={() => move(i, 1)}>
                  <ChevronDown className="h-4 w-4" />
                </Button>
              </span>
            </li>
          ))}
        </ol>
        <Button type="button" variant="outline" size="sm" onClick={() => onChange([...CLASS_TABS])}>
          איפוס לסדר המקורי
        </Button>
      </DialogContent>
    </Dialog>
  );
}

/* קטע מתקפל: התוכן נטען רק כשפותחים, כדי שהמסך יישאר קל */
function Section({ title, children }: { title: string; children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <details
      className="rounded-2xl border bg-card/50"
      onToggle={(e) => setOpen((e.currentTarget as HTMLDetailsElement).open)}
    >
      <summary className="cursor-pointer select-none p-3 text-sm font-semibold focus-visible:outline focus-visible:outline-2 focus-visible:outline-ring">
        {title}
      </summary>
      <div className="p-3 pt-0">{open ? children : null}</div>
    </details>
  );
}

/* ---------------- Archive / year chain ---------------- */

function ArchivedBanner({ classId }: { classId: string }) {
  const setStatus = useServerFn(setClassStatus);
  const qc = useQueryClient();
  const restoreM = useMutation({
    mutationFn: () => setStatus({ data: { id: classId, status: "active" as const } }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["class", classId] });
      qc.invalidateQueries({ queryKey: ["classes"] });
      toast.success("הכיתה הוחזרה לפעילות");
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "שגיאה"),
  });
  return (
    <div className="flex flex-col gap-2 rounded-2xl border border-amber-500/40 bg-amber-500/10 p-4 sm:flex-row sm:items-center sm:justify-between">
      <p className="text-sm">
        כיתה זו בארכיון — הנתונים נשמרים לצפייה בלבד ולא ניתן לערוך אותם.
      </p>
      <Button size="sm" variant="outline" className="rounded-xl" disabled={restoreM.isPending} onClick={() => restoreM.mutate()}>
        החזר לפעילות
      </Button>
    </div>
  );
}

function YearChain({ classId }: { classId: string }) {
  const chainFn = useServerFn(getClassChain);
  const { data } = useQuery({
    queryKey: ["class-chain", classId],
    queryFn: () => chainFn({ data: { classId } }),
  });
  const prev = data?.previous ?? null;
  const nextList = data?.next ?? [];
  if (!prev && nextList.length === 0) return null;
  return (
    <div className="flex flex-wrap items-center gap-2 text-sm">
      {prev && (
        <Link
          to="/classes/$classId"
          params={{ classId: prev.id }}
          className="rounded-xl border px-3 py-1.5 text-muted-foreground transition-colors hover:text-primary"
        >
          שנה קודמת: {prev.name}{prev.academicYear ? ` · ${prev.academicYear}` : ""}
        </Link>
      )}
      {nextList.map((n) => (
        <Link
          key={n.id}
          to="/classes/$classId"
          params={{ classId: n.id }}
          className="rounded-xl border px-3 py-1.5 text-muted-foreground transition-colors hover:text-primary"
        >
          שנה הבאה: {n.name}{n.academicYear ? ` · ${n.academicYear}` : ""}
        </Link>
      ))}
    </div>
  );
}

type ClassSearch = { field?: string; tab?: string; sort?: string; page?: number };
const CLASS_TABS = ["students", "seating", "day", "more"] as const;
type ClassTab = (typeof CLASS_TABS)[number];
// כתובות ישנות ממשיכות לעבוד ומופנות למקום החדש של אותו תוכן
const LEGACY_TABS: Record<string, ClassTab> = {
  relations: "seating", groups: "students", tracking: "day", crm: "more", lessons: "more", "hebrew-dates": "more",
};
const normalizeTab = (t?: string | null): ClassTab | null => {
  if (!t) return null;
  if ((CLASS_TABS as readonly string[]).includes(t)) return t as ClassTab;
  return LEGACY_TABS[t] ?? null;
};
const START_TAB_KEY = "class-start-tab";
const TAB_ORDER_KEY = "class-tab-order";
const TAB_LABEL: Record<ClassTab, string> = { students: "תלמידים", seating: "סידור הושבה", day: "דשבורד יומי", more: "עוד" };
// סדר הלשוניות נשמר במכשיר; לשונית חסרה או לא מוכרת לא שוברת את המסך
const normalizeOrder = (raw: unknown): ClassTab[] => {
  const out: ClassTab[] = [];
  if (Array.isArray(raw)) for (const t of raw) { const n = normalizeTab(String(t)); if (n && !out.includes(n)) out.push(n); }
  for (const t of CLASS_TABS) if (!out.includes(t)) out.push(t);
  return out;
};

export const Route = createFileRoute("/_authenticated/classes/$classId")({
  component: ClassDetail,
  // המסננים והטאב נשמרים בכתובת עצמה, כדי שאפשר יהיה לשמור מצב, לשתף קישור
  // ולחזור אחורה בלי לאבד את החיפוש.
  validateSearch: (s: Record<string, unknown>): ClassSearch => ({
    field: typeof s.field === "string" ? s.field : undefined,
    tab: typeof s.tab === "string" ? s.tab : undefined,
    sort: typeof s.sort === "string" ? s.sort : undefined,
    page: Number.isFinite(Number(s.page)) && Number(s.page) > 1 ? Math.floor(Number(s.page)) : undefined,
  }),
  loader: async ({ params }) => {
    const { getClass } = await import("@/lib/classes.functions");
    try {
      const cls = await getClass({ data: { id: params.classId } });
      return { className: cls?.name ?? "כיתה" };
    } catch {
      return { className: "כיתה" };
    }
  },
  head: ({ loaderData, params }) => {
    const name = loaderData?.className ?? "כיתה";
    const url = `https://hakitasheli.lovable.app/classes/${params.classId}`;
    return {
      meta: [
        { title: `${name} · ניהול כיתה · הכיתה שלי` },
        { name: "description", content: `סידור הושבה, ציונים, התנהגות וקשר עם הורים עבור כיתה ${name} ב-״הכיתה שלי״.` },
        { property: "og:title", content: `${name} · ניהול כיתה · הכיתה שלי` },
        { property: "og:description", content: `סידור הושבה, ציונים, התנהגות וקשר עם הורים עבור כיתה ${name}.` },
        { property: "og:url", content: url },
        { name: "robots", content: "noindex, nofollow" },
      ],
      links: [{ rel: "canonical", href: url }],
    };
  },
});

type Student = {
  id: string; class_id: string; name: string; notes: string | null;
  height: "low" | "mid" | "high"; row_pref: "front" | "mid" | "back" | "any"; corner_pref: boolean;
  has_special_accommodation?: boolean; accommodation_note?: string | null;
  first_name?: string | null; last_name?: string | null;
  national_id?: string | null; birth_date?: string | null; address?: string | null;
  father_name?: string | null; father_id?: string | null; father_phone?: string | null;
  mother_name?: string | null; mother_id?: string | null; mother_phone?: string | null;
  seat_row?: number | null; seat_col?: number | null;
  sort_order?: number | null;
};

function ClassDetail() {
  const { classId } = Route.useParams();
  const search = Route.useSearch();
  const navigate = useNavigate({ from: Route.fullPath });
  const validClass = isValidClassId(classId);
  // Entering a class should immediately show the seating map — that is what the
  // teacher looks at first when walking into the room; the URL may override it.
  // מסך הפתיחה נשמר במכשיר. כתובת עם tab מפורש גוברת עליו.
  const [startTab, setStartTab] = useState<ClassTab | null>(null);
  useEffect(() => {
    let saved: string | null = null;
    try { saved = localStorage.getItem(START_TAB_KEY); } catch { /* אחסון חסום */ }
    setStartTab(normalizeTab(saved) ?? "seating");
  }, []);
  const [annOpen, setAnnOpen] = useState(false);
  const [tabOrder, setTabOrder] = useState<ClassTab[]>([...CLASS_TABS]);
  useEffect(() => {
    try {
      const raw = localStorage.getItem(TAB_ORDER_KEY);
      if (raw) setTabOrder(normalizeOrder(JSON.parse(raw)));
    } catch { /* אחסון חסום או ערך פגום */ }
  }, []);
  const saveTabOrder = (o: ClassTab[]) => {
    setTabOrder(o);
    try { localStorage.setItem(TAB_ORDER_KEY, JSON.stringify(o)); } catch { /* אחסון חסום */ }
  };
  const tab: ClassTab | null = normalizeTab(search.tab) ?? startTab;
  const makeStartTab = () => {
    if (!tab) return;
    try { localStorage.setItem(START_TAB_KEY, tab); } catch { /* אחסון חסום */ }
    setStartTab(tab);
    toast.success("מסך הפתיחה עודכן");
  };
  const { date: anchorDate } = useHebrewAnchor();
  const setTab = (t: string) =>
    void navigate({ search: (prev: ClassSearch) => ({ ...prev, tab: t }), replace: true });
  // טקסט החיפוש (שמות תלמידים) נשמר במסך בלבד ולא בכתובת הדף
  const [query, setQueryText] = useState("");
  const searchField: SearchField = (search.field && search.field in SEARCH_FIELDS)
    ? (search.field as SearchField)
    : "full_name";
  const setQuery = (q: string) => {
    // כל שינוי בסינון מאפס את הדף כדי שהמצב בכתובת יישאר מדויק
    setQueryText(q);
    void navigate({ search: (prev: ClassSearch) => ({ ...prev, page: undefined }), replace: true });
  };
  const setSearchField = (f: SearchField) =>
    void navigate({ search: (prev: ClassSearch) => ({ ...prev, field: f === "full_name" ? undefined : f, page: undefined }), replace: true });
  const sortKey: SortKey = (search.sort && search.sort in SORT_OPTIONS)
    ? (search.sort as SortKey)
    : "first_name";
  const setSortKey = (k: SortKey) =>
    void navigate({ search: (prev: ClassSearch) => ({ ...prev, sort: k === "first_name" ? undefined : k, page: undefined }), replace: true });
  const page = Math.max(1, search.page ?? 1);
  const setPage = (p: number) =>
    void navigate({ search: (prev: ClassSearch) => ({ ...prev, page: p > 1 ? p : undefined }), replace: true });
  useEffect(() => { if (validClass) recordClassVisit(classId); }, [classId, validClass]);
  const getC = useServerFn(getClass);
  const listS = useServerFn(listStudents);
  const listR = useServerFn(listRelations);
  const listInputs = useServerFn(listClassScoreInputs);

  const { data: cls, isLoading: clsLoading } = useQuery({ queryKey: ["class", classId], queryFn: () => getC({ data: { id: classId } }), enabled: validClass });
  const { data: students = [] } = useQuery({ queryKey: ["students", classId], queryFn: () => listS({ data: { classId } }), enabled: validClass });
  const { data: relations = [] } = useQuery({ queryKey: ["relations", classId], queryFn: () => listR({ data: { classId } }), enabled: validClass });
  const { data: scoreInputs } = useQuery({ queryKey: ["score-inputs", classId], queryFn: () => listInputs({ data: { classId } }), enabled: validClass });
  const isArchived = (cls as { status?: string } | undefined)?.status === "archived";
  const academicYear = (cls as { academic_year?: string | null } | undefined)?.academic_year ?? null;

  useClassFallbackRedirect(!validClass || (!clsLoading && !cls));

  if (!validClass || (!clsLoading && !cls)) {
    return (
      <div className="mx-auto max-w-lg py-16 text-center">
        <h1 className="font-display text-2xl font-bold">כיתה לא נמצאה</h1>
        <p className="mt-2 text-sm text-muted-foreground" role="status">
          הקישור שהגעת אליו אינו מפנה לכיתה קיימת או שאין לך הרשאה — מעבירים אותך אוטומטית למסך הראשי.
        </p>
        <Link to="/classes" className="mt-4 inline-flex">
          <Button variant="outline"><ArrowRight className="ms-1 h-4 w-4" /> חזרה לכיתות</Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl space-y-5">
      <div className="flex items-center gap-2">
        <Link to="/classes" className="text-sm text-muted-foreground hover:underline flex items-center gap-1">
          <ArrowRight className="h-4 w-4" /> חזרה לכיתות
        </Link>
      </div>
      {isArchived && <ArchivedBanner classId={classId} />}
      <div className="relative overflow-hidden rounded-2xl border bg-primary p-4 text-primary-foreground shadow-sm sm:p-6">
        {!isArchived && (
          <div className="absolute end-3 top-3 z-20">
            <ClassToolsMenu classId={classId} onAddAnnouncement={() => setAnnOpen(true)} />
          </div>
        )}
        <div className="relative z-10">
          {clsLoading ? (
            <div aria-busy="true" aria-label="טוען פרטי כיתה">
              <div aria-hidden="true">
                <Skeleton className="h-9 w-52 bg-primary-foreground/20" />
                <Skeleton className="mt-2 h-4 w-40 bg-primary-foreground/20" />
              </div>
            </div>
          ) : (
            <>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="font-display text-2xl font-bold tracking-tight sm:text-3xl">{cls?.name ?? "כיתה"}</h1>
                {academicYear && (
                  <Badge variant="secondary" className="font-mono-tabular">{academicYear}</Badge>
                )}
                {isArchived && <Badge variant="secondary">בארכיון · לצפייה בלבד</Badge>}
              </div>
              <p className="mt-1 text-sm text-primary-foreground/85 font-mono-tabular">
                {students.length} תלמידים
              </p>
              <div className="mt-1">
                <ClassTeacherName
                  classId={classId}
                  teacherName={cls?.teacher_name ?? null}
                  readOnly={isArchived}
                />
              </div>
            </>
          )}
        </div>
      </div>

      <ClassAnnouncementsBanner
        classId={classId}
        readOnly={isArchived}
        addOpen={annOpen}
        onAddOpenChange={setAnnOpen}
      />

      <YearChain classId={classId} />

      <Tabs value={tab ?? ""} onValueChange={setTab} dir="rtl">
        <div className="flex flex-wrap items-center gap-2">
          <TabsList className="h-auto flex-wrap">
            {tabOrder.map((t) => (
              <TabsTrigger key={t} value={t}>{TAB_LABEL[t]}</TabsTrigger>
            ))}
          </TabsList>
          <div className="ms-auto flex items-center">
            <TabOrderDialog order={tabOrder} onChange={saveTabOrder} />
            {tab && (
              <Button
                variant="ghost"
                size="icon"
                disabled={startTab === tab}
                onClick={makeStartTab}
                aria-label={startTab === tab ? "זה מסך הפתיחה של הכיתה" : "קבע את המסך הזה כמסך פתיחה"}
                title={startTab === tab ? "מסך הפתיחה" : "קבע כמסך פתיחה"}
              >
                <Pin className={`h-4 w-4 ${startTab === tab ? "fill-current" : ""}`} />
              </Button>
            )}
          </div>
        </div>

        {tab === null && <Skeleton className="mt-4 h-64 w-full" />}

        <TabsContent value="students" className="mt-4 space-y-4">
          <StudentsTab
            classId={classId}
            students={students as Student[]}
            scoreInputs={scoreInputs}
            query={query}
            searchField={searchField}
            onQueryChange={setQuery}
            onSearchFieldChange={setSearchField}
            sortKey={sortKey}
            onSortChange={setSortKey}
            page={page}
            onPageChange={setPage}
          />
          <Section title="קבוצות לימוד">
            <GroupsTab classId={classId} />
          </Section>
          <Section title="ייבוא וייצוא נתונים">
            <ImportExportBar classId={classId} mode="data" />
          </Section>
        </TabsContent>

        <TabsContent value="seating" className="mt-4 space-y-4">
          <SeatingGrid classId={classId} />
          <Section title={`אילוצי ישיבה (${relations.length})`}>
            <RelationsTab classId={classId} students={students as Student[]} relations={relations as never} />
          </Section>
          <Section title="סידורים שמורים">
            <ImportExportBar classId={classId} mode="seating" />
          </Section>
        </TabsContent>

        <TabsContent value="day" className="mt-4">
          {isArchived ? (
            <Card><CardContent className="py-8 text-center text-sm text-muted-foreground">
              הכיתה בארכיון, ולכן אי אפשר לתעד בה ימים חדשים. אפשר להחזיר אותה לפעילות מהכפתור שבראש הדף.
            </CardContent></Card>
          ) : (
            <DayTrackingPanel classId={classId} />
          )}
        </TabsContent>

        <TabsContent value="more" className="mt-4 space-y-3">
          <Section title="תזכורות, נקודות ודירוג הכיתה">
            <CrmTab classId={classId} />
          </Section>
          <Section title="חומרי הוראה מהספרייה">
            <ClassLibraryStatus classId={classId} />
          </Section>
          <Section title="ציונים ויעדים">
            <TrackingTab classId={classId} />
          </Section>
          <Section title="הקלטות שיעור">
            <LessonsTab classId={classId} />
          </Section>
          <Section title="תאריכים עבריים ודוחות טווח">
            <div className="space-y-4">
              <HebrewDatePanel editable />
              <DailyLogEditor classId={classId} />
              <ClassRangeExportCard classId={classId} />
              <HebrewWeeksCard date={anchorDate} />
            </div>
          </Section>
        </TabsContent>
      </Tabs>
    </div>
  );
}

/* ---------------- Students ---------------- */

const heightLabel = { low: "נמוך", mid: "בינוני", high: "גבוה" };
const rowLabel = { front: "קדמית", mid: "אמצעית", back: "אחורית", any: "לא משנה" };

/* ---- sorting ---- */

const SORT_OPTIONS = {
  manual: "סדר ידני",
  first_name: "שם פרטי",
  last_name: "שם משפחה",
  parent_name: "שם הורה",
  birthday: "יום הולדת קרוב",
  score: "ציון (גבוה→נמוך)",
  seat: "מקום ישיבה",
} as const;
type SortKey = keyof typeof SORT_OPTIONS;

function sortStorageKey(classId: string) { return `students-sort:${classId}`; }

/* ---- search field scope ---- */

const SEARCH_FIELDS = {
  full_name: "שם מלא",
  first_name: "שם פרטי",
  last_name: "שם משפחה",
} as const;
type SearchField = keyof typeof SEARCH_FIELDS;

function searchStorageKey(classId: string) { return `students-search-field:${classId}`; }

function matchesSearch(s: Student, field: SearchField, term: string): boolean {
  const t = term.trim().toLowerCase();
  if (!t) return true;
  const { first, last } = nameParts(s);
  const hay =
    field === "first_name" ? first :
    field === "last_name" ? last :
    (s.name ?? "");
  return hay.toLowerCase().includes(t);
}

function parentSortName(s: Student): string {
  return (s.father_name?.trim() || s.mother_name?.trim() || "");
}

/**
 * שם פרטי / שם משפחה למיון. אם העמודות ריקות (תלמידים שנוצרו לפני
 * הפיצול לשם פרטי ושם משפחה) נגזור אותם מהשם המלא, אחרת המיון
 * לפי שם משפחה היה יוצא זהה למיון לפי שם פרטי.
 */
function nameParts(s: Student): { first: string; last: string } {
  const parts = (s.name ?? "").trim().split(/\s+/).filter(Boolean);
  const first = s.first_name?.trim() || parts[0] || "";
  const last = s.last_name?.trim() || (parts.length > 1 ? parts.slice(1).join(" ") : "");
  return { first, last };
}

function sortStudents(
  students: Student[],
  key: SortKey,
  scoreOf: (id: string) => number | null,
): Student[] {
  const he = (a: string, b: string) => a.localeCompare(b, "he");
  const rows = [...students];
  switch (key) {
    case "manual":
      // סדר שנקבע ידנית; מי שעדיין בלי מקום (למשל תלמיד חדש) בסוף, לפי שם
      return rows.sort((a, b) => {
        const oa = a.sort_order ?? null;
        const ob = b.sort_order ?? null;
        if (oa == null && ob == null) return he(a.name, b.name);
        if (oa == null) return 1;
        if (ob == null) return -1;
        return oa - ob;
      });
    case "first_name":
      return rows.sort((a, b) => {
        const pa = nameParts(a); const pb = nameParts(b);
        return he(pa.first, pb.first) || he(pa.last, pb.last);
      });
    case "last_name":
      return rows.sort((a, b) => {
        const pa = nameParts(a); const pb = nameParts(b);
        // מי שאין לו שם משפחה יורד לסוף הרשימה
        if (!pa.last && !pb.last) return he(pa.first, pb.first);
        if (!pa.last) return 1;
        if (!pb.last) return -1;
        return he(pa.last, pb.last) || he(pa.first, pb.first);
      });
    case "parent_name":
      return rows.sort((a, b) => {
        const pa = parentSortName(a);
        const pb = parentSortName(b);
        // students with no parent name at all sink to the bottom
        if (!pa && !pb) return he(a.name, b.name);
        if (!pa) return 1;
        if (!pb) return -1;
        return he(pa, pb) || he(a.name, b.name);
      });
    case "birthday":
      return rows.sort((a, b) => {
        const da = nextHebrewBirthday(a.birth_date)?.daysUntil;
        const db = nextHebrewBirthday(b.birth_date)?.daysUntil;
        if (da == null && db == null) return he(a.name, b.name);
        if (da == null) return 1;
        if (db == null) return -1;
        return da - db;
      });
    case "score":
      return rows.sort((a, b) => {
        const sa = scoreOf(a.id);
        const sb = scoreOf(b.id);
        if (sa == null && sb == null) return he(a.name, b.name);
        if (sa == null) return 1;
        if (sb == null) return -1;
        return sb - sa;
      });
    case "seat":
      return rows.sort((a, b) => {
        const seated = (s: Student) => s.seat_row != null && s.seat_col != null;
        if (!seated(a) && !seated(b)) return he(a.name, b.name);
        if (!seated(a)) return 1;
        if (!seated(b)) return -1;
        return (a.seat_row! - b.seat_row!) || (a.seat_col! - b.seat_col!);
      });
  }
}

/* ---- upcoming Hebrew birthdays banner ---- */

function UpcomingBirthdays({ students }: { students: Student[] }) {
  const upcoming = students
    .map((s) => ({ s, b: nextHebrewBirthday(s.birth_date) }))
    .filter((x): x is { s: Student; b: NonNullable<ReturnType<typeof nextHebrewBirthday>> } =>
      !!x.b && x.b.daysUntil <= 14)
    .sort((a, b) => a.b.daysUntil - b.b.daysUntil);

  if (upcoming.length === 0) return null;
  return (
    <div className="rounded-2xl border border-amber-500/40 bg-amber-500/10 p-3">
      <p className="flex items-center gap-2 text-sm font-semibold">
        <CalendarDays className="h-4 w-4" /> ימי הולדת קרובים (14 הימים הבאים)
      </p>
      <ul className="mt-2 flex flex-wrap gap-2 text-xs">
        {upcoming.map(({ s, b }) => (
          <li key={s.id} className="rounded-lg border bg-background px-2 py-1">
            <span className="font-medium">{s.name}</span>
            <span className="text-muted-foreground"> · {b.hebrewLabel} · {daysUntilLabel(b.daysUntil)}</span>
            {b.age != null && <span className="text-muted-foreground"> · גיל {b.age}</span>}
          </li>
        ))}
      </ul>
    </div>
  );
}

function StudentsTab({
  classId, students, scoreInputs, query, searchField, onQueryChange, onSearchFieldChange,
  sortKey, onSortChange, page, onPageChange,
}: {
  classId: string; students: Student[];
  scoreInputs?: { grades: { student_id: string; value: number; max_value: number }[]; attendance: { student_id: string; status: string }[]; behavior: { student_id: string; points: number }[] };
  query: string;
  searchField: SearchField;
  onQueryChange: (q: string) => void;
  onSearchFieldChange: (f: SearchField) => void;
  sortKey: SortKey;
  onSortChange: (k: SortKey) => void;
  page: number;
  onPageChange: (p: number) => void;
}) {
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Student | null>(null);
  const [fileFor, setFileFor] = useState<Student | null>(null);
  const [nameFormat, setNameFormat] = useNameFormat();
  const qc = useQueryClient();
  const reorderFn = useServerFn(reorderStudents);
  // המיון נשמר בכתובת; ה-localStorage הוא ברירת מחדל בלבד כשאין פרמטר
  useEffect(() => {
    const saved = localStorage.getItem(sortStorageKey(classId));
    if (saved && saved in SORT_OPTIONS && saved !== "first_name" && sortKey === "first_name") {
      onSortChange(saved as SortKey);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [classId]);
  // ברירת מחדל מה-localStorage רק כשאין פרמטר בכתובת
  useEffect(() => {
    if (searchField !== "full_name") return;
    const savedField = localStorage.getItem(searchStorageKey(classId));
    if (savedField && savedField in SEARCH_FIELDS && savedField !== "full_name") {
      onSearchFieldChange(savedField as SearchField);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [classId]);
  const changeSort = (k: SortKey) => {
    onSortChange(k);
    localStorage.setItem(sortStorageKey(classId), k);
  };
  const changeSearchField = (f: SearchField) => {
    onSearchFieldChange(f);
    localStorage.setItem(searchStorageKey(classId), f);
  };
  const resetFilters = () => {
    onQueryChange("");
    changeSearchField("full_name");
    changeSort("first_name");
  };

  const scoreOf = (id: string) =>
    scoreInputs
      ? computeStudentScore(id, scoreInputs.grades, scoreInputs.attendance, scoreInputs.behavior)?.score ?? null
      : null;
  const sorted = useMemo(
    () => sortStudents(students.filter((s) => matchesSearch(s, searchField, query)), sortKey, scoreOf),
    [students, sortKey, scoreInputs, searchField, query],
  );
  const sample = sorted.slice(0, 3).map((s) => {
    const { first, last } = nameParts(s);
    return searchField === "first_name" ? first : searchField === "last_name" ? (last || "—") : (s.name ?? "");
  });
  const isDirty = query.trim().length > 0 || searchField !== "full_name" || sortKey !== "first_name";
  // סדר ידני: הזזה רק כשאין חיפוש פעיל, כדי שהמקום ברשימה יהיה ברור
  const manualActive = sortKey === "manual" && !query.trim() && searchField === "full_name";
  const reorderM = useMutation({
    mutationFn: (ids: string[]) => reorderFn({ data: { classId, orderedIds: ids } }),
    onMutate: async (ids: string[]) => {
      // עדכון מיידי במסך, ואז רענון מהשרת
      const pos = new Map(ids.map((id, i) => [id, i + 1]));
      qc.setQueryData(["students", classId], (old: unknown) =>
        Array.isArray(old) ? old.map((s: Student) => ({ ...s, sort_order: pos.get(s.id) ?? s.sort_order ?? null })) : old,
      );
    },
    onSettled: () => qc.invalidateQueries({ queryKey: ["students", classId] }),
    onError: (e) => toast.error(e instanceof Error ? e.message : "שמירת הסדר נכשלה"),
  });
  const moveStudent = (id: string, dir: "up" | "down") => {
    const ids = sorted.map((s) => s.id);
    const i = ids.indexOf(id);
    const j = dir === "up" ? i - 1 : i + 1;
    if (i < 0 || j < 0 || j >= ids.length) return;
    [ids[i], ids[j]] = [ids[j]!, ids[i]!];
    reorderM.mutate(ids);
  };
  const PAGE_SIZE = 25;
  const pageCount = Math.max(1, Math.ceil(sorted.length / PAGE_SIZE));
  const safePage = Math.min(Math.max(1, page), pageCount);
  const pageRows = sorted.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);
  const className = "רשימת תלמידים";
  const sortLabel = SORT_OPTIONS[sortKey];
  const printTitle = `${className} · מיון: ${sortLabel}`;
  const profilesFn = useServerFn(listClassProfiles);
  const handoffM = useMutation({
    mutationFn: async () => {
      const rows = await profilesFn({ data: { classId, forHandoffReport: true } });
      if (rows.length === 0) throw new Error("אין פרופילי תלמידים מתועדים");
      const blob = await buildHandoffPdfBlob("הכיתה", rows);
      downloadPdfBlob(blob, handoffPdfFilename("class"));
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "שגיאה"),
  });

  const doPrint = () => {
    if (!students.length) return toast.error("אין תלמידים");
    printList(printTitle, [{ title: printTitle, items: sorted.map((s) => s.name) }]);
  };
  const doCopy = async () => {
    if (!students.length) return toast.error("אין תלמידים");
    await navigator.clipboard.writeText(copyList([{ title: printTitle, items: sorted.map((s) => s.name) }]));
    toast.success("הועתק");
  };

  return (
    <div className="space-y-3">

      <div className="flex flex-wrap items-center gap-2">
        <div className="relative min-w-[200px] flex-1">
          <Search className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
          <Input
            id="students-search"
            type="search"
            aria-label="חיפוש תלמיד"
            className="h-9 rounded-xl ps-9 text-sm"
            placeholder={`חיפוש לפי ${SEARCH_FIELDS[searchField]}…`}
            value={query}
            onChange={(e) => onQueryChange(e.target.value)}
          />
        </div>
        <Select value={searchField} onValueChange={(v) => changeSearchField(v as SearchField)}>
          <SelectTrigger id="students-search-field" aria-label="שדה החיפוש" className="h-9 w-40 text-xs">
            <span className="me-1 text-muted-foreground">לפי:</span><SelectValue />
          </SelectTrigger>
          <SelectContent>
            {Object.entries(SEARCH_FIELDS).map(([k, label]) => (
              <SelectItem key={k} value={k} className="text-xs">{label}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={sortKey} onValueChange={(v) => changeSort(v as SortKey)}>
          <SelectTrigger id="students-sort" aria-label="מיון" className="h-9 w-44 text-xs">
            <span className="me-1 text-muted-foreground">מיון:</span><SelectValue />
          </SelectTrigger>
          <SelectContent>
            {Object.entries(SORT_OPTIONS).map(([k, label]) => (
              <SelectItem key={k} value={k} className="text-xs">{label}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Dialog open={open} onOpenChange={(o) => { setOpen(o); if (!o) setEditing(null); }}>
          <DialogTrigger asChild>
            <Button><Plus className="ms-1 h-4 w-4" /> הוסף תלמיד</Button>
          </DialogTrigger>
          <StudentDialog classId={classId} editing={editing} onClose={() => { setOpen(false); setEditing(null); }} />
        </Dialog>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="outline" size="icon" aria-label="פעולות נוספות על הרשימה" title="פעולות נוספות">
              <MoreHorizontal className="h-4 w-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-52 text-right">
            <DropdownMenuLabel>פעולות על הרשימה</DropdownMenuLabel>
            <DropdownMenuItem onClick={doPrint}>
              <Printer className="ms-1 h-4 w-4" /> הדפסת הרשימה
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => void doCopy()}>
              <Copy className="ms-1 h-4 w-4" /> העתקת שמות
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuLabel>תצוגת שם התלמיד</DropdownMenuLabel>
            {(Object.keys(NAME_FORMAT_LABEL) as NameFormat[]).map((f) => (
              <DropdownMenuItem key={f} onClick={() => setNameFormat(f)}>
                <Check className={`ms-1 h-4 w-4 ${nameFormat === f ? "" : "invisible"}`} /> {NAME_FORMAT_LABEL[f]}
              </DropdownMenuItem>
            ))}
            <DropdownMenuSeparator />
            <DropdownMenuItem disabled={handoffM.isPending} onClick={() => handoffM.mutate()}>
              <FileText className="ms-1 h-4 w-4" /> {handoffM.isPending ? "מכין…" : "מסמך מסירה PDF"}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      {isDirty && (
        <div className="flex flex-wrap items-center gap-2 text-xs" aria-live="polite">
          <span className="font-mono-tabular text-muted-foreground">{sorted.length} מתוך {students.length}</span>
          <Button variant="link" size="sm" className="h-auto p-0 text-xs" onClick={resetFilters}>
            איפוס סינון ומיון
          </Button>
        </div>
      )}
      {sortKey === "manual" && (
        <p className="text-xs text-muted-foreground" aria-live="polite">
          {manualActive
            ? "סדר ידני: השתמש בחצים ליד כל תלמיד כדי להזיז אותו."
            : "הזזת תלמידים זמינה כשאין חיפוש פעיל."}
        </p>
      )}
      {searchField === "last_name" && (
        <p className="text-xs text-muted-foreground">
          אם לתלמיד לא הוזן שם משפחה, המערכת גוזרת אותו מהמילים שאחרי השם הפרטי בשם המלא.
        </p>
      )}

      <UpcomingBirthdays students={students} />

      {students.length === 0 ? (
        <Card><CardContent className="py-10 text-center text-muted-foreground">אין תלמידים. הוסף את הראשון.</CardContent></Card>
      ) : sorted.length === 0 ? (
        <Card><CardContent className="flex flex-col items-center gap-3 py-10 text-center text-muted-foreground">
          <span>אין תלמידים התואמים לחיפוש בשדה ״{SEARCH_FIELDS[searchField]}״</span>
          <Button variant="outline" className="rounded-xl" onClick={resetFilters}>איפוס סינון</Button>
        </CardContent></Card>
      ) : (
        <div className="grid gap-2">
          {pageRows.map((s, i) => (
            <StudentRow key={s.id} student={s} scoreInputs={scoreInputs} nameFormat={nameFormat}
              move={manualActive ? (() => {
                const idx = (safePage - 1) * PAGE_SIZE + i;
                return { canUp: idx > 0, canDown: idx < sorted.length - 1, busy: reorderM.isPending, onMove: (d: "up" | "down") => moveStudent(s.id, d) };
              })() : undefined}
              onEdit={() => { setEditing(s); setOpen(true); }}
              onOpenFile={() => setFileFor(s)} />
          ))}
          {pageCount > 1 && (
            <div className="flex items-center justify-between gap-2 pt-1 text-xs" aria-live="polite">
              <Button
                variant="outline" size="sm" className="rounded-xl"
                disabled={safePage <= 1}
                onClick={() => onPageChange(safePage - 1)}
              >הקודם</Button>
              <span className="font-mono-tabular text-muted-foreground">
                עמוד {safePage} מתוך {pageCount}
              </span>
              <Button
                variant="outline" size="sm" className="rounded-xl"
                disabled={safePage >= pageCount}
                onClick={() => onPageChange(safePage + 1)}
              >הבא</Button>
            </div>
          )}
        </div>
      )}

      {fileFor && (
        <StudentFileSheet
          open={!!fileFor}
          onOpenChange={(o) => { if (!o) setFileFor(null); }}
          classId={classId}
          studentId={fileFor.id}
          studentName={fileFor.name}
        />
      )}
    </div>
  );
}

/* ---- compact personal details line on the student card ---- */

function PhoneLink({ label, phone }: { label: string; phone: string }) {
  const tel = phoneHref(phone);
  const wa = whatsappHref(phone);
  return (
    <span className="inline-flex items-center gap-1">
      <span className="text-muted-foreground">{label}:</span>
      {tel ? (
        <a href={`tel:${tel}`} className="font-mono-tabular hover:underline" onClick={(e) => e.stopPropagation()}>{phone}</a>
      ) : (
        <span className="font-mono-tabular">{phone}</span>
      )}
      {wa && (
        <a href={wa} target="_blank" rel="noopener noreferrer" aria-label={`וואטסאפ ל${label}`} className="text-emerald-600 hover:underline" onClick={(e) => e.stopPropagation()}>
          <MessageSquare className="h-3 w-3" />
        </a>
      )}
    </span>
  );
}

function StudentDetailsLine({ student }: { student: Student }) {
  const showGregorian = useShowGregorian();
  const bday = nextHebrewBirthday(student.birth_date);
  const hebLabel = toHebrewDateLabel(student.birth_date);
  const items: React.ReactNode[] = [];

  if (student.national_id?.trim()) {
    items.push(<span key="id"><span className="text-muted-foreground">ת.ז.:</span> <span className="font-mono-tabular">{student.national_id}</span></span>);
  }
  if (student.birth_date) {
    items.push(
      <span key="bd">
        <span className="text-muted-foreground">לידה:</span>{" "}
        <span>{hebLabel ?? student.birth_date}</span>
        {showGregorian && <span className="font-mono-tabular"> · {student.birth_date}</span>}
        {bday && <span className="text-amber-700 dark:text-amber-400"> · {daysUntilLabel(bday.daysUntil)}</span>}
      </span>,
    );
  }
  if (student.address?.trim()) {
    items.push(<span key="addr"><span className="text-muted-foreground">כתובת:</span> {student.address}</span>);
  }
  if (student.father_name?.trim()) {
    items.push(<span key="f"><span className="text-muted-foreground">אב:</span> {student.father_name}</span>);
  }
  if (student.father_phone?.trim()) {
    items.push(<PhoneLink key="fp" label="טל׳ אב" phone={student.father_phone} />);
  }
  if (student.mother_name?.trim()) {
    items.push(<span key="m"><span className="text-muted-foreground">אם:</span> {student.mother_name}</span>);
  }
  if (student.mother_phone?.trim()) {
    items.push(<PhoneLink key="mp" label="טל׳ אם" phone={student.mother_phone} />);
  }

  if (items.length === 0) return null;
  return (
    <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
      {items}
    </div>
  );
}

function StudentRow({
  student, onEdit, onOpenFile, scoreInputs, nameFormat = "first_last", move,
}: {
  student: Student; onEdit: () => void; onOpenFile: () => void;
  nameFormat?: NameFormat;
  move?: { canUp: boolean; canDown: boolean; busy: boolean; onMove: (d: "up" | "down") => void };
  scoreInputs?: { grades: { student_id: string; value: number; max_value: number }[]; attendance: { student_id: string; status: string }[]; behavior: { student_id: string; points: number }[] };
}) {
  const remove = useServerFn(deleteStudent);
  const qc = useQueryClient();
  const removeM = useMutation({
    mutationFn: () => remove({ data: { id: student.id } }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["students", student.class_id] });
      qc.invalidateQueries({ queryKey: ["relations", student.class_id] });
      toast.success("התלמיד נמחק");
    },
  });
  const score = scoreInputs
    ? computeStudentScore(student.id, scoreInputs.grades, scoreInputs.attendance, scoreInputs.behavior)
    : null;

  return (
    <Card className="transition hover:border-amber/40 hover:shadow-sm">
      <CardContent className="flex items-center justify-between py-3">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onOpenFile}
              aria-label={`פתח תיק תלמיד: ${student.name}`}
              className="text-start font-semibold hover:underline focus-visible:underline"
            >
              {formatStudentName(student, nameFormat)}
            </button>
            {score && <ScoreBadge score={score} size="sm" />}
          </div>
          <div className="mt-1 flex flex-wrap gap-1">
            <Badge variant="secondary">גובה: {heightLabel[student.height]}</Badge>
            <Badge variant="secondary">שורה: {rowLabel[student.row_pref]}</Badge>
            {student.corner_pref && <Badge variant="secondary">פינה</Badge>}
          </div>
          {student.notes && <p className="mt-1 text-xs text-muted-foreground line-clamp-1">{student.notes}</p>}
          <StudentDetailsLine student={student} />
        </div>
        <div className="flex gap-1">
          {move && (
            <>
              <Button variant="ghost" size="icon" aria-label={`הזז את ${student.name} למעלה`} disabled={!move.canUp || move.busy} onClick={() => move.onMove("up")} title="הזז למעלה">
                <ChevronUp className="h-4 w-4" />
              </Button>
              <Button variant="ghost" size="icon" aria-label={`הזז את ${student.name} למטה`} disabled={!move.canDown || move.busy} onClick={() => move.onMove("down")} title="הזז למטה">
                <ChevronDown className="h-4 w-4" />
              </Button>
            </>
          )}
          <Button variant="ghost" size="icon" aria-label={`פתח תיק תלמיד עבור ${student.name}`} onClick={onOpenFile} title="תיק תלמיד">
            <FolderOpen className="h-4 w-4" />
          </Button>
          <Button variant="ghost" size="icon" aria-label={`ערוך את ${student.name}`} onClick={onEdit}><Pencil className="h-4 w-4" /></Button>
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button variant="ghost" size="icon" aria-label={`מחק את ${student.name}`} className="text-destructive">
                <Trash2 className="h-4 w-4" />
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent dir="rtl">
              <AlertDialogHeader>
                <AlertDialogTitle>למחוק את {student.name}?</AlertDialogTitle>
                <AlertDialogDescription>
                  פעולה זו תמחק לצמיתות את התלמיד, הפרטים האישיים, הציונים, התעודות, התגמולים והקשרים שלו מהכיתה. לא ניתן לבטל פעולה זו.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>ביטול</AlertDialogCancel>
                <AlertDialogAction onClick={() => removeM.mutate()}>מחק תלמיד</AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>
      </CardContent>
    </Card>
  );
}

function StudentDialog({ classId, editing, onClose }: { classId: string; editing: Student | null; onClose: () => void }) {
  const upsert = useServerFn(upsertStudent);
  const qc = useQueryClient();
  const [firstName, setFirstName] = useState(
    editing?.first_name ?? (editing ? (editing.name ?? "").trim().split(/\s+/)[0] ?? "" : ""),
  );
  const [lastName, setLastName] = useState(
    editing?.last_name ?? (editing ? (editing.name ?? "").trim().split(/\s+/).slice(1).join(" ") : ""),
  );
  const [notes, setNotes] = useState(editing?.notes ?? "");
  const [height, setHeight] = useState<Student["height"]>(editing?.height ?? "mid");
  const [rowPref, setRowPref] = useState<Student["row_pref"]>(editing?.row_pref ?? "any");
  const [corner, setCorner] = useState(editing?.corner_pref ?? false);
  const [special, setSpecial] = useState(editing?.has_special_accommodation ?? false);
  const [accNote, setAccNote] = useState(editing?.accommodation_note ?? "");

  const m = useMutation({
    mutationFn: () => upsert({ data: {
      id: editing?.id, class_id: classId,
      name: [firstName.trim(), lastName.trim()].filter(Boolean).join(" "),
      first_name: firstName.trim() || null,
      last_name: lastName.trim() || null,
      notes, height, row_pref: rowPref, corner_pref: corner,
      has_special_accommodation: special,
      accommodation_note: special ? (accNote || null) : null,
    }}),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["students", classId] });
      toast.success(editing ? "עודכן" : "התלמיד נוסף");
      onClose();
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "שגיאה"),
  });

  return (
    <DialogContent>
      <DialogHeader><DialogTitle>{editing ? "עריכת תלמיד" : "הוספת תלמיד"}</DialogTitle></DialogHeader>
      <div className="space-y-3">
        <div className="grid grid-cols-2 gap-3">
          <div>
            <Label htmlFor="st-first">שם פרטי</Label>
            <Input id="st-first" value={firstName} onChange={(e) => setFirstName(e.target.value)} />
          </div>
          <div>
            <Label htmlFor="st-last">שם משפחה</Label>
            <Input id="st-last" value={lastName} onChange={(e) => setLastName(e.target.value)} />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <Label>גובה</Label>
            <Select value={height} onValueChange={(v) => setHeight(v as Student["height"])}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="low">נמוך</SelectItem>
                <SelectItem value="mid">בינוני</SelectItem>
                <SelectItem value="high">גבוה</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label>העדפת שורה</Label>
            <Select value={rowPref} onValueChange={(v) => setRowPref(v as Student["row_pref"])}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="any">לא משנה</SelectItem>
                <SelectItem value="front">קדמית</SelectItem>
                <SelectItem value="mid">אמצעית</SelectItem>
                <SelectItem value="back">אחורית</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Checkbox id="corner" checked={corner} onCheckedChange={(v) => setCorner(!!v)} />
          <Label htmlFor="corner" className="cursor-pointer">מעדיף ישיבה בפינה</Label>
        </div>
        <div className="rounded-md border p-3 space-y-2 bg-amber/5">
          <div className="flex items-center gap-2">
            <Checkbox id="special" checked={special} onCheckedChange={(v) => setSpecial(!!v)} />
            <Label htmlFor="special" className="cursor-pointer">התאמות / צרכים מיוחדים</Label>
          </div>
          {special && (
            <Textarea value={accNote} onChange={(e) => setAccNote(e.target.value)} rows={2} placeholder="למשל: זקוק לישיבה קדמית, קושי בריכוז, התאמות במבחן..." />
          )}
        </div>
        <div>
          <Label>הערות פדגוגיות</Label>
          <Textarea value={notes ?? ""} onChange={(e) => setNotes(e.target.value)} rows={3} />
        </div>
      </div>
      <DialogFooter>
        <Button variant="ghost" onClick={onClose}>ביטול</Button>
        <Button onClick={() => m.mutate()} disabled={!firstName.trim() || m.isPending}>
          {editing ? "שמור" : "הוסף"}
        </Button>
      </DialogFooter>
    </DialogContent>
  );
}

/* ---------------- Relations ---------------- */

const kindMeta = {
  friend: { label: "חברים", icon: Heart, color: "text-rose-500" },
  avoid: { label: "להפריד", icon: Ban, color: "text-red-600" },
  distance: { label: "ריחוק", icon: MoveHorizontal, color: "text-amber-600" },
} as const;

function RelationsTab({
  classId, students, relations,
}: {
  classId: string;
  students: Student[];
  relations: { id: string; student_a: string; student_b: string; kind: keyof typeof kindMeta }[];
}) {
  const create = useServerFn(createRelation);
  const remove = useServerFn(deleteRelation);
  const qc = useQueryClient();
  const [a, setA] = useState<string>("");
  const [b, setB] = useState<string>("");
  const [kind, setKind] = useState<keyof typeof kindMeta>("friend");

  const createM = useMutation({
    mutationFn: () => create({ data: { class_id: classId, student_a: a, student_b: b, kind } }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["relations", classId] });
      setA(""); setB("");
      toast.success("האילוץ נוסף");
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "שגיאה"),
  });
  const removeM = useMutation({
    mutationFn: (id: string) => remove({ data: { id } }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["relations", classId] }),
  });

  const nameOf = (id: string) => students.find((s) => s.id === id)?.name ?? "?";

  if (students.length < 2) {
    return <Card><CardContent className="py-10 text-center text-muted-foreground">צריך לפחות שני תלמידים כדי להגדיר אילוצים.</CardContent></Card>;
  }

  return (
    <div className="space-y-4">
      <Card>
        <CardContent className="space-y-3 pt-6">
          <div className="grid gap-3 md:grid-cols-4">
            <div>
              <Label>תלמיד א'</Label>
              <Select value={a} onValueChange={setA}>
                <SelectTrigger><SelectValue placeholder="בחר" /></SelectTrigger>
                <SelectContent>
                  {students.map((s) => <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>תלמיד ב'</Label>
              <Select value={b} onValueChange={setB}>
                <SelectTrigger><SelectValue placeholder="בחר" /></SelectTrigger>
                <SelectContent>
                  {students.filter((s) => s.id !== a).map((s) => <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>סוג קשר</Label>
              <Select value={kind} onValueChange={(v) => setKind(v as keyof typeof kindMeta)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="friend">חברים (לשבת ביחד)</SelectItem>
                  <SelectItem value="avoid">להפריד (חיכוך)</SelectItem>
                  <SelectItem value="distance">ריחוק מרחבי</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="flex items-end">
              <Button className="w-full" disabled={!a || !b || createM.isPending} onClick={() => createM.mutate()}>
                <Plus className="ms-1 h-4 w-4" /> הוסף אילוץ
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {relations.length === 0 ? (
        <Card><CardContent className="py-8 text-center text-muted-foreground">עדיין אין אילוצים.</CardContent></Card>
      ) : (
        <div className="grid gap-2">
          {relations.map((r) => {
            const meta = kindMeta[r.kind];
            const Icon = meta.icon;
            return (
              <Card key={r.id}>
                <CardContent className="flex items-center justify-between py-3">
                  <div className="flex items-center gap-3">
                    <Icon className={`h-5 w-5 ${meta.color}`} />
                    <div>
                      <div className="font-medium">{nameOf(r.student_a)} ↔ {nameOf(r.student_b)}</div>
                      <div className="text-xs text-muted-foreground">{meta.label}</div>
                    </div>
                  </div>
                  <Button variant="ghost" size="icon" aria-label="מחק יחס" className="text-destructive" onClick={() => removeM.mutate(r.id)}>
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}