import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Settings, Palette, ArrowLeft, Wrench, Library, ShieldCheck } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Breadcrumb,
  BreadcrumbList,
  BreadcrumbItem,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { SubscriptionStatusCard } from "@/components/subscription-status-card";
import { ReminderPreferencesCard } from "@/components/reminder-preferences-card";
import { SoundSettingsPanel } from "@/components/sound-settings-panel";
import { SecuritySettings } from "@/components/security-settings";
import { ThemePickerCard } from "@/components/theme-picker-card";
import { DateDisplayCard } from "@/components/date-display-card";
import { SettingsTabs, SETTINGS_TAB_LABELS, type SettingsTabId } from "@/components/settings-tabs";
import { TOOLS } from "@/lib/tool-registry";
import { useBrand } from "@/hooks/use-brand";
import { isAdmin } from "@/lib/user-roles.functions";

const TAB_IDS: SettingsTabId[] = ["general", "security", "reminders", "sounds", "docs"];

function SettingsPageBreadcrumb({ tab }: { tab: SettingsTabId }) {
  return (
    <Breadcrumb className="mb-2">
      <BreadcrumbList>
        <BreadcrumbItem>
          <span className="font-normal text-foreground">הגדרות</span>
        </BreadcrumbItem>
        <BreadcrumbSeparator className="rotate-180" />
        <BreadcrumbItem>
          <BreadcrumbPage>{SETTINGS_TAB_LABELS[tab]}</BreadcrumbPage>
        </BreadcrumbItem>
      </BreadcrumbList>
    </Breadcrumb>
  );
}


export const Route = createFileRoute("/_authenticated/settings/")({
  component: SettingsPage,
  validateSearch: (search: Record<string, unknown>): { tab?: SettingsTabId } => {
    const raw = String(search.tab ?? "");
    return (TAB_IDS as string[]).includes(raw) ? { tab: raw as SettingsTabId } : {};
  },
  head: () => ({
    meta: [
      { title: "הגדרות · הכיתה שלי" },
      { name: "description", content: "מרכז ההגדרות: מיתוג המוסד, קוד אבטחה, תזכורות, צלילים ומצב תקופת הניסיון." },
      { name: "robots", content: "noindex" },
    ],
  }),
});

function SettingsPage() {
  const { brand } = useBrand();
  const { tab = "general" } = Route.useSearch();
  const isAdminFn = useServerFn(isAdmin);
  const { data: viewerIsAdmin } = useQuery({
    queryKey: ["is-admin"],
    queryFn: () => isAdminFn(),
    staleTime: 5 * 60_000,
  });

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <SettingsPageBreadcrumb tab={tab} />
      <div>
        <h1 className="font-display flex items-center gap-2 text-3xl font-bold">
          <Settings className="h-7 w-7 text-primary" /> הגדרות
        </h1>
        <p className="text-sm text-muted-foreground">
          כל ההגדרות האישיות והמוסדיות במקום אחד — מיתוג, אבטחה, תזכורות, צלילים ומצב המנוי.
        </p>
      </div>

      <SettingsTabs active={tab} />

      {tab === "general" && (
        <>
          <SubscriptionStatusCard />
          <DateDisplayCard />
          <ThemePickerCard />
        </>
      )}

      {tab === "general" && (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Palette className="h-5 w-5" /> מיתוג המוסד
          </CardTitle>
        </CardHeader>
        <CardContent className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            {brand.logo_data_url ? (
              <img
                src={brand.logo_data_url}
                alt={brand.school_name ? `לוגו ${brand.school_name}` : "לוגו המוסד"}
                className="h-12 w-12 rounded-lg border bg-white object-contain"
              />
            ) : (
              <div className="flex h-12 w-12 items-center justify-center rounded-lg border border-dashed text-muted-foreground">
                <Palette className="h-5 w-5" />
              </div>
            )}
            <div>
              <div className="font-semibold">{brand.school_name || "לא הוגדר שם מוסד"}</div>
              <div className="text-xs text-muted-foreground">
                {brand.header_line || "השם והלוגו מוטמעים בכל התעודות והמסמכים"}
              </div>
            </div>
          </div>
          <Button asChild variant="outline">
            <Link to="/settings/brand">
              עריכת מיתוג <ArrowLeft className="ms-1 h-4 w-4" />
            </Link>
          </Button>
        </CardContent>
      </Card>
      )}

      {tab === "reminders" && <ReminderPreferencesCard />}

      {tab === "security" && <SecuritySettings />}

      {tab === "sounds" && <SoundSettingsPanel />}

      {tab === "docs" && (
        <Card>
          <CardHeader><CardTitle className="text-base">מסמכים ותבניות</CardTitle></CardHeader>
          <CardContent className="grid gap-2 sm:grid-cols-2">
            {TOOLS.filter((t) => t.section === "docs").map((t) => (
              <Link
                key={t.to}
                to={t.classScoped ? "/classes" : (t.to as never)}
                className="rounded-md border p-3 text-sm hover:bg-accent"
              >
                <div className="font-medium">{t.label}</div>
                <div className="text-xs text-muted-foreground">{t.desc}</div>
              </Link>
            ))}
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader><CardTitle className="text-base">קישורים נוספים</CardTitle></CardHeader>
        <CardContent className="grid gap-2 sm:grid-cols-3">
          <Button asChild variant="ghost" className="justify-start">
            <Link to="/toolkit"><Wrench className="ms-1 h-4 w-4" /> ארגז כלים</Link>
          </Button>
          <Button asChild variant="ghost" className="justify-start">
            <Link to="/resources"><Library className="ms-1 h-4 w-4" /> ספרייה</Link>
          </Button>
          {viewerIsAdmin ? (
            <Button asChild variant="ghost" className="justify-start">
              <Link to="/user-management"><ShieldCheck className="ms-1 h-4 w-4" /> ניהול משתמשים</Link>
            </Button>
          ) : (
            <div className="flex items-start gap-2 rounded-md border bg-muted/40 p-3 text-xs text-muted-foreground">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" />
              <span>
                ניהול משתמשים זמין למנהל מערכת ולמנהל מוסד בלבד.{" "}
                <Link to="/user-management" className="text-primary hover:underline">
                  לבקשת הרשאה בלחיצה
                </Link>
              </span>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
