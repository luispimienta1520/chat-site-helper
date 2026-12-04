import { ExternalLink, Lightbulb, Play } from "lucide-react";
import type { PortalLesson } from "@/lib/lesson-types";

export function LessonDetails({ lesson }: { lesson: PortalLesson }) {
  if (lesson.status !== "published" || !lesson.content) {
    return <p className="mt-3 text-sm leading-6 text-muted-foreground">Espacio reservado para el tema y los recursos teóricos del docente.</p>;
  }

  return (
    <div className="mt-4 space-y-4 text-left">
      <p className="text-sm leading-6 text-muted-foreground">{lesson.content}</p>

      {!!lesson.definitions?.length && (
        <div>
          <h4 className="text-xs font-extrabold uppercase tracking-wider text-primary">Definiciones cortas</h4>
          <dl className="mt-2 space-y-2">
            {lesson.definitions.map((definition) => (
              <div key={definition.term} className="rounded-lg bg-muted/70 px-3 py-2">
                <dt className="text-sm font-bold text-foreground">{definition.term}</dt>
                <dd className="mt-0.5 text-sm leading-5 text-muted-foreground">{definition.text}</dd>
              </div>
            ))}
          </dl>
        </div>
      )}

      {lesson.example && (
        <div className="rounded-xl border border-accent bg-accent/25 p-3">
          <h4 className="flex items-center gap-2 text-sm font-bold text-accent-foreground"><Lightbulb aria-hidden="true" className="size-4 shrink-0" /> Ejemplo práctico</h4>
          <p className="mt-1.5 text-sm leading-6 text-accent-foreground">{lesson.example}</p>
        </div>
      )}

      {lesson.video_url && (
        <a
          href={lesson.video_url}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-bold text-primary-foreground transition hover:opacity-90 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-ring/25"
          aria-label={`Ver video en YouTube: ${lesson.video_title ?? lesson.title} (se abre en una pestaña nueva)`}
        >
          <Play aria-hidden="true" className="size-4 fill-current" />
          Ver video explicativo
          <ExternalLink aria-hidden="true" className="size-3.5" />
        </a>
      )}
    </div>
  );
}
