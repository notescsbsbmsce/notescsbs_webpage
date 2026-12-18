-- Forward migration: Replace 'tutorial' with 'integrated' (Lab + Theory)
-- and add 'lab' to public.resource_type enum.

DO $$
DECLARE
  c_name TEXT;
BEGIN
  SELECT conname INTO c_name
  FROM pg_constraint
  WHERE conrelid = 'public.subjects'::regclass
    AND contype = 'c'
    AND pg_get_constraintdef(oid) ILIKE '%subject_type%';

  IF c_name IS NOT NULL THEN
    EXECUTE format('ALTER TABLE public.subjects DROP CONSTRAINT %I', c_name);
  END IF;
END $$;

UPDATE public.subjects
SET subject_type = 'integrated',
    is_lab = false
WHERE subject_type = 'tutorial';

ALTER TABLE public.subjects
ADD CONSTRAINT subjects_subject_type_check
CHECK (subject_type IN ('theory', 'integrated', 'lab'));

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

  IF _subject_type NOT IN ('theory', 'integrated', 'lab') THEN
    RAISE EXCEPTION 'Invalid subject_type: %. Must be theory, integrated, or lab', _subject_type;
  END IF;

  UPDATE public.subjects
  SET subject_type = _subject_type,
      is_lab = (_subject_type = 'lab')
  WHERE id = _subject_id;
END;
$$;

ALTER TYPE public.resource_type ADD VALUE IF NOT EXISTS 'lab';
