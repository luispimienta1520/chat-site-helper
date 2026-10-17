import { createServerFn } from "@tanstack/react-start";

type AnswerMap = Record<string, string>;

interface SnapshotQuestion {
  id: string;
  type: "multiple" | "complete" | "open" | "image";
  prompt: string;
  options: string[] | null;
  correct_answer: string | null;
  explanation: string | null;
  image_url: string | null;
}

type StudentQuestion = Omit<SnapshotQuestion, "correct_answer" | "explanation">;

function toStudentQuestion(question: SnapshotQuestion): StudentQuestion {
  const { correct_answer: _correctAnswer, explanation: _explanation, ...visible } = question;
  return visible;
}

function keepAttemptAnswers(snapshot: SnapshotQuestion[], input: unknown): AnswerMap {
  const questionIds = new Set(snapshot.map((question) => question.id));
  if (!input || typeof input !== "object" || Array.isArray(input)) return {};
  return Object.fromEntries(
    Object.entries(input as Record<string, unknown>)
      .filter(([id, answer]) => questionIds.has(id) && typeof answer === "string")
      .map(([id, answer]) => [id, (answer as string).slice(0, 4000)]),
  );
}

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = a[i] as T;
    a[i] = a[j] as T;
    a[j] = tmp;
  }
  return a;
}

function normalize(s: string): string {
  return s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .trim();
}

function gradeOpen(answer: string, rubric: string): boolean {
  const text = normalize(answer);
  if (text.length < 10) return false;
  const keywords = normalize(rubric)
    .split(/[^a-zñ0-9]+/)
    .filter((w) => w.length >= 5);
  if (keywords.length === 0) return false;
  const hits = keywords.filter((k) => text.includes(k)).length;
  return hits / keywords.length >= 0.25;
}

function gradeQuestion(q: SnapshotQuestion, answer: string | undefined): boolean {
  if (!answer || !q.correct_answer) return false;
  if (q.type === "multiple" || q.type === "image") {
    return normalize(answer) === normalize(q.correct_answer);
  }
  if (q.type === "complete") {
    const accepted = q.correct_answer.split("|").map(normalize);
    return accepted.includes(normalize(answer));
  }
  return gradeOpen(answer, q.correct_answer);
}

async function issueStudentToken(studentId: string) {
  const signingKey = process.env["SUPABASE_SERVICE_ROLE_KEY"];
  if (!signingKey) throw new Error("No está configurada la firma de sesión del estudiante.");
  const { createHmac } = await import("node:crypto");
  const signature = createHmac("sha256", signingKey).update(`quiz-student:${studentId}`).digest("base64url");
  return `${studentId}.${signature}`;
}

async function verifyStudent(studentId: string, studentToken: string) {
  const [tokenStudentId, signature] = studentToken.split(".");
  const signingKey = process.env["SUPABASE_SERVICE_ROLE_KEY"];
  if (!signingKey || tokenStudentId !== studentId || !signature) {
    throw new Error("Sesión de estudiante inválida. Ingresa nuevamente.");
  }
  const { createHmac, timingSafeEqual } = await import("node:crypto");
  const expected = createHmac("sha256", signingKey).update(`quiz-student:${studentId}`).digest("base64url");
  const expectedBytes = new TextEncoder().encode(expected);
  const actualBytes = new TextEncoder().encode(signature);
  if (actualBytes.length !== expectedBytes.length || !timingSafeEqual(actualBytes, expectedBytes)) {
    throw new Error("Sesión de estudiante inválida. Ingresa nuevamente.");
  }
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data: student } = await supabaseAdmin
    .from("students")
    .select("id, full_name, course_id, active, accessible_mode, courses(name, grade)")
    .eq("id", studentId)
    .single();
  if (!student || !student.active) {
    throw new Error("Estudiante inactivo o no encontrado.");
  }
  return { supabaseAdmin, student };
}

async function validateExamPassword(examPassword: string) {
  const expectedPassword = process.env["STUDENT_EXAM_PASSWORD"];
  if (!expectedPassword || examPassword !== expectedPassword) {
    throw new Error("Contraseña de ingreso incorrecta.");
  }
}

export const getExamCourses = createServerFn({ method: "POST" })
  .inputValidator((input: { examPassword: string }) => input)
  .handler(async ({ data }) => {
    await validateExamPassword(data.examPassword);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: courses, error } = await supabaseAdmin
      .from("courses")
      .select("id, name, grade")
      .order("grade")
      .order("name");
    if (error) throw new Error("No se pudieron cargar los cursos.");
    return courses ?? [];
  });

export const getExamStudents = createServerFn({ method: "POST" })
  .inputValidator((input: { examPassword: string; courseId: string }) => input)
  .handler(async ({ data }) => {
    await validateExamPassword(data.examPassword);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: students, error } = await supabaseAdmin
      .from("students")
      .select("id, full_name")
      .eq("course_id", data.courseId)
      .eq("active", true)
      .order("full_name");
    if (error) throw new Error("No se pudo cargar la lista del curso.");
    return students ?? [];
  });

export const studentLogin = createServerFn({ method: "POST" })
  .inputValidator((input: { examPassword: string; courseName: string; fullName: string; examCode?: string }) => input)
  .handler(async ({ data }) => {
    await validateExamPassword(data.examPassword);
    const fullName = data.fullName.trim().replace(/\s+/g, " ");
    const requestedCode = (data.examCode ?? "").trim();
    if (fullName.length < 4 || fullName.length > 120) throw new Error("Escribe tu nombre y apellido completos.");
    if (requestedCode && !/^\d{1,6}$/.test(requestedCode)) throw new Error("El código debe contener solo números.");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: courses, error: coursesError } = await supabaseAdmin.from("courses").select("id, name, grade");
    if (coursesError) throw new Error("No se pudieron validar los cursos.");
    const course = (courses ?? []).find((item) => normalize(item.name).replace(/\s+/g, "") === normalize(data.courseName).replace(/\s+/g, ""));
    if (!course) throw new Error("No encontramos ese curso. Revisa el formato, por ejemplo 6A o 10B.");
    const { data: roster, error: rosterError } = await supabaseAdmin
      .from("students")
      .select("id, full_name, course_id, active, accessible_mode, exam_code")
      .eq("course_id", course.id)
      .eq("active", true);
    if (rosterError) throw new Error("No se pudo validar el estudiante.");
    let student = (roster ?? []).find((item) => normalize(item.full_name).replace(/\s+/g, " ") === normalize(fullName).replace(/\s+/g, " "));
    if (!student) {
      let assignedCode = requestedCode;
      if (!assignedCode) {
        const { data: generated, error: codeError } = await supabaseAdmin.rpc("next_course_exam_code", { course_uuid: course.id });
        if (codeError || !generated) throw new Error("No se pudo generar el código automático. Consulta con tu profesor.");
        assignedCode = generated;
      }
      const { data: created, error: createError } = await supabaseAdmin
        .from("students")
        .insert({ full_name: fullName, course_id: course.id, access_code: `auto-${crypto.randomUUID()}`, exam_code: assignedCode, accessible_mode: ["100", "101", "102"].includes(requestedCode) })
        .select("id, full_name, course_id, active, accessible_mode, exam_code")
        .single();
      if (createError || !created) throw new Error("No se pudo registrar tu ingreso. Revisa tu nombre y vuelve a intentarlo.");
      student = created;
    } else if (requestedCode) {
      const { data: updated, error: updateError } = await supabaseAdmin
        .from("students")
        .update({ exam_code: requestedCode, accessible_mode: ["100", "101", "102"].includes(requestedCode) })
        .eq("id", student.id)
        .select("id, full_name, course_id, active, accessible_mode, exam_code")
        .single();
      if (updateError || !updated) throw new Error("No se pudo aplicar el código asignado.");
      student = updated;
    } else if (!student.exam_code) {
      const { data: generated, error: codeError } = await supabaseAdmin.rpc("next_course_exam_code", { course_uuid: course.id });
      if (codeError || !generated) throw new Error("No se pudo generar el código automático. Consulta con tu profesor.");
      const { data: updated, error: updateError } = await supabaseAdmin.from("students").update({ exam_code: generated }).eq("id", student.id).select("id, full_name, course_id, active, accessible_mode, exam_code").single();
      if (updateError || !updated) throw new Error("No se pudo asignar el código automático.");
      student = updated;
    }
    const studentToken = await issueStudentToken(student.id);
    const { data: window } = await supabaseAdmin
      .from("exam_windows")
      .select("enabled, duration_minutes")
      .eq("grade", course.grade)
      .single();
    const { data: attempts } = await supabaseAdmin
      .from("attempts")
      .select("id, submitted_at, started_at, deadline_at, score, exam_code")
      .eq("student_id", student.id)
      .order("created_at", { ascending: false })
      .limit(1);
    const last = attempts?.[0] ?? null;
    return {
      studentId: student.id,
      studentToken,
      fullName: student.full_name,
      courseName: course.name,
      grade: course.grade,
      examCode: student.exam_code,
      examEnabled: window?.enabled ?? false,
      durationMinutes: Math.min(window?.duration_minutes ?? 30, 30),
      attempt: last
        ? {
            id: last.id,
            submitted: !!last.submitted_at,
            inProgress: !last.submitted_at && new Date(last.deadline_at) > new Date(),
            score: last.score,
            examCode: last.exam_code,
          }
        : null,
    };
  });

export const startExam = createServerFn({ method: "POST" })
  .inputValidator((input: { studentId: string; studentToken: string }) => input)
  .handler(async ({ data }) => {
    const { supabaseAdmin, student } = await verifyStudent(data.studentId, data.studentToken);
    const course = student.courses as unknown as { name: string; grade: number };

    const { data: window } = await supabaseAdmin
      .from("exam_windows")
      .select("enabled, duration_minutes")
      .eq("grade", course.grade)
      .single();
    if (!window?.enabled) throw new Error("El examen de tu grado aún no está habilitado.");

    // Reuse an existing in-progress attempt (page reload must not reset time)
    const { data: existing } = await supabaseAdmin
      .from("attempts")
      .select("*")
      .eq("student_id", student.id)
      .is("submitted_at", null)
      .order("created_at", { ascending: false })
      .limit(1);
    const open = existing?.[0];
    if (open && new Date(open.deadline_at) > new Date()) {
      return {
        attemptId: open.id,
        deadlineAt: open.deadline_at,
        questions: (open.question_snapshot as unknown as SnapshotQuestion[]).map(toStudentQuestion),
        answers: (open.answers as AnswerMap) ?? {},
        fullName: student.full_name,
        courseName: course.name,
        grade: course.grade,
      };
    }
    if (open) {
      // Past deadline but never submitted: auto-submit now
      await finalizeAttempt(supabaseAdmin, open, true);
      throw new Error("Tu tiempo había terminado. El examen se entregó automáticamente.");
    }

    const { data: anySubmitted } = await supabaseAdmin
      .from("attempts")
      .select("id")
      .eq("student_id", student.id)
      .not("submitted_at", "is", null)
      .limit(1);
    if (anySubmitted && anySubmitted.length > 0) {
      throw new Error("Ya entregaste tu examen. Solo el profesor puede reabrirlo.");
    }

    const { data: questions } = await supabaseAdmin
      .from("questions")
      .select("id, type, prompt, options, correct_answer, explanation, image_url")
      .eq("grade", course.grade)
      .eq("status", "approved");
    if (!questions) throw new Error("No se pudo cargar el banco de preguntas.");
    const requiredTypes = ["multiple", "complete", "open", "image"] as const;
    const byType = (t: (typeof requiredTypes)[number]) =>
      shuffle(questions.filter((q) => q.type === t));
    const pools = Object.fromEntries(requiredTypes.map((type) => [type, byType(type)])) as Record<
      (typeof requiredTypes)[number],
      typeof questions
    >;
    const accessibleMode = student.accessible_mode === true;
    const counts: Record<(typeof requiredTypes)[number], number> = accessibleMode
      ? { multiple: 3, complete: 2, open: 2, image: 3 }
      : { multiple: 5, complete: 5, open: 5, image: 5 };
    if (requiredTypes.some((type) => pools[type].length < counts[type])) {
      throw new Error("El examen aún no está listo. Avísale a tu profesor.");
    }
    const selected = shuffle([
      ...pools.multiple.slice(0, counts.multiple),
      ...pools.complete.slice(0, counts.complete),
      ...pools.open.slice(0, counts.open),
      ...pools.image.slice(0, counts.image),
    ]).map((q) => ({
      ...q,
      options: q.options ? shuffle(q.options as string[]) : null,
    }));

    const durationMinutes = Math.min(Math.max(window.duration_minutes || 30, 1), 30);
    const deadline = new Date(Date.now() + durationMinutes * 60_000);
    const { data: attempt, error } = await supabaseAdmin
      .from("attempts")
      .insert({
        student_id: student.id,
        course_id: student.course_id,
        grade: course.grade,
        exam_code: student.exam_code,
        deadline_at: deadline.toISOString(),
        question_snapshot: selected,
      })
      .select("id")
      .single();
    if (error || !attempt) throw new Error("No se pudo iniciar el examen.");
    return {
      attemptId: attempt.id,
      deadlineAt: deadline.toISOString(),
      questions: selected.map(toStudentQuestion),
      answers: {} as AnswerMap,
      fullName: student.full_name,
      courseName: course.name,
      grade: course.grade,
    };
  });

export const saveAnswers = createServerFn({ method: "POST" })
  .inputValidator((input: { studentId: string; studentToken: string; attemptId: string; answers: AnswerMap }) => input)
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await verifyStudent(data.studentId, data.studentToken);
    const { data: attempt } = await supabaseAdmin
      .from("attempts")
      .select("id, student_id, submitted_at, deadline_at, answers, question_snapshot")
      .eq("id", data.attemptId)
      .single();
    if (!attempt || attempt.student_id !== data.studentId) throw new Error("Intento inválido");
    if (attempt.submitted_at) return { saved: false };
    const snapshot = attempt.question_snapshot as unknown as SnapshotQuestion[];
    if (new Date(attempt.deadline_at) <= new Date()) {
      await finalizeAttempt(supabaseAdmin, attempt, true);
      return { saved: false, submitted: true };
    }
    const answers = keepAttemptAnswers(snapshot, data.answers);
    await supabaseAdmin.from("attempts").update({ answers }).eq("id", attempt.id);
    return { saved: true };
  });

export const logAttemptEvent = createServerFn({ method: "POST" })
  .inputValidator((input: { studentId: string; studentToken: string; attemptId: string; eventType: string }) => input)
  .handler(async ({ data }) => {
    const { supabaseAdmin, student } = await verifyStudent(data.studentId, data.studentToken);
    const allowed = ["tab_hidden", "tab_visible", "window_blur", "window_focus", "fullscreen_exit"];
    if (!allowed.includes(data.eventType)) return { logged: false };
    const { data: attempt } = await supabaseAdmin
      .from("attempts")
      .select("id, student_id, submitted_at")
      .eq("id", data.attemptId)
      .single();
    if (!attempt || attempt.student_id !== student.id || attempt.submitted_at) {
      return { logged: false };
    }
    await supabaseAdmin.from("attempt_events").insert({
      attempt_id: data.attemptId,
      event_type: data.eventType,
    });
    return { logged: true };
  });

async function finalizeAttempt(
  supabaseAdmin: any,
  attempt: { id: string; answers: unknown; question_snapshot: unknown },
  auto: boolean,
) {
  const snapshot = attempt.question_snapshot as SnapshotQuestion[];
  const answers = (attempt.answers as AnswerMap) ?? {};
  const correct = snapshot.filter((q) => gradeQuestion(q, answers[q.id])).length;
  const score = Math.round((correct / snapshot.length) * 5 * 100) / 100;
  await supabaseAdmin
    .from("attempts")
    .update({
      submitted_at: new Date().toISOString(),
      auto_submitted: auto,
      score,
    })
    .eq("id", attempt.id);
  return score;
}

export const submitExam = createServerFn({ method: "POST" })
  .inputValidator((input: { studentId: string; studentToken: string; attemptId: string; answers: AnswerMap }) => input)
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await verifyStudent(data.studentId, data.studentToken);
    const { data: attempt } = await supabaseAdmin
      .from("attempts")
      .select("*")
      .eq("id", data.attemptId)
      .single();
    if (!attempt || attempt.student_id !== data.studentId) throw new Error("Intento inválido");
    if (attempt.submitted_at) return { score: attempt.score, already: true };
    const auto = new Date(attempt.deadline_at) <= new Date();
    const snapshot = attempt.question_snapshot as unknown as SnapshotQuestion[];
    const answers = auto
      ? ((attempt.answers as AnswerMap) ?? {})
      : keepAttemptAnswers(snapshot, data.answers);
    await supabaseAdmin.from("attempts").update({ answers }).eq("id", attempt.id);
    const score = await finalizeAttempt(
      supabaseAdmin,
      { ...attempt, answers },
      auto,
    );
    return { score, already: false };
  });

export const getResult = createServerFn({ method: "POST" })
  .inputValidator((input: { studentId: string; studentToken: string }) => input)
  .handler(async ({ data }) => {
    const { supabaseAdmin, student } = await verifyStudent(data.studentId, data.studentToken);
    const { data: attempt } = await supabaseAdmin
      .from("attempts")
      .select("*")
      .eq("student_id", data.studentId)
      .not("submitted_at", "is", null)
      .order("submitted_at", { ascending: false })
      .limit(1)
      .single();
    if (!attempt) throw new Error("Aún no tienes un examen entregado.");
    const snapshot = attempt.question_snapshot as SnapshotQuestion[];
    const answers = (attempt.answers as AnswerMap) ?? {};
    const { data: events } = await supabaseAdmin
      .from("attempt_events")
      .select("event_type, created_at")
      .eq("attempt_id", attempt.id)
      .order("created_at", { ascending: true });
    return {
      fullName: student.full_name,
      courseName: (student.courses as unknown as { name: string }).name,
      score: attempt.score,
      startedAt: attempt.started_at,
      submittedAt: attempt.submitted_at,
      autoSubmitted: attempt.auto_submitted,
      events: events ?? [],
      review: snapshot.map((q) => ({
        id: q.id,
        type: q.type,
        prompt: q.prompt,
        image_url: q.image_url,
        options: q.options,
        given: answers[q.id] ?? null,
        correct: gradeQuestion(q, answers[q.id]),
        correctAnswer: q.correct_answer,
        explanation: q.explanation,
      })),
    };
  });
