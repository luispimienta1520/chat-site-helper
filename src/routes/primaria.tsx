import { createFileRoute, Link, Outlet } from "@tanstack/react-router";
import { ArrowRight, Blocks, BookOpen, Sparkles } from "lucide-react";
import { LearningShell } from "@/components/learning-shell";
import { SpaceHero } from "@/components/space-visuals";
import { Button } from "@/components/ui/button";
import { primaryGradeCourses, primaryLevels, spaceHead } from "@/lib/learning-spaces";

export const Route = createFileRoute("/primaria")({
  head: () => spaceHead("Preescolar y básica primaria", "Espacio de aprendizaje de tecnología para preescolar y los grados primero a quinto de básica primaria."),
  component: () => <Outlet />,
});

export function PrimaryCatalog() {
  return <LearningShell>
    <SpaceHero title="Preescolar y básica primaria" description="Aprendizaje, creatividad y primeros pasos con la tecnología." />
    <div className="mb-6 mt-8 flex flex-wrap items-end justify-between gap-3"><div><p className="text-xs font-bold uppercase text-primary">Tu espacio de aprendizaje</p><h2 className="mt-2 font-display text-2xl font-bold">Nuestros niveles</h2></div><p className="text-sm text-muted-foreground">Preescolar y cinco grados de primaria</p></div>
    <div className="mt-9 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {primaryLevels.map((level) => <article key={level.id} className="space-item flex flex-col overflow-hidden rounded-lg border border-border bg-card">
        <div className={`flex h-28 items-center justify-between px-6 ${level.id === "preescolar" ? "bg-accent/30 text-accent-foreground" : "bg-primary/10 text-primary"}`}><span className="font-display text-4xl font-extrabold">{level.mark}</span>{level.id === "preescolar" ? <Blocks className="size-12" /> : <BookOpen className="size-12" />}</div><div className="flex flex-1 flex-col p-5">
        <h2 className="font-display text-xl font-bold">{level.name}</h2>
        <p className="mt-2 text-sm leading-6 text-muted-foreground">{level.description}</p>
        {level.id !== "preescolar" && <p className="mt-3 text-sm font-bold text-primary">{primaryGradeCourses(level.id).map((course) => course.name).join(" · ")} · 4 periodos</p>}
        <p className="mt-4 flex items-center gap-2 text-xs font-semibold text-muted-foreground"><Sparkles className="size-3.5" />Contenido pendiente</p>
        <Button asChild variant="outline" className="mt-5"><Link to="/primaria/$nivel" params={{ nivel: level.id }}>Ver nivel<ArrowRight /></Link></Button></div>
      </article>)}
    </div>
  </LearningShell>;
}
