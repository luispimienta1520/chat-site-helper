import { createFileRoute, Link, Outlet } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";
import { LearningShell } from "@/components/learning-shell";
import { Button } from "@/components/ui/button";
import { primaryLevels, spaceHead } from "@/lib/learning-spaces";

export const Route = createFileRoute("/primaria")({
  head: () => spaceHead("Preescolar y básica primaria", "Espacio de aprendizaje de tecnología para preescolar y los grados primero a quinto de básica primaria."),
  component: () => <Outlet />,
});

export function PrimaryCatalog() {
  return <LearningShell>
    <p className="text-sm font-bold uppercase text-success">Explorar y descubrir</p>
    <h1 className="mt-3 font-display text-3xl font-extrabold sm:text-4xl">Preescolar y básica primaria</h1>
    <p className="mt-4 max-w-2xl text-muted-foreground">Aprendizaje, creatividad y primeros pasos con la tecnología.</p>
    <div className="mt-9 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {primaryLevels.map((level) => <article key={level.id} className="flex flex-col rounded-lg border border-border bg-card p-6">
        <span className="mb-6 font-display text-3xl font-bold text-success">{level.mark}</span>
        <h2 className="font-display text-xl font-bold">{level.name}</h2>
        <p className="mt-2 text-sm leading-6 text-muted-foreground">{level.description}</p>
        <p className="mt-4 text-xs font-semibold text-muted-foreground">Contenido pendiente</p>
        <Button asChild variant="outline" className="mt-5"><Link to="/primaria/$nivel" params={{ nivel: level.id }}>Ver nivel<ArrowRight /></Link></Button>
      </article>)}
    </div>
  </LearningShell>;
}
