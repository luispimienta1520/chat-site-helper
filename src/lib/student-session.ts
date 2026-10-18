export interface StudentSession {
  studentId: string;
  studentToken: string;
  fullName?: string;
  courseName?: string;
  grade?: number;
  examCode?: string | null;
}

export function readStudentSession(): StudentSession | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = sessionStorage.getItem("quiz_student");
    return raw ? (JSON.parse(raw) as StudentSession) : null;
  } catch {
    return null;
  }
}

export function speak(text: string) {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
  window.speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text.replace(/[\[\]<>«»]/g, " "));
  u.lang = "es-CO";
  u.rate = 0.95;
  window.speechSynthesis.speak(u);
}
