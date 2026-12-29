import { useState, useSyncExternalStore } from "react";
import { Square } from "lucide-react";
import { Button } from "@/components/ui/button";
import { isSoundPlaying, stopAllSounds, subscribeSoundPlayback } from "@/lib/sounds";

/** A global stop control for every sound played through the classroom sound library. */
export function StopSoundsButton() {
  const playing = useSyncExternalStore(subscribeSoundPlayback, isSoundPlaying, () => false);
  const [stopped, setStopped] = useState(false);

  return (
    <div className="shrink-0">
      <Button
        type="button"
        variant={playing ? "destructive" : "outline"}
        size="sm"
        className="min-h-11"
        disabled={!playing}
        onClick={() => {
          stopAllSounds();
          setStopped(true);
        }}
        aria-label="עצירת כל הצלילים"
      >
        <Square className="ms-1 h-4 w-4" aria-hidden /> עצירת השמעה
      </Button>
      <span className="sr-only" role="status" aria-live="polite">
        {stopped && !playing ? "ההשמעה נעצרה" : ""}
      </span>
    </div>
  );
}
