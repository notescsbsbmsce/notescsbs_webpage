-- Add full_name to user_roles, update list_admins() to return full_name,
-- and add update_admin_profile() RPC for Super Admin teacher management.

ALTER TABLE public.user_roles
ADD COLUMN IF NOT EXISTS full_name TEXT;

DROP FUNCTION IF EXISTS public.list_admins();

CREATE OR REPLACE FUNCTION public.list_admins()
RETURNS TABLE (
  user_id UUID,
  email TEXT,
  full_name TEXT,
  role public.app_role,
  created_at TIMESTAMPTZ
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, auth
AS $$
BEGIN
  IF NOT public.has_role(auth.uid(), 'super_admin'::public.app_role) THEN
    RAISE EXCEPTION 'Unauthorized: Super Admin access required';
  END IF;

  RETURN QUERY
  SELECT ur.user_id, u.email::TEXT, ur.full_name, ur.role, ur.created_at
  FROM public.user_roles ur
  JOIN auth.users u ON u.id = ur.user_id
  WHERE ur.role IN ('admin'::public.app_role, 'super_admin'::public.app_role)
  ORDER BY ur.created_at DESC;
END;
$$;

CREATE OR REPLACE FUNCTION public.update_admin_profile(
  _target_user_id UUID,
  _full_name TEXT,
  _role public.app_role DEFAULT NULL
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NOT public.has_role(auth.uid(), 'super_admin'::public.app_role) THEN
    RAISE EXCEPTION 'Unauthorized: Super Admin access required';
  END IF;

  IF _role IS NOT NULL AND _target_user_id = auth.uid() AND _role <> 'super_admin'::public.app_role THEN
    RAISE EXCEPTION 'You cannot downgrade your own Super Admin role.';
  END IF;

  UPDATE public.user_roles
  SET full_name = NULLIF(TRIM(_full_name), ''),
      role = COALESCE(_role, role)
  WHERE user_id = _target_user_id;
END;
$$;
