import { createFileRoute, notFound } from "@tanstack/react-router";
import { BackToSpace, LearningShell, PendingCurriculum } from "@/components/learning-shell";
import { primaryLevels, spaceHead } from "@/lib/learning-spaces";
export const Route = createFileRoute("/primaria/$nivel")({
  loader: ({ params }) => {
    const level = primaryLevels.find((item) => item.id === params.nivel);
    if (!level) throw notFound();
    return level;
  },
  head: ({ loaderData }) => spaceHead(loaderData?.name ?? "Nivel de primaria", `Aprendizaje de tecnología en ${loaderData?.name ?? "básica primaria"}.`),
  component: PrimaryLevel,
});
function PrimaryLevel() {
  const level = Route.useLoaderData();
  return <LearningShell><BackToSpace /><p className="text-sm font-bold uppercase text-success">Preescolar y básica primaria</p><h1 className="mt-3 font-display text-3xl font-extrabold">{level.name}</h1><p className="mt-4 text-muted-foreground">{level.description}</p><PendingCurriculum title={level.name} /></LearningShell>;
}
