import { useState } from "react";
import { CalendarClock, ClipboardList, Save } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { supabase } from "@/integrations/supabase/client";
import { QUIZ_PERIODS, gradeQuizTargets, colombiaInput, colombiaTimestamp, type QuizCourse, type QuizAssessment, type QuizTemplate } from "@/lib/quiz-controls";

type Props = {
  courses: QuizCourse[];
  templates: QuizTemplate[];
  assessments: QuizAssessment[];
  onMessage: (message: string) => void;
  onRefresh: () => Promise<void>;
  onConfigure: (grade: number, period: number) => void;
};

export function GradeQuizzes({ courses, templates, assessments, onMessage, onRefresh, onConfigure }: Props) {
  const [drafts, setDrafts] = useState<Record<string, { opensAt: string; dueAt: string }>>({});
  const [busy, setBusy] = useState<string | null>(null);

  async function updateGrade(grade: number, period: number, enabled: boolean | null) {
    const key = `${grade}-${period}`;
    const targets = gradeQuizTargets(grade, period, courses, templates, assessments);
    if (!targets.length) return;
    const first = targets[0];
    const schedule = drafts[key] ?? { opensAt: colombiaInput(first?.opens_at ?? null), dueAt: colombiaInput(first?.due_at ?? null) };
    if (enabled !== false && (!schedule.opensAt || !schedule.dueAt || Date.parse(colombiaTimestamp(schedule.dueAt)) <= Date.parse(colombiaTimestamp(schedule.opensAt)))) {
      onMessage("Selecciona una apertura y un cierre posterior para el quiz.");
      return;
    }
    setBusy(key);
    try {
      const values = enabled === false ? { enabled: false } : {
        opens_at: colombiaTimestamp(schedule.opensAt), due_at: colombiaTimestamp(schedule.dueAt),
        ...(enabled === true ? { enabled: true } : {}),
      };
      const { data, error } = await supabase.from("course_assessments").update(values).in("id", targets.map((target) => target.id)).select("id");
      if (error) throw error;
      if (data?.length !== targets.length) throw new Error("No se actualizaron todos los cursos. Actualiza el panel e inténtalo de nuevo.");
      onMessage(`Quiz del periodo ${period} de ${grade}º: ${enabled === null ? "calendario guardado" : enabled ? "habilitado" : "deshabilitado"} para todos los cursos del grado.`);
      await onRefresh();
    } catch (error) {
      onMessage(error instanceof Error ? error.message : "No se pudo actualizar el quiz. Habilita primero el periodo en todos los cursos del grado y comprueba su contenido.");
    } finally { setBusy(null); }
  }

  return <section aria-labelledby="grade-quizzes-title" className="space-y-8">
    <div><h2 id="grade-quizzes-title" className="text-2xl font-bold">Quizzes por grado y periodo</h2></div>
    {[6, 7, 8, 9, 10, 11].map((grade) => {
      const gradeCourses = courses.filter((course) => course.grade === grade);
      return <section key={grade} aria-labelledby={`quiz-grade-${grade}`} className="border-t pt-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <h3 id={`quiz-grade-${grade}`} className="text-xl font-bold">Grado {grade}º</h3>
          <span className="text-sm text-muted-foreground">{gradeCourses.map((course) => course.name).join(" · ")}</span>
        </div>
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          {QUIZ_PERIODS.map((period) => {
            const key = `${grade}-${period}`;
            const targets = gradeQuizTargets(grade, period, courses, templates, assessments);
            const template = templates.find((item) => item.grade === grade && item.period === period && item.kind === "quiz");
            const allEnabled = targets.length > 0 && targets.every((item) => item.enabled);
            const anyEnabled = targets.some((item) => item.enabled);
            const first = targets[0];
            const schedule = drafts[key] ?? { opensAt: colombiaInput(first?.opens_at ?? null), dueAt: colombiaInput(first?.due_at ?? null) };
            return <article key={period} aria-label={`Quiz de ${grade}º, periodo ${period}`} className="flex min-w-0 flex-col rounded-lg border bg-card p-4">
              <div className="mb-3 flex items-center gap-2 text-primary"><ClipboardList aria-hidden="true" className="size-5" /><h4 className="font-bold">Quiz · Periodo {period}</h4></div>
              <span className={`mb-4 text-sm font-semibold ${allEnabled ? "text-success" : "text-muted-foreground"}`}>{allEnabled ? "Habilitado en todo el grado" : anyEnabled ? "Habilitado en algunos cursos" : "Deshabilitado"}</span>
              <p className="mb-4 text-sm text-muted-foreground">{template?.content_ready ? "Contenido configurado" : "Tema y preguntas pendientes"}</p>
              <div className="grid gap-3">
                <label className="grid min-w-0 gap-1 text-xs font-medium">Apertura<Input aria-label={`Apertura del quiz ${grade}º periodo ${period}`} type="datetime-local" className="min-w-0 w-full text-xs" value={schedule.opensAt} onChange={(event) => setDrafts((current) => ({ ...current, [key]: { ...schedule, opensAt: event.target.value } }))} /></label>
                <label className="grid min-w-0 gap-1 text-xs font-medium">Cierre<Input aria-label={`Cierre del quiz ${grade}º periodo ${period}`} type="datetime-local" className="min-w-0 w-full text-xs" value={schedule.dueAt} onChange={(event) => setDrafts((current) => ({ ...current, [key]: { ...schedule, dueAt: event.target.value } }))} /></label>
              </div>
              <p className="my-3 flex items-center gap-1 text-xs text-muted-foreground"><CalendarClock aria-hidden="true" className="size-3.5" /> Hora de Colombia</p>
              <div className="mt-auto grid gap-2">
                <Button variant="outline" disabled={busy !== null || !targets.length} onClick={() => void updateGrade(grade, period, null)}><Save aria-hidden="true" className="size-4" />Guardar calendario</Button>
                <Button variant="outline" onClick={() => onConfigure(grade, period)}>Configurar contenido</Button>
                <Button disabled={busy !== null || targets.length !== gradeCourses.length || !targets.length || (!anyEnabled && !template?.content_ready)} variant={anyEnabled ? "outline" : "default"} onClick={() => void updateGrade(grade, period, !anyEnabled)}>{busy === key ? "Guardando…" : anyEnabled ? "Deshabilitar grado" : "Habilitar grado"}</Button>
              </div>
            </article>;
          })}
        </div>
      </section>;
    })}
  </section>;
}