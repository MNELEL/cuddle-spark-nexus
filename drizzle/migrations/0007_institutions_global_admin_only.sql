CREATE OR REPLACE FUNCTION private.is_global_admin(_user_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles
    WHERE user_id = _user_id
      AND role = 'admin'::public.app_role
      AND institution_id IS NULL
  );
$$;

REVOKE EXECUTE ON FUNCTION private.is_global_admin(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION private.is_global_admin(uuid) TO authenticated, service_role;

DROP POLICY IF EXISTS "platform admins create institutions" ON public.institutions;
CREATE POLICY "platform admins create institutions"
ON public.institutions
FOR INSERT
TO authenticated
WITH CHECK (private.is_global_admin(auth.uid()));

DROP POLICY IF EXISTS "platform admins delete institutions" ON public.institutions;
CREATE POLICY "platform admins delete institutions"
ON public.institutions
FOR DELETE
TO authenticated
USING (private.is_global_admin(auth.uid()));