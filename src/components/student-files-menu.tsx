import { useMemo, useRef, useState } from "react";
import * as XLSX from "xlsx";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Download, FileSpreadsheet, FolderInput, Loader2, Upload } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ACCEPT_SPREADSHEET, validateUploadFile } from "@/lib/upload-accept";
import { listClasses } from "@/lib/classes.functions";
import { exportStudentFiles, importStudentFiles } from "@/lib/student-transfer.functions";
import {
  STUDENT_FILE_HEADERS, buildStudentFileRows, classNameFromFile, parseStudentFile,
  type StudentFileParse,
} from "@/lib/student-file";

const NEW_CLASS = "__new__";
const clean = (s: string) => s.replace(/\s+/g, " ").trim();

type ClassRow = { id: string; name: string; status?: string | null };

/**
 * ייצוא וייבוא של קובצי תלמידים (Excel / CSV) — זמין מרשימת הכיתות, ממסך הכיתה ומההעלאה החכמה.
 * הייבוא מקים כיתות חדשות לפי עמודת "כיתה" בקובץ או לפי שם שנבחר, ומעדכן תלמידים קיימים במקום לשכפל.
 */
export function StudentFilesMenu({ classId, className }: { classId?: string; className?: string }) {
  const qc = useQueryClient();
  const listFn = useServerFn(listClasses);
  const exportFn = useServerFn(exportStudentFiles);
  const importFn = useServerFn(importStudentFiles);
  const fileInput = useRef<HTMLInputElement>(null);

  const [open, setOpen] = useState(false);
  const [busyExport, setBusyExport] = useState(false);
  const [fileName, setFileName] = useState("");
  const [rows, setRows] = useState<Record<string, unknown>[]>([]);
  const [target, setTarget] = useState<string>(classId ?? NEW_CLASS);
  const [newName, setNewName] = useState("");

  const { data: classes = [] } = useQuery({ queryKey: ["classes"], queryFn: () => listFn() });
  const activeClasses = useMemo(
    () => (classes as ClassRow[]).filter((c) => c.status !== "archived"),
    [classes],
  );
  const existingByName = useMemo(
    () => new Map(activeClasses.map((c) => [clean(c.name), c.id])),
    [activeClasses],
  );

  const parsed: StudentFileParse = useMemo(
    () => parseStudentFile(rows, clean(newName) || "כיתה חדשה"),
    [rows, newName],
  );

  const doExport = async (scope: "class" | "all", format: "xlsx" | "csv") => {
    setBusyExport(true);
    try {
      const data = await exportFn({ data: scope === "class" && classId ? { classId } : {} });
      const sheetRows = data.flatMap((c) =>
        buildStudentFileRows(c.class_name, c.students as never),
      );
      if (sheetRows.length === 0) { toast.info("אין תלמידים לייצוא"); return; }
      const label = scope === "class" ? (className ?? data[0]?.class_name ?? "כיתה") : "כל הכיתות";
      const base = `תלמידים - ${label} - ${new Date().toISOString().slice(0, 10)}`;
      const ws = XLSX.utils.json_to_sheet(sheetRows, { header: STUDENT_FILE_HEADERS });
      if (format === "xlsx") {
        const wb = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(wb, ws, "תלמידים");
        XLSX.writeFile(wb, `${base}.xlsx`);
      } else {
        const blob = new Blob(["\uFEFF" + XLSX.utils.sheet_to_csv(ws)], { type: "text/csv;charset=utf-8" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url; a.download = `${base}.csv`;
        document.body.appendChild(a); a.click(); a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
      }
      toast.success(`יוצאו ${sheetRows.length} תלמידים`);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "הייצוא נכשל");
    } finally {
      setBusyExport(false);
    }
  };

  const onFile = async (file: File) => {
    const check = validateUploadFile(file, ACCEPT_SPREADSHEET);
    if (!check.ok) { toast.error(check.message); return; }
    try {
      // raw: בקובץ CSV טלפון כמו 050-1234567 נשאר טקסט ולא מפוענח כתאריך
      const wb = XLSX.read(await file.arrayBuffer(), { type: "array", cellDates: true, raw: true });
      const all: Record<string, unknown>[] = [];
      for (const sheetName of wb.SheetNames) {
        const sheet = wb.Sheets[sheetName];
        if (sheet) all.push(...XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, { defval: "" }));
      }
      if (all.length === 0) { toast.error("הקובץ ריק"); return; }
      setRows(all);
      setFileName(file.name);
      setNewName(classNameFromFile(file.name));
      setTarget(classId ?? NEW_CLASS);
      setOpen(true);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "שגיאה בקריאת הקובץ");
    }
  };

  const importM = useMutation({
    mutationFn: () => {
      const groups = parsed.hasClassColumn
        ? parsed.groups.map((g) => ({ class_name: g.className, students: g.students }))
        : [{
            class_id: target === NEW_CLASS ? null : target,
            class_name: target === NEW_CLASS
              ? clean(newName)
              : (activeClasses.find((c) => c.id === target)?.name ?? clean(newName)),
            students: parsed.groups.flatMap((g) => g.students),
          }];
      return importFn({ data: { groups } });
    },
    onSuccess: (r) => {
      void qc.invalidateQueries();
      const parts = [`נוספו ${r.inserted} תלמידים`];
      if (r.updated > 0) parts.push(`עודכנו ${r.updated}`);
      if (r.createdClasses > 0) parts.push(`הוקמו ${r.createdClasses} כיתות`);
      toast.success(parts.join(" · "));
      setOpen(false);
      setRows([]);
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "הייבוא נכשל"),
  });

  const needsName = !parsed.hasClassColumn && target === NEW_CLASS;
  const canImport = parsed.total > 0 && (!needsName || clean(newName).length > 0);
  const tooMany = parsed.groups.length > 40 || parsed.groups.some((g) => g.students.length > 500);

  return (
    <>
      <input
        ref={fileInput}
        type="file"
        accept={ACCEPT_SPREADSHEET}
        className="hidden"
        aria-label="בחירת קובץ תלמידים לייבוא"
        onChange={(e) => {
          const f = e.target.files?.[0];
          e.target.value = "";
          if (f) void onFile(f);
        }}
      />
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button type="button" size="sm" variant="outline" disabled={busyExport}>
            {busyExport
              ? <Loader2 className="ms-1 h-4 w-4 animate-spin" aria-hidden />
              : <FileSpreadsheet className="ms-1 h-4 w-4" aria-hidden />}
            קובצי תלמידים
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem onSelect={() => fileInput.current?.click()}>
            <Upload className="ms-2 h-4 w-4" aria-hidden /> ייבוא מקובץ והקמת כיתות
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          {classId && (
            <>
              <DropdownMenuItem onSelect={() => void doExport("class", "xlsx")}>
                <Download className="ms-2 h-4 w-4" aria-hidden /> ייצוא תלמידי הכיתה · Excel
              </DropdownMenuItem>
              <DropdownMenuItem onSelect={() => void doExport("class", "csv")}>
                <Download className="ms-2 h-4 w-4" aria-hidden /> ייצוא תלמידי הכיתה · CSV
              </DropdownMenuItem>
            </>
          )}
          <DropdownMenuItem onSelect={() => void doExport("all", "xlsx")}>
            <Download className="ms-2 h-4 w-4" aria-hidden /> ייצוא כל הכיתות · Excel
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={() => void doExport("all", "csv")}>
            <Download className="ms-2 h-4 w-4" aria-hidden /> ייצוא כל הכיתות · CSV
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent dir="rtl" className="max-h-[85vh] max-w-lg overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 font-display">
              <FolderInput className="h-5 w-5 text-primary" aria-hidden />
              ייבוא קובץ תלמידים
            </DialogTitle>
            <DialogDescription>
              {fileName} · {parsed.total} תלמידים. תלמיד שכבר קיים בכיתה יתעדכן ולא יתווסף שוב.
            </DialogDescription>
          </DialogHeader>

          {parsed.hasClassColumn ? (
            <div className="space-y-2">
              <p className="text-sm text-muted-foreground">
                בקובץ יש עמודת ״כיתה״ — התלמידים ישובצו לפי שם הכיתה:
              </p>
              <ul className="space-y-1.5">
                {parsed.groups.map((g) => (
                  <li key={g.className} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 rounded-md border px-3 py-2 text-sm">
                    <span className="min-w-0 truncate font-medium">{g.className}</span>
                    <span className="flex shrink-0 items-center gap-1.5">
                      <Badge variant="secondary">{g.students.length} תלמידים</Badge>
                      {existingByName.has(clean(g.className))
                        ? <Badge variant="outline">כיתה קיימת</Badge>
                        : <Badge>כיתה חדשה</Badge>}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          ) : (
            <div className="space-y-3">
              <div>
                <Label htmlFor="student-file-target">לאן לייבא?</Label>
                <Select value={target} onValueChange={setTarget}>
                  <SelectTrigger id="student-file-target"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value={NEW_CLASS}>כיתה חדשה</SelectItem>
                    {activeClasses.map((c) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              {target === NEW_CLASS && (
                <div>
                  <Label htmlFor="student-file-class-name">שם הכיתה החדשה</Label>
                  <Input id="student-file-class-name" value={newName} maxLength={100}
                    onChange={(e) => setNewName(e.target.value)} placeholder="למשל: כיתה ג׳" />
                  {existingByName.has(clean(newName)) && (
                    <p className="mt-1 text-xs text-muted-foreground">
                      כבר יש כיתה בשם הזה — התלמידים יתווספו אליה.
                    </p>
                  )}
                </div>
              )}
            </div>
          )}

          <div className="flex flex-wrap gap-2">
            {parsed.skipped > 0 && <Badge variant="outline">{parsed.skipped} שורות ללא שם</Badge>}
            {parsed.duplicates > 0 && <Badge variant="outline">{parsed.duplicates} כפילויות בקובץ</Badge>}
          </div>
          {parsed.total === 0 && (
            <p className="text-sm text-destructive">
              לא נמצאו תלמידים. ודא שיש בקובץ עמודת ״שם מלא״ או ״שם פרטי״ ו״שם משפחה״.
            </p>
          )}
          {tooMany && (
            <p className="text-sm text-destructive">אפשר לייבא עד 40 כיתות ועד 500 תלמידים בכיתה בקובץ אחד.</p>
          )}

          <DialogFooter>
            <Button type="button" variant="ghost" onClick={() => setOpen(false)}>ביטול</Button>
            <Button type="button" disabled={!canImport || tooMany || importM.isPending} onClick={() => importM.mutate()}>
              {importM.isPending && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
              ייבא {parsed.total} תלמידים
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
