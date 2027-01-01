/** סיכום נוכחות לטווח תאריכים. אחוז הנוכחות מחושב כמו ב-attendance-decline: נוכח או איחור, מתוך הימים שסומנו. */
export type AttendanceCounts = { present: number; late: number; absent: number; excused: number };
export type AttendanceRow = { student_id: string; date: string; status: string };

const empty = (): AttendanceCounts => ({ present: 0, late: 0, absent: 0, excused: 0 });

export function attendanceRate(c: AttendanceCounts): number | null {
  const marked = c.present + c.late + c.absent + c.excused;
  return marked ? Math.round(((c.present + c.late) / marked) * 100) : null;
}

export function buildAttendanceReport(studentIds: string[], rows: AttendanceRow[]) {
  const byStudent = new Map(studentIds.map((id) => [id, empty()]));
  const totals = empty();
  const days = new Set<string>();
  for (const r of rows) {
    const counts = byStudent.get(r.student_id);
    if (!counts || !(r.status in totals)) continue;
    const status = r.status as keyof AttendanceCounts;
    counts[status] += 1;
    totals[status] += 1;
    days.add(r.date);
  }
  return { byStudent, totals, days: days.size, rate: attendanceRate(totals) };
}
