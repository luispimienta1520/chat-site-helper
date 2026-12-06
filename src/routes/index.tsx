import { createFileRoute } from "@tanstack/react-router";
import { SpaceHero, SpaceCards } from "@/components/space-visuals";
import { LearningShell } from "@/components/learning-shell";
import { spaceHead } from "@/lib/learning-spaces";

export const Route = createFileRoute("/")({
  head: () => spaceHead("Inicio", "Mi Aula Virtual: preescolar y básica primaria, bachillerato y cursos técnicos de sistemas y programación."),
  component: Home,
});

function Home() {
  return <LearningShell>
    <SpaceHero home title="Mi Aula Virtual" description="Un espacio para aprender y crear en cada etapa de tu formación." />
    <section aria-labelledby="spaces-title" className="pt-8">
      <div className="mb-6 flex flex-wrap items-baseline justify-between gap-2"><div><p className="text-xs font-bold uppercase text-primary">Elige tu camino</p><h2 id="spaces-title" className="mt-2 font-display text-2xl font-bold">Espacios de aprendizaje</h2></div><span className="text-sm text-muted-foreground">Tres caminos, una misma aula</span></div>
      <SpaceCards />
    </section>
  </LearningShell>;
}
