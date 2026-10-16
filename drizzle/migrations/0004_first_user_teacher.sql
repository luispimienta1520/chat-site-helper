CREATE OR REPLACE FUNCTION public.assign_first_teacher()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.user_roles WHERE role = 'teacher') THEN
    INSERT INTO public.user_roles (user_id, role) VALUES (NEW.id, 'teacher');
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER on_auth_user_created_assign_teacher
AFTER INSERT ON auth.users
FOR EACH ROW EXECUTE FUNCTION public.assign_first_teacher();