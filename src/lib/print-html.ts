/** הדפסה דרך מסגרת נסתרת, כך שחוסם חלונות קופצים לא מפריע. `body` חייב להיות HTML שעבר `escapeHtml`. */
export function escapeHtml(s: string): string {
  return s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
}

export function printHtml(title: string, body: string, css = ""): boolean {
  const frame = document.createElement("iframe");
  frame.setAttribute("aria-hidden", "true");
  frame.style.cssText = "position:fixed;inset-inline-end:0;bottom:0;width:0;height:0;border:0;";
  document.body.appendChild(frame);
  const w = frame.contentWindow;
  if (!w) { frame.remove(); return false; }
  w.document.open();
  w.document.write(`<!doctype html><html dir="rtl" lang="he"><head><meta charset="utf-8"><title>${escapeHtml(title)}</title>
    <style>@page{size:A4;margin:14mm} body{font-family:Heebo,Arial,sans-serif;color:#111;font-size:13px;line-height:1.6;margin:0} h1{font-size:20px;margin:0 0 4px}
    table{width:100%;border-collapse:collapse} th,td{border:1px solid #bbb;padding:4px 6px;text-align:center} th{background:#f2f2f2} .name{text-align:right} tr{break-inside:avoid} ${css}</style>
    </head><body>${body}</body></html>`);
  w.document.close();
  setTimeout(() => { w.focus(); w.print(); setTimeout(() => frame.remove(), 2000); }, 300);
  return true;
}
