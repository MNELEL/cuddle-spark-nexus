import { createFileRoute, Outlet, useNavigate, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { useAuth } from "@/hooks/use-auth";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { GlobalAssistant } from "@/components/global-assistant";
import { LogOut, Sun, Wrench, Sparkles, LineChart, Library, ShieldCheck, Settings, Building2 } from "lucide-react";
import { TorahLogo } from "@/components/torah-logo";
import { ThemeSwitcher } from "@/components/theme-switcher";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { getSecurity, verifyUnlockToken } from "@/lib/security.functions";
import { isAdmin } from "@/lib/user-roles.functions";
import { PinLockScreen } from "@/components/pin-lock-screen";
import { GlobalCommandPalette } from "@/components/global-command-palette";
import { ThemeSync } from "@/components/theme-sync";
import { ToolBreadcrumbs } from "@/components/tool-breadcrumbs";
import { ToolAccessGuard } from "@/components/tool-access-guard";
import { HomeQuickNav } from "@/components/home-quick-nav";
import { UpcomingEventsWidget } from "@/components/upcoming-events-widget";
import { BottomNav } from "@/components/bottom-nav";
import { toast } from "sonner";
import { SyncStatus } from "@/components/sync-status";
import { OfflineWritesProvider, useOnline } from "@/hooks/use-offline-writes";
import { SessionUserContext } from "@/hooks/use-session-user";
import { isNetworkError, readQueue } from "@/lib/offline-queue";
import { allowOfflineCopy, clearOfflineCopy, loadOfflineUser, type OfflineUser } from "@/lib/offline-snapshot";

export const Route = createFileRoute("/_authenticated")({
  component: AuthLayout,
});

function AuthLayout() {
  const { user: signedIn, loading } = useAuth();
  const online = useOnline();
  const navigate = useNavigate();
  const getSec = useServerFn(getSecurity);
  const checkAdmin = useServerFn(isAdmin);
  const checkToken = useServerFn(verifyUnlockToken);
  const queryClient = useQueryClient();
  const { data: sec, error: secError } = useQuery({
    queryKey: ["app_security"],
    queryFn: () => getSec(),
    enabled: Boolean(signedIn),
  });

  // בלי חיבור אי אפשר לאמת את המשתמש מול השרת. אם המכשיר זוכר משתמש בלי קוד PIN,
  // מסך "היום" נפתח מהעותק שבמכשיר; השינויים יישלחו רק אחרי אימות רגיל.
  const [remembered, setRemembered] = useState<OfflineUser | null>(null);
  const disconnected = !online || (!!secError && isNetworkError(secError));
  useEffect(() => { if (disconnected) setRemembered(loadOfflineUser()); }, [disconnected]);
  const offlineUser = disconnected && remembered && (!signedIn || signedIn.id === remembered.id) ? remembered : null;
  const signedInId = signedIn?.id;
  const signedInEmail = signedIn?.email ?? "";
  const user = useMemo<OfflineUser | null>(
    () => (signedInId ? { id: signedInId, email: signedInEmail } : offlineUser),
    [signedInId, signedInEmail, offlineUser],
  );
  const { data: adminFlag } = useQuery({
    queryKey: ["is-admin"],
    queryFn: () => checkAdmin(),
    enabled: Boolean(user),
  });
  // Unlock state starts false and is only set after the server validates the
  // stored unlock token — a forged sessionStorage value cannot unlock the app.
  const [unlocked, setUnlocked] = useState(false);
  const [tokenChecked, setTokenChecked] = useState(false);

  useEffect(() => {
    if (!signedInId) return;
    let active = true;
    const token = typeof window !== "undefined" ? sessionStorage.getItem("ca_pin_unlocked") : null;
    if (!token) {
      setTokenChecked(true);
      return;
    }
    checkToken({ data: { token } })
      .then((r) => {
        if (!active) return;
        if (r.ok) setUnlocked(true);
        else sessionStorage.removeItem("ca_pin_unlocked");
      })
      .catch(() => sessionStorage.removeItem("ca_pin_unlocked"))
      .finally(() => active && setTokenChecked(true));
    return () => {
      active = false;
    };
  }, [signedInId, checkToken]);

  useEffect(() => {
    if (!loading && !signedInId && !disconnected) navigate({ to: "/login" });
  }, [loading, signedInId, disconnected, navigate]);

  // העותק לשימוש בלי חיבור נשמר רק כשאין קוד PIN.
  useEffect(() => {
    if (!sec || !signedInId) return;
    if (sec.pin_enabled && sec.has_pin) clearOfflineCopy();
    else allowOfflineCopy({ id: signedInId, email: signedInEmail });
  }, [sec, signedInId, signedInEmail]);

  const pinRequired = Boolean(sec?.pin_enabled && sec?.has_pin);
  const needsPin = pinRequired && !unlocked;

  // Cancel in-flight protected requests and drop cached protected data while locked.
  useEffect(() => {
    if (needsPin) {
      void queryClient.cancelQueries({
        predicate: (q) => {
          const key = q.queryKey[0];
          return key !== "app_security" && key !== "is-admin";
        },
      });
      queryClient.removeQueries({
        predicate: (q) => {
          const key = q.queryKey[0];
          return key !== "app_security" && key !== "is-admin";
        },
      });
    }
  }, [needsPin, queryClient]);

  const ready = !loading && sec !== undefined && tokenChecked;
  if (!user || !(ready || offlineUser)) {
    if (disconnected && !offlineUser) {
      return (
        <div className="flex min-h-screen flex-col items-center justify-center gap-4 px-6 text-center">
          <p className="max-w-xs text-muted-foreground">אין חיבור לאינטרנט, ובמכשיר הזה אין עותק שאפשר לפתוח בלי חיבור.</p>
          <Button variant="outline" onClick={() => window.location.reload()}>ניסיון נוסף</Button>
        </div>
      );
    }
    return <div className="flex min-h-screen items-center justify-center text-muted-foreground">טוען...</div>;
  }

  // While locked, the protected tree (and the account chrome around it) is never
  // mounted — only the lock screen renders, so no protected query can start.
  if (needsPin) {
    return (
      <div className="min-h-screen bg-secondary/30">
        <PinLockScreen onUnlock={() => setUnlocked(true)} />
      </div>
    );
  }

  const signOut = async () => {
    if (disconnected) { toast.error("אין חיבור. אפשר לצאת מהחשבון כשהחיבור יחזור"); return; }
    const waiting = readQueue().filter((e) => e.userId === user.id).length;
    if (waiting && !window.confirm(`${waiting} שינויים עוד לא נשלחו. הם יישארו במכשיר ויישלחו בכניסה הבאה שלך. לצאת?`)) return;
    clearOfflineCopy();
    await supabase.auth.signOut();
    void navigate({ to: "/login" });
  };

  return (
    <SessionUserContext.Provider value={user}>
    <OfflineWritesProvider userId={user.id}>
    <div className="min-h-screen bg-secondary/30" data-app-shell>
      <header className="border-b bg-card pt-[env(safe-area-inset-top)]">
        <div className="container mx-auto grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-3 py-3 sm:flex sm:px-6">
          <Link to="/classes" className="flex min-w-0 items-center gap-2">
            <TorahLogo size={24} className="shrink-0 text-primary" />
            <span className="truncate font-bold">הכיתה שלי</span>
          </Link>
          <nav className="hidden items-center gap-1 md:flex">
            <Link to="/today" className="rounded-md px-3 py-1.5 text-sm font-medium text-muted-foreground hover:bg-accent hover:text-foreground">
              <Sun className="me-1 inline h-4 w-4" />היום
            </Link>
            <Link to="/school" className="rounded-md px-3 py-1.5 text-sm font-medium text-muted-foreground hover:bg-accent hover:text-foreground">
              <Building2 className="me-1 inline h-4 w-4" />בית הספר
            </Link>
            <Link to="/toolkit" className="rounded-md px-3 py-1.5 text-sm font-medium text-muted-foreground hover:bg-accent hover:text-foreground">
              <Wrench className="me-1 inline h-4 w-4" />ארגז כלים
            </Link>
            <Link to="/resources" className="rounded-md px-3 py-1.5 text-sm font-medium text-muted-foreground hover:bg-accent hover:text-foreground">
              <Library className="me-1 inline h-4 w-4" />ספרייה
            </Link>
            <Link to="/insights" className="rounded-md px-3 py-1.5 text-sm font-medium text-muted-foreground hover:bg-accent hover:text-foreground">
              <LineChart className="me-1 inline h-4 w-4" />תובנות
            </Link>
            <Link to="/ingest" className="rounded-md px-3 py-1.5 text-sm font-medium text-muted-foreground hover:bg-accent hover:text-foreground">
              <Sparkles className="me-1 inline h-4 w-4" />העלאה חכמה
            </Link>
            <Link to="/settings" className="rounded-md px-3 py-1.5 text-sm font-medium text-muted-foreground hover:bg-accent hover:text-foreground">
              <Settings className="me-1 inline h-4 w-4" />הגדרות
            </Link>
            {adminFlag && (
              <Link to="/user-management" className="rounded-md px-3 py-1.5 text-sm font-medium text-primary hover:bg-accent hover:text-foreground">
                <ShieldCheck className="me-1 inline h-4 w-4" />ניהול משתמשים
              </Link>
            )}
          </nav>
          <div className="flex shrink-0 items-center gap-1 sm:gap-3">
            <span className="hidden max-w-[14rem] truncate text-sm text-muted-foreground md:inline">{user.email}</span>
            <SyncStatus />
            <UpcomingEventsWidget />
            <ThemeSwitcher />
            <Button variant="ghost" size="sm" aria-label="יציאה" onClick={() => void signOut()}>
              <LogOut className="ms-1 h-4 w-4" /> <span className="hidden sm:inline">יציאה</span>
            </Button>
          </div>
        </div>
      </header>
      <main className="container mx-auto px-3 pb-[calc(var(--app-nav-h)+1.5rem)] pt-4 sm:px-6 md:pt-6">
        <div className="mb-3 md:hidden"><HomeQuickNav /></div>
        <ToolBreadcrumbs />
        <ToolAccessGuard>
          <Outlet />
        </ToolAccessGuard>
      </main>
      <ThemeSync />
      <GlobalCommandPalette />
      <GlobalAssistant />
      <BottomNav />
    </div>
    </OfflineWritesProvider>
    </SessionUserContext.Provider>
  );
}