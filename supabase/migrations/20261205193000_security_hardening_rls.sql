-- Security hardening for storage.objects, units, semesters, and notices

-- 1. Lock down storage.objects so teachers can only upload/delete inside their allotted subject folders
DROP POLICY IF EXISTS "Only admins can upload resources" ON storage.objects;
DROP POLICY IF EXISTS "Only admins can delete resources" ON storage.objects;
DROP POLICY IF EXISTS "Only super admins or assigned teachers can upload resources" ON storage.objects;
DROP POLICY IF EXISTS "Only super admins or assigned teachers can delete resources" ON storage.objects;

CREATE POLICY "Only super admins or assigned teachers can upload resources"
ON storage.objects FOR INSERT TO authenticated
WITH CHECK (
  bucket_id = 'resources'
  AND (
    public.has_role(auth.uid(), 'super_admin'::public.app_role)
    OR (
      (storage.foldername(name))[1] ~ '^\d+$'
      AND public.can_manage_subject(auth.uid(), ((storage.foldername(name))[1])::INTEGER)
    )
  )
);

CREATE POLICY "Only super admins or assigned teachers can delete resources"
ON storage.objects FOR DELETE TO authenticated
USING (
  bucket_id = 'resources'
  AND (
    public.has_role(auth.uid(), 'super_admin'::public.app_role)
    OR (
      (storage.foldername(name))[1] ~ '^\d+$'
      AND public.can_manage_subject(auth.uid(), ((storage.foldername(name))[1])::INTEGER)
    )
  )
);

-- 2. Lock down units to allotted subjects
DROP POLICY IF EXISTS "Only admins can insert units" ON public.units;
DROP POLICY IF EXISTS "Only admins can update units" ON public.units;
DROP POLICY IF EXISTS "Only admins can delete units" ON public.units;

CREATE POLICY "Admins can insert assigned subject units"
ON public.units FOR INSERT TO authenticated
WITH CHECK (public.can_manage_subject(auth.uid(), subject_id));

CREATE POLICY "Admins can update assigned subject units"
ON public.units FOR UPDATE TO authenticated
USING (public.can_manage_subject(auth.uid(), subject_id))
WITH CHECK (public.can_manage_subject(auth.uid(), subject_id));

CREATE POLICY "Admins can delete assigned subject units"
ON public.units FOR DELETE TO authenticated
USING (public.can_manage_subject(auth.uid(), subject_id));

-- 3. Lock down semesters to super_admin only
DROP POLICY IF EXISTS "Only admins can insert semesters" ON public.semesters;
DROP POLICY IF EXISTS "Only admins can update semesters" ON public.semesters;
DROP POLICY IF EXISTS "Only admins can delete semesters" ON public.semesters;

CREATE POLICY "Only super admins can insert semesters"
ON public.semesters FOR INSERT TO authenticated
WITH CHECK (public.has_role(auth.uid(), 'super_admin'::public.app_role));

CREATE POLICY "Only super admins can update semesters"
ON public.semesters FOR UPDATE TO authenticated
USING (public.has_role(auth.uid(), 'super_admin'::public.app_role))
WITH CHECK (public.has_role(auth.uid(), 'super_admin'::public.app_role));

CREATE POLICY "Only super admins can delete semesters"
ON public.semesters FOR DELETE TO authenticated
USING (public.has_role(auth.uid(), 'super_admin'::public.app_role));

-- 4. Lock down notices table (if present) to super_admin only for writes
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema = 'public' AND table_name = 'notices'
  ) THEN
    ALTER TABLE public.notices ENABLE ROW LEVEL SECURITY;

    DROP POLICY IF EXISTS "Anyone can view notices" ON public.notices;
    DROP POLICY IF EXISTS "Only admins can insert notices" ON public.notices;
    DROP POLICY IF EXISTS "Only admins can update notices" ON public.notices;
    DROP POLICY IF EXISTS "Only admins can delete notices" ON public.notices;
    DROP POLICY IF EXISTS "Only super admins can insert notices" ON public.notices;
    DROP POLICY IF EXISTS "Only super admins can update notices" ON public.notices;
    DROP POLICY IF EXISTS "Only super admins can delete notices" ON public.notices;

    CREATE POLICY "Anyone can view notices"
    ON public.notices FOR SELECT TO public
    USING (true);

    CREATE POLICY "Only super admins can insert notices"
    ON public.notices FOR INSERT TO authenticated
    WITH CHECK (public.has_role(auth.uid(), 'super_admin'::public.app_role));

    CREATE POLICY "Only super admins can update notices"
    ON public.notices FOR UPDATE TO authenticated
    USING (public.has_role(auth.uid(), 'super_admin'::public.app_role))
    WITH CHECK (public.has_role(auth.uid(), 'super_admin'::public.app_role));

    CREATE POLICY "Only super admins can delete notices"
    ON public.notices FOR DELETE TO authenticated
    USING (public.has_role(auth.uid(), 'super_admin'::public.app_role));
  END IF;
END
$$;
