import { useState, useSyncExternalStore } from "react";
import { Share, Smartphone, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { getInstallPrompt, isInstalled, isIos, subscribeInstallPrompt } from "@/lib/pwa";

const DISMISSED_KEY = "install-card-dismissed";

/** הצעה להוסיף את האתר למסך הבית. באייפון אין חלון התקנה, ולכן מוצגת הוראה קצרה. */
export function InstallAppCard() {
  const prompt = useSyncExternalStore(subscribeInstallPrompt, getInstallPrompt, () => null);
  const [hidden, setHidden] = useState(() => {
    try { return isInstalled() || localStorage.getItem(DISMISSED_KEY) === "1"; } catch { return isInstalled(); }
  });
  if (hidden || (!prompt && !isIos())) return null;

  const dismiss = () => {
    setHidden(true);
    try { localStorage.setItem(DISMISSED_KEY, "1"); } catch { /* אחסון חסום */ }
  };
  return (
    <div className="flex items-center gap-3 rounded-2xl border bg-card p-3">
      <Smartphone className="h-5 w-5 shrink-0 text-primary" aria-hidden="true" />
      <p className="min-w-0 flex-1 text-sm">
        {prompt ? "אפשר להוסיף את ״הכיתה שלי״ למסך הבית ולפתוח אותה גם בלי חיבור." : (
          <>להוספה למסך הבית: <Share className="inline h-4 w-4" aria-hidden="true" /> שיתוף, ואז ״הוספה למסך הבית״.</>
        )}
      </p>
      {prompt && (
        <Button size="sm" onClick={() => void prompt.prompt().then(() => prompt.userChoice).then((c) => { if (c.outcome === "accepted") setHidden(true); })}>
          התקנה
        </Button>
      )}
      <Button variant="ghost" size="icon" aria-label="הסתרת ההצעה" onClick={dismiss}><X className="h-4 w-4" /></Button>
    </div>
  );
}
