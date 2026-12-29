-- 1. Access requests: new rows start unreviewed; only admins read the review queue directly.
DROP POLICY IF EXISTS "users insert own access request" ON public.access_requests;
CREATE POLICY "users insert own access request"
ON public.access_requests FOR INSERT TO authenticated
WITH CHECK (
  auth.uid() = user_id
  AND status = 'pending'
  AND reviewed_by IS NULL
  AND reviewed_at IS NULL
  AND review_note IS NULL
  AND granted_role IS NULL
  AND granted_institution_name IS NULL
  AND seen_by_requester_at IS NULL
);

DROP POLICY IF EXISTS "managers read access requests" ON public.access_requests;
CREATE POLICY "admins read access requests"
ON public.access_requests FOR SELECT TO authenticated
USING (private.has_role(auth.uid(), 'admin'::public.app_role));

-- 2. Trial extension requests: new rows start unreviewed.
DROP POLICY IF EXISTS "users insert own trial request" ON public.trial_extension_requests;
CREATE POLICY "users insert own trial request"
ON public.trial_extension_requests FOR INSERT TO authenticated
WITH CHECK (
  auth.uid() = user_id
  AND status = 'pending'
  AND reviewed_by IS NULL
  AND reviewed_at IS NULL
  AND granted_days IS NULL
  AND review_note IS NULL
);

-- 3. Portfolio approval time is always the moment of approval.
CREATE OR REPLACE FUNCTION public.stamp_portfolio_approved_at()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  IF auth.uid() IS NULL THEN
    RETURN NEW;
  END IF;
  IF NEW.approved_at IS NOT NULL
     AND (TG_OP = 'INSERT' OR NEW.approved_at IS DISTINCT FROM OLD.approved_at) THEN
    NEW.approved_at := now();
  END IF;
  RETURN NEW;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.stamp_portfolio_approved_at() FROM PUBLIC, anon, authenticated;
DROP TRIGGER IF EXISTS stamp_portfolio_approved_at ON public.student_portfolio_items;
CREATE TRIGGER stamp_portfolio_approved_at
BEFORE INSERT OR UPDATE ON public.student_portfolio_items
FOR EACH ROW EXECUTE FUNCTION public.stamp_portfolio_approved_at();

-- 4. Attendance and behavior points: the student must belong to the class.
CREATE OR REPLACE FUNCTION public.enforce_student_in_class()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF auth.uid() IS NULL THEN
    RETURN NEW;
  END IF;
  IF TG_OP = 'UPDATE'
     AND NEW.student_id IS NOT DISTINCT FROM OLD.student_id
     AND NEW.class_id IS NOT DISTINCT FROM OLD.class_id THEN
    RETURN NEW;
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM public.students s
    WHERE s.id = NEW.student_id AND s.class_id = NEW.class_id
  ) THEN
    RAISE EXCEPTION 'התלמיד אינו שייך לכיתה הזו' USING ERRCODE = '42501';
  END IF;
  RETURN NEW;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.enforce_student_in_class() FROM PUBLIC, anon, authenticated;
DROP TRIGGER IF EXISTS enforce_student_in_class ON public.attendance;
CREATE TRIGGER enforce_student_in_class
BEFORE INSERT OR UPDATE ON public.attendance
FOR EACH ROW EXECUTE FUNCTION public.enforce_student_in_class();
DROP TRIGGER IF EXISTS enforce_student_in_class ON public.behavior_points;
CREATE TRIGGER enforce_student_in_class
BEFORE INSERT OR UPDATE ON public.behavior_points
FOR EACH ROW EXECUTE FUNCTION public.enforce_student_in_class();

-- 5. Bulletin links: both the bulletin and the resource must be the caller's own.
DROP POLICY IF EXISTS "owner manages bulletin_resources" ON public.bulletin_resources;
CREATE POLICY "owner manages bulletin_resources"
ON public.bulletin_resources FOR ALL TO authenticated
USING (auth.uid() = owner_id)
WITH CHECK (
  auth.uid() = owner_id
  AND EXISTS (
    SELECT 1 FROM public.weekly_bulletins b
    JOIN public.classes c ON c.id = b.class_id
    WHERE b.id = bulletin_resources.bulletin_id AND c.owner_id = auth.uid()
  )
  AND EXISTS (
    SELECT 1 FROM public.teaching_resources r
    WHERE r.id = bulletin_resources.resource_id AND r.owner_id = auth.uid()
  )
);

-- 6. Announcements: the author is always the signed-in writer and never changes.
CREATE OR REPLACE FUNCTION public.pin_announcement_author()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  IF auth.uid() IS NULL THEN
    RETURN NEW;
  END IF;
  IF TG_OP = 'INSERT' THEN
    NEW.created_by := auth.uid();
  ELSE
    NEW.created_by := OLD.created_by;
  END IF;
  RETURN NEW;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.pin_announcement_author() FROM PUBLIC, anon, authenticated;
DROP TRIGGER IF EXISTS pin_announcement_author ON public.class_announcements;
CREATE TRIGGER pin_announcement_author
BEFORE INSERT OR UPDATE ON public.class_announcements
FOR EACH ROW EXECUTE FUNCTION public.pin_announcement_author();

-- 7. Classes: a class can only be attached to an institution the writer belongs to.
CREATE OR REPLACE FUNCTION public.enforce_class_institution_membership()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF auth.uid() IS NULL OR NEW.institution_id IS NULL THEN
    RETURN NEW;
  END IF;
  IF TG_OP = 'UPDATE' AND NEW.institution_id IS NOT DISTINCT FROM OLD.institution_id THEN
    RETURN NEW;
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM public.user_roles ur
    WHERE ur.user_id = auth.uid()
      AND (ur.institution_id = NEW.institution_id
           OR (ur.role = 'admin'::public.app_role AND ur.institution_id IS NULL))
  ) THEN
    RAISE EXCEPTION 'אין לך הרשאה לשייך כיתה למוסד הזה' USING ERRCODE = '42501';
  END IF;
  RETURN NEW;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.enforce_class_institution_membership() FROM PUBLIC, anon, authenticated;
DROP TRIGGER IF EXISTS enforce_class_institution_membership ON public.classes;
CREATE TRIGGER enforce_class_institution_membership
BEFORE INSERT OR UPDATE ON public.classes
FOR EACH ROW EXECUTE FUNCTION public.enforce_class_institution_membership();