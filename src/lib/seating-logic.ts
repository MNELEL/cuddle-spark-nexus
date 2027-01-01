export type SeatPos = { row: number; col: number };

export type ScoringStudent = {
  id: string;
  height: "low" | "mid" | "high";
  row_pref: "front" | "mid" | "back" | "any";
  corner_pref: boolean;
  seat_row: number | null;
  seat_col: number | null;
  seat_locked: boolean;
};

export type ScoringRelation = {
  student_a: string;
  student_b: string;
  kind: "friend" | "avoid" | "distance";
};

export type Violation = {
  kind: "friend" | "avoid" | "distance" | "row" | "corner" | "height";
  severity: "hard" | "soft";
  message: string;
  studentIds: string[];
};

const ZONE_LABELS = { front: "מקדימה", mid: "באמצע", back: "מאחור" } as const;

const cheby = (a: SeatPos, b: SeatPos) => Math.max(Math.abs(a.row - b.row), Math.abs(a.col - b.col));

function rowZone(row: number, rows: number): "front" | "mid" | "back" {
  if (rows <= 2) return row === 0 ? "front" : "back";
  const third = rows / 3;
  if (row < third) return "front";
  if (row >= 2 * third) return "back";
  return "mid";
}

export function computeViolations(
  students: ScoringStudent[],
  relations: ScoringRelation[],
  rows: number,
  cols: number,
): Violation[] {
  const byId = new Map(students.map((s) => [s.id, s]));
  const seated = students.filter((s) => s.seat_row !== null && s.seat_col !== null);
  const v: Violation[] = [];
  const nameRef = (id: string) => id; // names resolved in UI

  // relations
  for (const r of relations) {
    const a = byId.get(r.student_a);
    const b = byId.get(r.student_b);
    if (!a || !b) continue;
    if (a.seat_row === null || b.seat_row === null) continue;
    const pa = { row: a.seat_row!, col: a.seat_col! };
    const pb = { row: b.seat_row!, col: b.seat_col! };
    const d = cheby(pa, pb);
    if (r.kind === "friend" && d > 1) {
      v.push({ kind: "friend", severity: "soft", message: "חברים יושבים רחוק", studentIds: [a.id, b.id] });
    } else if (r.kind === "avoid" && d <= 1) {
      v.push({ kind: "avoid", severity: "hard", message: "תלמידים שצריך להפריד יושבים יחד", studentIds: [a.id, b.id] });
    } else if (r.kind === "distance" && d < 3) {
      v.push({ kind: "distance", severity: "hard", message: "אילוץ ריחוק לא מתקיים", studentIds: [a.id, b.id] });
    }
  }

  // personal preferences
  for (const s of seated) {
    const zone = rowZone(s.seat_row!, rows);
    if (s.row_pref !== "any" && s.row_pref !== zone) {
      v.push({ kind: "row", severity: "soft", message: `מעדיף לשבת ${ZONE_LABELS[s.row_pref]}`, studentIds: [s.id] });
    }
    if (s.corner_pref && s.seat_col !== 0 && s.seat_col !== cols - 1) {
      v.push({ kind: "corner", severity: "soft", message: "העדפת פינה לא מתקיימת", studentIds: [s.id] });
    }
    if (s.height === "high" && zone === "front") {
      v.push({ kind: "height", severity: "soft", message: "תלמיד גבוה בשורה קדמית", studentIds: [s.id] });
    }
    if (s.height === "low" && zone === "back") {
      v.push({ kind: "height", severity: "soft", message: "תלמיד נמוך בשורה אחורית", studentIds: [s.id] });
    }
  }
  void nameRef;
  return v;
}

export function scoreAssignment(
  students: ScoringStudent[],
  relations: ScoringRelation[],
  rows: number,
  cols: number,
): number {
  const v = computeViolations(students, relations, rows, cols);
  let score = 0;
  for (const x of v) score -= x.severity === "hard" ? 100 : 5;
  return score;
}

/** מניח תלמידים במקומות, ומחזיר עותק. */
function seatAll(students: ScoringStudent[], assign: Map<string, SeatPos | null>): ScoringStudent[] {
  return students.map((s) => {
    if (!assign.has(s.id)) return s;
    const seat = assign.get(s.id) ?? null;
    return { ...s, seat_row: seat?.row ?? null, seat_col: seat?.col ?? null };
  });
}

/**
 * שיפור מקומי: מחליף בין שני מקומות (או עובר למקום פנוי) כל עוד הציון עולה.
 * `score` מאפשר לתקן רק הפרות קריטיות בלי לשנות את שאר ההצעה.
 */
function improveBySwaps(
  students: ScoringStudent[],
  freeSeats: SeatPos[],
  start: Map<string, SeatPos | null>,
  score: (projected: ScoringStudent[]) => number,
): Map<string, SeatPos | null> {
  const key = (p: SeatPos) => `${p.row}:${p.col}`;
  const at = new Map<string, string>();
  for (const [id, seat] of start) if (seat) at.set(key(seat), id);
  const assign = new Map(start);
  let best = score(seatAll(students, assign));
  const put = (id: string | undefined, seat: SeatPos) => {
    if (id) { assign.set(id, seat); at.set(key(seat), id); } else at.delete(key(seat));
  };
  for (let pass = 0; pass < 6 && best < 0; pass++) {
    let changed = false;
    for (let i = 0; i < freeSeats.length && best < 0; i++) for (let j = i + 1; j < freeSeats.length; j++) {
      const a = freeSeats[i]!, b = freeSeats[j]!;
      const inA = at.get(key(a)), inB = at.get(key(b));
      if (!inA && !inB) continue;
      put(inA, b); put(inB, a);
      const next = score(seatAll(students, assign));
      if (next > best) { best = next; changed = true; } else { put(inA, a); put(inB, b); }
    }
    if (!changed) break;
  }
  return assign;
}

function freeSeatsOf(students: ScoringStudent[], rows: number, cols: number, hiddenSeats: Set<string>): SeatPos[] {
  const taken = new Set(students.filter((s) => s.seat_locked && s.seat_row !== null && s.seat_col !== null)
    .map((s) => `${s.seat_row}:${s.seat_col}`));
  const seats: SeatPos[] = [];
  for (let row = 0; row < rows; row++) for (let col = 0; col < cols; col++) {
    if (!hiddenSeats.has(`${row}:${col}`) && !taken.has(`${row}:${col}`)) seats.push({ row, col });
  }
  return seats;
}

/**
 * הצעה חיצונית (AI) הופכת לסידור תקין: נעולים לא זזים, כפילויות ומקומות חסומים נפסלים,
 * מי שנשכח מקבל מקום פנוי, והפרות קריטיות מתוקנות בהחלפות.
 */
export function repairPlacements(
  students: ScoringStudent[],
  relations: ScoringRelation[],
  rows: number,
  cols: number,
  hiddenSeats: Set<string>,
  proposed: { studentId: string; row: number; col: number }[],
): { assign: Map<string, SeatPos | null>; accepted: number } {
  const free = freeSeatsOf(students, rows, cols, hiddenSeats);
  const open = new Map(free.map((p) => [`${p.row}:${p.col}`, p]));
  const movable = new Set(students.filter((s) => !s.seat_locked).map((s) => s.id));
  const assign = new Map<string, SeatPos | null>();
  for (const p of proposed) {
    const seat = open.get(`${p.row}:${p.col}`);
    if (!seat || !movable.has(p.studentId) || assign.has(p.studentId)) continue;
    assign.set(p.studentId, seat);
    open.delete(`${p.row}:${p.col}`);
  }
  const accepted = assign.size;
  const left = [...open.values()];
  for (const id of movable) if (!assign.has(id)) assign.set(id, left.shift() ?? null);
  const hardOnly = (projected: ScoringStudent[]) =>
    -computeViolations(projected, relations, rows, cols).filter((v) => v.severity === "hard").length;
  return { assign: improveBySwaps(students, free, assign, hardOnly), accepted };
}

export type SeatReason = { ok: boolean; text: string };

/** למה כל תלמיד יושב במקומו: מה מתקיים ומה לא, לפי ההגדרות שלו והקשרים שנרשמו. */
export function explainSeating(
  students: ScoringStudent[],
  relations: ScoringRelation[],
  rows: number,
  cols: number,
  nameOf: (id: string) => string,
  balanceHeight = true,
): { byStudent: Map<string, SeatReason[]>; met: number; total: number } {
  const seated = new Map(students.filter((s) => s.seat_row !== null && s.seat_col !== null).map((s) => [s.id, s]));
  const byStudent = new Map<string, SeatReason[]>([...seated.keys()].map((id) => [id, []]));
  let met = 0;
  let total = 0;
  const note = (ids: [string, string][], ok: boolean) => {
    total += 1;
    if (ok) met += 1;
    for (const [id, text] of ids) byStudent.get(id)!.push({ ok, text });
  };
  for (const r of relations) {
    const a = seated.get(r.student_a), b = seated.get(r.student_b);
    if (!a || !b) continue;
    const d = cheby({ row: a.seat_row!, col: a.seat_col! }, { row: b.seat_row!, col: b.seat_col! });
    const ok = r.kind === "friend" ? d <= 1 : r.kind === "avoid" ? d > 1 : d >= 3;
    const text = (other: string) => r.kind === "friend"
      ? (ok ? `ליד ${other}` : `רחוק מ${other}, שהוגדר כחבר`)
      : ok ? `בהפרדה מ${other}` : `קרוב מדי ל${other}`;
    note([[a.id, text(nameOf(b.id))], [b.id, text(nameOf(a.id))]], ok);
  }
  for (const s of seated.values()) {
    const zone = rowZone(s.seat_row!, rows);
    if (s.row_pref !== "any") {
      const ok = s.row_pref === zone;
      note([[s.id, ok ? `יושב ${ZONE_LABELS[zone]} כפי שהוגדר` : `הוגדר לשבת ${ZONE_LABELS[s.row_pref]}`]], ok);
    }
    if (s.corner_pref) {
      const ok = s.seat_col === 0 || s.seat_col === cols - 1;
      note([[s.id, ok ? "בצד הכיתה כפי שהוגדר" : "הוגדר לשבת בצד"]], ok);
    }
    if (balanceHeight && s.height === "high") note([[s.id, zone === "front" ? "גבוה, ועלול להסתיר" : "גבוה, ולא מסתיר מקדימה"]], zone !== "front");
    if (balanceHeight && s.height === "low") note([[s.id, zone === "back" ? "נמוך, ויושב מאחור" : "נמוך, ורואה את הלוח"]], zone !== "back");
  }
  return { byStudent, met, total };
}

/**
 * Smart shuffle: random-restart search. Tries `tries` random assignments
 * of movable students to free seats, then improves the best one by swapping seats.
 * Returns map of studentId -> {row,col} for ALL movable students (or null if unseated).
 */
export function smartAssign(
  students: ScoringStudent[],
  relations: ScoringRelation[],
  rows: number,
  cols: number,
  hiddenSeats: Set<string>,
  tries = 200,
): Map<string, SeatPos | null> {
  const freeSeats = freeSeatsOf(students, rows, cols, hiddenSeats);
  const movable = students.filter((s) => !s.seat_locked);

  let best: { score: number; assign: Map<string, SeatPos | null> } | null = null;

  for (let t = 0; t < tries; t++) {
    const pool = [...freeSeats];
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [pool[i], pool[j]] = [pool[j], pool[i]];
    }
    const order = [...movable];
    for (let i = order.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [order[i], order[j]] = [order[j], order[i]];
    }
    const assign = new Map<string, SeatPos | null>();
    const projected: ScoringStudent[] = students.map((s) => ({ ...s }));
    const idx = new Map(projected.map((s, i) => [s.id, i]));
    for (let i = 0; i < order.length; i++) {
      if (i < pool.length) {
        const seat = pool[i];
        assign.set(order[i].id, seat);
        const k = idx.get(order[i].id)!;
        projected[k].seat_row = seat.row;
        projected[k].seat_col = seat.col;
      } else {
        assign.set(order[i].id, null);
        const k = idx.get(order[i].id)!;
        projected[k].seat_row = null;
        projected[k].seat_col = null;
      }
    }
    const score = scoreAssignment(projected, relations, rows, cols);
    if (!best || score > best.score) {
      best = { score, assign };
      if (score === 0) break;
    }
  }
  if (!best) return new Map();
  return improveBySwaps(students, freeSeats, best.assign, (p) => scoreAssignment(p, relations, rows, cols));
}