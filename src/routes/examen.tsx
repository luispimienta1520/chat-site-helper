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
  type: "multiple" | "complete" | "open" | "image";
  prompt: string;
  options: string[] | null;
}

const TYPE_LABEL: Record<Q["type"], string> = {
  multiple: "Selección múltiple",
  complete: "Completar",
  open: "Responde con tus palabras",
  image: "Analiza el diagrama",
};

function splitPrompt(prompt: string): { text: string; diagram: string | null } {
  // Image questions: diagram between first line and the final question line
  const lines = prompt.split("\n");
  if (lines.length < 3) return { text: prompt, diagram: null };
  const first = lines[0];
  const last = lines[lines.length - 1];
  const middle = lines.slice(1, -1).join("\n").trim();
  return { text: `${first}\n${last}`, diagram: middle || null };
}

function ExamPage() {
  const navigate = useNavigate();
  const [session, setSession] = useState<StudentSession | null>(null);
  const [questions, setQuestions] = useState<Q[]>([]);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [attemptId, setAttemptId] = useState("");
  const [deadline, setDeadline] = useState<number>(0);
  const [remaining, setRemaining] = useState<number>(0);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [largeText, setLargeText] = useState(false);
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
    setLargeText(localStorage.getItem("quiz_large_text") === "1");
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
      if (left === 0) doSubmit();
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [deadline, doSubmit]);

  // Autosave every 20s
  useEffect(() => {
    if (!session || !attemptId) return;
    const id = setInterval(() => {
      if (!submittedRef.current) save({ data: { ...session, attemptId, answers: answersRef.current } }).catch(() => {});
    }, 20000);
    return () => clearInterval(id);
  }, [session, attemptId]);

  // Visibility events
  useEffect(() => {
    if (!session || !attemptId) return;
    const onVis = () => {
      logEvent({
        data: { ...session, attemptId, eventType: document.hidden ? "tab_hidden" : "tab_visible" },
      }).catch(() => {});
    };
    document.addEventListener("visibilitychange", onVis);
    return () => document.removeEventListener("visibilitychange", onVis);
  }, [session, attemptId]);

  function setAnswer(id: string, value: string) {
    setAnswers((prev) => ({ ...prev, [id]: value }));
  }

  function toggleLarge() {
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
            <span className="text-sm font-medium text-muted-foreground">
              {answered}/{questions.length} respondidas
            </span>
          </div>
          <div
            className={`rounded-full px-4 py-1.5 font-display text-lg font-bold tabular-nums ${lowTime ? "bg-destructive text-destructive-foreground" : "bg-secondary text-secondary-foreground"}`}
            aria-live="polite"
            aria-label={`Tiempo restante ${mins} minutos ${secs} segundos`}
          >
            {String(mins).padStart(2, "0")}:{String(secs).padStart(2, "0")}
          </div>
          <Button variant="outline" size="sm" onClick={toggleLarge} aria-pressed={largeText}>
            {largeText ? "Letra normal" : "Letra grande"}
          </Button>
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-4 py-6">
        <p className="mb-6 rounded-lg bg-muted px-4 py-3 text-sm">
          Tienes 30 minutos. Tus respuestas se guardan solas. Usa el botón 🔊 para escuchar una pregunta.
          Al terminar el tiempo, el examen se entrega automáticamente.
        </p>

        <ol className="flex flex-col gap-6">
          {questions.map((q, i) => {
            const { text, diagram } = q.type === "image" ? splitPrompt(q.prompt) : { text: q.prompt, diagram: null };
            return (
              <li key={q.id}>
                <Card>
                  <CardContent className="flex flex-col gap-4 p-5">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <span className="text-xs font-semibold uppercase tracking-wide text-primary">
                          Pregunta {i + 1} · {TYPE_LABEL[q.type]}
                        </span>
                        <p className="mt-1 whitespace-pre-line font-semibold">{text}</p>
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
                    {diagram && <div className="code-block">{diagram}</div>}

                    {q.options ? (
                      <div className="flex flex-col gap-2" role="radiogroup">
                        {q.options.map((opt) => {
                          const selected = answers[q.id] === opt;
                          return (
                            <button
                              key={opt}
                              type="button"
                              role="radio"
                              aria-checked={selected}
                              onClick={() => setAnswer(q.id, opt)}
                              className={`min-h-12 rounded-lg border-2 px-4 py-3 text-left transition-colors ${selected ? "border-primary bg-primary/10 font-semibold" : "border-border bg-card hover:border-primary/50"}`}
                            >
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

        <div className="mt-8 flex flex-col items-center gap-3">
          <p className="text-sm text-muted-foreground">
            Revisa tus respuestas. Solo puedes entregar una vez.
          </p>
          <Button
            size="lg"
            className="h-14 w-full max-w-sm text-lg"
            disabled={submitting}
            onClick={() => {
              if (answered < questions.length && !confirm(`Te faltan ${questions.length - answered} preguntas. ¿Entregar de todas formas?`)) return;
              doSubmit();
            }}
          >
            {submitting ? "Entregando…" : "Entregar examen"}
          </Button>
        </div>
      </main>
    </div>
  );
}
