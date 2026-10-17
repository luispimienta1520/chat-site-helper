-- Prevent public Supabase sign-ups from claiming the first teacher role.
-- The initial teacher is provisioned by the server-only bootstrap function,
-- which checks TEACHER_BOOTSTRAP_EMAIL and TEACHER_BOOTSTRAP_CODE secrets.
DROP TRIGGER IF EXISTS on_auth_user_created_assign_teacher ON auth.users;
DROP FUNCTION IF EXISTS public.assign_first_teacher();
