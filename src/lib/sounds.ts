import { getSharedAudioContext } from "@/lib/warm-dashboard-media";
import successFanfare from "@/assets/sounds/success-fanfare.mp3.asset.json";
import victoryBell from "@/assets/sounds/victory-bell.mp3.asset.json";
import notificationChime from "@/assets/sounds/notification-chime.mp3.asset.json";
import classroomRingtone from "@/assets/sounds/classroom-ringtone.mp3.asset.json";
import randomAlarm from "@/assets/sounds/random-alarm.mp3.asset.json";
import warningTone from "@/assets/sounds/warning-tone.mp3.asset.json";
import longAlarm from "@/assets/sounds/long-alarm.mp3.asset.json";

export type SoundCategory = "achievement" | "transition" | "music";

export const SOUND_CATEGORY_LABELS: Record<SoundCategory, string> = {
  achievement: "הישגים וניצחונות",
  transition: "התראה ומעבר",
  music: "מוזיקה כללית",
};

type Recipe =
  | { kind: "beep"; freq: number; duration: number; type?: OscillatorType }
  | { kind: "chime"; notes: number[]; gap?: number; duration?: number }
  | { kind: "alarm"; cycles: number }
  | { kind: "arpeggio"; notes: number[]; gap: number; repeats: number }
  | { kind: "file"; url: string };

export type SoundDef = {
  id: string;
  label: string;
  description: string;
  emoji: string;
  category: SoundCategory;
  recipe: Recipe;
};

const N = { c5: 523, d5: 587, e5: 659, f5: 698, g5: 784, a5: 880, c6: 1046, e6: 1318 };

export const SOUND_LIBRARY: SoundDef[] = [
  // הישגים וניצחונות
  { id: "fanfare", label: "פנפרה", description: "אקורד ניצחון עולה", emoji: "🎺", category: "achievement",
    recipe: { kind: "arpeggio", notes: [N.c5, N.e5, N.g5, N.c6], gap: 0.09, repeats: 2 } },
  { id: "applause", label: "כל הכבוד!", description: "אקורד מז׳ורי נעים", emoji: "👏", category: "achievement",
    recipe: { kind: "chime", notes: [N.c5, N.e5, N.g5, N.c6], gap: 0.08 } },
  { id: "level_up", label: "עלייה בדרגה", description: "צליל התקדמות קצר", emoji: "⭐", category: "achievement",
    recipe: { kind: "arpeggio", notes: [N.g5, N.c6, N.e6], gap: 0.07, repeats: 1 } },
  { id: "point", label: "נקודה", description: "טפיחה קלה על כל נקודה", emoji: "✨", category: "achievement",
    recipe: { kind: "beep", freq: N.e6, duration: 0.16, type: "triangle" } },

  // התראה ומעבר
  { id: "silence", label: "שקט!", description: "צליל חד למשיכת תשומת לב", emoji: "🔕", category: "transition",
    recipe: { kind: "beep", freq: N.a5, duration: 0.5 } },
  { id: "start", label: "פתיחת שיעור", description: "אקורד עולה רגוע", emoji: "📚", category: "transition",
    recipe: { kind: "chime", notes: [N.c5, N.e5, N.g5] } },
  { id: "end", label: "סיום שיעור", description: "אקורד יורד", emoji: "🏁", category: "transition",
    recipe: { kind: "chime", notes: [N.g5, N.e5, N.c5] } },
  { id: "work", label: "זמן עבודה", description: "צליל רך לסימון התחלת עבודה", emoji: "✍️", category: "transition",
    recipe: { kind: "beep", freq: 440, duration: 0.8, type: "sine" } },
  { id: "break", label: "הפסקה", description: "פעמון הפסקה", emoji: "☕", category: "transition",
    recipe: { kind: "chime", notes: [N.e5, N.a5] } },
  { id: "alert", label: "התראה", description: "התראה דחופה", emoji: "🚨", category: "transition",
    recipe: { kind: "alarm", cycles: 3 } },

  // צלילים מוכנים שהתקבלו מהדרייב של המלמד
  { id: "drive_success", label: "פנפרת הצלחה", description: "פנפרה קצרה להישג מיוחד", emoji: "🏆", category: "achievement",
    recipe: { kind: "file", url: successFanfare.url } },
  { id: "drive_victory", label: "פעמון ניצחון", description: "פעמון חגיגי לסיום משימה", emoji: "🔔", category: "achievement",
    recipe: { kind: "file", url: victoryBell.url } },
  { id: "drive_notification", label: "צליל הודעה", description: "צליל קצר וברור לעדכון", emoji: "📣", category: "transition",
    recipe: { kind: "file", url: notificationChime.url } },
  { id: "drive_ringtone", label: "צלצול כיתתי", description: "צלצול מלא למעבר בין שיעורים", emoji: "🔔", category: "transition",
    recipe: { kind: "file", url: classroomRingtone.url } },
  { id: "drive_alarm", label: "אזעקה קצרה", description: "אזעקה ברורה לתשומת לב מיידית", emoji: "🚨", category: "transition",
    recipe: { kind: "file", url: randomAlarm.url } },
  { id: "drive_warning", label: "אזהרה", description: "צליל אזהרה קצר לפני מעבר", emoji: "⚠️", category: "transition",
    recipe: { kind: "file", url: warningTone.url } },
  { id: "drive_long_alarm", label: "צלצול ממושך", description: "צלצול ארוך לסיום טיימר או שיעור", emoji: "⏰", category: "transition",
    recipe: { kind: "file", url: longAlarm.url } },

  // מוזיקה כללית
  { id: "tefilla", label: "לפני תפילה", description: "צליל עדין ומרגיע", emoji: "🕊️", category: "music",
    recipe: { kind: "chime", notes: [N.c5, N.g5, N.c6], duration: 0.9 } },
  { id: "calm_loop", label: "רקע רגוע", description: "מוטיב שקט לזמן לימוד עצמי", emoji: "🎼", category: "music",
    recipe: { kind: "arpeggio", notes: [N.c5, N.e5, N.g5, N.e5], gap: 0.35, repeats: 3 } },
  { id: "niggun", label: "ניגון קצר", description: "מוטיב שמח לפתיחת יום", emoji: "🎵", category: "music",
    recipe: { kind: "arpeggio", notes: [N.c5, N.d5, N.e5, N.g5, N.e5, N.c5], gap: 0.18, repeats: 2 } },
];

export function getSound(id: string): SoundDef | undefined {
  return SOUND_LIBRARY.find((s) => s.id === id);
}

/** App events that can be mapped to a sound. */
export const SOUND_EVENTS = [
  { key: "points_awarded", label: "הענקת נקודות לתלמיד", defaultSound: "point" },
  { key: "badge_awarded", label: "הענקת תג", defaultSound: "fanfare" },
  { key: "reward_redeemed", label: "מימוש פרס", defaultSound: "applause" },
  { key: "campaign_complete", label: "השלמת מבצע כיתתי", defaultSound: "level_up" },
  { key: "timer_end", label: "סיום טיימר שיעור", defaultSound: "end" },
  { key: "lesson_transition", label: "מעבר שיעור / צלצול", defaultSound: "start" },
  { key: "attention", label: "בקשת שקט", defaultSound: "silence" },
  { key: "study_background", label: "רקע לזמן לימוד", defaultSound: "calm_loop" },
] as const;

export type SoundEventKey = (typeof SOUND_EVENTS)[number]["key"];

export function defaultSoundFor(eventKey: string): string {
  return SOUND_EVENTS.find((e) => e.key === eventKey)?.defaultSound ?? "point";
}

export type SoundPack = {
  id: string;
  label: string;
  description: string;
  emoji: string;
  /** Applied to every event when the pack is selected; each event can still be adjusted afterwards. */
  volume: number;
  sounds: Record<SoundEventKey, string>;
};

/** Ready-made mappings that let the הרב change the whole classroom soundscape in one action. */
export const SOUND_PACKS: SoundPack[] = [
  {
    id: "classic", label: "הערכה המקורית", emoji: "🎼", volume: 0.6,
    description: "הצלילים המוכרים של המערכת, בעוצמה מאוזנת.",
    sounds: {
      points_awarded: "point", badge_awarded: "fanfare", reward_redeemed: "applause",
      campaign_complete: "level_up", timer_end: "end", lesson_transition: "start",
      attention: "silence", study_background: "calm_loop",
    },
  },
  {
    id: "school", label: "צלצולים והתראות", emoji: "🔔", volume: 0.75,
    description: "ערכת צלילים מהדרייב: צלצול כיתתי, הודעות, אזהרות ופנפרות.",
    sounds: {
      points_awarded: "drive_notification", badge_awarded: "drive_success", reward_redeemed: "drive_victory",
      campaign_complete: "drive_success", timer_end: "drive_long_alarm", lesson_transition: "drive_ringtone",
      attention: "drive_warning", study_background: "calm_loop",
    },
  },
  {
    id: "gentle", label: "ערכה עדינה", emoji: "🕊️", volume: 0.35,
    description: "צלילים רכים ועוצמה נמוכה יותר, לכיתה רגועה.",
    sounds: {
      points_awarded: "point", badge_awarded: "applause", reward_redeemed: "tefilla",
      campaign_complete: "level_up", timer_end: "break", lesson_transition: "start",
      attention: "work", study_background: "calm_loop",
    },
  },
  {
    id: "energetic", label: "ערכה נמרצת", emoji: "🎺", volume: 0.9,
    description: "צלצולים ופנפרות בעוצמה גבוהה יותר, לפעילות ולעידוד.",
    sounds: {
      points_awarded: "drive_notification", badge_awarded: "drive_success", reward_redeemed: "drive_victory",
      campaign_complete: "fanfare", timer_end: "drive_alarm", lesson_transition: "drive_ringtone",
      attention: "drive_warning", study_background: "niggun",
    },
  },
];

export type SoundPackUpdate = {
  event_key: SoundEventKey;
  sound_id: string;
  enabled: boolean;
  volume: number;
  duration_scale: number;
};

/** Builds the full pack write set without changing unrelated event preferences. */
export function buildSoundPackUpdates(
  pack: SoundPack,
  current: Array<{ event_key: string; enabled: boolean; duration_scale: number; sound_id?: string; volume?: number }>,
): SoundPackUpdate[] {
  return SOUND_EVENTS.map((ev) => {
    const existing = current.find((p) => p.event_key === ev.key);
    return {
      event_key: ev.key,
      sound_id: pack.sounds[ev.key],
      enabled: existing?.enabled ?? true,
      volume: pack.volume,
      duration_scale: existing?.duration_scale ?? 1,
    };
  });
}

/* ------------------------------- playback ------------------------------- */

const MUTE_KEY = "app-sounds-muted";
const VOLUME_KEY = "app-sounds-volume";

export function isMuted(): boolean {
  try { return localStorage.getItem(MUTE_KEY) === "1"; } catch { return false; }
}
export function setMuted(muted: boolean) {
  try { localStorage.setItem(MUTE_KEY, muted ? "1" : "0"); } catch { /* ignore */ }
}
export function getMasterVolume(): number {
  try {
    const v = Number(localStorage.getItem(VOLUME_KEY));
    return Number.isFinite(v) && v > 0 ? Math.min(1, v) : 0.6;
  } catch { return 0.6; }
}
export function setMasterVolume(v: number) {
  try { localStorage.setItem(VOLUME_KEY, String(Math.min(1, Math.max(0, v)))); } catch { /* ignore */ }
}

/** Plays a sound from the library. `volume` is 0..1 and is scaled by the master volume. */
/* --------------------- uploaded (custom) sounds registry --------------------- */

const customUrls = new Map<string, string>();
const activeAudio = new Set<HTMLAudioElement>();
const activeOscillators = new Set<OscillatorNode>();
const playbackListeners = new Set<() => void>();
let lastPlaying = false;

function notifyPlaybackChange() {
  const playing = activeAudio.size > 0 || activeOscillators.size > 0;
  if (playing === lastPlaying) return;
  lastPlaying = playing;
  playbackListeners.forEach((listener) => listener());
}

/** Subscribes a stop button to real playback state, including scheduled Web Audio tones. */
export function subscribeSoundPlayback(listener: () => void): () => void {
  playbackListeners.add(listener);
  return () => playbackListeners.delete(listener);
}

export function isSoundPlaying(): boolean {
  return activeAudio.size > 0 || activeOscillators.size > 0;
}

/** Stops every sound started here: uploaded files, Drive pack files and synthesized tones. */
export function stopAllSounds() {
  for (const audio of [...activeAudio]) {
    activeAudio.delete(audio);
    try { audio.pause(); } catch { /* audio already released */ }
    try { audio.currentTime = 0; } catch { /* metadata may not be loaded yet */ }
  }
  for (const oscillator of [...activeOscillators]) {
    try { oscillator.stop(); } catch { /* oscillator already stopped */ }
  }
  activeOscillators.clear();
  notifyPlaybackChange();
}

/** Caches a signed playback URL for an uploaded sound so `playSound` can use it. */
export function registerCustomSoundUrl(soundId: string, url: string) {
  customUrls.set(soundId, url);
}

export function isCustomSound(soundId: string): boolean {
  return soundId.startsWith("custom:");
}

/** Plays an audio file, repeating it to lengthen it, and tracks it for the global stop button. */
function playAudioUrl(url: string, gain: number, repeats: number) {
  let left = Math.max(1, Math.round(repeats));
  const audio = new Audio(url);
  audio.volume = Math.min(1, Math.max(0, gain));
  activeAudio.add(audio);
  notifyPlaybackChange();

  const cleanup = () => {
    if (activeAudio.delete(audio)) notifyPlaybackChange();
  };
  audio.addEventListener("ended", () => {
    // A stopped audio element must never start its next repeat.
    if (!activeAudio.has(audio)) return;
    left -= 1;
    if (left > 0) {
      audio.currentTime = 0;
      void audio.play().catch(cleanup);
    } else {
      cleanup();
    }
  });
  audio.addEventListener("error", cleanup, { once: true });
  void audio.play().catch(cleanup);
}

/**
 * Plays a sound from the library, or an uploaded sound when `id` starts with `custom:`.
 * `volume` is 0..1 and is scaled by the master volume.
 * `durationScale` stretches built-in sounds (and repeats file sounds) — 1 = original length.
 */
export function playSound(id: string, volume = 1, durationScale = 1) {
  if (isMuted()) return;
  const gain = Math.min(1, Math.max(0, volume)) * getMasterVolume();
  if (gain <= 0) return;
  const scale = Number.isFinite(durationScale) ? Math.min(5, Math.max(0.5, durationScale)) : 1;

  if (isCustomSound(id)) {
    const url = customUrls.get(id);
    if (url) playAudioUrl(url, gain, scale);
    return;
  }

  const def = getSound(id);
  if (!def) return;
  if (def.recipe.kind === "file") {
    playAudioUrl(def.recipe.url, gain, scale);
    return;
  }
  try {
    const ctx = getSharedAudioContext() ?? new AudioContext();
    ctx.resume?.().catch(() => {});
    const r = def.recipe;
    if (r.kind === "beep") {
      tone(ctx, r.freq, r.duration * scale, r.type ?? "sine", 0, gain);
    } else if (r.kind === "chime") {
      const gap = (r.gap ?? 0.15) * scale;
      r.notes.forEach((f, i) => tone(ctx, f, (r.duration ?? 0.4) * scale, "sine", i * gap, gain));
    } else if (r.kind === "arpeggio") {
      const gap = r.gap * scale;
      const repeats = Math.max(1, Math.round(r.repeats * scale));
      let step = 0;
      for (let rep = 0; rep < repeats; rep++) {
        for (const f of r.notes) {
          tone(ctx, f, Math.max(0.2, gap), "sine", step * gap, gain);
          step++;
        }
      }
    } else {
      const cycles = Math.max(1, Math.round(r.cycles * scale));
      for (let i = 0; i < cycles; i++) {
        tone(ctx, 880, 0.18, "square", i * 0.45, gain);
        tone(ctx, 660, 0.18, "square", i * 0.45 + 0.22, gain);
      }
    }
  } catch { /* audio unavailable — silent */ }
}

function tone(
  ctx: AudioContext, freq: number, dur: number,
  type: OscillatorType, delay: number, gain: number,
) {
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = type;
  o.frequency.value = freq;
  o.connect(g);
  g.connect(ctx.destination);
  activeOscillators.add(o);
  notifyPlaybackChange();
  o.onended = () => {
    activeOscillators.delete(o);
    o.disconnect();
    g.disconnect();
    notifyPlaybackChange();
  };
  const t0 = ctx.currentTime + delay;
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(Math.max(0.0002, 0.25 * gain), t0 + 0.02);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.start(t0);
  o.stop(t0 + dur + 0.02);
}
