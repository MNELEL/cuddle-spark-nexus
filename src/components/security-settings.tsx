import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { getSecurity, setPin, disablePin } from "@/lib/security.functions";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Lock, ShieldCheck, KeyRound, AlertCircle, Loader2, RotateCcw } from "lucide-react";
import { toast } from "sonner";

export function SecuritySettings() {
  const qc = useQueryClient();
  const getSec = useServerFn(getSecurity);
  const setPinFn = useServerFn(setPin);
  const disableFn = useServerFn(disablePin);

  const { data, isLoading } = useQuery({
    queryKey: ["app_security"],
    queryFn: () => getSec(),
  });

  const [setOpen, setSetOpen] = useState(false);
  const [disableOpen, setDisableOpen] = useState(false);
  const [newPin, setNewPin] = useState("");
  const [confirmPin, setConfirmPin] = useState("");
  const [currentPin, setCurrentPin] = useState("");
  const [verifyInput, setVerifyInput] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [saveFailed, setSaveFailed] = useState(false);
  const [disableFailed, setDisableFailed] = useState(false);

  const enabled = Boolean(data?.pin_enabled && data?.has_pin);

  async function handleSave() {
    setErr(null);
    setSaveFailed(false);
    if (!/^\d{4}$/.test(newPin)) { setErr("PIN חייב 4 ספרות"); return; }
    if (newPin !== confirmPin) { setErr("האימות לא תואם"); return; }
    if (enabled && !/^\d{4}$/.test(currentPin)) { setErr("הזן את ה-PIN הנוכחי"); return; }
    setBusy(true);
    toast.loading(enabled ? "מעדכן PIN…" : "מפעיל נעילה…", { id: "pin_save" });
    try {
      const r = await setPinFn({ data: enabled ? { pin: newPin, current_pin: currentPin } : { pin: newPin } });
      if (!r.ok) {
        setErr("ה-PIN הנוכחי שגוי");
        toast.error("ה-PIN הנוכחי שגוי — ה-PIN לא עודכן", { id: "pin_save" });
        return;
      }
      toast.success(enabled ? "ה-PIN עודכן בהצלחה" : "ה-PIN נשמר ונעילת הלוח הופעלה", { id: "pin_save" });
      sessionStorage.setItem("ca_pin_unlocked", r.token);
      qc.invalidateQueries({ queryKey: ["app_security"] });
      setSetOpen(false);
      setNewPin(""); setConfirmPin(""); setCurrentPin("");
    } catch (e: any) {
      setErr(e?.message ?? "שגיאה");
      setSaveFailed(true);
      toast.error(enabled ? "עדכון ה-PIN נכשל — נסה שוב" : "שמירת ה-PIN נכשלה — נסה שוב", { id: "pin_save" });
    } finally { setBusy(false); }
  }

  async function handleDisable() {
    setErr(null);
    setDisableFailed(false);
    setBusy(true);
    toast.loading("מכבה נעילה…", { id: "pin_disable" });
    try {
      const r = await disableFn({ data: { pin: verifyInput } });
      if (!r.ok) {
        setErr("PIN שגוי");
        setDisableFailed(true);
        toast.error("PIN שגוי — הנעילה לא כובתה", { id: "pin_disable" });
        return;
      }
      sessionStorage.removeItem("ca_pin_unlocked");
      qc.invalidateQueries({ queryKey: ["app_security"] });
      toast.success("נעילת הלוח כובתה בהצלחה", { id: "pin_disable" });
      setDisableOpen(false);
      setVerifyInput("");
    } catch (e: any) {
      setErr(e?.message ?? "שגיאה");
      setDisableFailed(true);
      toast.error("כיבוי הנעילה נכשל — נסה שוב", { id: "pin_disable" });
    } finally { setBusy(false); }
  }

  function onToggle(v: boolean) {
    if (v) setSetOpen(true);
    else setDisableOpen(true);
  }

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-amber" />
            נעילת לוח הבקרה
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-md border bg-muted/40 p-3 sm:flex sm:flex-wrap sm:justify-between">
            <div className="flex min-w-0 items-center gap-2">
              <Lock className="h-4 w-4 shrink-0 text-amber" />
              <div className="min-w-0 text-sm leading-tight">
                <div className="truncate font-medium">דרוש PIN לכניסה למערכת</div>
                <div className="truncate text-xs text-muted-foreground">
                  {enabled ? "מופעל — תידרש הזנת PIN בכל פתיחה" : "מכובה — כניסה ישירה לאחר התחברות"}
                </div>
              </div>
            </div>
            <Switch
              className="shrink-0"
              checked={enabled}
              disabled={isLoading || busy}
              onCheckedChange={onToggle}
            />
          </div>

          {(isLoading || busy) && (
            <div className="flex items-center gap-2 text-xs text-muted-foreground" role="status" aria-live="polite">
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              {isLoading ? "טוען מצב אבטחה…" : "מעדכן…"}
            </div>
          )}

          {enabled && (
            <div className="flex flex-wrap gap-2">
              <Button variant="outline" size="sm" onClick={() => setSetOpen(true)}>
                <KeyRound className="ms-1 h-4 w-4" /> שנה PIN
              </Button>
            </div>
          )}

          <div className="flex items-start gap-2 rounded-md border border-amber/30 bg-amber/5 p-3 text-xs text-muted-foreground">
            <AlertCircle className="h-4 w-4 shrink-0 text-amber" />
            <p>
              ה-PIN מוצפן ונשמר בשרת מאובטח של הענן. הוא משויך אליך בלבד ולא ניתן לשחזר אותו —
              אם תשכח, תוכל לאפס דרך יציאה והתחברות מחדש לחשבון.
            </p>
          </div>
        </CardContent>
      </Card>

      {/* Set / change PIN dialog */}
      <Dialog open={setOpen} onOpenChange={(o) => { setSetOpen(o); if (!o) { setErr(null); setSaveFailed(false); setNewPin(""); setConfirmPin(""); setCurrentPin(""); } }}>
        <DialogContent dir="rtl" className="sm:max-w-sm">
          <DialogHeader><DialogTitle>{enabled ? "שנה PIN" : "הגדר PIN חדש"}</DialogTitle></DialogHeader>
          <div className="space-y-3">
            {enabled && (
              <div>
                <Label htmlFor="current-pin">PIN נוכחי</Label>
                <Input
                  id="current-pin"
                  inputMode="numeric" maxLength={4} value={currentPin}
                  onChange={(e) => setCurrentPin(e.target.value.replace(/\D/g, "").slice(0, 4))}
                  className="text-center text-2xl font-mono-tabular tracking-[0.4em]"
                  placeholder="••••"
                />
              </div>
            )}
            <div>
              <Label>PIN חדש (4 ספרות)</Label>
              <Input
                inputMode="numeric" maxLength={4} value={newPin}
                onChange={(e) => setNewPin(e.target.value.replace(/\D/g, "").slice(0, 4))}
                className="text-center text-2xl font-mono-tabular tracking-[0.4em]"
                placeholder="••••" autoFocus
              />
            </div>
            <div>
              <Label>אימות</Label>
              <Input
                inputMode="numeric" maxLength={4} value={confirmPin}
                onChange={(e) => setConfirmPin(e.target.value.replace(/\D/g, "").slice(0, 4))}
                className="text-center text-2xl font-mono-tabular tracking-[0.4em]"
                placeholder="••••"
              />
            </div>
            {err && (
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-sm text-destructive">{err}</p>
                {saveFailed && (
                  <Button type="button" variant="outline" size="sm" onClick={handleSave} disabled={busy}>
                    <RotateCcw className="ms-1 h-4 w-4" /> נסה שוב
                  </Button>
                )}
              </div>
            )}
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setSetOpen(false)}>בטל</Button>
            <Button onClick={handleSave} disabled={busy || newPin.length !== 4 || confirmPin.length !== 4 || (enabled && currentPin.length !== 4)}>
              {busy ? (<><Loader2 className="ms-1 h-4 w-4 animate-spin" /> שומר…</>) : "שמור"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Disable dialog */}
      <Dialog open={disableOpen} onOpenChange={(o) => { setDisableOpen(o); if (!o) { setErr(null); setDisableFailed(false); setVerifyInput(""); } }}>
        <DialogContent dir="rtl" className="sm:max-w-sm">
          <DialogHeader><DialogTitle>כיבוי נעילת הלוח</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <p className="text-sm text-muted-foreground">הזן את ה-PIN הנוכחי כדי לכבות את הנעילה.</p>
            <Input
              inputMode="numeric" maxLength={4} value={verifyInput}
              onChange={(e) => setVerifyInput(e.target.value.replace(/\D/g, "").slice(0, 4))}
              className="text-center text-2xl font-mono-tabular tracking-[0.4em]"
              placeholder="••••" autoFocus
            />
            {err && (
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-sm text-destructive">{err}</p>
                {disableFailed && (
                  <Button type="button" variant="outline" size="sm" onClick={handleDisable} disabled={busy}>
                    <RotateCcw className="ms-1 h-4 w-4" /> נסה שוב
                  </Button>
                )}
              </div>
            )}
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setDisableOpen(false)}>בטל</Button>
            <Button variant="destructive" onClick={handleDisable} disabled={busy || verifyInput.length !== 4}>
              {busy ? (<><Loader2 className="ms-1 h-4 w-4 animate-spin" /> מכבה…</>) : "כבה נעילה"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}