import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, Blocks, Code2, GraduationCap } from "lucide-react";
import mascot from "@/assets/mascot.png";
import { Button } from "@/components/ui/button";
import { LearningShell } from "@/components/learning-shell";
import { spaceHead } from "@/lib/learning-spaces";

export const Route = createFileRoute("/")({
  head: () => spaceHead("Inicio", "Mi Aula Virtual: preescolar y básica primaria, bachillerato y cursos técnicos de sistemas y programación."),
  component: Home,
});

function Home() {
  return <LearningShell>
    <section className="relative flex min-h-64 items-center border-b border-border pb-10 lg:min-h-72">
      <div className="relative z-10 max-w-2xl pr-16 sm:pr-28 lg:pr-0">
        <p className="mb-4 text-sm font-bold uppercase text-primary">Tecnología · Sistemas · Programación</p>
        <h1 className="font-display text-4xl font-extrabold leading-tight sm:text-5xl">Mi Aula Virtual</h1>
        <p className="mt-5 max-w-lg text-lg leading-7 text-muted-foreground">Un espacio para aprender y crear en cada etapa de tu formación.</p>
        <p className="mt-5 text-sm font-bold text-primary">Profesor Luis Pimienta</p>
      </div>
      <img src={mascot} alt="Mascota original del lápiz de Mi Aula Virtual" className="absolute right-0 top-8 h-28 w-20 object-contain sm:right-3 sm:h-44 sm:w-32 lg:top-0 lg:h-64 lg:w-56" />
    </section>
    <section aria-labelledby="spaces-title" className="pt-8">
      <div className="mb-6 flex flex-wrap items-baseline justify-between gap-2"><h2 id="spaces-title" className="font-display text-2xl font-bold">Espacios de aprendizaje</h2><span className="text-sm text-muted-foreground">Tres caminos, una misma aula</span></div>
      <div className="grid gap-5 md:grid-cols-3">
        <article className="flex flex-col rounded-lg border border-border bg-card p-6">
          <Blocks aria-hidden="true" className="mb-6 size-10 text-success" />
          <p className="text-xs font-bold uppercase text-success">Explorar y descubrir</p>
          <h3 className="mt-2 font-display text-xl font-bold">Preescolar y básica primaria</h3>
          <p className="mt-3 text-sm leading-6 text-muted-foreground">Preescolar y grados 1.º a 5.º.</p>
          <Button asChild variant="outline" className="mt-6 w-full"><Link to="/primaria">Entrar al espacio<ArrowRight /></Link></Button>
        </article>
        <article className="flex flex-col rounded-lg border border-primary/40 bg-card p-6">
          <GraduationCap aria-hidden="true" className="mb-6 size-10 text-primary" />
          <p className="text-xs font-bold uppercase text-primary">Aprender y crear</p>
          <h3 className="mt-2 font-display text-xl font-bold">Bachillerato</h3>
          <p className="mt-3 text-sm leading-6 text-muted-foreground">Grados 6.º a 11.º · Lecciones y actividades por periodo.</p>
          <Button asChild className="mt-auto w-full"><Link to="/bachillerato">Entrar al aula<ArrowRight /></Link></Button>
        </article>
        <article className="flex flex-col rounded-lg border border-border bg-card p-6">
          <Code2 aria-hidden="true" className="mb-6 size-10 text-warning-foreground" />
          <p className="text-xs font-bold uppercase text-warning-foreground">Desarrollar y construir</p>
          <h3 className="mt-2 font-display text-xl font-bold">Formación técnica</h3>
          <p className="mt-3 text-sm leading-6 text-muted-foreground">Ofimática, bases de datos, C++, Python y desarrollo web.</p>
          <Button asChild variant="outline" className="mt-auto w-full"><Link to="/tecnico">Ver cursos<ArrowRight /></Link></Button>
        </article>
      </div>
    </section>
  </LearningShell>;
}
