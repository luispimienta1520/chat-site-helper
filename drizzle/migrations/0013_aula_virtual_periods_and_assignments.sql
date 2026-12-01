-- Aula Virtual: annual curriculum, per-course assessment controls, and
-- teacher-only records for student file submissions. Legacy quiz attempts
-- remain untouched and are not assigned to the new curriculum.

DO $$ BEGIN
  CREATE TYPE public.assessment_kind AS ENUM ('practice', 'work', 'quiz');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

CREATE TABLE IF NOT EXISTS public.curriculum_units (
  grade smallint NOT NULL CHECK (grade BETWEEN 6 AND 11),
  period smallint NOT NULL CHECK (period BETWEEN 1 AND 4),
  topic text NOT NULL,
  tools text[] NOT NULL DEFAULT '{}',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (grade, period)
);

INSERT INTO public.curriculum_units (grade, period, topic, tools) VALUES
  (6,1,'Herramientas Informáticas I: Creación y organización de información',ARRAY['Word','Excel','PowerPoint']),
  (6,2,'Pensamiento computacional y resolución de problemas',ARRAY['Blocky Games']),
  (6,3,'Introducción a la programación de videojuegos',ARRAY['Scratch']),
  (6,4,'Robótica virtual y programación de robots',ARRAY['VEXcode VR']),
  (7,1,'Herramientas Informáticas II: productividad y comunicación digital',ARRAY['Word','Excel','PowerPoint']),
  (7,2,'Programación por bloques y resolución de problemas',ARRAY['Blocky Games']),
  (7,3,'Diseño y programación de videojuegos',ARRAY['Scratch']),
  (7,4,'Programación y robótica virtual',ARRAY['VEXcode VR']),
  (8,1,'Herramientas informáticas III: análisis de datos, tablas, funciones y gráficas',ARRAY['Word','Excel','PowerPoint']),
  (8,2,'Lógica de programación y algoritmos',ARRAY['PSeInt']),
  (8,3,'Algoritmos y diagramas de flujo',ARRAY['PSeInt']),
  (8,4,'Robótica y programación de sistemas electrónicos',ARRAY['Wokwi']),
  (9,1,'Introducción al desarrollo de aplicaciones móviles',ARRAY['MIT App Inventor']),
  (9,2,'Programación de aplicaciones móviles interactivas',ARRAY['MIT App Inventor']),
  (9,3,'Fundamentos de bases de datos',ARRAY['Microsoft Access']),
  (9,4,'Bases de datos y lenguaje SQL',ARRAY['Microsoft Access']),
  (10,1,'Fundamentos de Python',ARRAY['Python en Thonny']),
  (10,2,'Estructuras de control y funciones en Python',ARRAY['Python en Thonny']),
  (10,3,'Fundamentos de bases de datos',ARRAY['MySQL']),
  (10,4,'Conexión Python + MySQL',ARRAY['Python en Thonny','XAMPP']),
  (11,1,'Creación de sitios web',ARRAY['HTML','CSS','VS Code']),
  (11,2,'Aplicaciones web interactivas',ARRAY['JavaScript','VS Code']),
  (11,3,'Bases de datos para aplicaciones web',ARRAY['MySQL']),
  (11,4,'Desarrollo de sistemas web con base de datos',ARRAY['VS Code','MySQL'])
ON CONFLICT (grade, period) DO UPDATE
SET topic = EXCLUDED.topic, tools = EXCLUDED.tools, updated_at = now();

CREATE TABLE IF NOT EXISTS public.assessment_templates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  grade smallint NOT NULL,
  period smallint NOT NULL,
  kind public.assessment_kind NOT NULL,
  item_number smallint NOT NULL DEFAULT 1,
  title text NOT NULL,
  instructions text,
  technical_checks jsonb NOT NULL DEFAULT '[]'::jsonb CHECK (jsonb_typeof(technical_checks) = 'array'),
  content_ready boolean NOT NULL DEFAULT false,
  in_class_only boolean NOT NULL DEFAULT false,
  allowed_extensions text[] NOT NULL DEFAULT ARRAY['docx','xlsx','pptx','accdb','pdf','jpg','jpeg','png'],
  max_file_size_bytes integer NOT NULL DEFAULT 15728640 CHECK (max_file_size_bytes BETWEEN 1 AND 52428800),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT assessment_templates_curriculum_fk
    FOREIGN KEY (grade, period) REFERENCES public.curriculum_units (grade, period) ON DELETE RESTRICT,
  CONSTRAINT assessment_templates_item_number_check CHECK (
    (kind = 'practice' AND item_number BETWEEN 1 AND 3)
    OR (kind IN ('work','quiz') AND item_number = 1)
  ),
  CONSTRAINT assessment_templates_unique UNIQUE (grade, period, kind, item_number)
);

CREATE TABLE IF NOT EXISTS public.course_assessments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  template_id uuid NOT NULL REFERENCES public.assessment_templates(id) ON DELETE RESTRICT,
  course_id uuid NOT NULL REFERENCES public.courses(id) ON DELETE RESTRICT,
  enabled boolean NOT NULL DEFAULT false,
  opens_at timestamptz,
  due_at timestamptz,
  duration_minutes smallint NOT NULL DEFAULT 30 CHECK (duration_minutes BETWEEN 1 AND 30),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (template_id, course_id),
  CHECK (due_at IS NULL OR opens_at IS NULL OR due_at > opens_at)
);

CREATE TABLE IF NOT EXISTS public.assessment_submissions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  course_assessment_id uuid NOT NULL REFERENCES public.course_assessments(id) ON DELETE RESTRICT,
  declared_student_name text NOT NULL CHECK (length(trim(declared_student_name)) BETWEEN 4 AND 120),
  normalized_student_name text NOT NULL,
  receipt_ref uuid NOT NULL DEFAULT gen_random_uuid() UNIQUE,
  file_path text NOT NULL,
  file_name text NOT NULL CHECK (length(file_name) BETWEEN 1 AND 255),
  content_type text NOT NULL,
  file_size_bytes integer NOT NULL CHECK (file_size_bytes > 0),
  received_at timestamptz NOT NULL DEFAULT now(),
  punctuality_cap numeric(3,1) NOT NULL DEFAULT 10 CHECK (punctuality_cap IN (8,9,10)),
  technical_score numeric(3,1) CHECK (technical_score BETWEEN 1 AND 10),
  technical_status text NOT NULL DEFAULT 'pending' CHECK (technical_status IN ('pending','passed','review_required','failed')),
  technical_report jsonb NOT NULL DEFAULT '{}'::jsonb,
  teacher_score numeric(3,1) CHECK (teacher_score BETWEEN 1 AND 10),
  final_score numeric(3,1) CHECK (final_score BETWEEN 1 AND 10),
  teacher_feedback text,
  identity_verified boolean NOT NULL DEFAULT false,
  identity_verified_at timestamptz,
  identity_verified_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  graded_at timestamptz,
  graded_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.assessment_audit_log (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  course_assessment_id uuid REFERENCES public.course_assessments(id) ON DELETE RESTRICT,
  submission_id uuid REFERENCES public.assessment_submissions(id) ON DELETE RESTRICT,
  actor_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  event_type text NOT NULL,
  details jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.questions
  ADD COLUMN IF NOT EXISTS period smallint CHECK (period BETWEEN 1 AND 4);
ALTER TABLE public.questions
  ADD COLUMN IF NOT EXISTS topic text;
ALTER TABLE public.attempts
  ADD COLUMN IF NOT EXISTS period smallint CHECK (period BETWEEN 1 AND 4);
ALTER TABLE public.attempts
  ADD COLUMN IF NOT EXISTS course_assessment_id uuid REFERENCES public.course_assessments(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS questions_grade_period_status_idx
  ON public.questions (grade, period, status);
CREATE INDEX IF NOT EXISTS attempts_course_assessment_idx
  ON public.attempts (course_assessment_id, submitted_at);
CREATE INDEX IF NOT EXISTS course_assessments_course_enabled_idx
  ON public.course_assessments (course_id, enabled);
CREATE INDEX IF NOT EXISTS assessment_submissions_assessment_received_idx
  ON public.assessment_submissions (course_assessment_id, received_at DESC);
CREATE INDEX IF NOT EXISTS assessment_submissions_name_idx
  ON public.assessment_submissions (normalized_student_name);

-- Create five disabled, unconfigured assessment slots for every curriculum
-- grade/period and one course-specific control for each existing class.
INSERT INTO public.assessment_templates (grade, period, kind, item_number, title)
SELECT unit.grade, unit.period, 'practice'::public.assessment_kind, item_number,
       'Práctica ' || item_number
FROM public.curriculum_units AS unit
CROSS JOIN generate_series(1,3) AS item_number
ON CONFLICT (grade, period, kind, item_number) DO NOTHING;

UPDATE public.assessment_templates
SET in_class_only = true
WHERE kind = 'practice';

INSERT INTO public.assessment_templates (grade, period, kind, item_number, title)
SELECT grade, period, kind::public.assessment_kind, 1, title
FROM public.curriculum_units
CROSS JOIN (VALUES ('work','Trabajo del periodo'),('quiz','Quiz del periodo')) AS items(kind,title)
ON CONFLICT (grade, period, kind, item_number) DO NOTHING;

INSERT INTO public.course_assessments (template_id, course_id)
SELECT template.id, course.id
FROM public.assessment_templates AS template
JOIN public.courses AS course ON course.grade = template.grade
ON CONFLICT (template_id, course_id) DO NOTHING;

CREATE OR REPLACE FUNCTION public.guard_course_assessment_enable()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  template_row public.assessment_templates%ROWTYPE;
  approved_questions integer;
  course_grade integer;
BEGIN
  SELECT grade INTO course_grade FROM public.courses WHERE id = NEW.course_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'No se encontró el curso seleccionado.';
  END IF;
  SELECT * INTO template_row
  FROM public.assessment_templates
  WHERE id = NEW.template_id;
  IF NOT FOUND OR template_row.grade <> course_grade THEN
    RAISE EXCEPTION 'El grado del elemento no coincide con el grado del curso.';
  END IF;

  IF NEW.enabled THEN
    IF NOT template_row.content_ready OR length(trim(coalesce(template_row.instructions,''))) = 0 THEN
      RAISE EXCEPTION 'Configura el contenido e instrucciones antes de habilitar esta actividad.';
    END IF;
    IF NEW.opens_at IS NULL OR NEW.due_at IS NULL OR NEW.due_at <= NEW.opens_at THEN
      RAISE EXCEPTION 'Define una fecha y hora de apertura y cierre válidas antes de habilitar.';
    END IF;
    IF template_row.kind IN ('practice','work') AND jsonb_array_length(template_row.technical_checks) = 0 THEN
      RAISE EXCEPTION 'Agrega los criterios técnicos objetivos antes de habilitar la entrega.';
    END IF;
    IF template_row.kind = 'quiz' THEN
      SELECT count(*) INTO approved_questions
      FROM public.questions AS question
      WHERE question.grade = template_row.grade
        AND question.period = template_row.period
        AND question.status = 'approved';
      IF approved_questions < 1 THEN
        RAISE EXCEPTION 'Aprueba preguntas para este grado y periodo antes de habilitar el quiz.';
      END IF;
    END IF;
  END IF;
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

CREATE TRIGGER course_assessment_enable_guard
BEFORE INSERT OR UPDATE OF enabled, template_id, opens_at, due_at
ON public.course_assessments
FOR EACH ROW EXECUTE FUNCTION public.guard_course_assessment_enable();

CREATE OR REPLACE FUNCTION public.prepare_activity_submission()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  item_row record;
BEGIN
  SELECT course_item.enabled, course_item.opens_at, course_item.due_at,
         template.kind
  INTO item_row
  FROM public.course_assessments AS course_item
  JOIN public.assessment_templates AS template ON template.id = course_item.template_id
  WHERE course_item.id = NEW.course_assessment_id;

  IF NOT FOUND OR NOT item_row.enabled OR item_row.kind = 'quiz' THEN
    RAISE EXCEPTION 'Esta entrega no está abierta.';
  END IF;
  IF item_row.opens_at IS NULL OR item_row.due_at IS NULL OR now() < item_row.opens_at THEN
    RAISE EXCEPTION 'La entrega todavía no está disponible.';
  END IF;
  IF now() <= item_row.due_at THEN
    NEW.punctuality_cap = 10;
  ELSIF now() <= item_row.due_at + interval '48 hours' THEN
    NEW.punctuality_cap = 9;
  ELSE
    NEW.punctuality_cap = 8;
  END IF;
  NEW.received_at = now();
  NEW.normalized_student_name = lower(regexp_replace(trim(NEW.declared_student_name), '\s+', ' ', 'g'));
  RETURN NEW;
END;
$$;

CREATE TRIGGER activity_submission_server_time
BEFORE INSERT ON public.assessment_submissions
FOR EACH ROW EXECUTE FUNCTION public.prepare_activity_submission();

CREATE OR REPLACE FUNCTION public.calculate_activity_grade()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  IF NEW.teacher_score IS NULL OR NEW.technical_score IS NULL THEN
    NEW.final_score = NULL;
  ELSE
    NEW.final_score = LEAST(
      round((NEW.teacher_score + NEW.technical_score) / 2, 1),
      NEW.punctuality_cap
    );
    NEW.graded_at = coalesce(NEW.graded_at, now());
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER activity_grade_calculation
BEFORE INSERT OR UPDATE OF teacher_score, technical_score, punctuality_cap
ON public.assessment_submissions
FOR EACH ROW EXECUTE FUNCTION public.calculate_activity_grade();

CREATE OR REPLACE FUNCTION public.audit_activity_submission_change()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    INSERT INTO public.assessment_audit_log (course_assessment_id, submission_id, event_type, details)
    VALUES (NEW.course_assessment_id, NEW.id, 'submission_received', jsonb_build_object(
      'received_at', NEW.received_at, 'punctuality_cap', NEW.punctuality_cap));
    RETURN NEW;
  END IF;

  IF OLD.teacher_score IS DISTINCT FROM NEW.teacher_score
     OR OLD.technical_score IS DISTINCT FROM NEW.technical_score
     OR OLD.final_score IS DISTINCT FROM NEW.final_score
     OR OLD.teacher_feedback IS DISTINCT FROM NEW.teacher_feedback
     OR OLD.identity_verified IS DISTINCT FROM NEW.identity_verified THEN
    INSERT INTO public.assessment_audit_log (course_assessment_id, submission_id, actor_id, event_type, details)
    VALUES (NEW.course_assessment_id, NEW.id, auth.uid(), 'submission_reviewed', jsonb_build_object(
      'old_teacher_score', OLD.teacher_score, 'new_teacher_score', NEW.teacher_score,
      'old_technical_score', OLD.technical_score, 'new_technical_score', NEW.technical_score,
      'old_final_score', OLD.final_score, 'new_final_score', NEW.final_score,
      'identity_verified', NEW.identity_verified));
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER assessment_submission_audit
AFTER INSERT OR UPDATE ON public.assessment_submissions
FOR EACH ROW EXECUTE FUNCTION public.audit_activity_submission_change();

CREATE OR REPLACE FUNCTION public.prevent_submission_record_rewrite()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  IF OLD.course_assessment_id IS DISTINCT FROM NEW.course_assessment_id
     OR OLD.declared_student_name IS DISTINCT FROM NEW.declared_student_name
     OR OLD.normalized_student_name IS DISTINCT FROM NEW.normalized_student_name
     OR OLD.receipt_ref IS DISTINCT FROM NEW.receipt_ref
     OR OLD.file_path IS DISTINCT FROM NEW.file_path
     OR OLD.file_name IS DISTINCT FROM NEW.file_name
     OR OLD.content_type IS DISTINCT FROM NEW.content_type
     OR OLD.file_size_bytes IS DISTINCT FROM NEW.file_size_bytes
     OR OLD.received_at IS DISTINCT FROM NEW.received_at
     OR OLD.punctuality_cap IS DISTINCT FROM NEW.punctuality_cap THEN
    RAISE EXCEPTION 'Los datos originales de una entrega son inmutables; registra una nueva entrega si hace falta.';
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER assessment_submission_immutable_fields
BEFORE UPDATE ON public.assessment_submissions
FOR EACH ROW EXECUTE FUNCTION public.prevent_submission_record_rewrite();

CREATE OR REPLACE FUNCTION public.log_course_assessment_change()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    INSERT INTO public.assessment_audit_log (course_assessment_id, actor_id, event_type, details)
    VALUES (NEW.id, auth.uid(), 'created', jsonb_build_object('enabled', NEW.enabled));
  ELSIF OLD.enabled IS DISTINCT FROM NEW.enabled THEN
    INSERT INTO public.assessment_audit_log (course_assessment_id, actor_id, event_type, details)
    VALUES (NEW.id, auth.uid(), CASE WHEN NEW.enabled THEN 'enabled' ELSE 'disabled' END,
      jsonb_build_object('opens_at', NEW.opens_at, 'due_at', NEW.due_at));
  ELSIF OLD.opens_at IS DISTINCT FROM NEW.opens_at OR OLD.due_at IS DISTINCT FROM NEW.due_at THEN
    INSERT INTO public.assessment_audit_log (course_assessment_id, actor_id, event_type, details)
    VALUES (NEW.id, auth.uid(), 'schedule_changed', jsonb_build_object('opens_at', NEW.opens_at, 'due_at', NEW.due_at));
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER course_assessment_audit
AFTER INSERT OR UPDATE OF enabled, opens_at, due_at
ON public.course_assessments
FOR EACH ROW EXECUTE FUNCTION public.log_course_assessment_change();

ALTER TABLE public.curriculum_units ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.assessment_templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.course_assessments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.assessment_submissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.assessment_audit_log ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.curriculum_units, public.assessment_templates, public.course_assessments,
  public.assessment_submissions, public.assessment_audit_log FROM anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.curriculum_units, public.assessment_templates,
  public.course_assessments TO authenticated;
GRANT SELECT ON public.assessment_submissions TO authenticated;
GRANT UPDATE (technical_score, technical_status, technical_report, teacher_score,
  teacher_feedback, identity_verified, identity_verified_at, identity_verified_by,
  graded_at, graded_by) ON public.assessment_submissions TO authenticated;
GRANT SELECT ON public.assessment_audit_log TO authenticated;
GRANT ALL ON public.curriculum_units, public.assessment_templates, public.course_assessments,
  public.assessment_submissions, public.assessment_audit_log TO service_role;

CREATE POLICY "Teachers manage curriculum units" ON public.curriculum_units
  FOR ALL TO authenticated USING (public.has_role(auth.uid(),'teacher')) WITH CHECK (public.has_role(auth.uid(),'teacher'));
CREATE POLICY "Teachers manage assessment templates" ON public.assessment_templates
  FOR ALL TO authenticated USING (public.has_role(auth.uid(),'teacher')) WITH CHECK (public.has_role(auth.uid(),'teacher'));
CREATE POLICY "Teachers manage course assessments" ON public.course_assessments
  FOR ALL TO authenticated USING (public.has_role(auth.uid(),'teacher')) WITH CHECK (public.has_role(auth.uid(),'teacher'));
CREATE POLICY "Teachers read assessment submissions" ON public.assessment_submissions
  FOR SELECT TO authenticated USING (public.has_role(auth.uid(),'teacher'));
CREATE POLICY "Teachers grade assessment submissions" ON public.assessment_submissions
  FOR UPDATE TO authenticated USING (public.has_role(auth.uid(),'teacher')) WITH CHECK (public.has_role(auth.uid(),'teacher'));
CREATE POLICY "Teachers read assessment audit log" ON public.assessment_audit_log
  FOR SELECT TO authenticated USING (public.has_role(auth.uid(),'teacher'));

-- All student-facing access will go through server functions; students never
-- receive direct table read/update/delete grants or access to private files.
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'aula-entregas', 'aula-entregas', false, 15728640,
  ARRAY[
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    'application/vnd.openxmlformats-officedocument.presentationml.presentation',
    'application/vnd.ms-access', 'application/x-msaccess',
    'application/pdf', 'image/jpeg', 'image/png'
  ]
)
ON CONFLICT (id) DO UPDATE SET
  public = false,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

CREATE POLICY "Teachers read Aula Virtual submissions" ON storage.objects
  FOR SELECT TO authenticated
  USING (bucket_id = 'aula-entregas' AND public.has_role(auth.uid(),'teacher'));
CREATE POLICY "Teachers manage Aula Virtual submissions" ON storage.objects
  FOR ALL TO authenticated
  USING (bucket_id = 'aula-entregas' AND public.has_role(auth.uid(),'teacher'))
  WITH CHECK (bucket_id = 'aula-entregas' AND public.has_role(auth.uid(),'teacher'));
