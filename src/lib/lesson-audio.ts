/**
 * עזרי שמע להקלטות שיעור — בלי תלות ב-UI, כדי שההתנהגות בטלפון תהיה ניתנת לבדיקה.
 * iPhone מקליט MP4/AAC ולא WebM, ולחלק מקובצי השמע בטלפון אין סוג (MIME) בכלל.
 */

/** סיומות שמע שמותר להעלות כהקלטת שיעור (גם השרת בודק מולן). */
export const LESSON_AUDIO_EXTENSIONS = [
  "mp3", "wav", "ogg", "oga", "opus", "m4a", "aac", "flac", "webm", "weba", "mp4", "amr", "3gp", "wma",
] as const;

/** ערך accept לבורר הקבצים: סוג שמע כללי + סיומות, כדי שגם טלפון שלא מזהה את הסוג יציג את הקובץ. */
export const ACCEPT_LESSON_AUDIO = ["audio/*", ...LESSON_AUDIO_EXTENSIONS.map((e) => `.${e}`)].join(",");

export function fileExtension(name: string): string {
  return name.includes(".") ? (name.split(".").pop() ?? "").toLowerCase() : "";
}

export function isLessonAudioFilename(name: string): boolean {
  return (LESSON_AUDIO_EXTENSIONS as readonly string[]).includes(fileExtension(name));
}

/** קובץ שמע תקין: לפי הסוג שהדפדפן מדווח, ואם אין — לפי הסיומת. */
export function isLessonAudioFile(file: { name: string; type: string }): boolean {
  return (file.type || "").toLowerCase().startsWith("audio/") || isLessonAudioFilename(file.name);
}

const MIME_BY_EXT: Record<string, string> = {
  mp3: "audio/mpeg", wav: "audio/wav", ogg: "audio/ogg", oga: "audio/ogg", opus: "audio/ogg",
  m4a: "audio/mp4", mp4: "audio/mp4", aac: "audio/aac", flac: "audio/flac", webm: "audio/webm",
  weba: "audio/webm", amr: "audio/amr", "3gp": "audio/3gpp", wma: "audio/x-ms-wma",
};

/** סוג התוכן לשמירה: תמיד סוג שמע, גם כשהטלפון מדווח video/mp4 או לא מדווח כלום. */
export function lessonAudioContentType(file: { name: string; type: string }): string {
  const type = (file.type || "").toLowerCase().split(";")[0] ?? "";
  if (type.startsWith("audio/")) return type;
  return MIME_BY_EXT[fileExtension(file.name)] ?? "audio/mpeg";
}

export type RecordingFormat = { mimeType: string; ext: string };

const RECORDING_CANDIDATES: RecordingFormat[] = [
  { mimeType: "audio/webm;codecs=opus", ext: "webm" },
  { mimeType: "audio/webm", ext: "webm" },
  { mimeType: "audio/mp4", ext: "m4a" },
  { mimeType: "audio/ogg;codecs=opus", ext: "ogg" },
];

/**
 * בוחר פורמט הקלטה שהדפדפן הזה תומך בו. iPhone לא תומך ב-WebM ולכן מקבל MP4.
 * מחזיר null כשאף אחד לא נתמך במפורש — אז מקליטים בברירת המחדל של הדפדפן.
 */
export function pickRecordingFormat(isSupported: (mimeType: string) => boolean): RecordingFormat | null {
  for (const c of RECORDING_CANDIDATES) {
    try { if (isSupported(c.mimeType)) return c; } catch { /* דפדפן ישן */ }
  }
  return null;
}

/** סיומת קובץ לפי סוג ההקלטה שהדפדפן הפיק בפועל. */
export function extensionForRecording(mimeType: string): string {
  const m = mimeType.toLowerCase();
  if (m.includes("webm")) return "webm";
  if (m.includes("mp4") || m.includes("m4a") || m.includes("aac")) return "m4a";
  if (m.includes("ogg")) return "ogg";
  if (m.includes("wav")) return "wav";
  if (m.includes("mpeg") || m.includes("mp3")) return "mp3";
  return "webm";
}

/** הפורמט שנמסר לתמלול, לפי שם הקובץ והסוג השמור. */
export function transcriptionFormat(path: string, mime: string): string {
  const ext = fileExtension(path);
  const m = mime.toLowerCase();
  if (ext === "wav" || m.includes("wav")) return "wav";
  if (ext === "mp3" || m.includes("mpeg") || m.includes("mp3")) return "mp3";
  if (ext === "m4a" || ext === "mp4" || ext === "aac" || m.includes("mp4") || m.includes("aac")) return "m4a";
  if (ext === "ogg" || ext === "oga" || ext === "opus" || m.includes("ogg")) return "ogg";
  if (ext === "flac" || m.includes("flac")) return "flac";
  return "webm";
}

export function formatDuration(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const p = (n: number) => String(n).padStart(2, "0");
  return h > 0 ? `${h}:${p(m)}:${p(s % 60)}` : `${m}:${p(s % 60)}`;
}
