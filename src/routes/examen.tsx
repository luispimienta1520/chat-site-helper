import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useCallback, useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { startExam, saveAnswers, submitExam, logAttemptEvent } from "@/lib/exam.functions";
import { readStudentSession, speak, type StudentSession } from "@/lib/student-session";
import mascot from "@/assets/mascot.png";

export const Route = createFileRoute("/examen")({
  head: () => ({
    meta: [
      { title: "Examen en curso — Quiz de Programación" },
      { name: "description", content: "Presenta tu examen de programación del 4º periodo." },
      { property: "og:title", content: "Examen — Quiz de Programación" },
      { property: "og:description", content: "Examen de programación del 4º periodo." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: ExamPage,
});

interface Q {
  id: string;
  type: "multiple" | "complete" | "open" | "image" | "true_false";
  prompt: string;
  options: string[] | null;
  image_url?: string | null;
}

const TYPE_LABEL: Record<Q["type"], string> = {
  multiple: "Selección múltiple",
  complete: "Completar",
  open: "Responde con tus palabras",
  image: "Analiza el diagrama",
  true_false: "Verdadero o falso",
};

function splitPrompt(prompt: string): { text: string; diagram: string | null } {
  // Image questions: diagram between first line and the final question line
  // Seed migrations store line breaks as the two literal characters "\\n".
  const lines = prompt.replaceAll("\\n", "\n").split("\n");
  if (lines.length < 3) return { text: prompt, diagram: null };
  const first = lines[0];
  const last = lines[lines.length - 1];
  const middle = lines.slice(1, -1).join("\n").trim();
  return { text: `${first}\n${last}`, diagram: middle || null };
}

function unitTitle(grade?: number) {
  if (grade === 6 || grade === 7) return "Unidad 4: Introducción al desarrollo de videojuegos con Scratch";
  if (grade === 8) return "Unidad 4: Diseño de algoritmos y programación visual";
  if (grade === 9 || grade === 10) return "Unidad 4: Desarrollo de aplicaciones móviles";
  if (grade === 11) return "Unidad 4: Diseño y gestión de bases de datos relacionales con Microsoft Access";
  return "Unidad 4 · Programación";
}

function ExamPage() {
  const navigate = useNavigate();
  const [session, setSession] = useState<StudentSession | null>(null);
  const [accessibleMode, setAccessibleMode] = useState(false);
  const [questions, setQuestions] = useState<Q[]>([]);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [attemptId, setAttemptId] = useState("");
  const [deadline, setDeadline] = useState<number>(0);
  const [remaining, setRemaining] = useState<number>(0);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [largeText, setLargeText] = useState(false);
  const [questionIndex, setQuestionIndex] = useState(0);
  const [focusNotice, setFocusNotice] = useState(false);
  const [fiveMinuteWarning, setFiveMinuteWarning] = useState(false);
  const fiveMinuteWarningShown = useRef(false);
  const submittedRef = useRef(false);
  const answersRef = useRef(answers);
  answersRef.current = answers;

  const start = useServerFn(startExam);
  const save = useServerFn(saveAnswers);
  const submit = useServerFn(submitExam);
  const logEvent = useServerFn(logAttemptEvent);

  useEffect(() => {
    const s = readStudentSession();
    if (!s) {
      navigate({ to: "/" });
      return;
    }
    setSession(s);
    const visualMode = s.grade !== 9 && ["100", "101", "102"].includes(String(s.examCode ?? ""));
    setAccessibleMode(visualMode);
    setLargeText(visualMode || localStorage.getItem("quiz_large_text") === "1");
    start({ data: s })
      .then((r) => {
        setQuestions(r.questions as Q[]);
        setAnswers(r.answers);
        setAttemptId(r.attemptId);
        setDeadline(new Date(r.deadlineAt).getTime());
      })
      .catch((err) => setError(err instanceof Error ? err.message : "No se pudo iniciar."));
  }, []);

  const doSubmit = useCallback(async () => {
    if (!session || !attemptId || submittedRef.current) return;
    submittedRef.current = true;
    setSubmitting(true);
    try {
      await submit({ data: { ...session, attemptId, answers: answersRef.current } });
      navigate({ to: "/resultado" });
    } catch (err) {
      submittedRef.current = false;
      setSubmitting(false);
      setError(err instanceof Error ? err.message : "No se pudo entregar.");
    }
  }, [session, attemptId]);

  // Countdown
  useEffect(() => {
    if (!deadline) return;
    const tick = () => {
      const left = Math.max(0, deadline - Date.now());
      setRemaining(left);
      if (left <= 5 * 60_000 && !fiveMinuteWarningShown.current) {
        fiveMinuteWarningShown.current = true;
        setFiveMinuteWarning(true);
      }
      if (left === 0) doSubmit();
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [deadline, doSubmit]);

  // Autosave frequently so answers near the deadline are already persisted.
  useEffect(() => {
    if (!session || !attemptId) return;
    const id = setInterval(() => {
      if (!submittedRef.current) save({ data: { ...session, attemptId, answers: answersRef.current } }).catch(() => {});
    }, 5000);
    return () => clearInterval(id);
  }, [session, attemptId]);

  // Visibility events
  useEffect(() => {
    if (!session || !attemptId) return;
    let leftPage = false;
    const onVis = () => {
      if (document.hidden) leftPage = true;
      else if (leftPage) {
        leftPage = false;
        setFocusNotice(true);
      }
      logEvent({
        data: { ...session, attemptId, eventType: document.hidden ? "tab_hidden" : "tab_visible" },
      }).catch(() => {});
    };
    const onFullscreen = () => {
      if (!document.fullscreenElement) {
        logEvent({ data: { ...session, attemptId, eventType: "fullscreen_exit" } }).catch(() => {});
      }
    };
    document.addEventListener("visibilitychange", onVis);
    document.addEventListener("fullscreenchange", onFullscreen);
    return () => {
      document.removeEventListener("visibilitychange", onVis);
      document.removeEventListener("fullscreenchange", onFullscreen);
    };
  }, [session, attemptId]);

  function setAnswer(id: string, value: string) {
    setAnswers((prev) => ({ ...prev, [id]: value }));
  }

  function toggleLarge() {
    if (accessibleMode) return;
    const next = !largeText;
    setLargeText(next);
    localStorage.setItem("quiz_large_text", next ? "1" : "0");
  }

  if (error) {
    return (
      <div className="flex min-h-screen items-center justify-center px-4">
        <Card className="max-w-md">
          <CardContent className="flex flex-col items-center gap-4 p-8 text-center">
            <img src={mascot} alt="" width={90} height={90} />
            <p className="text-lg font-semibold">{error}</p>
            <div className="flex gap-2">
              <Button variant="outline" onClick={() => navigate({ to: "/" })}>Volver al inicio</Button>
              <Button onClick={() => navigate({ to: "/resultado" })}>Ver mi resultado</Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (!questions.length) {
    return <div className="flex min-h-screen items-center justify-center text-lg">Preparando tu examen…</div>;
  }

  const mins = Math.floor(remaining / 60000);
  const secs = Math.floor((remaining % 60000) / 1000);
  const answered = questions.filter((q) => (answers[q.id] ?? "").trim()).length;
  const lowTime = remaining < 5 * 60000;

  return (
    <div className={largeText ? "text-xl" : ""}>
      <header className="sticky top-0 z-10 border-b bg-card/95 backdrop-blur">
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-3 px-4 py-3">
          <div className="flex items-center gap-2">
            <img src={mascot} alt="" width={36} height={36} />
            <div className="leading-tight">
              <p className="max-w-[11rem] truncate text-sm font-semibold" title={session?.fullName}>
                {session?.fullName ?? "Estudiante"}
              </p>
              <p className="text-xs text-muted-foreground">
                {session?.courseName ?? "Programación"} · {answered}/{questions.length}
              </p>
            </div>
          </div>
          <div
            className={`rounded-full px-4 py-1.5 font-display text-lg font-bold tabular-nums ${lowTime ? "bg-destructive text-destructive-foreground" : "bg-secondary text-secondary-foreground"}`}
            aria-live="polite"
            aria-label={`Tiempo restante ${mins} minutos ${secs} segundos`}
          >
            {String(mins).padStart(2, "0")}:{String(secs).padStart(2, "0")}
          </div>
          <Button variant="outline" size="sm" onClick={toggleLarge} aria-pressed={largeText} disabled={accessibleMode}>
            {accessibleMode ? "Lectura clara activa" : largeText ? "Lectura normal" : "Lectura clara"}
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => document.documentElement.requestFullscreen?.().catch(() => {})}
            aria-label="Activar pantalla completa"
          >
            Pantalla completa
          </Button>
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-4 py-6">
        {focusNotice && (
          <div role="status" className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
            <Card className="w-full max-w-md shadow-xl">
              <CardContent className="space-y-4 p-6 text-center">
                <p className="text-xl font-bold">El examen dejó de estar visible</p>
                <p className="text-muted-foreground">El cambio quedó registrado. Puedes continuar con tu examen.</p>
                <Button size="lg" className="w-full" onClick={() => setFocusNotice(false)}>Continuar examen</Button>
              </CardContent>
            </Card>
          </div>
        )}
        <p className={`mb-6 rounded-lg bg-muted px-4 py-3 ${accessibleMode ? "text-lg font-medium leading-relaxed" : "text-sm"}`}>
          {accessibleMode ? "Mira el dibujo y marca una respuesta. Puedes usar el botón 🔊 para escuchar la pregunta." : `${unitTitle(session?.grade)}.`}
          {!accessibleMode && " "}
          {!accessibleMode && <>Tienes 30 minutos. Tus respuestas se guardan solas. Usa el botón de lectura en voz alta si lo necesitas.
          Al terminar el tiempo, el examen se entrega automáticamente. Se registran las salidas de la pestaña y de pantalla completa, pero no qué página se abrió; son señales, no prueba de copia.
          </>}
        </p>

        {fiveMinuteWarning && remaining > 0 && (
          <div role="alert" className="mb-5 rounded-lg border-2 border-amber-500 bg-amber-50 px-4 py-3 font-semibold text-amber-950 dark:bg-amber-950 dark:text-amber-50">
            Atención: quedan 5 minutos o menos para terminar. Revisa tus respuestas y envía el examen antes de que el tiempo llegue a cero.
          </div>
        )}

        <ol className="flex flex-col gap-6">
          {[questions[questionIndex]].map((q) => {
            if (!q) return null;
            const i = questionIndex;
            const { text, diagram } = q.type === "image" ? splitPrompt(q.prompt) : { text: q.prompt, diagram: null };
            return (
              <li key={q.id}>
                <Card>
                  <CardContent className="flex flex-col gap-4 p-5">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <span className={`${accessibleMode ? "text-base" : "text-xs"} font-semibold uppercase tracking-wide text-primary`}>
                          Pregunta {i + 1} · {accessibleMode ? "Selecciona una opción" : TYPE_LABEL[q.type]}
                        </span>
                        <p className={`mt-1 whitespace-pre-line font-semibold ${largeText ? "text-2xl leading-relaxed" : ""}`}>{text}</p>
                      </div>
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label="Leer en voz alta"
                        onClick={() => speak(`${q.prompt}. ${q.options?.join(". ") ?? ""}`)}
                      >
                        🔊
                      </Button>
                    </div>
                    {q.image_url ? (
                      <img
                        src={q.image_url}
                        alt={`Imagen para la pregunta ${i + 1}`}
                        className="mx-auto max-h-80 rounded-lg border object-contain"
                      />
                    ) : diagram ? (
                      accessibleMode ? (
                        <div className="grid gap-2" role="img" aria-label={`Diagrama de la pregunta ${i + 1}`}>
                          {diagram.split("\n").filter((line) => line.trim()).map((line, lineIndex) => {
                            const blockColors = ["border-amber-400 bg-amber-100 text-amber-950", "border-sky-400 bg-sky-100 text-sky-950", "border-emerald-400 bg-emerald-100 text-emerald-950", "border-violet-400 bg-violet-100 text-violet-950"];
                            return <div key={`${lineIndex}-${line}`} className={`rounded-xl border-2 px-4 py-3 font-semibold ${blockColors[lineIndex % blockColors.length]}`}>{line}</div>;
                          })}
                        </div>
                      ) : (
                        <div className="code-block" role="img" aria-label={`Diagrama de la pregunta ${i + 1}`}>
                          {diagram}
                        </div>
                      )
                    ) : null}

                    {q.options ? (
                      <div className={`flex flex-col ${accessibleMode ? "gap-4" : "gap-2"}`} role="radiogroup">
                        {q.options.map((opt, optionIndex) => {
                          const selected = answers[q.id] === opt;
                          const symbols = ["●", "▲", "■", "◆"];
                          const colors = ["text-blue-600", "text-emerald-600", "text-amber-600", "text-purple-600"];
                          return (
                            <button
                              key={opt}
                              type="button"
                              role="radio"
                              aria-checked={selected}
                              onClick={() => setAnswer(q.id, opt)}
                              className={`min-h-12 rounded-lg border-2 px-4 py-3 text-left transition-colors ${accessibleMode ? "min-h-20 text-xl leading-relaxed" : largeText ? "min-h-16 text-xl leading-relaxed" : ""} ${selected ? "border-primary bg-primary/10 font-semibold" : "border-border bg-card hover:border-primary/50"}`}
                            >
                              {accessibleMode && <span className={`mr-3 text-2xl ${colors[optionIndex % colors.length]}`} aria-hidden="true">{symbols[optionIndex % symbols.length]}</span>}
                              {opt}
                            </button>
                          );
                        })}
                      </div>
                    ) : q.type === "complete" ? (
                      <Input
                        value={answers[q.id] ?? ""}
                        onChange={(e) => setAnswer(q.id, e.target.value)}
                        placeholder="Escribe la palabra que falta"
                        className="h-12 text-base"
                        aria-label={`Respuesta pregunta ${i + 1}`}
                      />
                    ) : (
                      <Textarea
                        value={answers[q.id] ?? ""}
                        onChange={(e) => setAnswer(q.id, e.target.value)}
                        placeholder="Escribe tu respuesta con tus propias palabras"
                        rows={4}
                        className="text-base"
                        aria-label={`Respuesta pregunta ${i + 1}`}
                      />
                    )}
                  </CardContent>
                </Card>
              </li>
            );
          })}
        </ol>

        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-card p-3">
          <Button type="button" variant="outline" disabled={questionIndex === 0} onClick={() => setQuestionIndex((index) => Math.max(0, index - 1))}>Anterior</Button>
          <span className="text-center font-semibold">Pregunta {questionIndex + 1} de {questions.length}</span>
          {questionIndex < questions.length - 1 ? (
            <Button type="button" onClick={() => setQuestionIndex((index) => Math.min(questions.length - 1, index + 1))}>Siguiente</Button>
          ) : (
            <Button
              type="button"
              size="lg"
              className="text-lg"
              disabled={submitting}
              onClick={() => {
                if (answered < questions.length && !confirm(`Te faltan ${questions.length - answered} preguntas. Quedarán sin puntaje. ¿Finalizar y enviar de todas formas?`)) return;
                doSubmit();
              }}
            >
              {submitting ? "Enviando…" : "Finalizar y enviar"}
            </Button>
          )}
        </div>
        <p className="mt-3 text-center text-sm text-muted-foreground">Puedes volver a las preguntas anteriores antes de finalizar. Las respuestas sin completar reciben 0 puntos.</p>
      </main>
    </div>
  );
}
