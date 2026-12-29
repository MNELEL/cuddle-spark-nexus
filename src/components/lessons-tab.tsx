import { useEffect, useRef, useState } from "react";
import {
  ACCEPT_LESSON_AUDIO, extensionForRecording, formatDuration, isLessonAudioFile,
  lessonAudioContentType, pickRecordingFormat,
} from "@/lib/lesson-audio";
import { hebrewDateTime } from "@/lib/hebrew-date";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Link } from "@tanstack/react-router";
import {
  Mic, Square, Upload, Loader2, Sparkles, Trash2, FileAudio, FileText, ExternalLink,
  Play, ListChecks, ClipboardCheck, Clock, CalendarDays,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { splitAudioForTranscription } from "@/lib/audio-split";
import {
  listLessonTranscripts, createLessonRecording, deleteLessonTranscript,
  getLessonUploadUrl, transcribeAndSummarize, generateResourceFromTranscript,
  summarizeLessonParts, syncLessonToCurriculum, getLessonAudioUrl, summarizeLessonRecording,
  type LessonTranscript,
} from "@/lib/lessons.functions";

export function LessonsTab({ classId }: { classId: string }) {
  const qc = useQueryClient();
  const list = useServerFn(listLessonTranscripts);
  const { data: lessons = [], isLoading } = useQuery({
    queryKey: ["lessons", classId],
    queryFn: () => list({ data: { classId } }),
    refetchInterval: (q) => {
      const rows = (q.state.data ?? []) as LessonTranscript[];
      return rows.some((r) => r.status === "transcribing" || r.status === "pending") ? 5000 : false;
    },
  });

  return (
    <div className="space-y-4">
      <RecordOrUpload classId={classId} onCreated={() => qc.invalidateQueries({ queryKey: ["lessons", classId] })} />
      {isLoading ? (
        <div className="text-sm text-muted-foreground"><Loader2 className="inline h-4 w-4 animate-spin" /> טוען…</div>
      ) : lessons.length === 0 ? (
        <Card><CardContent className="py-10 text-center text-muted-foreground">
          אין עדיין הקלטות שיעור. הקלט או העלה קובץ אודיו וה-AI יתמלל ויסכם את השיעור.
        </CardContent></Card>
      ) : (
        <div className="grid gap-3">
          {lessons.map((l) => <LessonCard key={l.id} lesson={l} classId={classId} />)}
        </div>
      )}
    </div>
  );
}

function RecordOrUpload({ classId, onCreated }: { classId: string; onCreated: () => void }) {
  const [title, setTitle] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [stage, setStage] = useState("");
  const [recording, setRecording] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const recRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const getUrl = useServerFn(getLessonUploadUrl);
  const create = useServerFn(createLessonRecording);
  const transcribe = useServerFn(transcribeAndSummarize);
  const summarize = useServerFn(summarizeLessonParts);
  const aiSummary = useServerFn(summarizeLessonRecording);
  const syncCurriculum = useServerFn(syncLessonToCurriculum);

  // האזנה לקובץ שנבחר או הוקלט, לפני ההעלאה
  useEffect(() => {
    if (!file) { setPreviewUrl(null); return; }
    const url = URL.createObjectURL(file);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  useEffect(() => {
    if (!recording) return;
    const started = Date.now();
    const timer = window.setInterval(() => setElapsed(Math.floor((Date.now() - started) / 1000)), 1000);
    return () => window.clearInterval(timer);
  }, [recording]);

  // עוזבים את המסך באמצע הקלטה — משחררים את המיקרופון
  useEffect(() => () => {
    const mr = recRef.current;
    if (mr && mr.state !== "inactive") {
      mr.onstop = null;
      mr.stream.getTracks().forEach((t) => t.stop());
      mr.stop();
    }
  }, []);

  async function startRec() {
    if (typeof MediaRecorder === "undefined" || !navigator.mediaDevices?.getUserMedia) {
      toast.error("הדפדפן הזה לא תומך בהקלטה. אפשר להקליט באפליקציית ההקלטות של הטלפון ולבחור את הקובץ.");
      return;
    }
    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch (e) {
      console.error(e);
      const name = e instanceof DOMException ? e.name : "";
      toast.error(
        name === "NotAllowedError" || name === "SecurityError"
          ? "אין הרשאה למיקרופון. אשר גישה למיקרופון בהגדרות הדפדפן ונסה שוב."
          : name === "NotFoundError"
            ? "לא נמצא מיקרופון במכשיר."
            : "לא ניתן להפעיל את המיקרופון.",
      );
      return;
    }
    try {
      // iPhone לא מקליט WebM — בוחרים פורמט שהדפדפן הזה תומך בו
      const format = pickRecordingFormat((m) => MediaRecorder.isTypeSupported(m));
      const mr = format ? new MediaRecorder(stream, { mimeType: format.mimeType }) : new MediaRecorder(stream);
      chunksRef.current = [];
      mr.ondataavailable = (e) => { if (e.data.size > 0) chunksRef.current.push(e.data); };
      mr.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        const type = (mr.mimeType || format?.mimeType || "audio/webm").split(";")[0] ?? "audio/webm";
        const blob = new Blob(chunksRef.current, { type });
        if (blob.size < 1024) { toast.error("ההקלטה קצרה מדי — נסה להקליט שוב."); return; }
        setFile(new File([blob], `lesson-${Date.now()}.${extensionForRecording(type)}`, { type }));
      };
      mr.onerror = () => toast.error("ההקלטה נקטעה. נסה שוב.");
      mr.start();
      recRef.current = mr;
      setElapsed(0);
      setRecording(true);
    } catch (e) {
      console.error(e);
      stream.getTracks().forEach((t) => t.stop());
      toast.error("לא ניתן להתחיל הקלטה בדפדפן הזה. אפשר לבחור קובץ שמע במקום.");
    }
  }
  function stopRec() {
    const mr = recRef.current;
    if (mr && mr.state !== "inactive") mr.stop();
    setRecording(false);
  }

  function chooseFile(f: File | null) {
    if (!f) return;
    if (!isLessonAudioFile(f)) { toast.error(`הקובץ "${f.name}" אינו קובץ שמע`); return; }
    if (f.size === 0) { toast.error(`הקובץ "${f.name}" ריק — בחר קובץ אחר`); return; }
    if (f.size > 400 * 1024 * 1024) { toast.error("הקובץ גדול מ-400MB"); return; }
    setFile(f);
  }

  async function upload() {
    if (!file) { toast.error("בחר או הקלט קובץ"); return; }
    if (!title.trim()) { toast.error("הוסף כותרת לשיעור"); return; }
    setBusy(true);
    try {
      setStage("מכין את ההקלטה…");
      const parts = await splitAudioForTranscription(file);
      const groupId = parts.length > 1 ? crypto.randomUUID() : undefined;
      if (parts.length > 1) {
        toast.success(`ההקלטה חולקה אוטומטית ל-${parts.length} חלקים`);
      }

      const ids: string[] = [];
      for (const part of parts) {
        setStage(`מעלה חלק ${part.index} מתוך ${part.total}…`);
        const safe = part.file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
        const { path, token } = await getUrl({ data: { filename: safe } });
        const { error: upErr } = await supabase.storage
          .from("lesson-recordings")
          .uploadToSignedUrl(path, token, part.file, { contentType: lessonAudioContentType(part.file) });
        if (upErr) throw upErr;
        const partTitle = part.total > 1
          ? `${title.trim()} — חלק ${part.index} מתוך ${part.total}`
          : title.trim();
        const { id } = await create({
          data: {
            classId,
            title: partTitle,
            audio_path: path,
            ...(part.seconds ? { duration_seconds: part.seconds } : {}),
            ...(groupId ? { part_group_id: groupId, part_index: part.index, part_total: part.total } : {}),
          },
        });
        ids.push(id);
      }

      toast.success("הועלה — מתחיל תמלול…");
      setFile(null); setTitle("");
      onCreated();

      void (async () => {
        try {
          for (let i = 0; i < ids.length; i++) {
            setStage(`מתמלל חלק ${i + 1} מתוך ${ids.length}…`);
            await transcribe({ data: { id: ids[i] } });
            onCreated();
          }
          if (groupId) {
            setStage("מאחד את החלקים לסיכום אחד…");
            await summarize({ data: { part_group_id: groupId } });
          }
          const first = ids[0];
          if (first) {
            setStage("מפיק נקודות מרכזיות והחלטות…");
            await aiSummary({ data: { id: first } })
              .catch((e) => toast.error(e instanceof Error ? e.message : "סיכום ה-AI נכשל"));
            onCreated();
            setStage("מסנכרן עם ההספק והתכנית הלימודית…");
            const sync = await syncCurriculum({ data: { transcript_id: first } });
            if (sync.next_unit) toast.success(`סונכרן — היחידה הבאה: ${sync.next_unit}`);
            else toast.success("התמלול והסנכרון הושלמו");
          }
          onCreated();
        } catch (e) {
          toast.error(e instanceof Error ? e.message : "תמלול נכשל");
        } finally {
          setStage("");
        }
      })();
    } catch (e) {
      console.error(e);
      toast.error(e instanceof Error ? e.message : "ההעלאה נכשלה");
    } finally {
      setBusy(false);
    }
  }


  return (
    <Card>
      <CardContent className="space-y-3 pt-5">
        <div className="flex items-center gap-2 text-sm font-semibold">
          <Mic className="h-4 w-4 text-amber" /> הקלטה / העלאה של שיעור
        </div>
        <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto]">
          <div className="min-w-0">
            <Label className="text-xs" htmlFor="lesson-title">כותרת השיעור</Label>
            <Input id="lesson-title" value={title} onChange={(e) => setTitle(e.target.value)}
              placeholder='למשל: "ברכות דף ל"ב — שיעור יום שני"' />
          </div>
          <div className="grid grid-cols-2 items-end gap-2 sm:flex">
            {!recording ? (
              <Button type="button" variant="outline" className="h-11 sm:h-9" onClick={startRec} disabled={busy}>
                <Mic className="ms-1 h-4 w-4" /> הקלט
              </Button>
            ) : (
              <Button type="button" variant="destructive" className="h-11 sm:h-9" onClick={stopRec}>
                <Square className="ms-1 h-4 w-4" /> עצור · {formatDuration(elapsed)}
              </Button>
            )}
            <input ref={fileInputRef} type="file" accept={ACCEPT_LESSON_AUDIO} className="sr-only"
              aria-label="בחירת קובץ שמע" tabIndex={-1}
              onChange={(e) => { chooseFile(e.target.files?.[0] ?? null); e.target.value = ""; }} />
            <Button type="button" variant="outline" className="h-11 sm:h-9" disabled={recording || busy}
              onClick={() => fileInputRef.current?.click()}>
              <Upload className="ms-1 h-4 w-4" /> בחר קובץ
            </Button>
          </div>
        </div>
        {recording && (
          <p className="text-xs text-destructive" role="status">
            מקליט… השאר את המסך פתוח עד שתלחץ ״עצור״.
          </p>
        )}
        {file && (
          <div className="space-y-2 rounded-md border bg-muted/30 p-2">
            <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 text-xs text-muted-foreground">
              <span className="flex min-w-0 items-center gap-1">
                <FileAudio className="h-3 w-3 shrink-0" />
                <span className="truncate" dir="ltr">{file.name}</span>
                <span className="shrink-0">· {(file.size / 1024 / 1024).toFixed(1)}MB</span>
              </span>
              <Button size="sm" variant="ghost" onClick={() => setFile(null)}>נקה</Button>
            </div>
            {previewUrl && (
              <audio controls preload="metadata" src={previewUrl} className="w-full" aria-label="האזנה לקובץ שנבחר" />
            )}
          </div>
        )}
        <div className="flex justify-end">
          <Button onClick={upload} disabled={busy || !file || !title.trim()}>
            {busy ? <Loader2 className="ms-1 h-4 w-4 animate-spin" /> : <Sparkles className="ms-1 h-4 w-4" />}
            העלה ותמלל
          </Button>
        </div>
        {stage && (
          <div className="flex items-center gap-2 text-xs text-primary">
            <Loader2 className="h-3 w-3 animate-spin" /> {stage}
          </div>
        )}
        <p className="text-[11px] text-muted-foreground">
          גם הקלטות ארוכות וכבדות (עד 400MB): הקובץ מסונן לדיבור ומחולק אוטומטית לכמה חלקים,
          כל חלק מתומלל בעברית, ואז נבנה סיכום אחד לכל השיעור ומסונכרן עם ההספק והתכנית הלימודית —
          כדי לזהות מה נלמד בפועל ומה עוד חסר.
        </p>
      </CardContent>
    </Card>
  );
}

function LessonCard({ lesson, classId }: { lesson: LessonTranscript; classId: string }) {
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [genType, setGenType] = useState<"worksheet" | "question_bank" | "riddle" | "lesson_plan">("worksheet");
  const [extra, setExtra] = useState("");

  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [audioError, setAudioError] = useState(false);
  const audioFn = useServerFn(getLessonAudioUrl);
  const aiFn = useServerFn(summarizeLessonRecording);
  const playMut = useMutation({
    mutationFn: () => audioFn({ data: { id: lesson.id } }),
    onSuccess: (r) => { setAudioError(false); setAudioUrl(r.url); },
    onError: (e) => toast.error(e instanceof Error ? e.message : "לא ניתן לפתוח את ההקלטה"),
  });
  const aiMut = useMutation({
    mutationFn: () => aiFn({ data: { id: lesson.id } }),
    onSuccess: () => { toast.success("סיכום ה-AI עודכן"); qc.invalidateQueries({ queryKey: ["lessons", classId] }); },
    onError: (e) => toast.error(e instanceof Error ? e.message : "סיכום ה-AI נכשל"),
  });
  const decisions = Array.isArray(lesson.decisions) ? lesson.decisions : [];
  const keyPoints = Array.isArray(lesson.key_points) ? lesson.key_points : [];
  const isLaterPart = (lesson.part_index ?? 1) > 1;

  const del = useServerFn(deleteLessonTranscript);
  const transcribe = useServerFn(transcribeAndSummarize);
  const gen = useServerFn(generateResourceFromTranscript);

  const delMut = useMutation({
    mutationFn: () => del({ data: { id: lesson.id } }),
    onSuccess: () => { toast.success("נמחק"); qc.invalidateQueries({ queryKey: ["lessons", classId] }); },
  });
  const retryMut = useMutation({
    mutationFn: () => transcribe({ data: { id: lesson.id } }),
    onSuccess: () => { toast.success("התמלול הושלם"); qc.invalidateQueries({ queryKey: ["lessons", classId] }); },
    onError: (e) => toast.error(e instanceof Error ? e.message : "שגיאה"),
  });
  const genMut = useMutation({
    mutationFn: () => gen({ data: { transcript_id: lesson.id, resource_type: genType, extra_instructions: extra } }),
    onSuccess: () => { toast.success("נוסף לספרייה"); },
    onError: (e) => toast.error(e instanceof Error ? e.message : "שגיאה"),
  });

  const statusLabel = {
    pending: "ממתין",
    transcribing: "מתמלל…",
    done: "מוכן",
    failed: "נכשל",
  }[lesson.status];

  return (
    <Card>
      <CardContent className="space-y-2 pt-4">
        <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-2">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="min-w-0 break-words font-semibold">{lesson.title}</span>
              <Badge variant={lesson.status === "done" ? "default" : lesson.status === "failed" ? "destructive" : "secondary"}>
                {statusLabel}
              </Badge>
            </div>
            <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
              <span className="inline-flex items-center gap-1"><CalendarDays className="h-3 w-3" aria-hidden /> {hebrewDateTime(lesson.created_at)}</span>
              {lesson.duration_seconds ? (
                <span className="inline-flex items-center gap-1"><Clock className="h-3 w-3" aria-hidden /> {formatDuration(lesson.duration_seconds)}</span>
              ) : null}
              {lesson.part_total && lesson.part_total > 1 ? <span>חלק {lesson.part_index} מתוך {lesson.part_total}</span> : null}
            </div>
          </div>
          <Button size="sm" variant="ghost" className="shrink-0 text-destructive" aria-label={`מחק את ההקלטה ${lesson.title}`}
            onClick={() => { if (confirm("למחוק את ההקלטה והתמלול?")) delMut.mutate(); }}>
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>
        {lesson.audio_path && (
          audioUrl ? (
            <div className="space-y-1">
              <audio controls autoPlay preload="metadata" src={audioUrl} className="w-full"
                aria-label={`השמעת ${lesson.title}`} onError={() => setAudioError(true)} />
              {audioError && (
                <p className="text-xs text-destructive">
                  הדפדפן הזה לא מנגן את סוג הקובץ.{" "}
                  <a className="underline" href={audioUrl} target="_blank" rel="noreferrer">פתח את ההקלטה בלשונית חדשה</a>
                </p>
              )}
            </div>
          ) : (
            <Button size="sm" variant="outline" className="h-10 sm:h-8" onClick={() => playMut.mutate()} disabled={playMut.isPending}>
              {playMut.isPending ? <Loader2 className="ms-1 h-3 w-3 animate-spin" /> : <Play className="ms-1 h-3 w-3" />}
              השמע הקלטה
            </Button>
          )
        )}
        {lesson.status === "failed" && lesson.error && (
          <div className="text-xs text-destructive">{lesson.error}</div>
        )}
        {(lesson.status === "failed" || lesson.status === "pending") && (
          <Button size="sm" variant="outline" onClick={() => retryMut.mutate()} disabled={retryMut.isPending}>
            {retryMut.isPending ? <Loader2 className="ms-1 h-3 w-3 animate-spin" /> : <Sparkles className="ms-1 h-3 w-3" />}
            הפעל תמלול
          </Button>
        )}
        {lesson.status === "done" && (
          <>
            {lesson.summary && (
              <p className="text-sm leading-relaxed whitespace-pre-wrap">{lesson.summary}</p>
            )}
            {(keyPoints.length > 0 || lesson.ai_summary_at) && (
              <div className="grid gap-3 sm:grid-cols-2" data-testid="lesson-ai-summary">
                <section className="rounded-md border bg-muted/30 p-3">
                  <h4 className="mb-1.5 flex items-center gap-1.5 text-sm font-semibold">
                    <ListChecks className="h-4 w-4 text-primary" aria-hidden /> נקודות מרכזיות
                  </h4>
                  {keyPoints.length > 0 ? (
                    <ul className="list-disc space-y-1 ps-5 text-sm">
                      {keyPoints.map((k, i) => <li key={i}>{k}</li>)}
                    </ul>
                  ) : <p className="text-xs text-muted-foreground">לא זוהו נקודות מרכזיות.</p>}
                </section>
                <section className="rounded-md border bg-muted/30 p-3">
                  <h4 className="mb-1.5 flex items-center gap-1.5 text-sm font-semibold">
                    <ClipboardCheck className="h-4 w-4 text-amber" aria-hidden /> החלטות
                  </h4>
                  {decisions.length > 0 ? (
                    <ul className="list-disc space-y-1 ps-5 text-sm">
                      {decisions.map((d, i) => <li key={i}>{d}</li>)}
                    </ul>
                  ) : (
                    <p className="text-xs text-muted-foreground">
                      {lesson.ai_summary_at ? "לא נקבעו החלטות בשיעור הזה." : "לחץ ״סכם עם AI״ כדי לזהות החלטות שנקבעו בשיעור."}
                    </p>
                  )}
                </section>
              </div>
            )}
            {!isLaterPart && (
              <div className="flex flex-wrap items-center gap-2">
                <Button size="sm" variant="outline" onClick={() => aiMut.mutate()} disabled={aiMut.isPending}>
                  {aiMut.isPending ? <Loader2 className="ms-1 h-3 w-3 animate-spin" /> : <Sparkles className="ms-1 h-3 w-3" />}
                  {lesson.ai_summary_at ? "רענן סיכום AI" : "סכם עם AI"}
                </Button>
                {lesson.ai_summary_at && (
                  <span className="text-[11px] text-muted-foreground">סוכם ב-AI · {hebrewDateTime(lesson.ai_summary_at)}</span>
                )}
              </div>
            )}
            <div className="flex flex-wrap items-center gap-2 pt-2">
              <Button size="sm" variant="outline" onClick={() => setOpen((v) => !v)}>
                <FileText className="ms-1 h-3 w-3" /> {open ? "הסתר תמלול" : "הצג תמלול מלא"}
              </Button>
              <Select value={genType} onValueChange={(v) => setGenType(v as typeof genType)}>
                <SelectTrigger className="h-8 w-36"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="worksheet">דף עבודה</SelectItem>
                  <SelectItem value="question_bank">מבחן / מאגר שאלות</SelectItem>
                  <SelectItem value="riddle">חידה</SelectItem>
                  <SelectItem value="lesson_plan">מערך שיעור</SelectItem>
                </SelectContent>
              </Select>
              <Input className="h-8 max-w-xs" placeholder="הנחיות נוספות (אופציונלי)…"
                value={extra} onChange={(e) => setExtra(e.target.value)} />
              <Button size="sm" onClick={() => genMut.mutate()} disabled={genMut.isPending}>
                {genMut.isPending ? <Loader2 className="ms-1 h-3 w-3 animate-spin" /> : <Sparkles className="ms-1 h-3 w-3" />}
                צור מהשיעור
              </Button>
              <Button size="sm" variant="ghost" asChild>
                <Link to="/resources"><ExternalLink className="ms-1 h-3 w-3" /> לספרייה</Link>
              </Button>
            </div>
            {open && (
              <div className="mt-2 max-h-72 overflow-y-auto rounded border bg-muted/30 p-3 text-xs leading-relaxed whitespace-pre-wrap">
                {lesson.transcript || "אין תמלול"}
              </div>
            )}
          </>
        )}
      </CardContent>
    </Card>
  );
}