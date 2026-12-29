/** מבנה סיכום ה-AI של הקלטת שיעור, וניקוי של תשובת המודל לפני שמירה. */
export type LessonAiSummary = { summary: string; key_points: string[]; decisions: string[] };

function cleanList(value: unknown, max: number): string[] {
  if (!Array.isArray(value)) return [];
  const out: string[] = [];
  for (const item of value) {
    const text = String(item ?? "").replace(/\s+/g, " ").trim().slice(0, 500);
    if (text && !out.includes(text)) out.push(text);
    if (out.length >= max) break;
  }
  return out;
}

/** מחזיר null כשהתשובה אינה JSON תקין או שאין בה סיכום. */
export function parseLessonSummary(raw: string): LessonAiSummary | null {
  let parsed: { summary?: unknown; key_points?: unknown; decisions?: unknown };
  try { parsed = JSON.parse(raw) as typeof parsed; } catch { return null; }
  if (!parsed || typeof parsed !== "object") return null;
  const summary = String(parsed.summary ?? "").trim().slice(0, 8000);
  if (!summary) return null;
  return { summary, key_points: cleanList(parsed.key_points, 12), decisions: cleanList(parsed.decisions, 12) };
}
