import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { getExamCourses, studentLogin } from "@/lib/exam.functions";
import mascot from "@/assets/mascot.png";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Quiz de Programación 4.º Periodo — River International School" },
      { name: "description", content: "Ingresa con la contraseña del examen, tu curso y tu nombre." },
      { property: "og:title", content: "Quiz de Programación 4.º Periodo — River International School" },
      { property: "og:description", content: "Ingresa con la contraseña del examen, tu curso y tu nombre." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Index,
});

function Index() {
  const [examPassword, setExamPassword] = useState("");
  const [authorized, setAuthorized] = useState(false);
  const [courses, setCourses] = useState<Array<{ id: string; name: string; grade: number }>>([]);
  const [courseName, setCourseName] = useState("");
  const [fullName, setFullName] = useState("");
  const [examCode, setExamCode] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const getCourses = useServerFn(getExamCourses);
  const login = useServerFn(studentLogin);
  const navigate = useNavigate();

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      if (!authorized) {
        const availableCourses = await getCourses({ data: { examPassword } });
        if (availableCourses.length === 0) throw new Error("Aún no hay cursos cargados. Consulta con tu profesor.");
        setCourses(availableCourses);
        setAuthorized(true);
        return;
      }
      if (!courseName.trim() || !fullName.trim()) throw new Error("Escribe tu curso y tu nombre completo.");
      const result = await login({ data: { examPassword, courseName, fullName, examCode } });
      sessionStorage.setItem(
        "quiz_student",
        JSON.stringify({
          studentId: result.studentId,
          studentToken: result.studentToken,
          fullName: result.fullName,
          courseName: result.courseName,
          grade: result.grade,
          examCode: result.examCode,
        }),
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

  const normalizedCourse = (value: string) => value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/\s+/g, "").toUpperCase();

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-background px-4 py-10">
      <div className="w-full max-w-md">
        <div className="mb-6 flex flex-col items-center text-center">
          <img src={mascot} alt="Mascota lápiz del colegio" width={140} height={140} className="mb-3" />
          <p className="text-sm font-semibold uppercase tracking-wide text-primary">River International School</p>
          <h1 className="mt-1 text-3xl font-bold text-foreground">Quiz de Programación 4.º Periodo</h1>
          <p className="mt-1 text-muted-foreground">Programación · Profesor: Luis Pimienta · 4.º periodo</p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Ingreso de estudiantes</CardTitle>
            <CardDescription>
              Ingresa la contraseña del examen. Después escribe tu curso y tu nombre completo. Si tu profesor te asignó un código especial, escríbelo.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="flex flex-col gap-4">
              <Input
                type="password"
                value={examPassword}
                onChange={(e) => setExamPassword(e.target.value)}
                placeholder="Contraseña del examen"
                aria-label="Contraseña del examen"
                className="h-14 text-center text-xl"
                autoComplete="off"
                required
              />
              {authorized && (
                <>
                  <label className="flex flex-col gap-2 text-sm font-medium">
                    Curso (por ejemplo, 6A o 10B)
                    <Input list="quiz-courses" value={courseName} onChange={(e) => setCourseName(e.target.value)} placeholder="Escribe tu curso" className="h-14 text-center text-lg" required />
                    <datalist id="quiz-courses">{courses.map((course) => <option key={course.id} value={course.name} />)}</datalist>
                    {courseName && !courses.some((course) => normalizedCourse(course.name) === normalizedCourse(courseName)) && <span className="text-xs font-normal text-muted-foreground">Escribe el curso tal como aparece en tu horario.</span>}
                  </label>
                  <label className="flex flex-col gap-2 text-sm font-medium">
                    Nombre del estudiante
                    <Input value={fullName} onChange={(e) => setFullName(e.target.value)} placeholder="Escribe tus nombres y apellidos" className="h-14 text-center text-lg" autoComplete="name" required />
                  </label>
                  <label className="flex flex-col gap-2 text-sm font-medium">
                    Código asignado por el profesor (opcional: 100, 101 o 102)
                    <Input value={examCode} onChange={(e) => setExamCode(e.target.value.replace(/[^0-9]/g, "").slice(0, 3))} inputMode="numeric" placeholder="Déjalo vacío si no te dieron uno" className="h-14 text-center text-lg tracking-widest" />
                  </label>
                </>
              )}
              {error && (
                <p role="alert" className="rounded-md bg-destructive/10 px-3 py-2 text-sm font-medium text-destructive">
                  {error}
                </p>
              )}
              <Button type="submit" size="lg" className="h-14 text-lg" disabled={loading}>
                {loading ? "Verificando…" : authorized ? "Ingresar al examen" : "Continuar"}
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
