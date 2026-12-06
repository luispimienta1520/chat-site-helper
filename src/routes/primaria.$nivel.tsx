import { createFileRoute, notFound } from "@tanstack/react-router";
import { BackToSpace, LearningShell } from "@/components/learning-shell";
import { SpaceHero, CurriculumStatus } from "@/components/space-visuals";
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
  return <LearningShell><BackToSpace /><SpaceHero title={level.name} description={level.description} /><CurriculumStatus title={level.name} /></LearningShell>;
}
