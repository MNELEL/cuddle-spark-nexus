import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Layers, Loader2, Play } from "lucide-react";
import { toast } from "sonner";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { SOUND_PACKS, buildSoundPackUpdates, playSound } from "@/lib/sounds";
import { listSoundPreferences, saveSoundPreference } from "@/lib/sound-preferences.functions";

/** Applies a complete sound pack while preserving each event's enabled state and duration. */
export function SoundPackSelector() {
  const fetchPrefs = useServerFn(listSoundPreferences);
  const savePref = useServerFn(saveSoundPreference);
  const qc = useQueryClient();
  const [packId, setPackId] = useState(SOUND_PACKS[0]?.id ?? "classic");
  const selected = SOUND_PACKS.find((p) => p.id === packId) ?? SOUND_PACKS[0]!;

  const { data: prefs = [], isLoading } = useQuery({
    queryKey: ["sound-preferences"],
    queryFn: () => fetchPrefs(),
  });

  const applyMut = useMutation({
    mutationFn: async (id: string) => {
      const pack = SOUND_PACKS.find((p) => p.id === id);
      if (!pack) throw new Error("ערכת הצלילים לא נמצאה");
      for (const update of buildSoundPackUpdates(pack, prefs)) {
        await savePref({ data: update });
      }
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["sound-preferences"] });
      toast.success("ערכת הצלילים הוחלה על כל האירועים");
    },
    onError: (e: unknown) => toast.error(e instanceof Error ? e.message : "החלת הערכה נכשלה"),
  });

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-base">
          <Layers className="h-5 w-5" aria-hidden /> ערכות צלילים מוכנות
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <p className="text-sm text-muted-foreground">
          בחירת ערכה משנה את הצליל והעוצמה בכל האירועים יחד. אחר כך אפשר לכוונן כל אירוע בנפרד.
        </p>
        {isLoading ? (
          <p className="text-sm text-muted-foreground" role="status">טוען ערכות…</p>
        ) : (
          <>
            <div className="grid gap-3 lg:grid-cols-[minmax(0,1fr)_auto_auto] lg:items-end">
              <div className="min-w-0 space-y-1">
                <Label htmlFor="sound-pack">ערכת צלילים</Label>
                <Select value={selected.id} onValueChange={setPackId}>
                  <SelectTrigger id="sound-pack" aria-label="בחירת ערכת צלילים">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {SOUND_PACKS.map((pack) => (
                      <SelectItem key={pack.id} value={pack.id}>{pack.emoji} {pack.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <Button
                type="button"
                variant="outline"
                className="min-h-11"
                onClick={() => playSound(selected.sounds.lesson_transition, selected.volume)}
                aria-label="השמעת דוגמה לערכת הצלילים"
              >
                <Play className="ms-1 h-4 w-4" aria-hidden /> השמעת דוגמה
              </Button>
              <Button
                type="button"
                className="min-h-11"
                disabled={applyMut.isPending}
                aria-busy={applyMut.isPending}
                onClick={() => applyMut.mutate(selected.id)}
                aria-label="החלת ערכת הצלילים על כל האירועים"
              >
                {applyMut.isPending ? <Loader2 className="ms-1 h-4 w-4 animate-spin" aria-hidden /> : <Layers className="ms-1 h-4 w-4" aria-hidden />}
                החלת הערכה
              </Button>
            </div>
            <p className="text-sm text-muted-foreground">
              {selected.description} עוצמה מוצעת: {Math.round(selected.volume * 100)}%.
            </p>
          </>
        )}
      </CardContent>
    </Card>
  );
}
