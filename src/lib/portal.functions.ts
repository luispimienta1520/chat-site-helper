import { createServerFn } from "@tanstack/react-start";

export type PortalCourse = { id: string; name: string; grade: number };
export type PortalUnit = { grade: number; period: number; topic: string; tools: string[]; lesson_slots?: Array<{ number: number; title: string; status: "draft" | "published"; content: string | null }> };
export type PortalPeriodAccess = { course_id: string; period: number; enabled: boolean; opens_at: string | null; closes_at: string | null };
export type PortalActivity = {
  id: string;
  course_id: string;
  template_id: string;
  enabled: boolean;
  opens_at: string | null;
  due_at: string | null;
  duration_minutes: number;
  kind: "practice" | "work" | "quiz";
  item_number: number;
  grade: number;
  period: number;
  title: string;
  instructions: string | null;
};

export const getPortalOverview = createServerFn({ method: "POST" })
  .inputValidator((input: { courseId: string | null }) => input)
  .handler(async ({ data }) => {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data: courses, error: coursesError } = await supabaseAdmin
    .from("courses")
    .select("id,name,grade")
    .order("grade")
    .order("name");
  if (coursesError) throw new Error("No se pudieron cargar los cursos. Intenta más tarde.");
  if (data.courseId && !(courses ?? []).some((course) => course.id === data.courseId)) {
    throw new Error("El curso seleccionado no está disponible.");
  }

  const selectedCourseId = data.courseId ?? "00000000-0000-0000-0000-000000000000";
  const [unitsResult, templatesResult, assessmentsResult, periodAccessResult] = await Promise.all([
    supabaseAdmin.from("curriculum_units").select("grade,period,topic,tools,lesson_slots").order("grade").order("period"),
    supabaseAdmin.from("assessment_templates").select("id,grade,period,kind,item_number,title,instructions"),
    supabaseAdmin.from("course_assessments").select("id,course_id,template_id,enabled,opens_at,due_at,duration_minutes").eq("enabled", true).eq("course_id", selectedCourseId),
    supabaseAdmin.from("course_period_access").select("course_id,period,enabled,opens_at,closes_at").eq("course_id", selectedCourseId),
  ]);
  const migrationReady = !unitsResult.error && !templatesResult.error && !assessmentsResult.error && !periodAccessResult.error;
  const units = unitsResult.data ?? [];
  const templates = templatesResult.data ?? [];
  const assessments = assessmentsResult.data ?? [];
  const openPeriods = new Set((periodAccessResult.data ?? [])
    .filter((access) => access.enabled && access.opens_at && access.closes_at
      && Date.parse(access.opens_at) <= Date.now() && Date.parse(access.closes_at) >= Date.now())
    .map((access) => access.period));
  const templateById = new Map(templates.map((template) => [template.id, template]));

  const activities: PortalActivity[] = assessments.flatMap((assessment) => {
    if (!assessment.opens_at || !assessment.due_at) return [];
    const template = templateById.get(assessment.template_id);
    if (!template || !openPeriods.has(template.period)) return [];
    return [{
      id: assessment.id,
      course_id: assessment.course_id,
      template_id: assessment.template_id,
      enabled: assessment.enabled,
      opens_at: assessment.opens_at,
      due_at: assessment.due_at,
      duration_minutes: assessment.duration_minutes,
      kind: template.kind,
      item_number: template.item_number,
      grade: template.grade,
      period: template.period,
      title: template.title,
      instructions: assessment.opens_at && Date.parse(assessment.opens_at) > Date.now() ? null : template.instructions,
    }];
  });

  return {
    courses: (courses ?? []) as PortalCourse[],
    units: units as PortalUnit[],
    activities,
    periodAccess: (periodAccessResult.data ?? []) as PortalPeriodAccess[],
    migrationReady,
  };
  });
