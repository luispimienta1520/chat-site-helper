import { createFileRoute } from "@tanstack/react-router";
import { PrimaryCatalog } from "./primaria";
import { spaceHead } from "@/lib/learning-spaces";
export const Route = createFileRoute("/primaria/")({
  head: () => spaceHead("Niveles de preescolar y primaria", "Explora los niveles de preescolar y básica primaria de Mi Aula Virtual."),
  component: PrimaryCatalog,
});
