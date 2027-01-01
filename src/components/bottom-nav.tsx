import { Link } from "@tanstack/react-router";
import { Library, Map, School, Sun, Wrench } from "lucide-react";

const ITEMS = [
  { to: "/today", label: "היום", icon: Sun },
  { to: "/classes", label: "הכיתה", icon: School },
  { to: "/resources", label: "ספרייה", icon: Library },
  { to: "/toolkit", label: "כלים", icon: Wrench },
  { to: "/map", label: "עוד", icon: Map },
] as const;

/** תפריט תחתון לטלפון. הגובה שלו מוגדר ב-`--app-nav-h` (styles.css), וכל פס שצמוד לתחתית יושב מעליו. */
export function BottomNav() {
  return (
    <nav
      aria-label="ניווט ראשי"
      className="fixed inset-x-0 bottom-0 z-40 flex h-[var(--app-nav-h)] items-start border-t bg-card/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden print:hidden"
    >
      {ITEMS.map(({ to, label, icon: Icon }) => (
        <Link
          key={to} to={to}
          className="group flex h-14 flex-1 flex-col items-center justify-center gap-0.5 text-muted-foreground aria-[current=page]:text-primary"
        >
          <span className="flex h-7 w-11 items-center justify-center rounded-full transition-colors group-aria-[current=page]:bg-primary/15">
            <Icon className="h-5 w-5" aria-hidden="true" />
          </span>
          <span className="text-[11px] font-medium">{label}</span>
        </Link>
      ))}
    </nav>
  );
}
