import { CustomSoundsManager } from "@/components/custom-sounds-manager";
import { SoundEventMapping } from "@/components/sound-event-mapping";

export function SoundSettingsPanel() {
  return (
    <div className="space-y-6">
      <CustomSoundsManager />
      <SoundEventMapping />
    </div>
  );
}
