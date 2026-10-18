import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { getResult } from "@/lib/exam.functions";
import { readStudentSession } from "@/lib/student-session";
import mascot from "@/assets/mascot.png";

export const Route = createFileRoute("/resultado")({
  head: () => ({
    meta: [
      { title: "Mi resultado — Quiz de Programación" },
      { name: "description", content: "Consulta tu nota y la revisión de cada pregunta." },
      { property: "og:title", content: "Mi resultado — Quiz de Programación" },
      { property: "og:description", content: "Nota y revisión del examen." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: ResultPage,
});

type Result = Awaited<ReturnType<typeof getResult>>;

function ResultPage() {
  const navigate = useNavigate();
  const fetchResult = useServerFn(getResult);
  const [result, setResult] = useState<Result | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    const s = readStudentSession();
    if (!s) {
      navigate({ to: "/" });
      return;
    }
    fetchResult({ data: s })
      .then(setResult)
      .catch((err) => setError(err instanceof Error ? err.message : "Error"));
  }, []);

  if (error) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 px-4 text-center">
        <p className="text-lg font-semibold">{error}</p>
        <Button onClick={() => navigate({ to: "/" })}>Volver al inicio</Button>
      </div>
    );
  }
  if (!result) return <div className="flex min-h-screen items-center justify-center">Cargando…</div>;

  const correct = result.review.filter((r) => r.correct).length;
  const elapsedSeconds = Math.max(
    0,
    Math.round((new Date(result.submittedAt ?? result.startedAt).getTime() - new Date(result.startedAt).getTime()) / 1000),
  );
  const tabLeaves = result.events.filter((event) => event.event_type === "tab_hidden").length;
  const fullscreenExits = result.events.filter((event) => event.event_type === "fullscreen_exit").length;
  const durationLabel = `${Math.floor(elapsedSeconds / 60)} min ${String(elapsedSeconds % 60).padStart(2, "0")} s`;

  return (
    <main className="mx-auto max-w-3xl px-4 py-8">
      <Card className="mb-8 overflow-hidden">
        <CardContent className="flex flex-col items-center gap-2 bg-secondary p-8 text-center">
          <img src={mascot} alt="" width={90} height={90} />
          <p className="text-lg font-semibold">{result.fullName} · {result.courseName}</p>
          <p className="text-sm font-semibold uppercase tracking-wide text-secondary-foreground">Tu nota final</p>
          <p className="font-display text-6xl font-extrabold text-primary">{Number(result.score).toFixed(1)} <span className="text-2xl">/ 10</span></p>
          <p className="text-secondary-foreground">
            {correct} de {result.review.length} respuestas correctas · escala de 1 a 10
          </p>
          <div className="mt-3 grid w-full max-w-md grid-cols-1 gap-2 text-sm text-secondary-foreground sm:grid-cols-3">
            <p><strong>Estudiante:</strong> {result.fullName}</p>
            <p><strong>Curso:</strong> {result.courseName}</p>
            <p><strong>Duración:</strong> {durationLabel}</p>
          </div>
          <div className="mt-2 grid w-full max-w-md grid-cols-1 gap-1 text-sm text-secondary-foreground sm:grid-cols-2">
            <p><strong>Salidas de la pestaña:</strong> {tabLeaves}</p>
            <p><strong>Salidas de pantalla completa:</strong> {fullscreenExits}</p>
          </div>
          {result.autoSubmitted && (
            <p className="text-sm text-muted-foreground">Entregado automáticamente al terminar el tiempo.</p>
          )}
        </CardContent>
      </Card>

      <h2 className="mb-4 text-xl font-bold">Revisión de tus respuestas</h2>
      <ol className="flex flex-col gap-4">
        {result.review.map((r, i) => (
          <li key={r.id}>
            <Card className={`border-l-4 ${r.correct ? "border-l-success" : "border-l-destructive"}`}>
              <CardContent className="flex flex-col gap-2 p-5">
                <div className="flex items-start justify-between gap-3">
                  <p className="whitespace-pre-line font-semibold">
                    {i + 1}. {r.prompt}
                  </p>
                {r.image_url && <img src={r.image_url} alt={`Imagen de la pregunta ${i + 1}`} className="max-h-72 rounded-lg border object-contain" />}
                  <span
                    className={`shrink-0 rounded-full px-3 py-1 text-sm font-bold ${r.correct ? "bg-success text-success-foreground" : "bg-destructive text-destructive-foreground"}`}
                  >
                    {r.correct ? "✓ Correcta" : "✗ Incorrecta"}
                  </span>
                </div>
                <p>
                  <span className="text-muted-foreground">Tu respuesta: </span>
                  {r.given || <em className="text-muted-foreground">Sin responder</em>}
                </p>
                {!r.correct && r.type !== "open" && (
                  <p>
                    <span className="text-muted-foreground">Respuesta correcta: </span>
                    <strong>{r.correctAnswer?.split("|")[0]}</strong>
                  </p>
                )}
                {r.type === "open" && (
                  <p className="text-sm text-muted-foreground">Respuesta esperada: {r.correctAnswer}</p>
                )}
                {r.explanation && <p className="rounded-md bg-muted px-3 py-2 text-sm">{r.explanation}</p>}
              </CardContent>
            </Card>
          </li>
        ))}
      </ol>
      <div className="mt-8 flex justify-center">
        <Button
          variant="outline"
          onClick={() => {
            sessionStorage.removeItem("quiz_student");
            navigate({ to: "/" });
          }}
        >
          Salir
        </Button>
      </div>
    </main>
  );
}
