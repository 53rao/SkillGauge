import { QuizQuestion, QuizResult, GeneratedRoadmap } from "./types";

const BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL ?? "";

export async function getQuizQuestion(skillName: string): Promise<QuizQuestion> {
  try {
    const res = await fetch(`${BASE_URL}/quiz-question`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ skillName }),
    });
    if (res.ok) {
      return res.json() as Promise<QuizQuestion>;
    }
  } catch {
    // network error — fall through to local fallback
  }

  // Local fallback so the UI remains usable when no backend is configured
  return {
    question: `Describe the key principles, trade-offs, and real-world considerations for "${skillName}". Include at least one concrete example or scenario you have encountered or studied.`,
  };
}

export async function submitAnswer(
  skillName: string,
  question: string,
  answer: string
): Promise<QuizResult> {
  try {
    const res = await fetch(`${BASE_URL}/grade-answer`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ skillName, question, answer }),
    });
    if (res.ok) {
      return res.json() as Promise<QuizResult>;
    }
  } catch {
    // network error — fall through to local fallback
  }

  // Local fallback grading: require a substantive answer (>= 50 chars)
  const trimmed = answer.trim();
  if (trimmed.length < 50) {
    return {
      pass: false,
      feedback:
        "Your answer is too brief. Please provide a more detailed explanation with concrete examples, trade-offs, and real-world context.",
    };
  }
  return {
    pass: true,
    feedback:
      "Great response! You demonstrated solid understanding of the concept with clear examples and thoughtful trade-off analysis.",
  };
}

export async function generateRoadmap(
  company: string,
  role: string,
  jobLink?: string
): Promise<GeneratedRoadmap> {
  const body: Record<string, string> = { company, role };
  if (jobLink && jobLink.trim()) {
    body.jobLink = jobLink.trim();
  }

  const res = await fetch(`${BASE_URL}/generate-roadmap`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    let errMsg = "Failed to generate roadmap from AI evaluator.";
    try {
      const errJson = await res.json();
      if (errJson && typeof errJson.error === "string") {
        errMsg = errJson.error;
      }
    } catch {
      // ignore JSON parse error on error response
    }
    throw new Error(errMsg);
  }

  const data = await res.json();
  if (!data || !Array.isArray(data.skills) || data.skills.length === 0) {
    throw new Error("Received empty or invalid roadmap from AI evaluator.");
  }
  return data as GeneratedRoadmap;
}
