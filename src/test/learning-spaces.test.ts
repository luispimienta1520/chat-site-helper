import { describe, expect, it } from "vitest";
import { primaryGradeCourses, technicalCourses } from "@/lib/learning-spaces";

describe("Cursos y periodos de primaria", () => {
  it.each([1, 2, 3, 4, 5])("incluye los cursos A y B de grado %i", (grade) => {
    expect(primaryGradeCourses(`grado-${grade}`).map((course) => course.name)).toEqual([`${grade}A`, `${grade}B`]);
  });
  it.each([1, 2, 3, 4, 5])("incluye cuatro periodos en ambos cursos de grado %i", (grade) => {
    expect(primaryGradeCourses(`grado-${grade}`).map((course) => course.periods)).toEqual([[1, 2, 3, 4], [1, 2, 3, 4]]);
  });
  it("no añade cursos a preescolar ni a grados ajenos a primaria", () => {
    expect(primaryGradeCourses("preescolar")).toEqual([]);
    expect(primaryGradeCourses("grado-6")).toEqual([]);
  });
});

describe("Technical course catalog", () => {
  it("includes ofimática, bases de datos, C++ and Python", () => {
    expect(technicalCourses.map((course) => course.id)).toEqual([
      "ofimatica", "bases-de-datos", "cpp", "python", "desarrollo-web",
    ]);
  });

  it("includes HTML, CSS and JavaScript in web development", () => {
    expect(technicalCourses.find((course) => course.id === "desarrollo-web")?.tools).toEqual(["HTML", "CSS", "JavaScript"]);
  });
});