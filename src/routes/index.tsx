import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { getExamCourses, getExamStudents, studentLogin } from "@/lib/exam.functions";
import mascot from "@/assets/mascot.png";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Quiz de Programación 4.º Periodo — River International School" },
      { name: "description", content: "Ingresa con la contraseña del examen y selecciona tu curso y nombre." },
      { property: "og:title", content: "Quiz de Programación 4.º Periodo — River International School" },
      { property: "og:description", content: "Ingresa con la contraseña del examen y selecciona tu curso y nombre." },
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
  const [students, setStudents] = useState<Array<{ id: string; full_name: string }>>([]);
  const [courseId, setCourseId] = useState("");
  const [studentId, setStudentId] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const getCourses = useServerFn(getExamCourses);
  const getStudents = useServerFn(getExamStudents);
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
      if (!courseId || !studentId) throw new Error("Selecciona tu curso y tu nombre.");
      const result = await login({ data: { examPassword, courseId, studentId } });
      sessionStorage.setItem(
        "quiz_student",
        JSON.stringify({
          studentId: result.studentId,
          studentToken: result.studentToken,
          fullName: result.fullName,
          courseName: result.courseName,
          grade: result.grade,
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

  async function handleCourseChange(nextCourseId: string) {
    setCourseId(nextCourseId);
    setStudentId("");
    setStudents([]);
    setError("");
    if (!nextCourseId) return;
    setLoading(true);
    try {
      const courseStudents = await getStudents({ data: { examPassword, courseId: nextCourseId } });
      setStudents(courseStudents);
      if (courseStudents.length === 0) setError("Este curso todavía no tiene estudiantes cargados.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo cargar la lista del curso.");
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
          <h1 className="mt-1 text-3xl font-bold text-foreground">Quiz de Programación 4.º Periodo</h1>
          <p className="mt-1 text-muted-foreground">Programación · Profesor: Luis Pimienta · 4.º periodo</p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Ingreso de estudiantes</CardTitle>
            <CardDescription>
              Ingresa la contraseña del examen. Después selecciona tu curso y tu nombre.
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
                    Curso
                    <select
                      value={courseId}
                      onChange={(e) => void handleCourseChange(e.target.value)}
                      className="h-14 rounded-md border border-input bg-background px-4 text-base"
                      required
                    >
                      <option value="">Selecciona tu curso</option>
                      {courses.map((course) => (
                        <option key={course.id} value={course.id}>{course.name}</option>
                      ))}
                    </select>
                  </label>
                  <label className="flex flex-col gap-2 text-sm font-medium">
                    Nombre del estudiante
                    <select
                      value={studentId}
                      onChange={(e) => setStudentId(e.target.value)}
                      className="h-14 rounded-md border border-input bg-background px-4 text-base"
                      disabled={!courseId || students.length === 0}
                      required
                    >
                      <option value="">Selecciona tu nombre</option>
                      {students.map((student) => (
                        <option key={student.id} value={student.id}>{student.full_name}</option>
                      ))}
                    </select>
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
