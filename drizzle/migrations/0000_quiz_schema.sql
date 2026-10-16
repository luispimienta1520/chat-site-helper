CREATE TYPE public.app_role AS ENUM ('teacher');

CREATE TABLE public.user_roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  role app_role NOT NULL,
  UNIQUE (user_id, role)
);
GRANT SELECT ON public.user_roles TO authenticated;
GRANT ALL ON public.user_roles TO service_role;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role app_role)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = _role)
$$;

CREATE POLICY "Users read own roles" ON public.user_roles FOR SELECT TO authenticated USING (user_id = auth.uid());

CREATE TABLE public.courses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL UNIQUE,
  grade int NOT NULL
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.courses TO authenticated;
GRANT ALL ON public.courses TO service_role;
ALTER TABLE public.courses ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Teachers manage courses" ON public.courses FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'teacher')) WITH CHECK (public.has_role(auth.uid(), 'teacher'));

INSERT INTO public.courses (name, grade) VALUES
 ('6A',6),('6B',6),('7A',7),('7B',7),('8A',8),('8B',8),('9A',9),('9B',9),
 ('10A',10),('10B',10),('10C',10),('10D',10),('11A',11),('11B',11);

CREATE TABLE public.students (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  full_name text NOT NULL,
  course_id uuid NOT NULL REFERENCES public.courses(id) ON DELETE CASCADE,
  access_code text NOT NULL UNIQUE,
  active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.students TO authenticated;
GRANT ALL ON public.students TO service_role;
ALTER TABLE public.students ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Teachers manage students" ON public.students FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'teacher')) WITH CHECK (public.has_role(auth.uid(), 'teacher'));

CREATE TYPE public.question_type AS ENUM ('multiple', 'complete', 'open', 'image');
CREATE TYPE public.question_status AS ENUM ('draft', 'approved');

CREATE TABLE public.questions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  grade int NOT NULL,
  type public.question_type NOT NULL,
  prompt text NOT NULL,
  options jsonb,
  correct_answer text,
  explanation text,
  image_url text,
  status public.question_status NOT NULL DEFAULT 'draft',
  needs_review boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.questions TO authenticated;
GRANT ALL ON public.questions TO service_role;
ALTER TABLE public.questions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Teachers manage questions" ON public.questions FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'teacher')) WITH CHECK (public.has_role(auth.uid(), 'teacher'));

CREATE TABLE public.exam_windows (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  grade int NOT NULL UNIQUE,
  enabled boolean NOT NULL DEFAULT false,
  duration_minutes int NOT NULL DEFAULT 30
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.exam_windows TO authenticated;
GRANT ALL ON public.exam_windows TO service_role;
ALTER TABLE public.exam_windows ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Teachers manage exam windows" ON public.exam_windows FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'teacher')) WITH CHECK (public.has_role(auth.uid(), 'teacher'));

INSERT INTO public.exam_windows (grade) VALUES (6),(7),(8),(9),(10),(11);

CREATE TABLE public.attempts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id uuid NOT NULL REFERENCES public.students(id) ON DELETE CASCADE,
  course_id uuid NOT NULL REFERENCES public.courses(id),
  grade int NOT NULL,
  started_at timestamptz NOT NULL DEFAULT now(),
  deadline_at timestamptz NOT NULL,
  submitted_at timestamptz,
  auto_submitted boolean NOT NULL DEFAULT false,
  score numeric(5,2),
  answers jsonb NOT NULL DEFAULT '{}'::jsonb,
  question_snapshot jsonb NOT NULL DEFAULT '[]'::jsonb,
  reopened boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.attempts TO authenticated;
GRANT ALL ON public.attempts TO service_role;
ALTER TABLE public.attempts ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Teachers manage attempts" ON public.attempts FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'teacher')) WITH CHECK (public.has_role(auth.uid(), 'teacher'));

CREATE TABLE public.attempt_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  attempt_id uuid NOT NULL REFERENCES public.attempts(id) ON DELETE CASCADE,
  event_type text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.attempt_events TO authenticated;
GRANT ALL ON public.attempt_events TO service_role;
ALTER TABLE public.attempt_events ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Teachers read attempt events" ON public.attempt_events FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'teacher'));