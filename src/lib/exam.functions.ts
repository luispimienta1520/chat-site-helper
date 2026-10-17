import { createServerFn } from "@tanstack/react-start";

type AnswerMap = Record<string, string>;

interface SnapshotQuestion {
  id: string;
  type: "multiple" | "complete" | "open" | "image";
  prompt: string;
  options: string[] | null;
  correct_answer: string | null;
  explanation: string | null;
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

async function verifyStudent(studentId: string, accessCode: string) {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data: student } = await supabaseAdmin
    .from("students")
    .select("id, full_name, course_id, access_code, active, courses(name, grade)")
    .eq("id", studentId)
    .single();
  if (!student || !student.active || student.access_code !== accessCode) {
    throw new Error("Credenciales inválidas");
  }
  return { supabaseAdmin, student };
}

export const studentLogin = createServerFn({ method: "POST" })
  .inputValidator((input: { accessCode: string }) => input)
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const code = data.accessCode.trim().toUpperCase();
    if (code.length < 4) throw new Error("Código inválido");
    const { data: student } = await supabaseAdmin
      .from("students")
      .select("id, full_name, course_id, active, courses(name, grade)")
      .eq("access_code", code)
      .single();
    if (!student || !student.active) {
      throw new Error("Código no encontrado. Revisa con tu profesor.");
    }
    const course = student.courses as unknown as { name: string; grade: number };
    const { data: window } = await supabaseAdmin
      .from("exam_windows")
      .select("enabled, duration_minutes")
      .eq("grade", course.grade)
      .single();
    const { data: attempts } = await supabaseAdmin
      .from("attempts")
      .select("id, submitted_at, started_at, deadline_at, score")
      .eq("student_id", student.id)
      .order("created_at", { ascending: false })
      .limit(1);
    const last = attempts?.[0] ?? null;
    return {
      studentId: student.id,
      fullName: student.full_name,
      courseName: course.name,
      grade: course.grade,
      examEnabled: window?.enabled ?? false,
      durationMinutes: window?.duration_minutes ?? 30,
      attempt: last
        ? {
            id: last.id,
            submitted: !!last.submitted_at,
            inProgress: !last.submitted_at && new Date(last.deadline_at) > new Date(),
            score: last.score,
          }
        : null,
    };
  });

export const startExam = createServerFn({ method: "POST" })
  .inputValidator((input: { studentId: string; accessCode: string }) => input)
  .handler(async ({ data }) => {
    const { supabaseAdmin, student } = await verifyStudent(data.studentId, data.accessCode);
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
        questions: open.question_snapshot as unknown as SnapshotQuestion[],
        answers: (open.answers as AnswerMap) ?? {},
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
      .select("id, type, prompt, options, correct_answer, explanation")
      .eq("grade", course.grade)
      .eq("status", "approved");
    if (!questions || questions.length < 20) {
      throw new Error("El examen aún no está listo. Avísale a tu profesor.");
    }
    const byType = (t: string) => shuffle(questions.filter((q) => q.type === t)).slice(0, 5);
    const selected = shuffle([
      ...byType("multiple"),
      ...byType("complete"),
      ...byType("open"),
      ...byType("image"),
    ]).map((q) => ({
      ...q,
      options: q.options ? shuffle(q.options as string[]) : null,
    }));

    const deadline = new Date(Date.now() + window.duration_minutes * 60_000);
    const { data: attempt, error } = await supabaseAdmin
      .from("attempts")
      .insert({
        student_id: student.id,
        course_id: student.course_id,
        grade: course.grade,
        deadline_at: deadline.toISOString(),
        question_snapshot: selected,
      })
      .select("id")
      .single();
    if (error || !attempt) throw new Error("No se pudo iniciar el examen.");
    return {
      attemptId: attempt.id,
      deadlineAt: deadline.toISOString(),
      questions: selected,
      answers: {} as AnswerMap,
    };
  });

export const saveAnswers = createServerFn({ method: "POST" })
  .inputValidator((input: { studentId: string; accessCode: string; attemptId: string; answers: AnswerMap }) => input)
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await verifyStudent(data.studentId, data.accessCode);
    const { data: attempt } = await supabaseAdmin
      .from("attempts")
      .select("id, student_id, submitted_at, deadline_at")
      .eq("id", data.attemptId)
      .single();
    if (!attempt || attempt.student_id !== data.studentId) throw new Error("Intento inválido");
    if (attempt.submitted_at) return { saved: false };
    await supabaseAdmin.from("attempts").update({ answers: data.answers }).eq("id", attempt.id);
    return { saved: true };
  });

export const logAttemptEvent = createServerFn({ method: "POST" })
  .inputValidator((input: { studentId: string; accessCode: string; attemptId: string; eventType: string }) => input)
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await verifyStudent(data.studentId, data.accessCode);
    const allowed = ["tab_hidden", "tab_visible", "window_blur", "window_focus"];
    if (!allowed.includes(data.eventType)) return { logged: false };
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
  .inputValidator((input: { studentId: string; accessCode: string; attemptId: string; answers: AnswerMap }) => input)
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await verifyStudent(data.studentId, data.accessCode);
    const { data: attempt } = await supabaseAdmin
      .from("attempts")
      .select("*")
      .eq("id", data.attemptId)
      .single();
    if (!attempt || attempt.student_id !== data.studentId) throw new Error("Intento inválido");
    if (attempt.submitted_at) return { score: attempt.score, already: true };
    const auto = new Date(attempt.deadline_at) <= new Date();
    await supabaseAdmin.from("attempts").update({ answers: data.answers }).eq("id", attempt.id);
    const score = await finalizeAttempt(
      supabaseAdmin,
      { ...attempt, answers: data.answers },
      auto,
    );
    return { score, already: false };
  });

export const getResult = createServerFn({ method: "POST" })
  .inputValidator((input: { studentId: string; accessCode: string }) => input)
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await verifyStudent(data.studentId, data.accessCode);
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
    return {
      score: attempt.score,
      startedAt: attempt.started_at,
      submittedAt: attempt.submitted_at,
      autoSubmitted: attempt.auto_submitted,
      review: snapshot.map((q) => ({
        id: q.id,
        type: q.type,
        prompt: q.prompt,
        options: q.options,
        given: answers[q.id] ?? null,
        correct: gradeQuestion(q, answers[q.id]),
        correctAnswer: q.correct_answer,
        explanation: q.explanation,
      })),
    };
  });
