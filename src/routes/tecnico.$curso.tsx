import { createFileRoute, notFound } from "@tanstack/react-router";
import { BackToSpace, LearningShell, PendingCurriculum } from "@/components/learning-shell";
import { technicalCourses, spaceHead } from "@/lib/learning-spaces";
export const Route = createFileRoute("/tecnico/$curso")({
  loader: ({ params }) => {
    const course = technicalCourses.find((item) => item.id === params.curso);
    if (!course) throw notFound();
    return course;
  },
  head: ({ loaderData }) => spaceHead(loaderData?.name ?? "Curso técnico", loaderData?.description ?? "Formación técnica de Mi Aula Virtual."),
  component: TechnicalCourse,
});
function TechnicalCourse() {
  const course = Route.useLoaderData();
  return <LearningShell><BackToSpace technical /><p className="text-sm font-bold uppercase text-primary">Formación técnica · Sistemas y programación</p><h1 className="mt-3 font-display text-3xl font-extrabold">{course.name}</h1><p className="mt-4 max-w-2xl text-muted-foreground">{course.description}</p><p className="mt-5 font-mono font-bold text-primary">{course.tools.join(" · ")}</p><PendingCurriculum title={course.name} /></LearningShell>;
}
