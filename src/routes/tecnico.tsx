import { createFileRoute, Outlet } from "@tanstack/react-router";
import { spaceHead } from "@/lib/learning-spaces";
export const Route = createFileRoute("/tecnico")({
  head: () => spaceHead("Formación técnica", "Cursos técnicos de ofimática, bases de datos, C++, Python y desarrollo web con HTML, CSS y JavaScript."),
  component: () => <Outlet />,
});
