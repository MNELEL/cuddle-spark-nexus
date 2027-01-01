import { ArrowDownWideNarrow, ArrowUpNarrowWide } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import type { StudentOrder } from "@/hooks/use-student-order";
import type { StudentOrderKey } from "@/lib/student-order";

/** בחירת סדר הרשימה והיפוך שלה. */
export function StudentOrderControl({ order }: { order: Omit<StudentOrder, "ordered"> }) {
  const Icon = order.desc ? ArrowUpNarrowWide : ArrowDownWideNarrow;
  return (
    <div className="flex items-center gap-2">
      <span className="shrink-0 text-sm text-muted-foreground">סדר לפי</span>
      <Select dir="rtl" value={order.by} onValueChange={(v) => order.change({ by: v as StudentOrderKey })}>
        <SelectTrigger className="h-11 min-w-0 flex-1 bg-card sm:max-w-52" aria-label="סדר הרשימה">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {order.options.map((o) => <SelectItem key={o.key} value={o.key}>{o.label}</SelectItem>)}
        </SelectContent>
      </Select>
      <Button
        type="button" variant="outline" className="h-11 shrink-0 gap-1.5 bg-card px-3"
        aria-pressed={order.desc} onClick={() => order.change({ desc: !order.desc })}
      >
        <Icon className="h-4 w-4" aria-hidden="true" />
        {order.desc ? "מלמטה למעלה" : "מלמעלה למטה"}
      </Button>
    </div>
  );
}
