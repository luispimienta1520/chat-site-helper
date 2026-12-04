import { describe, expect, it } from "vitest";
import { QUIZ_PERIODS, gradeQuizTargets, colombiaTimestamp, colombiaInput } from "@/lib/quiz-controls";

describe("Controles de quizzes por grado", () => {
  it("organiza exactamente los cuatro periodos", () => {
    expect([...QUIZ_PERIODS]).toEqual([1, 2, 3, 4]);
  });
  it("selecciona todos los cursos del grado y solo el quiz del periodo elegido", () => {
    const targets = gradeQuizTargets(6, 2,
      [{ id: "6a", name: "6A", grade: 6 }, { id: "6b", name: "6B", grade: 6 }, { id: "7a", name: "7A", grade: 7 }],
      [{ id: "q", grade: 6, period: 2, kind: "quiz", content_ready: false }, { id: "p", grade: 6, period: 1, kind: "quiz", content_ready: false }, { id: "a", grade: 6, period: 2, kind: "practice", content_ready: false }],
      [{ id: "a", course_id: "6a", template_id: "q", enabled: false, opens_at: null, due_at: null }, { id: "b", course_id: "6b", template_id: "q", enabled: false, opens_at: null, due_at: null }, { id: "c", course_id: "7a", template_id: "q", enabled: false, opens_at: null, due_at: null }, { id: "d", course_id: "6a", template_id: "p", enabled: false, opens_at: null, due_at: null }, { id: "e", course_id: "6a", template_id: "a", enabled: false, opens_at: null, due_at: null }]);
    expect(targets.map((target) => target.id)).toEqual(["a", "b"]);
  });
  it("interpreta las fechas del calendario en Colombia, no en la zona del navegador", () => {
    expect(colombiaTimestamp("2026-12-03T08:30")).toBe("2026-12-03T13:30:00.000Z");
    expect(colombiaInput("2026-12-03T13:30:00.000Z")).toBe("2026-12-03T08:30");
  });
});