import type { ReactNode } from "react";
import { Link, useLocation } from "@tanstack/react-router";
import { ArrowLeft, GraduationCap, Home } from "lucide-react";
import { Button } from "@/components/ui/button";
import mascot from "@/assets/mascot.png";

export function LearningShell({ children }: { children: ReactNode }) {
  const isHome = useLocation().pathname === "/";
  return <div className="learning-spaces min-h-screen bg-background text-foreground">
    <header className="sticky top-0 z-30 border-b border-border bg-card/95 backdrop-blur">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-5 py-4 sm:px-8">
        <Link to="/" className="flex items-center gap-3 font-display font-bold"><img src={mascot} alt="" className="size-11 object-contain" />Mi Aula Virtual</Link>
        <Button asChild variant="outline"><Link to="/auth"><GraduationCap />Acceso docente</Link></Button>
      </div>
      <nav aria-label="Espacios educativos" className="mx-auto flex max-w-7xl gap-1 overflow-x-auto px-4 pb-3 sm:px-7">
        {([{ to: "/", label: "Inicio" }, { to: "/primaria", label: "Preescolar y primaria" }, { to: "/bachillerato", label: "Bachillerato" }, { to: "/tecnico", label: "Formación técnica" }] as const).map((item) => <Button asChild variant="ghost" key={item.to} className="h-auto min-h-10 shrink-0 whitespace-nowrap text-left"><Link to={item.to} activeProps={{ className: "bg-secondary text-primary" }} activeOptions={{ exact: item.to === "/" }}>{item.label}</Link></Button>)}
      </nav>
    </header>
    <main className="mx-auto max-w-7xl px-5 pb-8 pt-5 sm:px-8">{!isHome && <Button asChild variant="outline" className="mb-5"><Link to="/"><Home />Volver al inicio</Link></Button>}{children}</main>
    <footer className="mx-auto mt-6 max-w-7xl border-t border-border px-5 py-6 text-sm text-muted-foreground sm:px-8">Mi Aula Virtual · Profesor Luis Pimienta</footer>
  </div>;
}

export function PendingCurriculum({ title }: { title: string }) {
  return <section className="mt-10 border-t border-border py-8">
    <h2 className="font-display text-xl font-bold">Contenido de {title}</h2>
    <div className="mt-5 grid gap-6 sm:grid-cols-3">
      {["Lecciones", "Actividades prácticas", "Evaluaciones"].map((name) => <div key={name} className="border-l-2 border-border pl-4"><h3 className="font-bold">{name}</h3><p className="mt-2 text-sm text-muted-foreground">Pendientes de programación docente.</p></div>)}
    </div>
  </section>;
}

export function BackToSpace({ technical = false }: { technical?: boolean }) {
  return <Button asChild variant="ghost" className="mb-6 -ml-3"><Link to={technical ? "/tecnico" : "/primaria"}><ArrowLeft />{technical ? "Todos los cursos técnicos" : "Todos los niveles"}</Link></Button>;
}