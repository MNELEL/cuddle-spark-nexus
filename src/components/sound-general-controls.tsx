import { useEffect, useState } from "react";
import { Volume2, VolumeX } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { StopSoundsButton } from "@/components/stop-sounds-button";
import { getMasterVolume, isMuted, setMasterVolume, setMuted } from "@/lib/sounds";

/** Master volume, mute and immediate stop — shared by Settings and the sound board. */
export function SoundGeneralControls() {
  const [muted, setMutedState] = useState(false);
  const [volume, setVolumeState] = useState(0.6);

  useEffect(() => {
    setMutedState(isMuted());
    setVolumeState(getMasterVolume());
  }, []);

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-base">שליטה כללית</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex min-w-0 items-center gap-3">
          {muted ? <VolumeX className="h-5 w-5 shrink-0 text-muted-foreground" aria-hidden /> : <Volume2 className="h-5 w-5 shrink-0 text-primary" aria-hidden />}
          <Label htmlFor="mute-all" className="cursor-pointer">השתקת כל הצלילים</Label>
          <Switch
            id="mute-all"
            checked={muted}
            onCheckedChange={(v) => { setMuted(v); setMutedState(v); }}
            aria-label="השתקת כל הצלילים במערכת"
          />
        </div>
        <div className="flex min-w-0 flex-1 items-center gap-3 lg:max-w-md">
          <Label htmlFor="master-volume" className="whitespace-nowrap text-sm">עוצמה כללית</Label>
          <Slider
            id="master-volume"
            value={[Math.round(volume * 100)]}
            min={0} max={100} step={5}
            onValueChange={([v]) => { const n = (v ?? 60) / 100; setMasterVolume(n); setVolumeState(n); }}
            aria-label="עוצמת שמע כללית"
          />
          <span className="w-10 shrink-0 text-end text-sm tabular-nums">{Math.round(volume * 100)}%</span>
        </div>
        <StopSoundsButton />
      </CardContent>
    </Card>
  );
}
