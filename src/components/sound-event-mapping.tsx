import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Slider } from "@/components/ui/slider";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Play, Loader2 } from "lucide-react";
import { SOUND_LIBRARY, SOUND_EVENTS, defaultSoundFor, playSound, registerCustomSoundUrl } from "@/lib/sounds";
import { listSoundPreferences, saveSoundPreference } from "@/lib/sound-preferences.functions";
import { listCustomSoundsWithUrls } from "@/lib/custom-sounds.functions";

export function SoundEventMapping() {
  const fetchPrefs = useServerFn(listSoundPreferences);
  const savePref = useServerFn(saveSoundPreference);
  const fetchCustom = useServerFn(listCustomSoundsWithUrls);
  const qc = useQueryClient();
  const [savingKey, setSavingKey] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState("");

  const { data: prefs = [], isLoading } = useQuery({
    queryKey: ["sound-preferences"],
    queryFn: () => fetchPrefs(),
  });

  const { data: customSounds = [] } = useQuery({
    queryKey: ["custom-sounds-urls"],
    queryFn: () => fetchCustom(),
    staleTime: 5 * 60_000,
    refetchInterval: 8 * 60_000,
  });
  for (const s of customSounds) {
    if (s.url) registerCustomSoundUrl(`custom:${s.id}`, s.url);
  }

  const saveMut = useMutation({
    mutationFn: (v: { event_key: string; sound_id: string; enabled: boolean; volume: number; duration_scale: number }) =>
      savePref({ data: v }),
    onMutate: (v) => setSavingKey(v.event_key),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["sound-preferences"] });
      setStatusMsg("ההעדפה נשמרה");
      toast.success("ההעדפה נשמרה");
    },
    onError: (e: unknown) => {
      setStatusMsg("השמירה נכשלה");
      toast.error(e instanceof Error ? e.message : "השמירה נכשלה");
    },
    onSettled: () => setSavingKey(null),
  });

  if (isLoading) {
    return <p className="text-sm text-muted-foreground" role="status" aria-live="polite">טוען העדפות…</p>;
  }

  return (
    <div className="space-y-3">
      <p className="sr-only" role="status" aria-live="polite">{statusMsg}</p>
      {SOUND_EVENTS.map((ev) => {
        const pref = prefs.find((p) => p.event_key === ev.key);
        const soundId = pref?.sound_id ?? defaultSoundFor(ev.key);
        const enabled = pref?.enabled ?? true;
        const vol = pref?.volume ?? 0.6;
        const scale = pref?.duration_scale ?? 1;
        const saving = savingKey === ev.key;
        const base = { event_key: ev.key, sound_id: soundId, enabled, volume: vol, duration_scale: scale };
        return (
          <Card key={ev.key}>
            <CardContent className="flex flex-col gap-4 py-4 xl:flex-row xl:items-center">
              <div className="min-w-52 flex-1">
                <p className="font-medium">{ev.label}</p>
                <p className="text-xs text-muted-foreground">
                  ברירת מחדל: {SOUND_LIBRARY.find((s) => s.id === ev.defaultSound)?.label}
                </p>
              </div>

              <Select
                value={soundId}
                onValueChange={(v) => saveMut.mutate({ ...base, sound_id: v })}
              >
                <SelectTrigger className="w-full xl:w-56" aria-label={`בחירת צליל עבור ${ev.label}`}>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {SOUND_LIBRARY.map((s) => (
                    <SelectItem key={s.id} value={s.id}>{s.emoji} {s.label}</SelectItem>
                  ))}
                  {customSounds.map((s) => (
                    <SelectItem key={s.id} value={`custom:${s.id}`}>🎧 {s.name} (שלי)</SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <div className="flex min-w-40 items-center gap-2">
                <Label className="whitespace-nowrap text-xs text-muted-foreground">עוצמה</Label>
                <Slider
                  value={[Math.round(vol * 100)]}
                  min={0} max={100} step={10}
                  onValueChange={([v]) => saveMut.mutate({ ...base, volume: (v ?? 60) / 100 })}
                  aria-label={`עוצמת הצליל עבור ${ev.label}`}
                />
                <span className="w-10 text-end text-xs tabular-nums">{Math.round(vol * 100)}%</span>
              </div>

              <div className="flex min-w-40 items-center gap-2">
                <Label className="whitespace-nowrap text-xs text-muted-foreground">אורך</Label>
                <Slider
                  value={[Math.round(scale * 10)]}
                  min={5} max={50} step={5}
                  onValueChange={([v]) => saveMut.mutate({ ...base, duration_scale: (v ?? 10) / 10 })}
                  aria-label={`אורך הצליל עבור ${ev.label} — מכפיל משך ההשמעה`}
                />
                <span className="w-10 text-end text-xs tabular-nums">×{scale.toFixed(1)}</span>
              </div>

              <div className="flex items-center gap-2">
                <Switch
                  checked={enabled}
                  onCheckedChange={(v) => saveMut.mutate({ ...base, enabled: v })}
                  aria-label={enabled ? `כבה צליל עבור ${ev.label}` : `הפעל צליל עבור ${ev.label}`}
                />
                <Button
                  variant="outline"
                  size="icon"
                  className="min-h-11 min-w-11"
                  onClick={() => playSound(soundId, vol, scale)}
                  aria-busy={saving}
                  aria-label={`השמעה לדוגמה של הצליל עבור ${ev.label}`}
                >
                  {saving ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <Play className="h-4 w-4" aria-hidden />}
                </Button>
              </div>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
