import { useEffect, useState } from "react";
import { CloudOff, RefreshCw, TriangleAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { useOfflineWrites, useOnline } from "@/hooks/use-offline-writes";

const SHOW_AFTER_MS = 2500;

/** מופיע רק כשאין חיבור או כששינויים מחכים במכשיר. שמירה רגילה ומהירה לא מציגה כלום. */
export function SyncStatus() {
  const online = useOnline();
  const { pending, flush, discard } = useOfflineWrites();
  const [busy, setBusy] = useState(false);
  const [slow, setSlow] = useState(false);
  const waiting = pending.length;
  const rejected = pending.filter((e) => e.error);

  useEffect(() => {
    if (!waiting) { setSlow(false); return; }
    const timer = setTimeout(() => setSlow(true), SHOW_AFTER_MS);
    return () => clearTimeout(timer);
  }, [waiting]);

  if (online && !slow && !rejected.length) return null;
  const Icon = rejected.length ? TriangleAlert : online ? RefreshCw : CloudOff;
  const title = rejected.length ? "חלק מהשינויים לא נקלטו" : online ? "יש שינויים שמחכים לשליחה" : "אין חיבור לאינטרנט";
  const retry = async () => { setBusy(true); try { await flush(); } finally { setBusy(false); } };

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button variant="ghost" size="sm" aria-label={`${title}${waiting ? `. ${waiting} ממתינים` : ""}`} className="gap-1 text-amber-700 dark:text-amber-400">
          <Icon className="h-5 w-5" aria-hidden="true" />
          {waiting > 0 && <span className="text-xs font-bold tabular-nums">{waiting}</span>}
        </Button>
      </PopoverTrigger>
      <PopoverContent dir="rtl" align="end" className="w-72 space-y-3 text-sm">
        <p className="font-bold">{title}</p>
        <p className="text-muted-foreground">
          {waiting > 0
            ? "השינויים שמורים במכשיר הזה ויישלחו לבד כשיהיה חיבור."
            : "אפשר להמשיך לסמן נוכחות ונקודות במסך ״היום״. הכול יישמר במכשיר ויישלח כשהחיבור יחזור."}
        </p>
        {rejected.length > 0 && (
          <ul className="list-disc space-y-1 ps-4 text-destructive">
            {[...new Set(rejected.map((e) => e.error))].map((e) => <li key={e}>{e}</li>)}
          </ul>
        )}
        {waiting > 0 && online && (
          <div className="flex gap-2">
            <Button size="sm" onClick={() => void retry()} disabled={busy}>{busy ? "שולח..." : "ניסיון נוסף"}</Button>
            {rejected.length > 0 && (
              <Button
                size="sm" variant="outline"
                onClick={() => { if (window.confirm("למחוק מהמכשיר את השינויים שלא נקלטו?")) discard(); }}
              >
                מחיקה מהמכשיר
              </Button>
            )}
          </div>
        )}
      </PopoverContent>
    </Popover>
  );
}
