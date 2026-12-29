import { describe, expect, it } from "vitest";
import {
  ACCEPT_LESSON_AUDIO, extensionForRecording, isLessonAudioFile, lessonAudioContentType,
  pickRecordingFormat, transcriptionFormat,
} from "@/lib/lesson-audio";
import { parseLessonSummary } from "@/lib/lesson-summary";

describe("lesson recording on phones", () => {
  it("records WebM where it is supported and MP4 on iPhone", () => {
    expect(pickRecordingFormat(() => true)?.ext).toBe("webm");
    const iphone = pickRecordingFormat((m) => m.startsWith("audio/mp4"));
    expect(iphone).toEqual({ mimeType: "audio/mp4", ext: "m4a" });
    expect(pickRecordingFormat(() => false)).toBeNull();
    expect(pickRecordingFormat(() => { throw new Error("old browser"); })).toBeNull();
  });

  it("names the recorded file after what the browser actually produced", () => {
    expect(extensionForRecording("audio/mp4;codecs=mp4a.40.2")).toBe("m4a");
    expect(extensionForRecording("audio/webm;codecs=opus")).toBe("webm");
  });

  it("accepts phone audio files whose type is missing or reported as video", () => {
    expect(isLessonAudioFile({ name: "הקלטה חדשה.m4a", type: "" })).toBe(true);
    expect(isLessonAudioFile({ name: "voice.3gp", type: "video/3gpp" })).toBe(true);
    expect(isLessonAudioFile({ name: "memo", type: "audio/x-m4a" })).toBe(true);
    expect(isLessonAudioFile({ name: "notes.pdf", type: "application/pdf" })).toBe(false);
    expect(ACCEPT_LESSON_AUDIO).toContain("audio/*");
    expect(ACCEPT_LESSON_AUDIO).toContain(".m4a");
  });

  it("always stores and transcribes with a real audio type", () => {
    expect(lessonAudioContentType({ name: "a.mp4", type: "video/mp4" })).toBe("audio/mp4");
    expect(lessonAudioContentType({ name: "a.amr", type: "" })).toBe("audio/amr");
    expect(lessonAudioContentType({ name: "a.webm", type: "audio/webm;codecs=opus" })).toBe("audio/webm");
    expect(transcriptionFormat("u/1-lesson.m4a", "audio/mp4")).toBe("m4a");
    expect(transcriptionFormat("u/1-lesson.mp3", "audio/mpeg")).toBe("mp3");
    expect(transcriptionFormat("u/1-lesson.webm", "audio/webm")).toBe("webm");
  });
});

describe("lesson AI summary", () => {
  it("keeps key points and decisions, and rejects an answer without a summary", () => {
    const ok = parseLessonSummary(JSON.stringify({
      summary: " נלמדה סוגיית שניים אוחזין ", key_points: ["נקודה א", "נקודה א", "", "נקודה ב"],
      decisions: ["מבחן ביום חמישי"],
    }));
    expect(ok).toEqual({ summary: "נלמדה סוגיית שניים אוחזין", key_points: ["נקודה א", "נקודה ב"], decisions: ["מבחן ביום חמישי"] });
    expect(parseLessonSummary('{"summary":"","key_points":[],"decisions":[]}')).toBeNull();
    expect(parseLessonSummary("not json")).toBeNull();
  });
});
