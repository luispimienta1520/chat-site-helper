import { createFileRoute, notFound } from "@tanstack/react-router";
import { BackToSpace, LearningShell } from "@/components/learning-shell";
import { SpaceHero, CurriculumStatus } from "@/components/space-visuals";
import { PrimaryGradeCourses } from "@/components/primary-grade-courses";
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
  return <LearningShell><BackToSpace /><SpaceHero title={level.name} description={level.description} />{level.id === "preescolar" ? <CurriculumStatus title={level.name} /> : <PrimaryGradeCourses levelId={level.id} />}</LearningShell>;
}
