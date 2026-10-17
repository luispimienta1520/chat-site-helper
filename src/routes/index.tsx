import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { studentLogin } from "@/lib/exam.functions";
import mascot from "@/assets/mascot.png";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Quiz de Programación 4º Periodo — River International School" },
      { name: "description", content: "Ingresa con tu código de estudiante para presentar el examen de programación del 4º periodo." },
      { property: "og:title", content: "Quiz de Programación 4º Periodo — River International School" },
      { property: "og:description", content: "Ingresa con tu código de estudiante para presentar el examen de programación." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Index,
});

function Index() {
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const login = useServerFn(studentLogin);
  const navigate = useNavigate();

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const result = await login({ data: { accessCode: code } });
      sessionStorage.setItem(
        "quiz_student",
        JSON.stringify({ studentId: result.studentId, accessCode: code.trim().toUpperCase() }),
      );
      if (result.attempt?.submitted) {
        navigate({ to: "/resultado" });
      } else {
        navigate({ to: "/examen" });
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo ingresar.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-background px-4 py-10">
      <div className="w-full max-w-md">
        <div className="mb-6 flex flex-col items-center text-center">
          <img src={mascot} alt="Mascota lápiz del colegio" width={140} height={140} className="mb-3" />
          <p className="text-sm font-semibold uppercase tracking-wide text-primary">River International School</p>
          <h1 className="mt-1 text-3xl font-bold text-foreground">Quiz de Programación</h1>
          <p className="mt-1 text-muted-foreground">4º periodo · Profesor Luis Pimienta</p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Ingreso de estudiantes</CardTitle>
            <CardDescription>
              Escribe el código personal que te dio tu profesor. No compartas tu código con nadie.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="flex flex-col gap-4">
              <Input
                value={code}
                onChange={(e) => setCode(e.target.value.toUpperCase())}
                placeholder="Tu código, por ejemplo ABC123"
                aria-label="Código de estudiante"
                className="h-14 text-center text-xl tracking-widest"
                autoComplete="off"
                required
              />
              {error && (
                <p role="alert" className="rounded-md bg-destructive/10 px-3 py-2 text-sm font-medium text-destructive">
                  {error}
                </p>
              )}
              <Button type="submit" size="lg" className="h-14 text-lg" disabled={loading}>
                {loading ? "Verificando…" : "Ingresar"}
              </Button>
            </form>
          </CardContent>
        </Card>

        <p className="mt-6 text-center text-sm text-muted-foreground">
          ¿Eres el profesor?{" "}
          <Link to="/auth" className="font-semibold text-primary underline">
            Acceso docente
          </Link>
        </p>
      </div>
    </div>
  );
}
