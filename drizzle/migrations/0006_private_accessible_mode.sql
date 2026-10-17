-- Private teacher-managed setting. No diagnosis or reason is stored.
ALTER TABLE public.students
  ADD COLUMN IF NOT EXISTS accessible_mode boolean NOT NULL DEFAULT false;
