import { CustomSoundsManager } from "@/components/custom-sounds-manager";
import { SoundEventMapping } from "@/components/sound-event-mapping";
import { SoundGeneralControls } from "@/components/sound-general-controls";
import { SoundPackSelector } from "@/components/sound-pack-selector";

export function SoundSettingsPanel() {
  return (
    <div className="space-y-6">
      <SoundGeneralControls />
      <SoundPackSelector />
      <CustomSoundsManager />
      <SoundEventMapping />
    </div>
  );
}
