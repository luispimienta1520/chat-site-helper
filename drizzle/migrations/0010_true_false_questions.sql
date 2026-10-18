-- Add a dedicated response type so the regular exam can keep exactly
-- five multiple choice, five completion, five true/false, and five diagram questions.
ALTER TYPE public.question_type ADD VALUE IF NOT EXISTS 'true_false';
