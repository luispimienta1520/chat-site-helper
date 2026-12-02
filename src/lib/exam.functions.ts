import { createServerFn } from "@tanstack/react-start";

type AnswerMap = Record<string, string>;

interface SnapshotQuestion {
  id: string;
  type: "multiple" | "complete" | "open" | "image" | "true_false";
  prompt: string;
  options: string[] | null;
  correct_answer: string | null;
  explanation: string | null;
  image_url: string | null;
  accessible_mode?: boolean;
}

type StudentQuestion = Omit<SnapshotQuestion, "correct_answer" | "explanation">;

function toStudentQuestion(question: SnapshotQuestion): StudentQuestion {
  const { correct_answer: _correctAnswer, explanation: _explanation, accessible_mode: _accessibleMode, ...visible } = question;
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
    .replace(/[.,;:!?¿¡()[\]{}]/g, " ")
    .replace(/\s+/g, " ")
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
  if (q.type === "multiple" || q.type === "image" || q.type === "true_false") {
    return normalize(answer) === normalize(q.correct_answer);
  }
  if (q.type === "complete") {
    const accepted = q.correct_answer.split("|").map(normalize);
    const response = normalize(answer);
    // A student may enter the expected block name along with the surrounding
    // phrase (for example, “decir hola por 2 segundos”). Match complete words
    // or phrases so these answers are accepted without matching substrings.
    return accepted.some((value) => value === response || ` ${response} `.includes(` ${value} `));
  }
  return gradeOpen(answer, q.correct_answer);
}

interface StudentClaims {
  sessionId: string;
  fullName: string;
  courseId: string;
  courseName: string;
  grade: number;
  examCode: string | null;
  accessibleMode: boolean;
}

function encodeSessionClaims(claims: StudentClaims): string {
  const bytes = new TextEncoder().encode(JSON.stringify(claims));
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

function decodeSessionClaims(payload: string): StudentClaims {
  const base64 = payload.replace(/-/g, "+").replace(/_/g, "/");
  const binary = atob(base64);
  const bytes = Uint8Array.from(binary, (character) => character.charCodeAt(0));
  return JSON.parse(new TextDecoder().decode(bytes)) as StudentClaims;
}

async function issueStudentToken(claims: StudentClaims) {
  const signingKey = process.env["SUPABASE_SERVICE_ROLE_KEY"];
  if (!signingKey) throw new Error("No está configurada la firma de sesión del estudiante.");
  const { createHmac } = await import("node:crypto");
  const payload = encodeSessionClaims(claims);
  const signature = createHmac("sha256", signingKey).update(`quiz-session:${payload}`).digest("base64url");
  return `${payload}.${signature}`;
}

async function verifyStudent(studentId: string, studentToken: string) {
  const [payload, signature] = studentToken.split(".");
  const signingKey = process.env["SUPABASE_SERVICE_ROLE_KEY"];
  if (!signingKey || !payload || !signature) {
    throw new Error("Sesión de estudiante inválida. Ingresa nuevamente.");
  }
  const { createHmac, timingSafeEqual } = await import("node:crypto");
  const expected = createHmac("sha256", signingKey).update(`quiz-session:${payload}`).digest("base64url");
  const expectedBytes = new TextEncoder().encode(expected);
  const actualBytes = new TextEncoder().encode(signature);
  if (actualBytes.length !== expectedBytes.length || !timingSafeEqual(actualBytes, expectedBytes)) {
    throw new Error("Sesión de estudiante inválida. Ingresa nuevamente.");
  }
  let claims: StudentClaims;
  try {
    claims = decodeSessionClaims(payload);
  } catch {
    throw new Error("Sesión de estudiante inválida. Ingresa nuevamente.");
  }
  if (
    claims.sessionId !== studentId ||
    typeof claims.fullName !== "string" ||
    typeof claims.courseId !== "string" ||
    typeof claims.courseName !== "string" ||
    !Number.isInteger(claims.grade)
  ) {
    throw new Error("Sesión de estudiante inválida. Ingresa nuevamente.");
  }
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  return { supabaseAdmin, student: claims };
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

export const studentLogin = createServerFn({ method: "POST" })
  .inputValidator((input: { examPassword: string; courseName: string; fullName: string; examCode?: string }) => input)
  .handler(async ({ data }) => {
    await validateExamPassword(data.examPassword);
    const fullName = typeof data.fullName === "string" ? data.fullName.trim().replace(/\s+/g, " ") : "";
    const typedCourse = typeof data.courseName === "string" ? data.courseName.trim() : "";
    const requestedCode = typeof data.examCode === "string" ? data.examCode.trim() : "";
    if (fullName.length < 4 || fullName.length > 120) throw new Error("Escribe tu nombre y apellido completos.");
    const shortExamCodes = ["100", "101", "102"];
    if (requestedCode && !shortExamCodes.includes(requestedCode)) {
      throw new Error("El código asignado debe ser 100, 101 o 102. Si no te dieron un código, deja el espacio vacío.");
    }
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: courses, error: coursesError } = await supabaseAdmin.from("courses").select("id, name, grade");
    if (coursesError) throw new Error("No se pudieron validar los cursos.");
    const course = (courses ?? []).find((item) => normalize(item.name).replace(/\s+/g, "") === normalize(typedCourse).replace(/\s+/g, ""));
    if (!course) throw new Error("No encontramos ese curso. Revisa el formato, por ejemplo 6A o 10B.");
    if (shortExamCodes.includes(requestedCode) && course.grade === 9) {
      throw new Error("El examen corto con código no está configurado para noveno. Deja el código vacío.");
    }
    const { data: window } = await supabaseAdmin
      .from("exam_windows")
      .select("enabled, duration_minutes")
      .eq("grade", course.grade)
      .single();
    if (!window?.enabled) throw new Error("El examen de tu grado aún no está habilitado por el profesor.");
    const attemptQuery = supabaseAdmin
      .from("attempts")
      .select("id, session_id, submitted_at, started_at, deadline_at, score, exam_code, accessible_mode")
      .eq("course_id", course.id)
      .eq("student_name", fullName)
      .order("created_at", { ascending: false })
      .limit(1);
    const { data: attempts, error: attemptError } = await attemptQuery;
    if (attemptError) throw new Error("No se pudo consultar el historial del intento. Verifica que estén aplicadas las migraciones de la base de datos.");
    const last = attempts?.[0] ?? null;
    if (last && requestedCode && (requestedCode !== last.exam_code || shortExamCodes.includes(requestedCode) !== last.accessible_mode)) {
      throw new Error("Ya existe un intento con ese nombre y curso usando otro código. Consulta con tu profesor.");
    }
    const sessionId = last?.session_id ?? crypto.randomUUID();
    const claims: StudentClaims = {
      sessionId,
      fullName,
      courseId: course.id,
      courseName: course.name,
      grade: course.grade,
      examCode: last?.exam_code ?? (requestedCode || null),
      accessibleMode: last?.accessible_mode ?? (shortExamCodes.includes(requestedCode) && course.grade !== 9),
    };
    const studentToken = await issueStudentToken(claims);
    return {
      studentId: sessionId,
      studentToken,
      fullName,
      courseName: course.name,
      grade: course.grade,
      examCode: claims.examCode,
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
    const course = { id: student.courseId, name: student.courseName, grade: student.grade };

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
      .eq("session_id", student.sessionId)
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
        fullName: student.fullName,
        courseName: course.name,
        grade: course.grade,
      };
    }
    if (open) {
      // Past deadline but never submitted: auto-submit now
      await finalizeAttempt(supabaseAdmin, open, true);
      throw new Error("Tu tiempo había terminado. El examen se entregó automáticamente.");
    }

    const { data: questions } = await supabaseAdmin
      .from("questions")
      .select("id, type, prompt, options, correct_answer, explanation, image_url, accessible_mode")
      .eq("grade", course.grade)
      .eq("status", "approved");
    if (!questions) throw new Error("No se pudo cargar el banco de preguntas.");
    const accessibleMode = student.accessibleMode === true;
    const requirements: [SnapshotQuestion["type"], number][] = accessibleMode
      ? [["multiple", 5], ["image", 5]]
      : [["multiple", 5], ["complete", 5], ["true_false", 5], ["image", 5]];
    const selectedPool = requirements.flatMap(([type, count]) => {
      const pool = shuffle(questions.filter((q) => q.type === type && (q.accessible_mode === true) === accessibleMode));
      if (pool.length < count) throw new Error("El examen aún no está listo. Avísale a tu profesor.");
      return pool.slice(0, count);
    });
    const selected = shuffle(selectedPool).map((q) => ({
      ...q,
      options: q.options ? shuffle(q.options as string[]) : null,
    }));

    let examCode = student.examCode;
    if (!examCode) {
      const { data: generated, error: codeError } = await supabaseAdmin.rpc("next_course_exam_code", { course_uuid: student.courseId });
      if (codeError || !generated) throw new Error("No se pudo asignar el código automático. Verifica la migración de códigos.");
      examCode = generated;
    }
    const durationMinutes = Math.min(Math.max(window.duration_minutes || 30, 1), 30);
    const deadline = new Date(Date.now() + durationMinutes * 60_000);
    const { data: attempt, error } = await supabaseAdmin
      .from("attempts")
      .insert({
        student_id: null,
        session_id: student.sessionId,
        student_name: student.fullName,
        course_name: student.courseName,
        accessible_mode: accessibleMode,
        course_id: student.courseId,
        grade: course.grade,
        exam_code: examCode,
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
      fullName: student.fullName,
      courseName: course.name,
      grade: course.grade,
    };
  });

export const saveAnswers = createServerFn({ method: "POST" })
  .inputValidator((input: { studentId: string; studentToken: string; attemptId: string; answers: AnswerMap }) => input)
  .handler(async ({ data }) => {
    const { supabaseAdmin, student } = await verifyStudent(data.studentId, data.studentToken);
    const { data: attempt, error: readError } = await supabaseAdmin
      .from("attempts")
      .select("id, session_id, submitted_at, deadline_at, answers, question_snapshot")
      .eq("id", data.attemptId)
      .single();
    if (readError || !attempt || attempt.session_id !== student.sessionId) throw new Error("No se pudo consultar el intento. Vuelve a cargar el examen.");
    if (attempt.submitted_at) return { saved: false };
    const snapshot = attempt.question_snapshot as unknown as SnapshotQuestion[];
    if (new Date(attempt.deadline_at) <= new Date()) {
      await finalizeAttempt(supabaseAdmin, attempt, true);
      return { saved: false, submitted: true };
    }
    const answers = keepAttemptAnswers(snapshot, data.answers);
    const { error: saveError } = await supabaseAdmin.from("attempts").update({ answers }).eq("id", attempt.id);
    if (saveError) throw new Error("No se pudieron guardar tus respuestas. Revisa tu conexión e inténtalo de nuevo.");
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
      .select("id, session_id, submitted_at")
      .eq("id", data.attemptId)
      .single();
    if (!attempt || attempt.session_id !== student.sessionId || attempt.submitted_at) {
      return { logged: false };
    }
    const { error } = await supabaseAdmin.from("attempt_events").insert({
      attempt_id: data.attemptId,
      event_type: data.eventType,
    });
    return { logged: !error };
  });

async function finalizeAttempt(
  supabaseAdmin: any,
  attempt: { id: string; answers: unknown; question_snapshot: unknown },
  auto: boolean,
) {
  const snapshot = attempt.question_snapshot as SnapshotQuestion[];
  const answers = (attempt.answers as AnswerMap) ?? {};
  const correct = snapshot.filter((q) => gradeQuestion(q, answers[q.id])).length;
  // Map the percentage of correct answers to the school's 1–10 scale.
  // Unanswered answers still count as incorrect; a fully incorrect exam is 1.00.
  const score = Math.round((1 + (correct / snapshot.length) * 9) * 100) / 100;
  const { error } = await supabaseAdmin
    .from("attempts")
    .update({
      submitted_at: new Date().toISOString(),
      auto_submitted: auto,
      score,
    })
    .eq("id", attempt.id);
  if (error) throw new Error("No se pudo guardar la calificación. No cierres esta página e inténtalo de nuevo.");
  return score;
}

export const submitExam = createServerFn({ method: "POST" })
  .inputValidator((input: { studentId: string; studentToken: string; attemptId: string; answers: AnswerMap }) => input)
  .handler(async ({ data }) => {
    const { supabaseAdmin, student } = await verifyStudent(data.studentId, data.studentToken);
    const { data: attempt } = await supabaseAdmin
      .from("attempts")
      .select("*")
      .eq("id", data.attemptId)
      .single();
    if (!attempt || attempt.session_id !== student.sessionId) throw new Error("Intento inválido");
    if (attempt.submitted_at) return { score: attempt.score, already: true };
    const auto = new Date(attempt.deadline_at) <= new Date();
    const snapshot = attempt.question_snapshot as unknown as SnapshotQuestion[];
    const answers = auto
      ? ((attempt.answers as AnswerMap) ?? {})
      : keepAttemptAnswers(snapshot, data.answers);
    const { error: saveError } = await supabaseAdmin.from("attempts").update({ answers }).eq("id", attempt.id);
    if (saveError) throw new Error("No se pudieron guardar tus respuestas y la calificación no se ha enviado. Inténtalo de nuevo.");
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
      .eq("session_id", student.sessionId)
      .not("submitted_at", "is", null)
      .order("submitted_at", { ascending: false })
      .limit(1)
      .single();
    if (!attempt) throw new Error("Aún no tienes un examen entregado.");
    const snapshot = attempt.question_snapshot as unknown as SnapshotQuestion[];
    const answers = (attempt.answers as AnswerMap) ?? {};
    const { data: events } = await supabaseAdmin
      .from("attempt_events")
      .select("event_type, created_at")
      .eq("attempt_id", attempt.id)
      .order("created_at", { ascending: true });
    return {
      fullName: student.fullName,
      courseName: student.courseName,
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
