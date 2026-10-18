-- New typed-name logins are stored with their attempt instead of creating a
-- separate student roster row. Existing historical rows remain readable.
ALTER TABLE public.attempts ALTER COLUMN student_id DROP NOT NULL;
ALTER TABLE public.attempts ADD COLUMN IF NOT EXISTS session_id uuid;
ALTER TABLE public.attempts ADD COLUMN IF NOT EXISTS student_name text;
ALTER TABLE public.attempts ADD COLUMN IF NOT EXISTS course_name text;
ALTER TABLE public.attempts ADD COLUMN IF NOT EXISTS accessible_mode boolean NOT NULL DEFAULT false;

UPDATE public.attempts AS a
SET student_name = COALESCE(a.student_name, s.full_name),
    course_name = COALESCE(a.course_name, c.name)
FROM public.students AS s, public.courses AS c
WHERE a.student_id = s.id
  AND a.course_id = c.id
  AND (a.student_name IS NULL OR a.course_name IS NULL);

CREATE INDEX IF NOT EXISTS attempts_session_id_created_at_idx
  ON public.attempts (session_id, created_at DESC);
CREATE INDEX IF NOT EXISTS attempts_course_name_created_at_idx
  ON public.attempts (course_id, student_name, created_at DESC);

-- The service role is the only writer for attempt identity and exam codes.
