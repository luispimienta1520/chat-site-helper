import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, Database, Code2 } from "lucide-react";
import { SpaceHero, CourseLogo } from "@/components/space-visuals";
import { Button } from "@/components/ui/button";
import { LearningShell } from "@/components/learning-shell";
import { technicalCourses, spaceHead } from "@/lib/learning-spaces";
export const Route = createFileRoute("/tecnico/")({
  head: () => spaceHead("Cursos técnicos de sistemas y programación", "Ofimática, bases de datos, C++, Python y desarrollo web: explora los cursos técnicos de Mi Aula Virtual."),
  component: TechnicalCatalog,
});
function TechnicalCatalog() {
  return <LearningShell>
    <SpaceHero technical title="Formación técnica" description="Herramientas digitales y lenguajes para construir tus propios proyectos." />
    <div className="mb-6 mt-8 flex flex-wrap items-end justify-between gap-3"><div><p className="text-xs font-bold uppercase text-primary">Tu próxima habilidad</p><h2 className="mt-2 font-display text-2xl font-bold">Cursos de sistemas y programación</h2></div><p className="text-sm text-muted-foreground">5 cursos · Contenido en preparación</p></div>
    <div className="mt-9 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {technicalCourses.map((course) => <article key={course.id} className="space-item flex flex-col overflow-hidden rounded-lg border border-border bg-card">
        <div className={`flex h-28 items-center justify-between px-5 ${course.tone === "warning" ? "bg-accent/25" : course.tone === "success" ? "bg-success/10" : "bg-primary/10"}`}><div className="flex gap-3">{course.id === "bases-de-datos" ? <Database className="size-12 text-brand-green" /> : course.tools.map((tool) => <CourseLogo key={tool} name={tool} large />)}</div><Code2 className="size-6 text-muted-foreground/60" /></div>
        <div className="flex flex-1 flex-col p-5">
        <h2 className="font-display text-xl font-bold">{course.name}</h2>
        <p className="mt-3 text-sm leading-6 text-muted-foreground">{course.description}</p>
        <p className="mt-4 text-xs font-semibold text-primary">{course.tools.join(" · ")}</p>
        <p className="mb-5 mt-3 text-xs text-muted-foreground">Contenido pendiente</p>
        <Button asChild variant="outline" className="mt-auto"><Link to="/tecnico/$curso" params={{ curso: course.id }}>Ver curso<ArrowRight /></Link></Button></div>
      </article>)}
    </div>
  </LearningShell>;
}
