DROP POLICY IF EXISTS "own row select" ON public.app_security;
DROP POLICY IF EXISTS "own row insert" ON public.app_security;
DROP POLICY IF EXISTS "own row update" ON public.app_security;
DROP POLICY IF EXISTS "own row delete" ON public.app_security;
REVOKE ALL ON public.app_security FROM anon, authenticated;
GRANT ALL ON public.app_security TO service_role;
COMMENT ON TABLE public.app_security IS 'Dashboard PIN lock. No client policies on purpose: rows are read and written only by server functions after the caller is verified.';