import { escapeHtml } from "./print-html";

const ANSWERS_HEADING = /^[\s#*_]*תשובות[\s:*_]*$/;

/** הדף לתלמיד: בלי חלק התשובות ובלי סימני עיצוב של Markdown. */
export function studentVersion(text: string): string {
  const lines = text.split("\n");
  const cut = lines.findIndex((l) => ANSWERS_HEADING.test(l));
  return (cut >= 0 ? lines.slice(0, cut) : lines)
    .map((l) => l.replace(/^#{1,6}\s*/, "").replace(/\*\*(.+?)\*\*/g, "$1"))
    .join("\n").trim();
}

/** `cards` = שני עותקים זהים בדף, לגזירה. */
export function taskPrintBody(title: string, text: string, cards: boolean): string {
  const sheet = `<section class="sheet"><h1>${escapeHtml(title)}</h1><p>שם: ____________________ &nbsp; תאריך: ____________</p>
    <div class="text">${escapeHtml(studentVersion(text))}</div></section>`;
  return cards ? sheet + sheet : sheet;
}

export const TASK_PRINT_CSS =
  ".text{white-space:pre-wrap;font-size:14px;line-height:2} .sheet{break-inside:avoid} .sheet+.sheet{border-top:1px dashed #888;margin-top:10mm;padding-top:10mm}";
