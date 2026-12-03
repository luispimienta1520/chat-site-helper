import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import mascot from "@/assets/mascot.png";

export const Route = createFileRoute("/docente")({
  head: () => ({
    meta: [
      { title: "Panel docente — Mi Aula Virtual de Programación" },
      { name: "description", content: "Gestiona las lecciones, actividades, calendarios y resultados de Mi Aula Virtual de Programación." },
      { property: "og:title", content: "Panel docente — Mi Aula Virtual de Programación" },
      { property: "og:description", content: "Planeación y seguimiento de los cursos de Programación y Tecnología." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: TeacherPage,
});

type Course = { id: string; name: string; grade: number };
type Student = {
  id: string;
  full_name: string;
  course_id: string;
  active: boolean;
  accessible_mode: boolean;
  created_at: string;
  courses: { name: string; grade: number } | null;
};
type QuestionType = "multiple" | "complete" | "open" | "image" | "true_false";
type Question = {
  id: string;
  grade: number;
  period: number | null;
  topic: string | null;
  type: QuestionType;
  prompt: string;
  options: string[] | null;
  correct_answer: string | null;
  explanation: string | null;
  image_url: string | null;
  status: "draft" | "approved";
  needs_review: boolean;
  accessible_mode: boolean;
};
type ExamWindow = { id: string; grade: number; enabled: boolean; duration_minutes: number };
type CurriculumUnit = { grade: number; period: number; topic: string; tools: string[]; lesson_slots?: Array<{ number: number; title: string; status: "draft" | "published"; content: string | null }> };
type AssessmentKind = "practice" | "work" | "quiz";
type AssessmentTemplate = {
  id: string;
  grade: number;
  period: number;
  kind: AssessmentKind;
  item_number: number;
  title: string;
  instructions: string | null;
  technical_checks: string[];
  content_ready: boolean;
  in_class_only: boolean;
  allowed_extensions: string[];
  max_file_size_bytes: number;
};
type CourseAssessment = {
  id: string;
  template_id: string;
  course_id: string;
  enabled: boolean;
  opens_at: string | null;
  due_at: string | null;
  duration_minutes: number;
};
type CoursePeriodAccess = {
  course_id: string;
  period: number;
  enabled: boolean;
  opens_at: string | null;
  closes_at: string | null;
  updated_at: string;
};
type ActivitySubmission = {
  id: string;
  course_assessment_id: string;
  declared_student_name: string;
  file_path: string;
  file_name: string;
  file_size_bytes: number;
  received_at: string;
  punctuality_cap: number;
  technical_status: string;
  technical_score: number | null;
  teacher_score: number | null;
  final_score: number | null;
  teacher_feedback: string | null;
  identity_verified: boolean;
};
type Attempt = {
  id: string;
  student_id: string | null;
  student_name: string | null;
  course_name: string | null;
  course_id: string;
  grade: number;
  started_at: string;
  deadline_at: string;
  submitted_at: string | null;
  exam_code: string | null;
  auto_submitted: boolean;
  score: number | null;
  answers: Record<string, string>;
  question_snapshot: Question[];
  courses: { name: string } | null;
};
type AttemptEvent = { attempt_id: string; event_type: string; created_at: string };
type Credential = { name: string; course: string; code: string };
type QuestionDraft = {
  id?: string;
  grade: number;
  period: number;
  topic: string;
  type: QuestionType;
  prompt: string;
  optionsText: string;
  correctAnswer: string;
  explanation: string;
  imageUrl: string;
  accessibleMode: boolean;
};

const GRADES = [6, 7, 8, 9, 10, 11];
const QUESTION_TYPES: { value: QuestionType; label: string }[] = [
  { value: "multiple", label: "Selección múltiple" },
  { value: "complete", label: "Completar" },
  { value: "open", label: "Respuesta con palabras propias" },
  { value: "image", label: "Análisis de imagen o diagrama" },
  { value: "true_false", label: "Verdadero o falso" },
];
const TABS = [
  ["aula", "Aula Virtual"],
  ["estudiantes", "Estudiantes"],
  ["entregas", "Entregas y notas"],
  ["resultados", "Resultados"],
  ["preguntas", "Preguntas"],
  ["examenes", "Quiz piloto anterior"],
] as const;

const blankQuestion = (grade = 6, period = 1): QuestionDraft => ({
  grade,
  period,
  topic: "",
  type: "multiple",
  prompt: "",
  optionsText: "",
  correctAnswer: "",
  explanation: "",
  imageUrl: "",
  accessibleMode: false,
});

function makeAccessCode() {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const bytes = crypto.getRandomValues(new Uint8Array(8));
  return Array.from(bytes, (byte) => alphabet[byte % alphabet.length]).join("");
}

function csvCell(value: unknown) {
  const text = String(value ?? "");
  return `"${text.replaceAll('"', '""')}"`;
}

function downloadCsv(filename: string, rows: unknown[][]) {
  const contents = `\uFEFF${rows.map((row) => row.map(csvCell).join(",")).join("\r\n")}`;
  const url = URL.createObjectURL(new Blob([contents], { type: "text/csv;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

function toDateTimeLocal(value: string | null | undefined) {
  if (!value) return "";
  const date = new Date(value);
  return new Date(date.getTime() - date.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
}

function normalized(text: string) {
  return text.toLocaleLowerCase("es-CO").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[.,;:!?¿¡()[\]{}]/g, " ").replace(/\s+/g, " ").trim();
}

function openAnswerIsCorrect(answer: string, rubric: string) {
  const words = normalized(rubric).split(/[^a-zñ0-9]+/).filter((word) => word.length >= 5);
  if (normalized(answer).length < 10 || !words.length) return false;
  return words.filter((word) => normalized(answer).includes(word)).length / words.length >= 0.25;
}

function isCorrect(question: Question, answer: string | undefined) {
  if (!answer || !question.correct_answer) return false;
  const correct = normalized(question.correct_answer);
  if (question.type === "multiple" || question.type === "image" || question.type === "true_false") return normalized(answer) === correct;
  if (question.type === "complete") {
    const response = ` ${normalized(answer)} `;
    return question.correct_answer.split("|").some((part) => {
      const expected = normalized(part);
      return expected === normalized(answer) || response.includes(` ${expected} `);
    });
  }
  return openAnswerIsCorrect(answer, question.correct_answer);
}

function dateTime(value: string | null) {
  if (!value) return "En curso";
  return new Intl.DateTimeFormat("es-CO", { dateStyle: "short", timeStyle: "short" }).format(new Date(value));
}

function durationSeconds(startedAt: string, submittedAt: string | null) {
  if (!submittedAt) return null;
  return Math.max(0, Math.round((Date.parse(submittedAt) - Date.parse(startedAt)) / 1000));
}

function TeacherPage() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [authorized, setAuthorized] = useState(false);
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [tab, setTab] = useState<(typeof TABS)[number][0]>("aula");
  const [courses, setCourses] = useState<Course[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [windows, setWindows] = useState<ExamWindow[]>([]);
  const [curriculum, setCurriculum] = useState<CurriculumUnit[]>([]);
  const [assessmentTemplates, setAssessmentTemplates] = useState<AssessmentTemplate[]>([]);
  const [courseAssessments, setCourseAssessments] = useState<CourseAssessment[]>([]);
  const [coursePeriodAccess, setCoursePeriodAccess] = useState<CoursePeriodAccess[]>([]);
  const [activitySubmissions, setActivitySubmissions] = useState<ActivitySubmission[]>([]);
  const [submissionDrafts, setSubmissionDrafts] = useState<Record<string, { technical: string; teacher: string; feedback: string }>>({});
  const [attempts, setAttempts] = useState<Attempt[]>([]);
  const [events, setEvents] = useState<AttemptEvent[]>([]);
  const [courseFilter, setCourseFilter] = useState("all");
  const [studentSearch, setStudentSearch] = useState("");
  const [studentName, setStudentName] = useState("");
  const [studentCourse, setStudentCourse] = useState("");
  const [editingStudentId, setEditingStudentId] = useState("");
  const [editingStudentName, setEditingStudentName] = useState("");
  const [bulkText, setBulkText] = useState("");
  const [credentials, setCredentials] = useState<Credential[]>([]);
  const [questionGrade, setQuestionGrade] = useState(6);
  const [questionPeriod, setQuestionPeriod] = useState<number | null>(1);
  const [questionDraft, setQuestionDraft] = useState<QuestionDraft | null>(null);
  const [assessmentPeriod, setAssessmentPeriod] = useState(1);
  const [assessmentCourseId, setAssessmentCourseId] = useState("");
  const [assessmentDraft, setAssessmentDraft] = useState<{ templateId: string; title: string; instructions: string; technicalChecksText: string } | null>(null);
  const [scheduleDrafts, setScheduleDrafts] = useState<Record<string, { opensAt: string; dueAt: string }>>({});
  const [periodScheduleDrafts, setPeriodScheduleDrafts] = useState<Record<string, { opensAt: string; closesAt: string }>>({});
  const [selectedAttemptId, setSelectedAttemptId] = useState("");
  const [selectedAttemptIds, setSelectedAttemptIds] = useState<string[]>([]);

  async function loadData() {
    const results = await Promise.all([
      supabase.from("courses").select("id,name,grade").order("grade").order("name"),
      supabase.from("questions").select("*").order("grade").order("created_at", { ascending: false }),
      supabase.from("exam_windows").select("*").order("grade"),
      supabase
        .from("attempts")
        .select("id,student_id,course_id,grade,started_at,deadline_at,submitted_at,exam_code,student_name,course_name,auto_submitted,score,answers,question_snapshot,courses(name)")
        .order("started_at", { ascending: false }),
      supabase.from("attempt_events").select("attempt_id,event_type,created_at").order("created_at"),
      supabase.from("curriculum_units").select("grade,period,topic,tools,lesson_slots").order("grade").order("period"),
      supabase.from("assessment_templates").select("*").order("grade").order("period").order("kind").order("item_number"),
      supabase.from("course_assessments").select("*").order("course_id"),
      supabase.from("assessment_submissions").select("*").order("received_at", { ascending: false }),
      supabase.from("course_period_access").select("*").order("course_id").order("period"),
    ]);
    const failed = results.find((result) => result.error);
    if (failed?.error) throw failed.error;
    setCourses((results[0].data ?? []) as Course[]);
    setStudents([]);
    setQuestions((results[1].data ?? []) as Question[]);
    setWindows((results[2].data ?? []) as ExamWindow[]);
    setAttempts((results[3].data ?? []) as Attempt[]);
    setEvents((results[4].data ?? []) as AttemptEvent[]);
    setCurriculum((results[5].data ?? []) as CurriculumUnit[]);
    setAssessmentTemplates((results[6].data ?? []) as AssessmentTemplate[]);
    setCourseAssessments((results[7].data ?? []) as CourseAssessment[]);
    setActivitySubmissions((results[8].data ?? []) as ActivitySubmission[]);
    setCoursePeriodAccess((results[9].data ?? []) as CoursePeriodAccess[]);
  }

  useEffect(() => {
    let active = true;
    async function initialize() {
      try {
        const { data: { user }, error: userError } = await supabase.auth.getUser();
        if (userError || !user) {
          navigate({ to: "/auth" });
          return;
        }
        const { data: role, error: roleError } = await supabase
          .from("user_roles")
          .select("role")
          .eq("user_id", user.id)
          .maybeSingle();
        if (roleError) throw roleError;
        if (role?.role !== "teacher") {
          setMessage("Esta cuenta no tiene permisos de docente.");
          return;
        }
        setEmail(user.email ?? "");
        await loadData();
        if (active) setAuthorized(true);
      } catch (error) {
        if (active) setMessage(error instanceof Error ? error.message : "No se pudo abrir el panel.");
      } finally {
        if (active) setLoading(false);
      }
    }
    void initialize();
    return () => { active = false; };
  }, []);

  async function refresh() {
    try {
      await loadData();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "No se pudieron actualizar los datos.");
    }
  }

  async function signOut() {
    await supabase.auth.signOut();
    navigate({ to: "/auth" });
  }

  async function addStudents(rows: { name: string; course: Course }[]) {
    const existing = new Set(students.map((student) => `${student.course_id}|${normalized(student.full_name)}`));
    const fresh = rows.filter((row) => {
      const key = `${row.course.id}|${normalized(row.name)}`;
      if (existing.has(key)) return false;
      existing.add(key);
      return true;
    });
    if (!fresh.length) {
      setMessage("No se agregaron estudiantes: ya estaban en el curso o no había filas válidas.");
      return;
    }
    const generated = fresh.map((row) => ({
      full_name: row.name.trim(),
      course_id: row.course.id,
      access_code: makeAccessCode(),
      active: true,
    }));
    const { data, error } = await supabase.from("students").insert(generated).select("full_name,course_id,access_code");
    if (error) throw error;
    const credentialsCreated = (data ?? []).map((student) => ({
      name: student.full_name,
      course: courses.find((course) => course.id === student.course_id)?.name ?? "",
      code: student.access_code,
    }));
    setCredentials(credentialsCreated);
    setMessage(`Se agregaron ${credentialsCreated.length} estudiantes. Guarda y entrega sus códigos individuales.`);
    await refresh();
  }

  async function addOneStudent(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const course = courses.find((item) => item.id === studentCourse);
    if (!course || !studentName.trim()) return;
    try {
      await addStudents([{ name: studentName.trim(), course }]);
      setStudentName("");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "No se pudo guardar al estudiante.");
    }
  }

  async function importStudents(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const parsed = bulkText.split(/\r?\n/).map((line) => line.trim()).filter(Boolean).flatMap((line) => {
      const [rawCourse, ...nameParts] = line.split(/[;\t]/);
      const courseName = rawCourse?.trim().toUpperCase().replace(/\s+/g, "");
      const name = nameParts.join(";").trim().replace(/^"(.*)"$/, "$1").replaceAll('""', '"');
      const course = courses.find((item) => item.name.toUpperCase() === courseName);
      return course && name ? [{ name, course }] : [];
    });
    if (!parsed.length) {
      setMessage("No encontré filas válidas. Usa una fila por estudiante con el formato 6A;APELLIDO NOMBRE.");
      return;
    }
    try {
      await addStudents(parsed);
      setBulkText("");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "No se pudo importar el listado.");
    }
  }

  async function toggleStudent(student: Student) {
    const { error } = await supabase.from("students").update({ active: !student.active }).eq("id", student.id);
    if (error) setMessage(error.message);
    else await refresh();
  }

  async function saveStudentName(student: Student) {
    const fullName = editingStudentName.trim();
    if (!fullName) {
      setMessage("El nombre no puede quedar vacío.");
      return;
    }
    const { error } = await supabase.from("students").update({ full_name: fullName }).eq("id", student.id);
    if (error) setMessage(error.message);
    else {
      setEditingStudentId("");
      setEditingStudentName("");
      setMessage("Nombre actualizado.");
      await refresh();
    }
  }

  async function regenerateCode(student: Student) {
    const code = makeAccessCode();
    const { error } = await supabase.from("students").update({ access_code: code }).eq("id", student.id);
    if (error) {
      setMessage(error.message);
      return;
    }
    setCredentials([{ name: student.full_name, course: student.courses?.name ?? "", code }]);
    setMessage(`Código nuevo para ${student.full_name}. Guarda el código y entrégalo al estudiante.`);
    await refresh();
  }

  async function saveQuestion(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!questionDraft) return;
    const options = questionDraft.optionsText.split(/\r?\n/).map((item) => item.trim()).filter(Boolean);
    const isChoiceQuestion = ["multiple", "image", "true_false"].includes(questionDraft.type);
    if (isChoiceQuestion && options.length < 2) {
      setMessage("Las preguntas de selección necesitan al menos dos opciones, una por línea.");
      return;
    }
    if (isChoiceQuestion && !options.some((item) => normalized(item) === normalized(questionDraft.correctAnswer))) {
      setMessage("La respuesta correcta debe coincidir con una de las opciones escritas.");
      return;
    }
    if (questionDraft.accessibleMode && (questionDraft.grade === 9 || !["multiple", "image"].includes(questionDraft.type))) {
      setMessage("El formato visual solo admite selección múltiple o diagramas con opciones y no se configura para noveno.");
      return;
    }
    const payload = {
      grade: questionDraft.grade,
      period: questionDraft.period,
      topic: questionDraft.topic.trim(),
      type: questionDraft.type,
      prompt: questionDraft.prompt.trim(),
      options: isChoiceQuestion ? options : null,
      correct_answer: questionDraft.correctAnswer.trim(),
      explanation: questionDraft.explanation.trim() || null,
      image_url: questionDraft.imageUrl.trim() || null,
      status: "draft" as const,
      needs_review: false,
      accessible_mode: questionDraft.accessibleMode,
    };
    const result = questionDraft.id
      ? await supabase.from("questions").update(payload).eq("id", questionDraft.id)
      : await supabase.from("questions").insert(payload);
    if (result.error) {
      setMessage(result.error.message);
      return;
    }
    setQuestionDraft(null);
    setMessage("Pregunta guardada como borrador. Revísala y apruébala antes de habilitar el examen.");
    await refresh();
  }

  async function toggleQuestionStatus(question: Question) {
    const status = question.status === "approved" ? "draft" : "approved";
    const { error } = await supabase.from("questions").update({ status }).eq("id", question.id);
    if (error) setMessage(error.message);
    else await refresh();
  }

  async function setExamEnabled(window: ExamWindow) {
    const { error } = await supabase
      .from("exam_windows")
      .update({ enabled: !window.enabled, duration_minutes: 30 })
      .eq("id", window.id);
    if (error) setMessage(error.message);
    else {
      setMessage(`Examen de ${window.grade}º ${!window.enabled ? "habilitado" : "cerrado"}. Duración máxima: 30 minutos.`);
      await refresh();
    }
  }

  function scheduleDraft(item: CourseAssessment) {
    return scheduleDrafts[item.id] ?? {
      opensAt: toDateTimeLocal(item.opens_at),
      dueAt: toDateTimeLocal(item.due_at),
    };
  }

  function periodScheduleDraft(courseId: string, period: number, control: CoursePeriodAccess | undefined) {
    const key = `${courseId}-${period}`;
    return periodScheduleDrafts[key] ?? {
      opensAt: toDateTimeLocal(control?.opens_at),
      closesAt: toDateTimeLocal(control?.closes_at),
    };
  }

  async function saveCoursePeriodSchedule(courseId: string, period: number, control: CoursePeriodAccess | undefined) {
    const key = `${courseId}-${period}`;
    const schedule = periodScheduleDraft(courseId, period, control);
    if (!schedule.opensAt || !schedule.closesAt || new Date(schedule.closesAt) <= new Date(schedule.opensAt)) {
      setMessage("Selecciona una fecha y hora de inicio y otra de cierre posterior para el periodo.");
      return;
    }
    const { error } = await supabase.from("course_period_access").update({
      opens_at: new Date(schedule.opensAt).toISOString(),
      closes_at: new Date(schedule.closesAt).toISOString(),
    }).eq("course_id", courseId).eq("period", period);
    if (error) setMessage(error.message);
    else {
      setMessage("Horario del periodo guardado en hora local de Colombia.");
      await refresh();
    }
  }

  async function toggleCoursePeriod(control: CoursePeriodAccess | undefined, courseId: string, period: number) {
    if (!control) {
      setMessage("No existe el control para este periodo. Actualiza la base de datos.");
      return;
    }
    const schedule = periodScheduleDraft(courseId, period, control);
    if (!control.enabled) {
      if (!schedule.opensAt || !schedule.closesAt || new Date(schedule.closesAt) <= new Date(schedule.opensAt)) {
        setMessage("Selecciona primero una apertura y un cierre válido para el periodo.");
        return;
      }
    } else if (!window.confirm("Se cerrará el periodo para nuevos accesos y se deshabilitarán sus actividades. Las entregas e intentos existentes se conservarán para revisión. ¿Continuar?")) {
      return;
    }
    const update = control.enabled
      ? { enabled: false }
      : { enabled: true, opens_at: new Date(schedule.opensAt).toISOString(), closes_at: new Date(schedule.closesAt).toISOString() };
    const { error } = await supabase.from("course_period_access").update(update).eq("course_id", courseId).eq("period", period);
    if (error) setMessage(error.message);
    else {
      setMessage(control.enabled
        ? "Periodo cerrado. Las entregas se conservaron; puedes seguir calificándolas."
        : "Periodo habilitado. Cada lección y actividad debe abrirse por separado.");
      await refresh();
    }
  }

  async function saveAssessmentSchedule(item: CourseAssessment) {
    const schedule = scheduleDraft(item);
    if (!schedule.opensAt || !schedule.dueAt || new Date(schedule.dueAt) <= new Date(schedule.opensAt)) {
      setMessage("Define una fecha y hora de apertura y otra de cierre posterior.");
      return;
    }
    const { error } = await supabase.from("course_assessments").update({
      opens_at: new Date(schedule.opensAt).toISOString(),
      due_at: new Date(schedule.dueAt).toISOString(),
    }).eq("id", item.id);
    if (error) setMessage(error.message);
    else {
      setMessage("Horario guardado. Se interpreta en la hora local de Colombia.");
      await refresh();
    }
  }

  async function saveAssessmentTemplate(template: AssessmentTemplate) {
    if (!assessmentDraft || assessmentDraft.templateId !== template.id) return;
    const checks = assessmentDraft.technicalChecksText.split(/\r?\n/).map((check) => check.trim()).filter(Boolean);
    const approvedQuestions = questions.filter((question) => question.grade === template.grade && question.period === template.period && question.status === "approved").length;
    const contentReady = assessmentDraft.title.trim().length > 0
      && assessmentDraft.instructions.trim().length > 0
      && (template.kind === "quiz" ? approvedQuestions >= 20 : checks.length > 0);
    const { error } = await supabase.from("assessment_templates").update({
      title: assessmentDraft.title.trim(),
      instructions: assessmentDraft.instructions.trim(),
      technical_checks: checks,
      content_ready: contentReady,
    }).eq("id", template.id);
    if (error) {
      setMessage(error.message);
      return;
    }
    setAssessmentDraft(null);
    setMessage(contentReady
      ? "Contenido guardado. Completa el horario del curso para poder habilitarlo."
      : template.kind === "quiz"
        ? `Contenido guardado como borrador. Faltan preguntas aprobadas (${approvedQuestions}/20).`
        : "Contenido guardado como borrador. Agrega al menos un criterio técnico verificable antes de habilitar.");
    await refresh();
  }

  async function toggleCourseAssessment(template: AssessmentTemplate, item: CourseAssessment) {
    if (!item.enabled) {
      if (!template.content_ready) {
        setMessage("Este elemento sigue sin configurar. Completa sus instrucciones, criterios y contenido antes de habilitarlo.");
        return;
      }
      if (!item.opens_at || !item.due_at) {
        setMessage("Define el horario de apertura y cierre antes de habilitar.");
        return;
      }
    }
    const { error } = await supabase.from("course_assessments").update({ enabled: !item.enabled }).eq("id", item.id);
    if (error) setMessage(error.message);
    else {
      setMessage(item.enabled ? "Elemento deshabilitado. Los envíos e intentos anteriores se conservan." : "Elemento habilitado para el curso seleccionado.");
      await refresh();
    }
  }

  function submissionDraft(submission: ActivitySubmission) {
    return submissionDrafts[submission.id] ?? {
      technical: submission.technical_score === null ? "" : String(submission.technical_score),
      teacher: submission.teacher_score === null ? "" : String(submission.teacher_score),
      feedback: submission.teacher_feedback ?? "",
    };
  }

  async function openSubmissionFile(submission: ActivitySubmission) {
    const { data, error } = await supabase.storage.from("aula-entregas").createSignedUrl(submission.file_path, 60);
    if (error || !data?.signedUrl) {
      setMessage(error?.message ?? "No se pudo abrir el archivo privado.");
      return;
    }
    window.open(data.signedUrl, "_blank", "noopener,noreferrer");
  }

  async function saveSubmissionReview(submission: ActivitySubmission) {
    const draft = submissionDraft(submission);
    const technical = Number(draft.technical);
    const teacher = Number(draft.teacher);
    if (!Number.isFinite(technical) || technical < 1 || technical > 10 || !Number.isFinite(teacher) || teacher < 1 || teacher > 10) {
      setMessage("Registra una nota técnica y una nota docente entre 1 y 10 para calcular la definitiva.");
      return;
    }
    const { data: userData } = await supabase.auth.getUser();
    const { error } = await supabase.from("assessment_submissions").update({
      technical_score: technical,
      technical_status: "passed",
      teacher_score: teacher,
      teacher_feedback: draft.feedback.trim() || null,
      graded_by: userData.user?.id ?? null,
      identity_verified: true,
      identity_verified_at: new Date().toISOString(),
      identity_verified_by: userData.user?.id ?? null,
    }).eq("id", submission.id);
    if (error) setMessage(error.message);
    else {
      setMessage("Revisión guardada. La nota definitiva se calcula con el promedio de las dos revisiones, limitado por el tope de puntualidad.");
      await refresh();
    }
  }

  async function deleteSelectedAttempts() {
    const ids = [...selectedAttemptIds];
    if (!ids.length) return;
    if (!window.confirm(`Vas a borrar ${ids.length} intento(s), incluidas sus respuestas y registros de pestañas. Esta acción es permanente. ¿Continuar?`)) return;
    const { error } = await supabase.from("attempts").delete().in("id", ids);
    if (error) {
      setMessage(`No se pudieron borrar los intentos: ${error.message}`);
      return;
    }
    setSelectedAttemptIds([]);
    if (ids.includes(selectedAttemptId)) setSelectedAttemptId("");
    setMessage(`Se borraron ${ids.length} intento(s).`);
    await refresh();
  }

  function toggleAttemptSelection(id: string) {
    setSelectedAttemptIds((current) => current.includes(id)
      ? current.filter((item) => item !== id)
      : [...current, id]);
  }

  function toggleVisibleAttemptSelection() {
    const visibleIds = filteredAttempts.map((attempt) => attempt.id);
    const allSelected = visibleIds.length > 0 && visibleIds.every((id) => selectedAttemptIds.includes(id));
    setSelectedAttemptIds((current) => allSelected
      ? current.filter((id) => !visibleIds.includes(id))
      : [...new Set([...current, ...visibleIds])]);
  }

  const filteredStudents = useMemo(() => students.filter((student) => {
    const matchesCourse = courseFilter === "all" || student.course_id === courseFilter;
    return matchesCourse && normalized(student.full_name).includes(normalized(studentSearch));
  }), [students, courseFilter, studentSearch]);

  const filteredAttempts = useMemo(() => attempts.filter((attempt) => {
    const matchesCourse = courseFilter === "all" || attempt.course_id === courseFilter;
    return matchesCourse && normalized(attempt.student_name ?? "").includes(normalized(studentSearch));
  }), [attempts, courseFilter, studentSearch]);

  const selectedAttempt = attempts.find((attempt) => attempt.id === selectedAttemptId) ?? null;
  const questionsByGrade = questions.filter((question) => question.grade === questionGrade && question.period === questionPeriod);
  const currentAssessmentCourseId = assessmentCourseId || courses[0]?.id || "";
  const currentAssessmentCourse = courses.find((course) => course.id === currentAssessmentCourseId) ?? null;
  const currentCurriculumUnit = currentAssessmentCourse
    ? curriculum.find((unit) => unit.grade === currentAssessmentCourse.grade && unit.period === assessmentPeriod) ?? null
    : null;
  const currentAssessmentTemplates = currentAssessmentCourse
    ? assessmentTemplates.filter((template) => template.grade === currentAssessmentCourse.grade && template.period === assessmentPeriod)
      .sort((a, b) => {
        const rank: Record<AssessmentKind, number> = { practice: 0, quiz: 1, work: 2 };
        return rank[a.kind] - rank[b.kind] || a.item_number - b.item_number;
      })
    : [];
  const currentCoursePeriodAccess = currentAssessmentCourse
    ? coursePeriodAccess.find((access) => access.course_id === currentAssessmentCourse.id && access.period === assessmentPeriod)
    : undefined;
  const currentPeriodSchedule = currentAssessmentCourse
    ? periodScheduleDraft(currentAssessmentCourse.id, assessmentPeriod, currentCoursePeriodAccess)
    : { opensAt: "", closesAt: "" };

  function exportResults() {
    const rows: unknown[][] = [["Estudiante", "Curso", "Grado", "Código de examen", "Nota / 10", "Inicio", "Entrega", "Duración (segundos)", "Salidas de pestaña", "Salidas de pantalla completa", "Entrega automática"]];
    for (const attempt of filteredAttempts) {
      const duration = durationSeconds(attempt.started_at, attempt.submitted_at);
      const tabLeaves = events.filter((event) => event.attempt_id === attempt.id && event.event_type === "tab_hidden").length;
      const fullscreenExits = events.filter((event) => event.attempt_id === attempt.id && event.event_type === "fullscreen_exit").length;
      rows.push([
        attempt.student_name ?? "",
        attempt.course_name ?? attempt.courses?.name ?? "",
        attempt.grade,
        attempt.exam_code ?? "—",
        attempt.score ?? "",
        attempt.started_at,
        attempt.submitted_at ?? "En curso",
        duration ?? "",
        tabLeaves,
        fullscreenExits,
        attempt.auto_submitted ? "Sí" : "No",
      ]);
    }
    downloadCsv("resultados-quiz-programacion.csv", rows);
  }

  if (loading) return <div className="flex min-h-screen items-center justify-center">Cargando panel docente…</div>;
  if (!authorized) {
    return (
      <main className="flex min-h-screen items-center justify-center px-4">
        <Card className="max-w-md">
          <CardHeader><CardTitle>Acceso restringido</CardTitle><CardDescription>{message || "Inicia sesión con una cuenta docente autorizada."}</CardDescription></CardHeader>
          <CardContent><Button onClick={() => navigate({ to: "/auth" })}>Ir al acceso docente</Button></CardContent>
        </Card>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-background px-4 py-6 sm:px-6">
      <div className="mx-auto max-w-7xl">
        <header className="mb-6 flex flex-wrap items-center justify-between gap-4 rounded-2xl border bg-card p-4 shadow-sm">
          <div className="flex items-center gap-3">
            <img src={mascot} alt="" width={56} height={56} />
            <div>
              <p className="text-sm font-semibold uppercase tracking-wide text-primary">River International School</p>
              <h1 className="text-2xl font-bold">Panel docente · Aula Virtual</h1>
              <p className="text-sm text-muted-foreground">Programación y Tecnología · {email}</p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" onClick={refresh}>Actualizar</Button>
            <Button variant="outline" onClick={() => navigate({ to: "/" })}>Ver aula virtual</Button>
            <Button variant="outline" onClick={signOut}>Cerrar sesión</Button>
          </div>
        </header>

        {message && (
          <div role="status" className="mb-4 flex items-start justify-between gap-4 rounded-xl border bg-card px-4 py-3 text-sm">
            <span>{message}</span>
            <button type="button" onClick={() => setMessage("")} aria-label="Cerrar mensaje" className="font-bold">×</button>
          </div>
        )}

        <nav className="mb-6 flex flex-wrap gap-2" role="tablist" aria-label="Secciones del panel docente">
          {TABS.map(([value, label]) => (
            <Button key={value} role="tab" aria-selected={tab === value} variant={tab === value ? "default" : "outline"} onClick={() => setTab(value)}>
              {label}
            </Button>
          ))}
        </nav>

        {tab === "aula" && (
          <section className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>Controles del periodo</CardTitle>
                <CardDescription>Elige curso y periodo. Cada práctica, trabajo y quiz tiene su propio control. Todo comienza cerrado; los intentos y entregas existentes se conservan al deshabilitar.</CardDescription>
              </CardHeader>
              <CardContent className="grid gap-4 md:grid-cols-2">
                <label className="grid gap-1 text-sm font-medium">Curso
                  <select className="h-11 rounded-md border bg-background px-3" value={currentAssessmentCourseId} onChange={(event) => setAssessmentCourseId(event.target.value)}>
                    {courses.map((course) => <option key={course.id} value={course.id}>{course.grade}º · {course.name}</option>)}
                  </select>
                </label>
                <label className="grid gap-1 text-sm font-medium">Periodo
                  <select className="h-11 rounded-md border bg-background px-3" value={assessmentPeriod} onChange={(event) => setAssessmentPeriod(Number(event.target.value))}>
                    {[1,2,3,4].map((period) => <option key={period} value={period}>Periodo {period}</option>)}
                  </select>
                </label>
              </CardContent>
            </Card>

            {currentAssessmentCourse && (
              <Card>
                <CardHeader>
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <CardTitle>Calendario y acceso al periodo {assessmentPeriod}</CardTitle>
                      <CardDescription>El estudiante solo verá este periodo cuando esté habilitado y la hora actual esté dentro del calendario.</CardDescription>
                    </div>
                    <span className={`rounded-full px-3 py-1 text-xs font-semibold ${currentCoursePeriodAccess?.enabled ? "bg-success text-success-foreground" : "bg-muted"}`}>
                      {currentCoursePeriodAccess?.enabled ? "Periodo habilitado" : "Periodo cerrado"}
                    </span>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="grid gap-4 md:grid-cols-2">
                    <label className="grid gap-1 text-sm font-medium">Fecha y hora de inicio
                      <Input type="datetime-local" value={currentPeriodSchedule.opensAt} onChange={(event) => setPeriodScheduleDrafts((current) => ({ ...current, [`${currentAssessmentCourse.id}-${assessmentPeriod}`]: { ...currentPeriodSchedule, opensAt: event.target.value } }))} />
                    </label>
                    <label className="grid gap-1 text-sm font-medium">Fecha y hora de cierre
                      <Input type="datetime-local" value={currentPeriodSchedule.closesAt} onChange={(event) => setPeriodScheduleDrafts((current) => ({ ...current, [`${currentAssessmentCourse.id}-${assessmentPeriod}`]: { ...currentPeriodSchedule, closesAt: event.target.value } }))} />
                    </label>
                  </div>
                  <p className="mt-2 text-xs text-muted-foreground">Hora local de Colombia. Al cerrar el periodo se deshabilitan también sus actividades y quizzes, sin borrar entregas ni resultados.</p>
                  <div className="mt-4 flex flex-wrap gap-2">
                    <Button variant="outline" onClick={() => void saveCoursePeriodSchedule(currentAssessmentCourse.id, assessmentPeriod, currentCoursePeriodAccess)}>Guardar calendario del periodo</Button>
                    <Button variant={currentCoursePeriodAccess?.enabled ? "outline" : "default"} disabled={!currentCoursePeriodAccess} onClick={() => void toggleCoursePeriod(currentCoursePeriodAccess, currentAssessmentCourse.id, assessmentPeriod)}>
                      {currentCoursePeriodAccess?.enabled ? "Deshabilitar periodo" : "Habilitar periodo"}
                    </Button>
                  </div>
                </CardContent>
              </Card>
            )}

            {currentAssessmentCourse && currentCurriculumUnit && (
              <Card>
                <CardHeader>
                  <CardTitle>{currentAssessmentCourse.grade}º · {currentAssessmentCourse.name} · Periodo {assessmentPeriod}</CardTitle>
                  <CardDescription>{currentCurriculumUnit.topic} · Herramientas: {currentCurriculumUnit.tools.join(", ")}</CardDescription>
                </CardHeader>
                <CardContent className="grid gap-4 lg:grid-cols-2">
                  {!!currentCurriculumUnit.lesson_slots?.length && (
                    <section className="lg:col-span-2" aria-labelledby="teacher-lessons-heading">
                      <h3 id="teacher-lessons-heading" className="mb-3 text-lg font-bold">Lecciones del periodo</h3>
                      <ol className="space-y-2">
                        {currentCurriculumUnit.lesson_slots.map((lesson) => (
                          <li key={lesson.number} className="flex items-start justify-between gap-3 border-b py-2">
                            <span className="min-w-0 text-sm font-medium">{lesson.title}</span>
                            <span className="shrink-0 text-xs text-muted-foreground">{lesson.status === "published" ? "Publicada" : "Contenido pendiente"}</span>
                          </li>
                        ))}
                      </ol>
                    </section>
                  )}
                  {currentAssessmentTemplates.map((template) => {
                    const courseItem = courseAssessments.find((item) => item.template_id === template.id && item.course_id === currentAssessmentCourse.id);
                    const schedule = courseItem ? scheduleDraft(courseItem) : { opensAt: "", dueAt: "" };
                    const readyQuizQuestions = questions.filter((question) => question.grade === template.grade && question.period === template.period && question.status === "approved").length;
                    const configured = template.content_ready && (template.kind !== "quiz" || readyQuizQuestions >= 20);
                    const kindLabel = template.kind === "practice" ? `Actividad ${template.item_number}` : template.kind === "work" ? "Trabajo final del periodo" : "Quiz del periodo";
                    return (
                      <article key={template.id} className="rounded-2xl border bg-card p-4 shadow-sm">
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div>
                            <h3 className="text-lg font-bold">{kindLabel}</h3>
                            <p className="text-sm text-muted-foreground">{template.title}</p>
                            <p className="mt-1 text-xs text-muted-foreground">{template.kind === "quiz" ? `Banco aprobado: ${readyQuizQuestions}/20 · cuestionario cronometrado` : template.in_class_only ? "Actividad práctica en clase · tope por puntualidad 10/9/8" : "Entrega de archivo · tope por puntualidad 10/9/8"}</p>
                          </div>
                          <span className={`rounded-full px-3 py-1 text-xs font-semibold ${courseItem?.enabled ? "bg-success text-success-foreground" : configured ? "bg-muted" : "bg-warning text-warning-foreground"}`}>
                            {courseItem?.enabled ? "Habilitado" : configured ? "Cerrado" : "Contenido pendiente"}
                          </span>
                        </div>

                        <div className="mt-4 grid gap-3 sm:grid-cols-2">
                          <label className="grid gap-1 text-sm font-medium">Abre
                            <Input type="datetime-local" value={schedule.opensAt} onChange={(event) => courseItem && setScheduleDrafts((current) => ({ ...current, [courseItem.id]: { ...schedule, opensAt: event.target.value } }))} />
                          </label>
                          <label className="grid gap-1 text-sm font-medium">Cierra / fecha límite
                            <Input type="datetime-local" value={schedule.dueAt} onChange={(event) => courseItem && setScheduleDrafts((current) => ({ ...current, [courseItem.id]: { ...schedule, dueAt: event.target.value } }))} />
                          </label>
                        </div>
                        <p className="mt-2 text-xs text-muted-foreground">Las fechas se guardan y muestran en hora local de Colombia.</p>

                        <div className="mt-4 flex flex-wrap gap-2">
                          {courseItem && <Button variant="outline" onClick={() => void saveAssessmentSchedule(courseItem)}>Guardar horario</Button>}
                          <Button variant="outline" onClick={() => setAssessmentDraft({ templateId: template.id, title: template.title, instructions: template.instructions ?? "", technicalChecksText: (template.technical_checks ?? []).join("\n") })}>Configurar contenido</Button>
                          <Button
                            variant={courseItem?.enabled ? "outline" : "default"}
                            disabled={!courseItem || (!courseItem.enabled && (!configured || !courseItem.opens_at || !courseItem.due_at))}
                            onClick={() => courseItem && void toggleCourseAssessment(template, courseItem)}
                          >{courseItem?.enabled ? "Deshabilitar" : "Habilitar"}</Button>
                        </div>

                        {assessmentDraft?.templateId === template.id && (
                          <form className="mt-4 grid gap-3 rounded-xl border bg-muted/40 p-3" onSubmit={(event) => { event.preventDefault(); void saveAssessmentTemplate(template); }}>
                            <label className="grid gap-1 text-sm font-medium">Nombre del elemento
                              <Input value={assessmentDraft.title} onChange={(event) => setAssessmentDraft({ ...assessmentDraft, title: event.target.value })} required />
                            </label>
                            <label className="grid gap-1 text-sm font-medium">Instrucciones para el estudiante
                              <Textarea value={assessmentDraft.instructions} onChange={(event) => setAssessmentDraft({ ...assessmentDraft, instructions: event.target.value })} rows={4} required placeholder="Escribe solo lo que se trabajó en clase." />
                            </label>
                            {template.kind !== "quiz" ? (
                              <label className="grid gap-1 text-sm font-medium">Criterios técnicos verificables, uno por línea
                                <Textarea value={assessmentDraft.technicalChecksText} onChange={(event) => setAssessmentDraft({ ...assessmentDraft, technicalChecksText: event.target.value })} rows={3} required placeholder="Se completará cuando definamos los requisitos de esta actividad." />
                              </label>
                            ) : (
                              <p className="rounded-lg bg-background p-3 text-sm">Para marcar el quiz listo, crea y aprueba 20 preguntas de este periodo y grado.</p>
                            )}
                            <div className="flex flex-wrap gap-2"><Button type="submit">Guardar borrador de contenido</Button><Button type="button" variant="ghost" onClick={() => setAssessmentDraft(null)}>Cancelar</Button></div>
                          </form>
                        )}
                      </article>
                    );
                  })}
                  {!currentAssessmentTemplates.length && <p className="text-sm text-muted-foreground">No hay elementos creados para este curso y periodo.</p>}
                </CardContent>
              </Card>
            )}
            {currentAssessmentCourse && !currentCurriculumUnit && <p role="alert" className="rounded-xl border bg-card p-4">No se encontró la planeación para este curso y periodo. Actualiza la base de datos antes de habilitar elementos.</p>}
          </section>
        )}

        {tab === "entregas" && (
          <section className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>Entregas y calificaciones de actividades</CardTitle>
                <CardDescription>Los documentos son privados. La identidad se registra como nombre declarado y solo queda verificada cuando la confirmas. La revisión técnica se ingresa manualmente hasta definir comprobaciones objetivas para cada actividad.</CardDescription>
              </CardHeader>
              <CardContent>
                <label className="mb-4 grid max-w-md gap-1 text-sm font-medium">Curso
                  <select className="h-11 rounded-md border bg-background px-3" value={courseFilter} onChange={(event) => setCourseFilter(event.target.value)}>
                    <option value="all">Todos los cursos</option>
                    {courses.map((course) => <option key={course.id} value={course.id}>{course.grade}º · {course.name}</option>)}
                  </select>
                </label>
                <div className="grid gap-4">
                  {activitySubmissions.filter((submission) => {
                    if (courseFilter === "all") return true;
                    const item = courseAssessments.find((assessment) => assessment.id === submission.course_assessment_id);
                    return item?.course_id === courseFilter;
                  }).map((submission) => {
                    const courseItem = courseAssessments.find((item) => item.id === submission.course_assessment_id);
                    const template = assessmentTemplates.find((item) => item.id === courseItem?.template_id);
                    const course = courses.find((item) => item.id === courseItem?.course_id);
                    const draft = submissionDraft(submission);
                    return (
                      <article key={submission.id} className="grid gap-4 rounded-2xl border bg-card p-4 lg:grid-cols-[1.2fr_1fr]">
                        <div className="space-y-2">
                          <div className="flex flex-wrap items-start justify-between gap-3">
                            <div>
                              <h3 className="text-lg font-bold">{submission.declared_student_name}</h3>
                              <p className="text-sm text-muted-foreground">{course?.grade}º · {course?.name} · Periodo {template?.period} · {template?.title ?? "Actividad"}</p>
                            </div>
                            <span className="rounded-full bg-muted px-3 py-1 text-xs font-semibold">Tope de puntualidad {submission.punctuality_cap}/10</span>
                          </div>
                          <p className="text-sm">Recibido: {dateTime(submission.received_at)} · Identidad: {submission.identity_verified ? "verificada por docente" : "nombre declarado, pendiente de verificación"}</p>
                          <p className="break-all text-sm">{submission.file_name} · {(submission.file_size_bytes / 1_048_576).toFixed(2)} MB</p>
                          {submission.punctuality_cap === 10
                            ? <p className="text-sm font-medium text-success">Entrega puntual, por puntualidad tienes 10/10, y a la espera de la revisión del documento.</p>
                            : <p className="text-sm font-medium text-warning-foreground">{submission.punctuality_cap === 9 ? "Entregado fuera del tiempo establecido: un punto menos por puntualidad." : "Entrega tardía: dos puntos menos por puntualidad."} La nota definitiva no puede superar {submission.punctuality_cap}/10.</p>}
                          <Button variant="outline" onClick={() => void openSubmissionFile(submission)}>Abrir archivo privado</Button>
                        </div>
                        <div className="grid content-start gap-3 rounded-xl bg-muted/40 p-3">
                          <div className="grid gap-3 sm:grid-cols-2">
                            <label className="grid gap-1 text-sm font-medium">Revisión técnica (1–10)
                              <Input type="number" min="1" max="10" step="0.1" value={draft.technical} onChange={(event) => setSubmissionDrafts((current) => ({ ...current, [submission.id]: { ...draft, technical: event.target.value } }))} />
                            </label>
                            <label className="grid gap-1 text-sm font-medium">Calificación docente (1–10)
                              <Input type="number" min="1" max="10" step="0.1" value={draft.teacher} onChange={(event) => setSubmissionDrafts((current) => ({ ...current, [submission.id]: { ...draft, teacher: event.target.value } }))} />
                            </label>
                          </div>
                          <label className="grid gap-1 text-sm font-medium">Retroalimentación
                            <Textarea rows={2} value={draft.feedback} onChange={(event) => setSubmissionDrafts((current) => ({ ...current, [submission.id]: { ...draft, feedback: event.target.value } }))} />
                          </label>
                          <div className="flex flex-wrap items-center gap-3">
                            <Button onClick={() => void saveSubmissionReview(submission)}>Guardar revisión</Button>
                            <strong className="text-sm">Nota definitiva: {submission.final_score === null ? "pendiente de ambas revisiones" : `${Number(submission.final_score).toFixed(1)} / 10`}</strong>
                          </div>
                        </div>
                      </article>
                    );
                  })}
                  {!activitySubmissions.length && <p className="rounded-xl border p-8 text-center text-sm text-muted-foreground">Aún no hay entregas registradas.</p>}
                  {activitySubmissions.length > 0 && !activitySubmissions.some((submission) => courseFilter === "all" || courseAssessments.find((assessment) => assessment.id === submission.course_assessment_id)?.course_id === courseFilter) && <p className="rounded-xl border p-8 text-center text-sm text-muted-foreground">Este curso aún no tiene entregas.</p>}
                </div>
              </CardContent>
            </Card>
          </section>
        )}

        {tab === "resultados" && (
          <section className="space-y-4">
            <Card>
              <CardHeader>
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div><CardTitle>Resultados e intentos</CardTitle><CardDescription>Las salidas registradas son señales para revisión; no demuestran por sí solas que se haya consultado otra página.</CardDescription></div>
                  <div className="flex flex-wrap gap-2">
                    <Button variant="outline" onClick={toggleVisibleAttemptSelection}>Seleccionar visibles</Button>
                    <Button variant="destructive" disabled={!selectedAttemptIds.length} onClick={() => void deleteSelectedAttempts()}>Borrar seleccionados ({selectedAttemptIds.length})</Button>
                    <Button onClick={exportResults}>Descargar resultados CSV</Button>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <div className="mb-4 grid gap-3 sm:grid-cols-2">
                  <label className="grid gap-1 text-sm font-medium">Curso
                    <select className="h-11 rounded-md border bg-background px-3" value={courseFilter} onChange={(event) => setCourseFilter(event.target.value)}>
                      <option value="all">Todos los cursos</option>
                      {courses.map((course) => <option key={course.id} value={course.id}>{course.grade}º · {course.name}</option>)}
                    </select>
                  </label>
                  <label className="grid gap-1 text-sm font-medium">Buscar estudiante
                    <Input value={studentSearch} onChange={(event) => setStudentSearch(event.target.value)} placeholder="Escribe el nombre" />
                  </label>
                </div>
                <div className="overflow-x-auto rounded-lg border">
                  <table className="w-full min-w-[1020px] text-left text-sm">
                    <thead className="bg-muted"><tr><th className="px-3 py-2"><input type="checkbox" aria-label="Seleccionar todos los intentos visibles" checked={filteredAttempts.length > 0 && filteredAttempts.every((attempt) => selectedAttemptIds.includes(attempt.id))} onChange={toggleVisibleAttemptSelection} /></th>{["Estudiante", "Curso", "Código", "Nota", "Duración", "Pestaña fuera", "Pantalla completa", "Estado", "Detalle"].map((heading) => <th key={heading} className="px-3 py-2">{heading}</th>)}</tr></thead>
                    <tbody>
                      {filteredAttempts.map((attempt) => {
                        const duration = durationSeconds(attempt.started_at, attempt.submitted_at);
                        const tabLeaves = events.filter((event) => event.attempt_id === attempt.id && event.event_type === "tab_hidden").length;
                        const fullscreenExits = events.filter((event) => event.attempt_id === attempt.id && event.event_type === "fullscreen_exit").length;
                        return (
                          <tr key={attempt.id} className="border-t">
                            <td className="px-3 py-2"><input type="checkbox" aria-label={`Seleccionar intento de ${attempt.student_name ?? "Estudiante"}, ${attempt.course_name ?? "curso"}`} checked={selectedAttemptIds.includes(attempt.id)} onChange={() => toggleAttemptSelection(attempt.id)} /></td>
                            <td className="px-3 py-2 font-medium">{attempt.student_name ?? "Estudiante"}</td>
                            <td className="px-3 py-2">{attempt.course_name ?? attempt.courses?.name ?? "—"} · {attempt.grade}º</td>
                            <td className="px-3 py-2">{attempt.exam_code ?? "—"}</td>
                            <td className="px-3 py-2">{attempt.submitted_at ? `${Number(attempt.score ?? 1).toFixed(2)} / 10` : "En curso"}</td>
                            <td className="px-3 py-2">{duration === null ? "En curso" : `${Math.floor(duration / 60)}:${String(duration % 60).padStart(2, "0")}`}</td>
                            <td className="px-3 py-2">{tabLeaves}</td>
                            <td className="px-3 py-2">{fullscreenExits}</td>
                            <td className="px-3 py-2">{attempt.auto_submitted ? "Tiempo agotado" : attempt.submitted_at ? "Entregado" : "En curso"}</td>
                            <td className="px-3 py-2"><Button size="sm" variant="outline" onClick={() => setSelectedAttemptId(attempt.id)}>Ver</Button></td>
                          </tr>
                        );
                      })}
                      {!filteredAttempts.length && <tr><td colSpan={10} className="px-3 py-8 text-center text-muted-foreground">Todavía no hay intentos para este filtro.</td></tr>}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>
            {selectedAttempt && (
              <Card>
                <CardHeader>
                  <CardTitle>Detalle: {selectedAttempt.student_name ?? "Estudiante"} · {selectedAttempt.course_name ?? selectedAttempt.courses?.name ?? "Curso"}</CardTitle>
                  <CardDescription>Inicio: {dateTime(selectedAttempt.started_at)} · Entrega: {dateTime(selectedAttempt.submitted_at)} · Nota: {selectedAttempt.score === null ? "En curso" : `${Number(selectedAttempt.score).toFixed(2)} / 10`}</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  {events.filter((event) => event.attempt_id === selectedAttempt.id).length > 0 && (
                    <details className="rounded-lg border p-3">
                      <summary className="cursor-pointer font-semibold">Registro de pestañas y pantalla completa ({events.filter((event) => event.attempt_id === selectedAttempt.id).length})</summary>
                      <ul className="mt-2 space-y-1 text-sm">
                        {events.filter((event) => event.attempt_id === selectedAttempt.id).map((event, index) => <li key={`${event.created_at}-${index}`}>{dateTime(event.created_at)} · {event.event_type === "tab_hidden" ? "Pestaña fuera de vista" : event.event_type === "tab_visible" ? "Pestaña visible" : event.event_type === "fullscreen_exit" ? "Pantalla completa cerrada" : event.event_type}</li>)}
                      </ul>
                      <p className="mt-2 text-xs text-muted-foreground">El navegador puede cambiar de estado por motivos legítimos. El registro no identifica qué aplicación o página se abrió y no debe usarse como prueba única de copia.</p>
                    </details>
                  )}
                  <ol className="space-y-3">
                    {(selectedAttempt.question_snapshot ?? []).map((question, index) => {
                      const answer = selectedAttempt.answers?.[question.id] ?? "";
                      const correct = isCorrect(question, answer);
                      return (
                        <li key={question.id} className="rounded-lg border p-4">
                          <p className="font-semibold">{index + 1}. {question.prompt}</p>
                          {question.image_url && <img src={question.image_url} alt={`Imagen de pregunta ${index + 1}`} className="my-3 max-h-72 rounded border object-contain" />}
                          <p className="mt-2"><span className="text-muted-foreground">Respuesta:</span> {answer || "Sin responder"} {selectedAttempt.submitted_at && (correct ? "✓ Correcta" : "✗ Incorrecta")}</p>
                          {selectedAttempt.submitted_at && <p className="text-sm text-muted-foreground">Esperada: {question.correct_answer?.split("|")[0] ?? "—"}</p>}
                        </li>
                      );
                    })}
                  </ol>
                </CardContent>
              </Card>
            )}
          </section>
        )}

        {tab === "estudiantes" && (
          <section className="space-y-4">
            <Card>
              <CardHeader><CardTitle>Agregar estudiantes</CardTitle><CardDescription>Los códigos individuales se muestran al crearlos. Entrégalos de forma privada.</CardDescription></CardHeader>
              <CardContent className="grid gap-6 lg:grid-cols-2">
                <form onSubmit={addOneStudent} className="space-y-3 rounded-xl border p-4">
                  <h2 className="font-semibold">Registro individual</h2>
                  <label className="grid gap-1 text-sm font-medium">Nombre completo<Input value={studentName} onChange={(event) => setStudentName(event.target.value)} required /></label>
                  <label className="grid gap-1 text-sm font-medium">Curso<select className="h-11 rounded-md border bg-background px-3" value={studentCourse} onChange={(event) => setStudentCourse(event.target.value)} required>
                    <option value="">Selecciona curso</option>{courses.map((course) => <option key={course.id} value={course.id}>{course.grade}º · {course.name}</option>)}
                  </select></label>
                  <Button type="submit">Agregar estudiante y crear código</Button>
                </form>
                <form onSubmit={importStudents} className="space-y-3 rounded-xl border p-4">
                  <h2 className="font-semibold">Importar listado por curso</h2>
                  <p className="text-sm text-muted-foreground">Una fila por estudiante, con curso y punto y coma: <code>6A;APELLIDO NOMBRE</code>.</p>
                  <label className="grid gap-1 text-sm font-medium">Cargar CSV o texto
                    <Input type="file" accept=".csv,.txt,text/csv,text/plain" onChange={async (event) => {
                      const file = event.target.files?.[0];
                      if (file) setBulkText(await file.text());
                    }} />
                  </label>
                  <Textarea value={bulkText} onChange={(event) => setBulkText(event.target.value)} rows={7} placeholder={'6A;APELLIDO NOMBRE\n6A;APELLIDO NOMBRE\n6B;APELLIDO NOMBRE'} />
                  <Button type="submit" variant="outline">Importar filas y generar códigos</Button>
                </form>
              </CardContent>
            </Card>
            {credentials.length > 0 && (
              <Card>
                <CardHeader><CardTitle>Códigos generados</CardTitle><CardDescription>Se muestran en esta sesión para que puedas guardarlos. No los compartas públicamente.</CardDescription></CardHeader>
                <CardContent>
                  <div className="mb-3 flex gap-2"><Button onClick={() => downloadCsv("codigos-estudiantes.csv", [["Nombre", "Curso", "Código"], ...credentials.map((item) => [item.name, item.course, item.code])])}>Descargar códigos CSV</Button><Button variant="outline" onClick={() => setCredentials([])}>Ocultar códigos</Button></div>
                  <div className="overflow-x-auto"><table className="w-full text-left text-sm"><thead><tr><th className="p-2">Nombre</th><th className="p-2">Curso</th><th className="p-2">Código</th></tr></thead><tbody>{credentials.map((item) => <tr key={`${item.course}-${item.name}-${item.code}`} className="border-t"><td className="p-2">{item.name}</td><td className="p-2">{item.course}</td><td className="p-2 font-mono font-bold tracking-wider">{item.code}</td></tr>)}</tbody></table></div>
                </CardContent>
              </Card>
            )}
            <Card>
              <CardHeader><div className="flex flex-wrap items-center justify-between gap-3"><div><CardTitle>Listado de estudiantes</CardTitle><CardDescription>{filteredStudents.length} registros. Los desactivados conservan historial. El formato de evaluación se gestiona de forma privada.</CardDescription></div><div className="flex gap-2"><Input aria-label="Buscar nombre" placeholder="Buscar nombre" value={studentSearch} onChange={(event) => setStudentSearch(event.target.value)} /><select aria-label="Filtrar curso" className="rounded-md border bg-background px-2" value={courseFilter} onChange={(event) => setCourseFilter(event.target.value)}><option value="all">Todos los cursos</option>{courses.map((course) => <option key={course.id} value={course.id}>{course.grade}º · {course.name}</option>)}</select></div></div></CardHeader>
              <CardContent><div className="overflow-x-auto"><table className="w-full min-w-[900px] text-left text-sm"><thead className="bg-muted"><tr><th className="p-2">Estudiante</th><th className="p-2">Curso</th><th className="p-2">Estado</th><th className="p-2">Formato privado</th><th className="p-2">Acciones</th></tr></thead><tbody>{filteredStudents.map((student) => <tr key={student.id} className="border-t"><td className="p-2 font-medium">{editingStudentId === student.id ? <Input autoFocus value={editingStudentName} onChange={(event) => setEditingStudentName(event.target.value)} aria-label={`Corregir nombre de ${student.full_name}`} /> : <>{student.full_name}{/[?…]/.test(student.full_name) && <span className="ml-2 rounded bg-warning px-2 py-0.5 text-xs">Revisar nombre</span>}</>}</td><td className="p-2">{student.courses?.name ?? "—"}</td><td className="p-2">{student.active ? "Activo" : "Desactivado"}</td><td className="p-2"><Button size="sm" variant={student.accessible_mode ? "default" : "outline"} onClick={() => void supabase.from("students").update({ accessible_mode: !student.accessible_mode }).eq("id", student.id).then(({ error }) => { if (error) setMessage(error.message); else void refresh(); })}>{student.accessible_mode ? "Formato breve activo" : "Formato estándar"}</Button></td><td className="flex flex-wrap gap-2 p-2">{editingStudentId === student.id ? <><Button size="sm" onClick={() => saveStudentName(student)}>Guardar nombre</Button><Button size="sm" variant="ghost" onClick={() => setEditingStudentId("")}>Cancelar</Button></> : <><Button size="sm" variant="outline" onClick={() => { setEditingStudentId(student.id); setEditingStudentName(student.full_name); }}>Corregir nombre</Button><Button size="sm" variant="outline" onClick={() => regenerateCode(student)}>Nuevo código</Button><Button size="sm" variant="ghost" onClick={() => toggleStudent(student)}>{student.active ? "Desactivar" : "Activar"}</Button></>}</td></tr>)}{!filteredStudents.length && <tr><td colSpan={5} className="p-8 text-center text-muted-foreground">No hay estudiantes para este filtro.</td></tr>}</tbody></table></div></CardContent>
            </Card>
          </section>
        )}

        {tab === "preguntas" && (
          <section className="space-y-4">
            <Card>
              <CardHeader><div className="flex flex-wrap items-center justify-between gap-3"><div><CardTitle>Banco de preguntas por periodo</CardTitle><CardDescription>Las preguntas antiguas sin periodo quedan archivadas y no se asignan a los nuevos quizzes. Solo carga temas vistos en clase.</CardDescription></div><div className="flex flex-wrap gap-2"><select className="h-10 rounded-md border bg-background px-3" value={questionGrade} onChange={(event) => setQuestionGrade(Number(event.target.value))}>{GRADES.map((grade) => <option key={grade} value={grade}>{grade}º</option>)}</select><select className="h-10 rounded-md border bg-background px-3" value={questionPeriod ?? "archive"} onChange={(event) => setQuestionPeriod(event.target.value === "archive" ? null : Number(event.target.value))}><option value="archive">Histórico sin periodo</option>{[1,2,3,4].map((period) => <option key={period} value={period}>Periodo {period}</option>)}</select><Button disabled={questionPeriod === null} onClick={() => setQuestionDraft(blankQuestion(questionGrade, questionPeriod ?? 1))}>Nueva pregunta</Button></div></div></CardHeader>
              <CardContent>
                <div className="mb-4 grid gap-2 sm:grid-cols-4">{QUESTION_TYPES.map((type) => <div key={type.value} className="rounded-lg bg-muted px-3 py-2 text-sm"><strong>{questionsByGrade.filter((question) => question.type === type.value && question.status === "approved").length}</strong> aprobadas · {type.label}</div>)}</div>
                <div className="space-y-3">{questionsByGrade.map((question) => <article key={question.id} className="rounded-xl border p-4">
                  <div className="flex flex-wrap items-start justify-between gap-3"><div className="max-w-4xl"><p className="mb-1 text-xs font-semibold uppercase tracking-wide text-primary">{question.period ? `Periodo ${question.period} · ` : "Histórico · "}{question.topic ? `${question.topic} · ` : ""}{QUESTION_TYPES.find((item) => item.value === question.type)?.label}{question.accessible_mode && " · Formato visual"}</p><p className="whitespace-pre-line font-medium">{question.prompt}</p>{question.image_url && <img src={question.image_url} alt="Vista previa de la pregunta" className="mt-2 max-h-48 rounded border object-contain" />}<p className="mt-2 text-sm text-muted-foreground">Respuesta: {question.correct_answer?.split("|")[0] ?? "—"}</p></div><div className="flex flex-wrap gap-2"><span className="rounded-full bg-muted px-3 py-1 text-xs">{question.status === "approved" ? "Aprobada" : "Borrador"}</span><Button size="sm" variant="outline" onClick={() => setQuestionDraft({ id: question.id, grade: question.grade, period: question.period ?? 1, topic: question.topic ?? "", type: question.type, prompt: question.prompt, optionsText: (question.options ?? []).join("\n"), correctAnswer: question.correct_answer ?? "", explanation: question.explanation ?? "", imageUrl: question.image_url ?? "", accessibleMode: question.accessible_mode })}>Editar</Button><Button size="sm" onClick={() => toggleQuestionStatus(question)}>{question.status === "approved" ? "Pasar a borrador" : "Aprobar"}</Button></div></div>
                </article>)}{!questionsByGrade.length && <p className="py-8 text-center text-muted-foreground">No hay preguntas para este grado.</p>}</div>
              </CardContent>
            </Card>
            {questionDraft && (
              <Card>
                <CardHeader><CardTitle>{questionDraft.id ? "Editar pregunta" : "Nueva pregunta"}</CardTitle><CardDescription>Las preguntas nuevas quedan como borrador y no aparecen en exámenes hasta que las apruebes.</CardDescription></CardHeader>
                <CardContent><form onSubmit={saveQuestion} className="grid gap-4 md:grid-cols-2">
                  <label className="grid gap-1 text-sm font-medium">Grado<select className="h-11 rounded-md border bg-background px-3" value={questionDraft.grade} onChange={(event) => setQuestionDraft({ ...questionDraft, grade: Number(event.target.value) })}>{GRADES.map((grade) => <option key={grade} value={grade}>{grade}º</option>)}</select></label>
                  <label className="grid gap-1 text-sm font-medium">Periodo<select className="h-11 rounded-md border bg-background px-3" value={questionDraft.period} onChange={(event) => setQuestionDraft({ ...questionDraft, period: Number(event.target.value) })}>{[1,2,3,4].map((period) => <option key={period} value={period}>Periodo {period}</option>)}</select></label>
                  <label className="grid gap-1 text-sm font-medium md:col-span-2">Tema o subtema evaluado<Input value={questionDraft.topic} onChange={(event) => setQuestionDraft({ ...questionDraft, topic: event.target.value })} required placeholder="Escribe el tema visto en este grado y periodo" /></label>
                  <label className="grid gap-1 text-sm font-medium">Tipo<select className="h-11 rounded-md border bg-background px-3" value={questionDraft.type} onChange={(event) => setQuestionDraft({ ...questionDraft, type: event.target.value as QuestionType })}>{QUESTION_TYPES.map((type) => <option key={type.value} value={type.value}>{type.label}</option>)}</select></label>
                  <label className="grid gap-1 text-sm font-medium md:col-span-2">Enunciado<Textarea value={questionDraft.prompt} onChange={(event) => setQuestionDraft({ ...questionDraft, prompt: event.target.value })} required rows={3} /></label>
                  {(["multiple", "image", "true_false"].includes(questionDraft.type)) && <label className="grid gap-1 text-sm font-medium">Opciones, una por línea<Textarea value={questionDraft.optionsText} onChange={(event) => setQuestionDraft({ ...questionDraft, optionsText: event.target.value })} required rows={5} />{questionDraft.type === "true_false" && <span className="font-normal text-muted-foreground">Escribe Verdadero y Falso, una opción por línea.</span>}</label>}
                  {questionDraft.type === "image" && <label className="grid gap-1 text-sm font-medium">URL de imagen o diagrama<Input value={questionDraft.imageUrl} onChange={(event) => setQuestionDraft({ ...questionDraft, imageUrl: event.target.value })} placeholder="https://…" /></label>}
                  <label className="grid gap-1 text-sm font-medium">Respuesta correcta o rúbrica<Textarea value={questionDraft.correctAnswer} onChange={(event) => setQuestionDraft({ ...questionDraft, correctAnswer: event.target.value })} required rows={questionDraft.type === "open" ? 3 : 2} />{questionDraft.type === "complete" && <span className="font-normal text-muted-foreground">Puedes separar variantes válidas con |</span>}</label>
                  <label className="grid gap-1 text-sm font-medium">Explicación<Textarea value={questionDraft.explanation} onChange={(event) => setQuestionDraft({ ...questionDraft, explanation: event.target.value })} rows={3} /></label>
                  <label className="flex items-center gap-3 rounded-lg border p-3 text-sm font-medium md:col-span-2"><input type="checkbox" checked={questionDraft.accessibleMode} onChange={(event) => setQuestionDraft({ ...questionDraft, accessibleMode: event.target.checked })} />Incluir en el formato visual de los exámenes cortos (solo selección múltiple o diagramas con opciones; grados 6, 7, 8, 10 y 11).</label>
                  <div className="flex gap-2 md:col-span-2"><Button type="submit">Guardar borrador</Button><Button type="button" variant="outline" onClick={() => setQuestionDraft(null)}>Cancelar</Button></div>
                </form></CardContent>
              </Card>
            )}
          </section>
        )}

        {tab === "examenes" && (
          <section className="space-y-4">
            <Card><CardHeader><CardTitle>Habilitar exámenes por grado</CardTitle><CardDescription>Cada estudiante dispone de un intento. El temporizador se valida desde el servidor y nunca supera los 30 minutos.</CardDescription></CardHeader><CardContent className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {GRADES.map((grade) => {
                const window = windows.find((item) => item.grade === grade);
                const count = (type: QuestionType, accessible = false) => questions.filter((question) => question.grade === grade && question.type === type && question.status === "approved" && question.accessible_mode === accessible).length;
                const regularCounts = [count("multiple"), count("complete"), count("true_false"), count("image")];
                const accessibleCounts = [count("multiple", true), count("image", true)];
                const ready = regularCounts.every((value) => value >= 5) && (grade === 9 || accessibleCounts.every((value) => value >= 5));
                return <article key={grade} className="rounded-xl border bg-card p-4"><div className="flex items-center justify-between"><h2 className="text-xl font-bold">Grado {grade}º</h2><span className={`rounded-full px-3 py-1 text-xs font-semibold ${window?.enabled ? "bg-success text-success-foreground" : "bg-muted"}`}>{window?.enabled ? "Abierto" : "Cerrado"}</span></div><p className="mt-1 text-sm text-muted-foreground">Unidad {grade === 11 ? "4: Bases de datos relacionales" : grade === 9 || grade === 10 ? "4: Aplicaciones móviles" : grade === 8 ? "4: Algoritmos y programación visual" : "4: Videojuegos con Scratch"}</p><p className="mt-3 text-sm">Examen regular aprobado (selección / completar / V-F / diagramas): {regularCounts.join(" / ")} (5 por tipo)</p>{grade !== 9 && <p className="text-sm">Formato visual corto aprobado (selección / diagramas): {accessibleCounts.join(" / ")} (5 por tipo)</p>}<p className="text-sm">Duración: 30 minutos</p><Button className="mt-4 w-full" variant={window?.enabled ? "outline" : "default"} disabled={!window || (!window.enabled && !ready)} onClick={() => window && setExamEnabled(window)}>{window?.enabled ? "Cerrar examen" : ready ? "Habilitar examen" : "Faltan preguntas aprobadas"}</Button></article>;
              })}
            </CardContent></Card>
          </section>
        )}
      </div>
    </main>
  );
}
