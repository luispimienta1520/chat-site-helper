export const QUIZ_PERIODS = [1, 2, 3, 4] as const;

export type QuizCourse = { id: string; name: string; grade: number };
export type QuizTemplate = { id: string; grade: number; period: number; kind: string; content_ready: boolean };
export type QuizAssessment = { id: string; course_id: string; template_id: string; enabled: boolean; opens_at: string | null; due_at: string | null };

export function gradeQuizTargets(grade: number, period: number, courses: QuizCourse[], templates: QuizTemplate[], assessments: QuizAssessment[]) {
  const courseIds = new Set(courses.filter((course) => course.grade === grade).map((course) => course.id));
  const templateIds = new Set(templates.filter((template) => template.grade === grade && template.period === period && template.kind === "quiz").map((template) => template.id));
  return assessments.filter((assessment) => courseIds.has(assessment.course_id) && templateIds.has(assessment.template_id));
}

export function colombiaInput(value: string | null) {
  if (!value) return "";
  return new Date(Date.parse(value) - 5 * 60 * 60 * 1000).toISOString().slice(0, 16);
}

export function colombiaTimestamp(value: string) {
  return new Date(`${value}:00-05:00`).toISOString();
}