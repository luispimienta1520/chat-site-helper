import { describe, expect, it } from "vitest";
import { technicalCourses } from "@/lib/learning-spaces";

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