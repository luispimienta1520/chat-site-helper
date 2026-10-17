-- Store the student's assigned exam identifier and the code used for each attempt.
ALTER TABLE public.students ADD COLUMN IF NOT EXISTS exam_code text;
ALTER TABLE public.attempts ADD COLUMN IF NOT EXISTS exam_code text;

UPDATE public.attempts AS a
SET exam_code = s.exam_code
FROM public.students AS s
WHERE a.student_id = s.id AND a.exam_code IS NULL;

-- Automatic identifiers are consecutive within each course (6A, 6B, etc.).
CREATE TABLE IF NOT EXISTS public.exam_code_counters (
  course_id uuid PRIMARY KEY REFERENCES public.courses(id) ON DELETE CASCADE,
  next_value bigint NOT NULL DEFAULT 1 CHECK (next_value > 0)
);
ALTER TABLE public.exam_code_counters ENABLE ROW LEVEL SECURITY;
GRANT ALL ON public.exam_code_counters TO service_role;

CREATE OR REPLACE FUNCTION public.next_course_exam_code(course_uuid uuid)
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE assigned_value bigint;
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.courses WHERE id = course_uuid) THEN
    RAISE EXCEPTION 'Curso no válido';
  END IF;

  INSERT INTO public.exam_code_counters (course_id, next_value)
  VALUES (course_uuid, 2)
  ON CONFLICT (course_id) DO UPDATE
  SET next_value = public.exam_code_counters.next_value + 1
  RETURNING next_value - 1 INTO assigned_value;

  RETURN lpad(assigned_value::text, 2, '0');
END;
$$;

REVOKE ALL ON FUNCTION public.next_course_exam_code(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.next_course_exam_code(uuid) TO service_role;
