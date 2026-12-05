-- Consolidated migration for Super Admin roles, subject modes (theory/lab/tutorial),
-- and per-subject teacher permissions (already executed step-by-step in Supabase SQL Editor).

ALTER TYPE public.app_role ADD VALUE IF NOT EXISTS 'super_admin';

-- Update has_role so super_admin inherits all admin permissions
CREATE OR REPLACE FUNCTION public.has_role(_user_id UUID, _role public.app_role)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles
    WHERE user_id = _user_id
      AND (
        role = _role
        OR (_role = 'admin'::public.app_role AND role = 'super_admin'::public.app_role)
      )
  )
$$;

CREATE OR REPLACE FUNCTION public.get_my_role()
RETURNS TEXT
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT CASE
    WHEN EXISTS (
      SELECT 1 FROM public.user_roles
      WHERE user_id = auth.uid() AND role = 'super_admin'::public.app_role
    ) THEN 'super_admin'
    WHEN EXISTS (
      SELECT 1 FROM public.user_roles
      WHERE user_id = auth.uid() AND role = 'admin'::public.app_role
    ) THEN 'admin'
    ELSE NULL
  END
$$;

-- Subject mode support ('theory' | 'lab' | 'tutorial')
ALTER TABLE public.subjects
ADD COLUMN IF NOT EXISTS subject_type TEXT NOT NULL DEFAULT 'theory'
CHECK (subject_type IN ('theory', 'lab', 'tutorial'));

UPDATE public.subjects
SET subject_type = 'lab'
WHERE is_lab = true AND subject_type = 'theory';

CREATE OR REPLACE FUNCTION public.sync_subject_is_lab()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    IF NEW.subject_type = 'theory' AND NEW.is_lab = true THEN
      NEW.subject_type := 'lab';
    ELSE
      NEW.is_lab := (NEW.subject_type = 'lab');
    END IF;
  ELSE
    IF NEW.subject_type IS DISTINCT FROM OLD.subject_type THEN
      NEW.is_lab := (NEW.subject_type = 'lab');
    ELSIF NEW.is_lab IS DISTINCT FROM OLD.is_lab THEN
      NEW.subject_type := CASE WHEN NEW.is_lab THEN 'lab' ELSE 'theory' END;
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_sync_subject_is_lab ON public.subjects;
CREATE TRIGGER trg_sync_subject_is_lab
BEFORE INSERT OR UPDATE ON public.subjects
FOR EACH ROW
EXECUTE FUNCTION public.sync_subject_is_lab();

-- Per-subject teacher permissions
CREATE TABLE IF NOT EXISTS public.admin_subject_permissions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  subject_id INTEGER NOT NULL REFERENCES public.subjects(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, subject_id)
);

ALTER TABLE public.admin_subject_permissions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Super admins manage subject permissions"
ON public.admin_subject_permissions FOR ALL TO authenticated
USING (public.has_role(auth.uid(), 'super_admin'::public.app_role))
WITH CHECK (public.has_role(auth.uid(), 'super_admin'::public.app_role));

CREATE POLICY "Admins can view their own subject permissions"
ON public.admin_subject_permissions FOR SELECT TO authenticated
USING (user_id = auth.uid());

CREATE OR REPLACE FUNCTION public.can_manage_subject(_user_id UUID, _subject_id INTEGER)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT public.has_role(_user_id, 'super_admin'::public.app_role)
    OR (
      public.has_role(_user_id, 'admin'::public.app_role)
      AND EXISTS (
        SELECT 1 FROM public.admin_subject_permissions
        WHERE user_id = _user_id AND subject_id = _subject_id
      )
    )
$$;

CREATE OR REPLACE FUNCTION public.update_subject_type(_subject_id INTEGER, _subject_type TEXT)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NOT public.can_manage_subject(auth.uid(), _subject_id) THEN
    RAISE EXCEPTION 'Unauthorized: You do not have permission for this subject';
  END IF;

  IF _subject_type NOT IN ('theory', 'lab', 'tutorial') THEN
    RAISE EXCEPTION 'Invalid subject_type: %. Must be theory, lab, or tutorial', _subject_type;
  END IF;

  UPDATE public.subjects
  SET subject_type = _subject_type,
      is_lab = (_subject_type = 'lab')
  WHERE id = _subject_id;
END;
$$;
