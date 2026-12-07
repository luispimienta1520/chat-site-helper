import { BookOpen, CalendarDays, Users } from "lucide-react";
import { primaryGradeCourses } from "@/lib/learning-spaces";

export function PrimaryGradeCourses({ levelId }: { levelId: string }) {
  const courses = primaryGradeCourses(levelId);
  return <section className="mt-9 space-y-6" aria-labelledby="primary-courses-heading">
    <div><p className="text-xs font-bold uppercase text-primary">Organización del año escolar</p><h2 id="primary-courses-heading" className="mt-2 font-display text-2xl font-bold">Cursos y periodos</h2><p className="mt-3 text-sm leading-6 text-muted-foreground">Dos cursos por grado y cuatro periodos. Los nombres y contenidos se asignarán después.</p></div>
    {courses.map((course) => <section key={course.name} aria-labelledby={`course-${course.name}`} className="overflow-hidden rounded-lg border border-border bg-card">
      <div className="flex items-center justify-between gap-3 border-b border-border bg-primary/10 px-5 py-5 sm:px-6"><div className="flex items-center gap-3"><span className="flex size-11 shrink-0 items-center justify-center rounded-lg bg-card text-primary"><Users className="size-6" /></span><h3 id={`course-${course.name}`} className="font-display text-xl font-bold">Curso {course.name}</h3></div><span className="text-sm font-semibold text-primary">4 periodos</span></div>
      <div className="grid gap-4 p-5 sm:grid-cols-2 sm:p-6 lg:grid-cols-4">
        {course.periods.map((period) => <article key={period} className="rounded-lg border border-border bg-background p-5">
          <div className="flex items-center justify-between gap-3"><span className="font-display text-3xl font-extrabold text-primary/50">0{period}</span><CalendarDays className="size-6 text-primary" /></div>
          <h4 className="mt-4 font-display text-lg font-bold">Periodo {period}</h4>
          <p className="mt-2 text-sm leading-6 text-muted-foreground">Nombre pendiente de asignar.</p>
          <p className="mt-4 flex items-center gap-2 border-t border-border pt-4 text-xs font-semibold text-muted-foreground"><BookOpen className="size-4 shrink-0" />Contenido pendiente</p>
        </article>)}
      </div>
    </section>)}
  </section>;
}