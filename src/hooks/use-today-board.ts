import { useMemo } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { listClasses } from "@/lib/classes.functions";
import { listStudents } from "@/lib/students.functions";
import { deleteDayBonus, getDayData, type DayData } from "@/lib/day-tracking.functions";
import {
  cancelQueued, newId, pendingAttendance, pendingFor, type AttendanceStatus, type QueuePayloads,
} from "@/lib/offline-queue";
import { withOfflineCopy } from "@/lib/offline-snapshot";
import { lessonAgenda, type AgendaItem } from "@/lib/today-screen";
import type { OrderableStudent } from "@/lib/student-order";
import { useOfflineWrites } from "@/hooks/use-offline-writes";

export type TodayData = {
  attendance: DayData["attendance"];
  bonuses: { id: string; student_id: string; points: number }[];
  lessons: AgendaItem[];
  closure: string | null;
};

/** הכיתות הפעילות של המלמד עצמו. */
export function useOwnClasses(userId: string) {
  const list = useServerFn(listClasses);
  return useQuery({
    queryKey: ["today-classes", userId],
    networkMode: "always",
    queryFn: () => withOfflineCopy("classes", userId, async () =>
      (await list())
        .filter((c) => c.owner_id === userId && c.status !== "archived")
        .map((c) => ({ id: c.id, name: c.name }))),
  });
}

/**
 * הנתונים והפעולות של מסך "היום". מפתחות השאילתות נפרדים משאר המסכים, כי העותק
 * לשימוש בלי חיבור מכיל רק חלק מהשדות ואסור שמסך עריכה יקבל אותו.
 */
export function useTodayBoard(classId: string, date: string) {
  const qc = useQueryClient();
  const listS = useServerFn(listStudents);
  const dayFn = useServerFn(getDayData);
  const removeBonus = useServerFn(deleteDayBonus);
  const { pending, submit } = useOfflineWrites();

  const students = useQuery({
    queryKey: ["today-students", classId],
    enabled: !!classId,
    networkMode: "always",
    queryFn: () => withOfflineCopy("students", classId, async (): Promise<OrderableStudent[]> =>
      (await listS({ data: { classId } })).map((s) => ({
        id: s.id, name: s.name, first_name: s.first_name, last_name: s.last_name,
        father_name: s.father_name, birth_date: s.birth_date, sort_order: s.sort_order,
      }))),
  });

  const day = useQuery({
    queryKey: ["today", classId, date],
    enabled: !!classId,
    networkMode: "always",
    queryFn: () => withOfflineCopy("day", `${classId}|${date}`, async (): Promise<TodayData> => {
      const d = await dayFn({ data: { classId, date } });
      return {
        attendance: d.attendance,
        bonuses: d.bonuses.map(({ id, student_id, points }) => ({ id, student_id, points })),
        lessons: d.mode === "timetable" ? lessonAgenda(d.slots) : [],
        closure: d.closure?.label ?? null,
      };
    }),
  });

  const status = useMemo(() => {
    const m = new Map<string, AttendanceStatus>();
    for (const a of day.data?.attendance ?? []) m.set(a.student_id, a.status as AttendanceStatus);
    for (const [id, s] of pendingAttendance(pending, classId, date)) m.set(id, s);
    return m;
  }, [day.data, pending, classId, date]);

  const points = useMemo(() => {
    const waiting = pendingFor(pending, "bonus", classId, date);
    const ids = new Set(waiting.map((b) => b.id));
    const m = new Map<string, number>();
    const add = (id: string, n: number) => m.set(id, (m.get(id) ?? 0) + n);
    for (const b of day.data?.bonuses ?? []) if (!ids.has(b.id)) add(b.student_id, b.points);
    for (const b of waiting) add(b.studentId, b.points);
    return m;
  }, [day.data, pending, classId, date]);

  const onError = (e: unknown) => toast.error(e instanceof Error ? e.message : "השמירה נכשלה");

  const mark = useMutation({
    networkMode: "always", onError,
    mutationFn: ({ ids, status: next }: { ids: string[]; status: AttendanceStatus }) =>
      submit("attendance", { classId, date, rows: ids.map((studentId) => ({ studentId, status: next })) }),
  });

  const undoBonus = useMutation({
    networkMode: "always", onError,
    mutationFn: async (id: string) => {
      if (cancelQueued(id)) return;
      await removeBonus({ data: { classId, id } });
      qc.setQueryData<TodayData>(["today", classId, date], (d) =>
        d && { ...d, bonuses: d.bonuses.filter((b) => b.id !== id) });
    },
  });

  const giveBonus = useMutation({
    networkMode: "always", onError,
    mutationFn: (v: { studentId: string; note: string; id: string }) =>
      submit("bonus", { classId, date, points: 1, ...v }),
  });

  const addEvent = useMutation({
    networkMode: "always", onError,
    onSuccess: () => { toast.success("נרשם"); },
    mutationFn: (v: { studentId: string; kind: QueuePayloads["event"]["kind"]; note: string }) =>
      submit("event", { id: newId(), classId, date, ...v }),
  });

  return {
    students, day, status, points,
    mark: (ids: string[], next: AttendanceStatus) => mark.mutate({ ids, status: next }),
    give: (studentId: string, name: string, note: string) => {
      const id = newId();
      giveBonus.mutate({ id, studentId, note });
      toast.success(`נקודה ל${name}: ${note}`, { action: { label: "ביטול", onClick: () => undoBonus.mutate(id) } });
    },
    addEvent: addEvent.mutate,
  };
}
