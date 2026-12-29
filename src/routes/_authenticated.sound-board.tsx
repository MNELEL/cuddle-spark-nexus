import { createFileRoute, Link } from "@tanstack/react-router";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Play } from "lucide-react";
import { SOUND_LIBRARY, SOUND_CATEGORY_LABELS, playSound, type SoundCategory } from "@/lib/sounds";
import { SoundGeneralControls } from "@/components/sound-general-controls";
import { CustomSoundsManager } from "@/components/custom-sounds-manager";
import { SoundEventMapping } from "@/components/sound-event-mapping";

export const Route = createFileRoute("/_authenticated/sound-board")({
  component: SoundBoardPage,
  head: () => ({
    meta: [
      { title: "ניהול סאונד ואפקטים · הכיתה שלי" },
      { name: "description", content: "ספריית צלילים לכיתה ומיפוי אירועים לצלילים — הישגים, התראות ומעברים ומוזיקת רקע." },
      { property: "og:title", content: "ניהול סאונד ואפקטים · הכיתה שלי" },
      { property: "og:description", content: "ספריית צלילים ומיפוי אירועים — הישגים, מעברים ומוזיקה." },
      { property: "og:url", content: "https://hakitasheli.lovable.app/sound-board" },
      { name: "robots", content: "noindex" },
    ],
  }),
});

const CATEGORIES: SoundCategory[] = ["achievement", "transition", "music"];

function SoundBoardPage() {
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">ניהול סאונד ואפקטים</h1>
          <p className="text-sm text-muted-foreground">
            ספריית צלילים לכיתה, ומיפוי אירועים במערכת לצליל — כך שכל הענקת נקודות, תג או סיום טיימר יישמעו כמו שהרב בחר.
          </p>
        </div>
        <Button asChild variant="outline">
          <Link to="/sound-test">
            <Play className="ms-1 h-4 w-4" aria-hidden /> מסך בדיקת אירועים
          </Link>
        </Button>
      </div>

      <SoundGeneralControls />

      <Tabs defaultValue="library" dir="rtl">
        <TabsList className="h-auto flex-wrap">
          <TabsTrigger value="library">ספריית צלילים</TabsTrigger>
          <TabsTrigger value="custom">הצלילים שלי</TabsTrigger>
          <TabsTrigger value="mapping">מיפוי אירועים</TabsTrigger>
        </TabsList>

        <TabsContent value="library" className="mt-4 space-y-6">
          {CATEGORIES.map((cat) => (
            <section key={cat} className="space-y-3">
              <h2 className="text-lg font-semibold">{SOUND_CATEGORY_LABELS[cat]}</h2>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {SOUND_LIBRARY.filter((s) => s.category === cat).map((s) => (
                  <Card key={s.id} className="transition-transform hover:scale-[1.01]">
                    <CardHeader className="pb-2">
                      <CardTitle className="flex items-center gap-2 text-base">
                        <span className="text-2xl" aria-hidden>{s.emoji}</span>{s.label}
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      <p className="text-xs text-muted-foreground">{s.description}</p>
                      <Button
                        className="w-full"
                        onClick={() => playSound(s.id)}
                        aria-label={`השמע את הצליל ${s.label}`}
                      >
                        <Play className="ms-1 h-4 w-4" aria-hidden /> השמע
                      </Button>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </section>
          ))}
        </TabsContent>

        <TabsContent value="mapping" className="mt-4">
          <SoundEventMapping />
        </TabsContent>

        <TabsContent value="custom" className="mt-4">
          <CustomSoundsManager />
        </TabsContent>
      </Tabs>
    </div>
  );
}
