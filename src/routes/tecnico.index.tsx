import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { LearningShell } from "@/components/learning-shell";
import { technicalCourses, spaceHead } from "@/lib/learning-spaces";
export const Route = createFileRoute("/tecnico/")({
  head: () => spaceHead("Cursos técnicos de sistemas y programación", "Ofimática, bases de datos, C++, Python y desarrollo web: explora los cursos técnicos de Mi Aula Virtual."),
  component: TechnicalCatalog,
});
function TechnicalCatalog() {
  return <LearningShell>
    <p className="text-sm font-bold uppercase text-primary">Sistemas y programación</p>
    <h1 className="mt-3 font-display text-3xl font-extrabold sm:text-4xl">Formación técnica</h1>
    <p className="mt-4 max-w-2xl text-muted-foreground">Herramientas digitales y lenguajes para construir tus propios proyectos.</p>
    <div className="mt-9 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {technicalCourses.map((course) => <article key={course.id} className="flex flex-col rounded-lg border border-border bg-card p-6">
        <span className={`mb-6 font-mono text-3xl font-bold ${course.tone === "success" ? "text-success" : course.tone === "warning" ? "text-warning-foreground" : "text-primary"}`}>{course.mark}</span>
        <h2 className="font-display text-xl font-bold">{course.name}</h2>
        <p className="mt-3 text-sm leading-6 text-muted-foreground">{course.description}</p>
        <p className="mt-4 text-xs font-semibold text-primary">{course.tools.join(" · ")}</p>
        <p className="mb-5 mt-3 text-xs text-muted-foreground">Contenido pendiente</p>
        <Button asChild variant="outline" className="mt-auto"><Link to="/tecnico/$curso" params={{ curso: course.id }}>Ver curso<ArrowRight /></Link></Button>
      </article>)}
    </div>
  </LearningShell>;
}
