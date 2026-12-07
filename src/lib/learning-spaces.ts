export const primaryLevels = [
  { id: "preescolar", name: "Preescolar", mark: "ABC", description: "Primeros pasos en el aprendizaje y la exploración digital." },
  ...[1, 2, 3, 4, 5].map((grade) => ({ id: `grado-${grade}`, name: `${grade}.º de primaria`, mark: `0${grade}`, description: "Tecnología y aprendizaje para básica primaria." })),
];

export function primaryGradeCourses(levelId: string) {
  const grade = [1, 2, 3, 4, 5].find((value) => levelId === `grado-${value}`);
  if (!grade) return [];
  return ["A", "B"].map((group) => ({
    name: `${grade}${group}`,
    periods: [1, 2, 3, 4],
  }));
}

export const technicalCourses = [
  { id: "ofimatica", name: "Ofimática", mark: "W X P", description: "Documentos, hojas de cálculo y presentaciones para el estudio y el trabajo.", tools: ["Word", "Excel", "PowerPoint"], tone: "primary" },
  { id: "bases-de-datos", name: "Bases de datos", mark: "SQL", description: "Organización de información, consultas y fundamentos de bases de datos.", tools: ["SQL", "Bases de datos relacionales"], tone: "success" },
  { id: "cpp", name: "Programación en C++", mark: "C++", description: "Lógica, algoritmos y construcción de programas con C++.", tools: ["C++"], tone: "primary" },
  { id: "python", name: "Programación en Python", mark: "Py", description: "Fundamentos de programación y resolución de problemas con Python.", tools: ["Python"], tone: "warning" },
  { id: "desarrollo-web", name: "Desarrollo web", mark: "</>", description: "Estructura, diseño e interacción de sitios web con HTML, CSS y JavaScript.", tools: ["HTML", "CSS", "JavaScript"], tone: "success" },
] as const;

export function spaceHead(title: string, description: string) {
  const fullTitle = `${title} — Mi Aula Virtual`;
  return { meta: [
    { title: fullTitle },
    { name: "description", content: description },
    { property: "og:title", content: fullTitle },
    { property: "og:description", content: description },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] };
}