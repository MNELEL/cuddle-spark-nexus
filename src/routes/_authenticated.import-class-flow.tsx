import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useState } from "react";
import { ArrowRight, Check, FileUp, Loader2, TriangleAlert } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { chunk, matchStudents, parseClassFlow, type ClassFlowData } from "@/lib/class-flow-import";
import { importClassFlowLibrary, importClassFlowPart, importClassFlowStudents, type ImportPart } from "@/lib/class-flow-import.functions";
import { listClasses } from "@/lib/classes.functions";
import { listStudents } from "@/lib/students.functions";

export const Route = createFileRoute("/_authenticated/import-class-flow")({
  component: ImportClassFlowPage,
  head: () => ({
    meta: [
      { title: "ייבוא מ-Class-Flow · הכיתה שלי" },
      { name: "description", content: "העברת תלמידים, נוכחות, ציונים, אירועים וספרייה מקובץ הגיבוי של Class-Flow." },
      { name: "robots", content: "noindex" },
    ],
  }),
});

const PARTS = [
  ["attendance", "נוכחות"], ["grades", "ציונים"], ["behavior", "אירועי התנהגות"], ["contacts", "קשר עם הורים"],
  ["relations", "קשרים להושבה"], ["homework", "שיעורי בית"], ["events", "אירועים בלוח"], ["library", "חומרים בספרייה"],
] as const;
type PartKey = (typeof PARTS)[number][0];
const NEW = "new", SKIP = "skip", CHOOSE = "";
type Result = { label: string; text: string };

function ImportClassFlowPage() {
  const qc = useQueryClient();
  const classesFn = useServerFn(listClasses);
  const studentsFn = useServerFn(listStudents);
  const sendStudents = useServerFn(importClassFlowStudents);
  const sendPart = useServerFn(importClassFlowPart);
  const sendLibrary = useServerFn(importClassFlowLibrary);

  const [file, setFile] = useState<ClassFlowData | null>(null);
  const [classId, setClassId] = useState("");
  const [choice, setChoice] = useState<Record<string, string>>({});
  const [parts, setParts] = useState<Set<PartKey>>(new Set(PARTS.map(([k]) => k)));
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);
  const [results, setResults] = useState<Result[] | null>(null);

  const classes = useQuery({ queryKey: ["classes"], queryFn: () => classesFn() });
  const students = useQuery({ queryKey: ["students", classId], queryFn: () => studentsFn({ data: { classId } }), enabled: !!classId });

  useEffect(() => {
    if (!file || !students.data) return;
    const empty = students.data.length === 0;
    const found = matchStudents(file.students, students.data);
    const ids = new Set(students.data.map((s) => s.id));
    // טעינה מחדש של הרשימה לא מבטלת בחירה שכבר נעשתה
    setChoice((prev) => Object.fromEntries(file.students.map((s) => {
      const p = prev[s.oldId];
      return [s.oldId, p && (p === NEW || p === SKIP || ids.has(p)) ? p : found[s.oldId] ?? (empty ? NEW : CHOOSE)];
    })));
  }, [file, students.data]);

  async function open(f: File | undefined) {
    if (!f) return;
    setResults(null);
    try {
      let json: unknown;
      try { json = JSON.parse(await f.text()); } catch { throw new Error("הקובץ אינו קובץ גיבוי תקין."); }
      setFile(parseClassFlow(json));
      setChoice({});
    } catch (e) {
      setFile(null);
      toast.error(e instanceof Error ? e.message : "לא ניתן לקרוא את הקובץ.");
    }
  }

  const names = new Map((students.data ?? []).map((s) => [s.id, s.name]));
  const unresolved = file?.students.filter((s) => !choice[s.oldId]) ?? [];
  const targets = Object.values(choice).filter((v) => v && v !== NEW && v !== SKIP);
  const twice = targets.find((t, i) => targets.indexOf(t) !== i);
  const ready = !!file && !!classId && !!students.data && !unresolved.length && !twice && !progress;
  const sorted = file ? [...file.students].sort((a, b) => Number(!!choice[a.oldId]) - Number(!!choice[b.oldId]) || a.name.localeCompare(b.name, "he")) : [];

  async function run() {
    if (!file || !ready) return;
    const wanted = (k: PartKey) => parts.has(k);
    const list: Result[] = [];
    setResults(null);
    setProgress({ done: 0, total: 1 });
    try {
      const r = await sendStudents({ data: { classId, rows: file.students.filter((s) => choice[s.oldId] !== SKIP)
        .map((s) => ({ ...s, targetId: choice[s.oldId] === NEW ? null : choice[s.oldId]! })) } });
      // אם הייבוא ייעצר בהמשך, ניסיון חוזר לא ייצור שוב את אותם תלמידים
      setChoice((c) => ({ ...c, ...r.ids }));
      list.push({ label: "תלמידים", text: `חדשים: ${r.created}, הושלמו פרטים חסרים: ${r.updated}` });
      const withStudent = <T extends { oldStudent: string }>(rows: T[]) => rows.flatMap(({ oldStudent, ...x }) => (r.ids[oldStudent] ? [{ ...x, student_id: r.ids[oldStudent]! }] : []));
      const all: ImportPart[] = [
        { part: "attendance", rows: withStudent(file.attendance) },
        { part: "grades", rows: withStudent(file.grades) },
        { part: "behavior", rows: withStudent(file.behavior) },
        { part: "contacts", rows: withStudent(file.contacts) },
        { part: "relations", rows: file.relations.flatMap(({ oldA, oldB, kind }) => (r.ids[oldA] && r.ids[oldB] ? [{ student_a: r.ids[oldA]!, student_b: r.ids[oldB]!, kind }] : [])) },
        { part: "homework", rows: file.homework.map(({ submittedOld, ...h }) => ({ ...h, submitted: submittedOld.flatMap((o) => r.ids[o] ?? []) })) },
        { part: "events", rows: file.events },
      ];
      const jobs = all.filter((p) => wanted(p.part) && p.rows.length)
        .map((p) => ({ p, chunks: chunk<unknown>(p.rows as unknown[], p.part === "homework" ? 100 : 300) }));
      const library = wanted("library") ? chunk(file.library, 25) : [];
      const total = 1 + library.length + jobs.reduce((n, j) => n + j.chunks.length, 0);
      let done = 1;
      setProgress({ done, total });
      const report = (key: PartKey, added: number, of: number) =>
        list.push({ label: PARTS.find(([k]) => k === key)![1], text: added === of ? `נוספו ${added}` : `נוספו ${added}, כבר היו כאן ${of - added}` });
      for (const { p, chunks } of jobs) {
        let added = 0, missing = false;
        for (const rows of chunks) {
          const res = await sendPart({ data: { classId, payload: { part: p.part, rows } as ImportPart } });
          added += res.added;
          missing ||= !!res.missingTable;
          setProgress({ done: ++done, total });
        }
        if (missing) list.push({ label: "שיעורי בית", text: "לא יובאו: המסך עדיין לא הופעל במסד הנתונים" });
        else report(p.part, added, p.rows.length);
      }
      if (library.length) {
        let added = 0;
        for (const rows of library) {
          added += (await sendLibrary({ data: { rows } })).added;
          setProgress({ done: ++done, total });
        }
        report("library", added, file.library.length);
      }
      setResults(list);
      toast.success("הייבוא הסתיים");
    } catch (e) {
      setResults(list);
      toast.error(e instanceof Error ? e.message : "הייבוא נעצר. אפשר לנסות שוב.");
    } finally {
      setProgress(null);
      await qc.invalidateQueries();
    }
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6 pb-24">
      <div>
        <Button asChild variant="ghost" size="sm" className="-ms-2"><Link to="/classes"><ArrowRight className="ms-1 h-4 w-4" /> לכיתות שלי</Link></Button>
        <h1 className="font-display text-2xl font-bold">ייבוא מ-Class-Flow</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          ב-Class-Flow: הגדרות, "ייצוא כל הנתונים שלי". את הקובץ שירד בוחרים כאן. מידע שכבר נמצא כאן לא יימחק ולא יוחלף.
        </p>
      </div>

      <section className="space-y-4 rounded-2xl border bg-card p-4">
        <div>
          <Label htmlFor="cf-file" className="flex min-h-12 cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed p-3 text-base focus-within:ring-2 focus-within:ring-ring">
            <FileUp className="h-5 w-5" /> {file ? "החלפת קובץ" : "בחירת קובץ הגיבוי"}
            <input id="cf-file" type="file" accept=".json,application/json" className="sr-only" disabled={!!progress}
              onChange={(e) => { void open(e.target.files?.[0]); e.target.value = ""; }} />
          </Label>
          {file && <p className="mt-2 text-sm">{file.students.length} תלמידים בקובץ{file.exportedAt ? `, מתאריך ${new Date(file.exportedAt).toLocaleDateString("he-IL")}` : ""}</p>}
        </div>
        {file && (
          <div className="space-y-1.5">
            <Label htmlFor="cf-class">לאיזו כיתה לייבא?</Label>
            <Select value={classId} onValueChange={(v) => { setChoice({}); setResults(null); setClassId(v); }} disabled={!!progress}>
              <SelectTrigger id="cf-class" className="h-11"><SelectValue placeholder="בחר כיתה" /></SelectTrigger>
              <SelectContent>{(classes.data ?? []).map((c) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}</SelectContent>
            </Select>
          </div>
        )}
      </section>

      {file && classId && students.isLoading && <Loader2 className="mx-auto h-6 w-6 animate-spin" aria-label="טוען" />}
      {file && classId && students.isError && <p className="text-sm text-destructive">רשימת התלמידים לא נטענה. רענן את הדף ונסה שוב.</p>}

      {file && classId && students.data && (
        <>
          <section className="space-y-3 rounded-2xl border bg-card p-4">
            <h2 className="font-semibold">התאמת תלמידים</h2>
            {unresolved.length > 0 && (
              <div className="flex flex-wrap items-center gap-2 rounded-xl bg-muted p-3 text-sm">
                <TriangleAlert className="h-4 w-4 shrink-0" />
                <span className="flex-1">{unresolved.length === 1 ? "תלמיד אחד לא זוהה" : `${unresolved.length} תלמידים לא זוהו`}. בחר מי זה, או הוסף כחדש.</span>
                <Button size="sm" variant="outline" onClick={() => setChoice((c) => ({ ...c, ...Object.fromEntries(unresolved.map((s) => [s.oldId, NEW])) }))}>הוסף את כולם כחדשים</Button>
              </div>
            )}
            {twice && <p role="alert" className="text-sm text-destructive">{names.get(twice)} נבחר פעמיים. כל תלמיד יכול להתאים לאחד בלבד.</p>}
            <ul className="max-h-96 divide-y overflow-y-auto">
              {sorted.map((s) => (
                <li key={s.oldId} className="flex items-center gap-3 py-2">
                  <span className="min-w-0 flex-1 break-words text-sm">{s.name}</span>
                  <Select value={choice[s.oldId] ?? CHOOSE} onValueChange={(v) => setChoice((c) => ({ ...c, [s.oldId]: v }))} disabled={!!progress}>
                    <SelectTrigger className="h-11 w-44 shrink-0" aria-label={`התאמה עבור ${s.name}`}><SelectValue placeholder="בחר תלמיד" /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value={NEW}>תלמיד חדש</SelectItem>
                      <SelectItem value={SKIP}>לא לייבא</SelectItem>
                      {students.data.map((e) => <SelectItem key={e.id} value={e.id}>{e.name}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </li>
              ))}
            </ul>
          </section>

          <section className="space-y-3 rounded-2xl border bg-card p-4">
            <h2 className="font-semibold">מה לייבא</h2>
            <div className="grid grid-cols-1 gap-1 sm:grid-cols-2">
              {PARTS.filter(([k]) => file[k].length).map(([k, label]) => (
                <label key={k} className="flex min-h-11 cursor-pointer items-center gap-3 text-sm">
                  <Checkbox checked={parts.has(k)} disabled={!!progress} onCheckedChange={(v) => setParts((p) => { const n = new Set(p); if (v) n.add(k); else n.delete(k); return n; })} />
                  <span>{label}</span><span className="text-muted-foreground tabular-nums">{file[k].length}</span>
                </label>
              ))}
            </div>
            {file.failed > 0 && <p role="alert" className="text-sm text-destructive">הקובץ חלקי: חסרים בו {file.failed} סוגי מידע שלא נקראו בזמן הייצוא. כדאי להוריד אותו שוב.</p>}
            {file.skipped > 0 && <p className="text-xs text-muted-foreground">{file.skipped} רשומות לא ייובאו, כי הן בארכיון או שחסר בהן תלמיד, תאריך או תוכן.</p>}
            {file.notImported.length > 0 && <p className="text-xs text-muted-foreground">נשארים ב-Class-Flow בלבד: {file.notImported.join(", ")}.</p>}
            <p className="text-xs text-muted-foreground">קבצים ותמונות עוברים כקישור למקור, לא כעותק.</p>
          </section>

          {progress && <div className="space-y-2" role="status"><Progress value={(progress.done / progress.total) * 100} /><p className="text-sm">מייבא. השאר את הדף פתוח.</p></div>}
          <Button size="lg" className="w-full" disabled={!ready} onClick={() => void run()}>
            {progress ? <Loader2 className="ms-1 h-4 w-4 animate-spin" /> : null} ייבוא לכיתה
          </Button>
        </>
      )}

      {results && results.length > 0 && (
        <section className="space-y-2 rounded-2xl border bg-card p-4" aria-live="polite">
          <h2 className="font-semibold">מה נשמר</h2>
          <ul className="space-y-1.5 text-sm">{results.map((r) => <li key={r.label} className="flex gap-2"><Check className="mt-0.5 h-4 w-4 shrink-0" /><span>{r.label}: {r.text}</span></li>)}</ul>
          <Button asChild variant="outline" className="w-full"><Link to="/classes/$classId" params={{ classId }}>לכיתה</Link></Button>
        </section>
      )}
    </div>
  );
}
