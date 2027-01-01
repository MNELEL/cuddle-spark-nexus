import { useCallback, useEffect, useMemo, useState } from "react";
import { availableOrders, orderStudents, type OrderableStudent, type StudentOrderKey } from "@/lib/student-order";

const KEY = "student-order:v1";
const EVENT = "student-order-change";
type Saved = { by: StudentOrderKey | null; desc: boolean };
const DEFAULT: Saved = { by: null, desc: false };

function read(): Saved {
  try {
    return { ...DEFAULT, ...(JSON.parse(localStorage.getItem(KEY) ?? "{}") as Partial<Saved>) };
  } catch {
    return DEFAULT;
  }
}

/** הבחירה נשמרת במכשיר ומשותפת למסך "היום", לנוכחות ולדשבורד היומי. */
export function useStudentOrder<T extends OrderableStudent>(students: T[]) {
  const [saved, setSaved] = useState<Saved>(DEFAULT);
  useEffect(() => {
    const sync = () => setSaved(read());
    sync();
    window.addEventListener(EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  const options = useMemo(() => availableOrders(students), [students]);
  // בלי בחירה: הסדר הידני אם נקבע (הוא ראשון ברשימה), אחרת שם פרטי.
  const by = options.find((o) => o.key === saved.by)?.key ?? options[0]!.key;
  const { desc } = saved;
  const ordered = useMemo(() => orderStudents(students, by, desc), [students, by, desc]);

  const change = useCallback((patch: Partial<Saved>) => {
    const next = { ...read(), ...patch };
    setSaved(next);
    try {
      localStorage.setItem(KEY, JSON.stringify(next));
      window.dispatchEvent(new Event(EVENT));
    } catch { /* אחסון חסום: הבחירה תישאר עד רענון */ }
  }, []);

  return { ordered, by, desc, options, change };
}

export type StudentOrder = ReturnType<typeof useStudentOrder>;
