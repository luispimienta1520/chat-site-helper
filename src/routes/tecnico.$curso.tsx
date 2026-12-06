import { createFileRoute, notFound } from "@tanstack/react-router";
import { BackToSpace, LearningShell } from "@/components/learning-shell";
import { SpaceHero, CurriculumStatus, CourseLogo } from "@/components/space-visuals";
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
  return <LearningShell><BackToSpace technical /><SpaceHero technical title={course.name} description={course.description} /><section className="mt-8 border-b border-border pb-6"><h2 className="font-display text-lg font-bold">Herramientas del curso</h2><div className="mt-4 flex flex-wrap gap-6">{course.tools.map((tool) => <div key={tool} className="flex items-center gap-2"><CourseLogo name={tool} /><span className="text-sm font-semibold">{tool}</span></div>)}</div></section><CurriculumStatus title={course.name} /></LearningShell>;
}
