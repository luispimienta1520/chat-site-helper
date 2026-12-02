-- Course/period gate and six empty theory lesson slots per curriculum unit.
-- Student access is effective only when both the parent period and child item are open.

ALTER TABLE public.curriculum_units
  ADD COLUMN IF NOT EXISTS lesson_slots jsonb NOT NULL DEFAULT '[]'::jsonb
  CHECK (jsonb_typeof(lesson_slots) = 'array');

UPDATE public.curriculum_units
SET lesson_slots = jsonb_build_array(
  jsonb_build_object('number', 1, 'title', 'Lección 1', 'status', 'draft', 'content', null),
  jsonb_build_object('number', 2, 'title', 'Lección 2', 'status', 'draft', 'content', null),
  jsonb_build_object('number', 3, 'title', 'Lección 3', 'status', 'draft', 'content', null),
  jsonb_build_object('number', 4, 'title', 'Lección 4', 'status', 'draft', 'content', null),
  jsonb_build_object('number', 5, 'title', 'Lección 5', 'status', 'draft', 'content', null),
  jsonb_build_object('number', 6, 'title', 'Lección 6', 'status', 'draft', 'content', null)
)
WHERE lesson_slots = '[]'::jsonb;

CREATE TABLE IF NOT EXISTS public.course_period_access (
  course_id uuid NOT NULL REFERENCES public.courses(id) ON DELETE RESTRICT,
  period smallint NOT NULL CHECK (period BETWEEN 1 AND 4),
  enabled boolean NOT NULL DEFAULT false,
  opens_at timestamptz,
  closes_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  updated_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  PRIMARY KEY (course_id, period),
  CHECK ((opens_at IS NULL AND closes_at IS NULL) OR (opens_at IS NOT NULL AND closes_at IS NOT NULL AND closes_at > opens_at))
);

INSERT INTO public.course_period_access (course_id, period)
SELECT course.id, period_number
FROM public.courses AS course
CROSS JOIN generate_series(1,4) AS period_number
ON CONFLICT (course_id, period) DO NOTHING;

UPDATE public.assessment_templates
SET title = 'Trabajo final del periodo'
WHERE kind = 'work' AND title = 'Trabajo del periodo';

CREATE OR REPLACE FUNCTION public.guard_course_period_access()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.enabled AND (NEW.opens_at IS NULL OR NEW.closes_at IS NULL OR NEW.closes_at <= NEW.opens_at) THEN
    RAISE EXCEPTION 'Programa la apertura y el cierre del periodo antes de habilitarlo.';
  END IF;
  NEW.updated_at = now();
  NEW.updated_by = auth.uid();
  RETURN NEW;
END;
$$;

CREATE TRIGGER course_period_access_guard
BEFORE INSERT OR UPDATE OF enabled, opens_at, closes_at
ON public.course_period_access
FOR EACH ROW EXECUTE FUNCTION public.guard_course_period_access();

CREATE OR REPLACE FUNCTION public.guard_course_assessment_period()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  item_period smallint;
BEGIN
  IF NEW.enabled THEN
    SELECT period INTO item_period FROM public.assessment_templates WHERE id = NEW.template_id;
    IF NOT FOUND OR NOT EXISTS (
      SELECT 1 FROM public.course_period_access AS access
      WHERE access.course_id = NEW.course_id AND access.period = item_period AND access.enabled
    ) THEN
      RAISE EXCEPTION 'Habilita primero el periodo para este curso.';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER course_assessment_requires_open_period
BEFORE INSERT OR UPDATE OF enabled, template_id, course_id
ON public.course_assessments
FOR EACH ROW EXECUTE FUNCTION public.guard_course_assessment_period();

CREATE OR REPLACE FUNCTION public.close_course_assessments_with_period()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF OLD.enabled AND NOT NEW.enabled THEN
    UPDATE public.course_assessments AS item
    SET enabled = false
    FROM public.assessment_templates AS template
    WHERE item.template_id = template.id
      AND item.course_id = NEW.course_id
      AND template.period = NEW.period
      AND item.enabled;

    INSERT INTO public.assessment_audit_log (actor_id, event_type, details)
    VALUES (auth.uid(), 'period_closed', jsonb_build_object(
      'course_id', NEW.course_id, 'period', NEW.period,
      'closed_at', now(), 'preserved_submissions', true));
  ELSIF NOT OLD.enabled AND NEW.enabled THEN
    INSERT INTO public.assessment_audit_log (actor_id, event_type, details)
    VALUES (auth.uid(), 'period_opened', jsonb_build_object(
      'course_id', NEW.course_id, 'period', NEW.period,
      'opens_at', NEW.opens_at, 'closes_at', NEW.closes_at));
  ELSIF OLD.opens_at IS DISTINCT FROM NEW.opens_at OR OLD.closes_at IS DISTINCT FROM NEW.closes_at THEN
    INSERT INTO public.assessment_audit_log (actor_id, event_type, details)
    VALUES (auth.uid(), 'period_schedule_changed', jsonb_build_object(
      'course_id', NEW.course_id, 'period', NEW.period,
      'opens_at', NEW.opens_at, 'closes_at', NEW.closes_at));
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER course_period_access_audit_and_close
AFTER UPDATE OF enabled, opens_at, closes_at
ON public.course_period_access
FOR EACH ROW EXECUTE FUNCTION public.close_course_assessments_with_period();

CREATE OR REPLACE FUNCTION public.guard_activity_submission_period()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  access_row public.course_period_access%ROWTYPE;
  item_course uuid;
  item_period smallint;
BEGIN
  SELECT course_item.course_id, template.period
    INTO item_course, item_period
  FROM public.course_assessments AS course_item
  JOIN public.assessment_templates AS template ON template.id = course_item.template_id
  WHERE course_item.id = NEW.course_assessment_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'No se encontró esta actividad.';
  END IF;

  SELECT * INTO access_row
  FROM public.course_period_access
  WHERE course_id = item_course AND period = item_period;

  IF NOT FOUND OR NOT access_row.enabled OR access_row.opens_at IS NULL OR access_row.closes_at IS NULL
     OR now() < access_row.opens_at OR now() > access_row.closes_at THEN
    RAISE EXCEPTION 'El periodo está cerrado para este curso.';
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER activity_submission_period_gate
BEFORE INSERT ON public.assessment_submissions
FOR EACH ROW EXECUTE FUNCTION public.guard_activity_submission_period();

ALTER TABLE public.course_period_access ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.course_period_access FROM anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.course_period_access TO authenticated;
GRANT ALL ON public.course_period_access TO service_role;

CREATE POLICY "Teachers manage course period access" ON public.course_period_access
  FOR ALL TO authenticated USING (public.has_role(auth.uid(),'teacher'))
  WITH CHECK (public.has_role(auth.uid(),'teacher'));
