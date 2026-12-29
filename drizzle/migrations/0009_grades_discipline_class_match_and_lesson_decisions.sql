DROP TRIGGER IF EXISTS enforce_student_in_class ON public.grades;
CREATE TRIGGER enforce_student_in_class
BEFORE INSERT OR UPDATE ON public.grades
FOR EACH ROW EXECUTE FUNCTION public.enforce_student_in_class();

DROP TRIGGER IF EXISTS enforce_student_in_class ON public.discipline_events;
CREATE TRIGGER enforce_student_in_class
BEFORE INSERT OR UPDATE ON public.discipline_events
FOR EACH ROW EXECUTE FUNCTION public.enforce_student_in_class();

ALTER TABLE public.lesson_transcripts
  ADD COLUMN IF NOT EXISTS decisions jsonb NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS ai_summary_at timestamptz;