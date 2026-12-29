import { afterEach, describe, expect, it, vi } from "vitest";
import {
  SOUND_EVENTS, SOUND_LIBRARY, SOUND_PACKS, buildSoundPackUpdates, defaultSoundFor, getSound,
  isSoundPlaying, playSound, registerCustomSoundUrl, stopAllSounds,
} from "@/lib/sounds";

class FakeAudio {
  static instances: FakeAudio[] = [];
  volume = 1;
  currentTime = 0;
  play = vi.fn(async () => {});
  pause = vi.fn(() => {});
  private listeners = new Map<string, () => void>();

  constructor(public src: string) { FakeAudio.instances.push(this); }
  addEventListener(event: string, listener: () => void) { this.listeners.set(event, listener); }
  dispatch(event: string) { this.listeners.get(event)?.(); }
}

afterEach(() => {
  stopAllSounds();
  FakeAudio.instances = [];
  vi.unstubAllGlobals();
});

describe("sound packs", () => {
  it("maps every event to a real library sound in every pack", () => {
    expect(SOUND_PACKS.length).toBeGreaterThanOrEqual(4);
    for (const pack of SOUND_PACKS) {
      expect(pack.volume).toBeGreaterThan(0);
      expect(pack.volume).toBeLessThanOrEqual(1);
      for (const ev of SOUND_EVENTS) {
        expect(getSound(pack.sounds[ev.key]), `${pack.id}:${ev.key}`).toBeDefined();
      }
    }
  });

  it("keeps the classic pack identical to the existing event defaults", () => {
    const classic = SOUND_PACKS.find((p) => p.id === "classic")!;
    for (const ev of SOUND_EVENTS) {
      expect(classic.sounds[ev.key]).toBe(defaultSoundFor(ev.key));
    }
  });

  it("applies sound and volume while preserving enabled state and duration", () => {
    const gentle = SOUND_PACKS.find((p) => p.id === "gentle")!;
    const updates = buildSoundPackUpdates(gentle, [{
      event_key: "points_awarded", sound_id: "custom:existing", enabled: false, volume: 0.8, duration_scale: 2.5,
    }]);
    const points = updates.find((u) => u.event_key === "points_awarded")!;
    expect(points).toEqual({
      event_key: "points_awarded", sound_id: "point", enabled: false, volume: 0.35, duration_scale: 2.5,
    });
    const badge = updates.find((u) => u.event_key === "badge_awarded")!;
    expect(badge.enabled).toBe(true);
    expect(badge.duration_scale).toBe(1);
  });

  it("serves every Drive-backed sound from an uploaded app asset", () => {
    const driveSounds = SOUND_LIBRARY.filter((s) => s.id.startsWith("drive_"));
    expect(driveSounds).toHaveLength(7);
    for (const sound of driveSounds) {
      expect(sound.recipe.kind).toBe("file");
      if (sound.recipe.kind === "file") expect(sound.recipe.url).toMatch(/^\/__l5e\/assets-v1\/.+\.mp3$/);
    }
  });
});

describe("stopAllSounds", () => {
  it("stops an uploaded sound and prevents its next repeat", () => {
    vi.stubGlobal("localStorage", { getItem: () => null, setItem: () => {} });
    vi.stubGlobal("Audio", FakeAudio);
    registerCustomSoundUrl("custom:stop-test", "/stop-test.mp3");

    playSound("custom:stop-test", 1, 3);
    const audio = FakeAudio.instances[0]!;
    expect(isSoundPlaying()).toBe(true);
    expect(audio.play).toHaveBeenCalledTimes(1);

    stopAllSounds();
    expect(isSoundPlaying()).toBe(false);
    expect(audio.pause).toHaveBeenCalledTimes(1);
    expect(audio.currentTime).toBe(0);

    audio.dispatch("ended");
    expect(audio.play).toHaveBeenCalledTimes(1);
  });
});
