import { BedrockRuntimeClient, ConverseCommand } from "@aws-sdk/client-bedrock-runtime";

const MODEL_ID = "amazon.nova-lite-v1:0";
const ALLOWED_ORIGIN = process.env.ALLOWED_ORIGIN ?? "";
const MAX_INPUT_LENGTH = 2000;

const bedrockClient = new BedrockRuntimeClient({});

// ─── CORS helpers ──────────────────────────────────────────────────────────────

function corsHeaders() {
  return {
    "Access-Control-Allow-Origin": ALLOWED_ORIGIN,
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
  };
}

function respond(statusCode, body) {
  return {
    statusCode,
    headers: { "Content-Type": "application/json", ...corsHeaders() },
    body: JSON.stringify(body),
  };
}

function err(statusCode, message) {
  return respond(statusCode, { error: message });
}

// ─── Body parsing / validation ─────────────────────────────────────────────────

function parseBody(event) {
  try {
    return typeof event.body === "string" ? JSON.parse(event.body) : (event.body ?? {});
  } catch {
    return null;
  }
}

function validateString(value, fieldName, maxLen = MAX_INPUT_LENGTH) {
  if (typeof value !== "string" || value.trim().length === 0) {
    return `"${fieldName}" is required and must be a non-empty string.`;
  }
  if (value.length > maxLen) {
    return `"${fieldName}" exceeds the maximum allowed length of ${maxLen} characters.`;
  }
  return null;
}

// ─── Bedrock / Converse helpers ────────────────────────────────────────────────

async function converseOnce(prompt) {
  const command = new ConverseCommand({
    modelId: MODEL_ID,
    messages: [{ role: "user", content: [{ text: prompt }] }],
    inferenceConfig: { maxTokens: 512, temperature: 0.3 },
  });
  const response = await bedrockClient.send(command);
  return response.output?.message?.content?.[0]?.text ?? "";
}

/**
 * Call Bedrock with `prompt`. If the model wraps the JSON in markdown fences,
 * strip them. If JSON.parse still fails, retry once with a strict follow-up.
 * Returns parsed object on success, or throws with a descriptive message.
 */
async function converseJson(prompt) {
  const raw = await converseOnce(prompt);
  const parsed = tryParseJson(raw);
  if (parsed !== null) return parsed;

  // Retry once with a stricter instruction
  console.log("JSON parse failed on first attempt — retrying with strict instruction");
  const retryPrompt =
    prompt +
    "\n\nReturn ONLY valid JSON, nothing else — no markdown fences, no preamble, no explanation.";
  const raw2 = await converseOnce(retryPrompt);
  const parsed2 = tryParseJson(raw2);
  if (parsed2 !== null) return parsed2;

  throw new Error(`Model returned non-JSON output after retry. Raw: ${raw2.slice(0, 200)}`);
}

function tryParseJson(text) {
  const cleaned = text
    .trim()
    // Strip ```json ... ``` or ``` ... ``` fences
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```\s*$/, "")
    .trim();
  try {
    return JSON.parse(cleaned);
  } catch {
    return null;
  }
}

// ─── Route handlers ────────────────────────────────────────────────────────────

async function handleQuizQuestion(body) {
  const validationError = validateString(body?.skillName, "skillName");
  if (validationError) return err(400, validationError);

  const skillName = body.skillName.trim();
  console.log(JSON.stringify({ route: "quiz-question", skillName }));

  const prompt =
    `You are a technical interviewer. Generate exactly ONE specific, focused quiz question ` +
    `that tests a candidate's understanding of: "${skillName}". ` +
    `The question must be answerable in two to four sentences — not an essay. ` +
    `Do NOT ask for a list; ask one clear, direct question. ` +
    `Respond ONLY with raw JSON in this exact shape, no markdown fences, no other text: ` +
    `{"question": "<the question text>"}`;

  try {
    const result = await converseJson(prompt);
    if (typeof result.question !== "string" || result.question.trim().length === 0) {
      throw new Error("Model returned a 'question' field that is not a non-empty string.");
    }
    return respond(200, { question: result.question.trim() });
  } catch (e) {
    console.error(JSON.stringify({ route: "quiz-question", error: e.message }));
    return err(500, `Failed to generate quiz question: ${e.message}`);
  }
}

async function handleGradeAnswer(body) {
  const skillError = validateString(body?.skillName, "skillName");
  if (skillError) return err(400, skillError);

  const questionError = validateString(body?.question, "question");
  if (questionError) return err(400, questionError);

  const answerError = validateString(body?.answer, "answer");
  if (answerError) return err(400, answerError);

  const { skillName, question, answer } = body;
  console.log(JSON.stringify({ route: "grade-answer", skillName }));

  const prompt =
    `You are a strict but fair technical interviewer grading a candidate's answer. ` +
    `Skill being tested: "${skillName.trim().slice(0, MAX_INPUT_LENGTH)}" ` +
    `Question asked: "${question.trim().slice(0, MAX_INPUT_LENGTH)}" ` +
    `Candidate's answer: "${answer.trim().slice(0, MAX_INPUT_LENGTH)}" ` +
    `Grade strictly: does the answer demonstrate real understanding of the skill? ` +
    `A passing answer must show genuine comprehension — vague or copied-sounding text should fail. ` +
    `Respond ONLY with raw JSON, no markdown fences, no preamble, in this exact shape: ` +
    `{"pass": <true or false>, "feedback": "<one concise sentence explaining the grade>"}`;

  try {
    const result = await converseJson(prompt);
    if (typeof result.pass !== "boolean") {
      throw new Error("Model returned a 'pass' field that is not a boolean.");
    }
    if (typeof result.feedback !== "string" || result.feedback.trim().length === 0) {
      throw new Error("Model returned a 'feedback' field that is not a non-empty string.");
    }
    const pass = result.pass;
    console.log(JSON.stringify({ route: "grade-answer", skillName, pass }));
    return respond(200, { pass, feedback: result.feedback.trim() });
  } catch (e) {
    console.error(JSON.stringify({ route: "grade-answer", error: e.message }));
    return err(500, `Failed to grade answer: ${e.message}`);
  }
}

async function handleGenerateRoadmap(body) {
  const companyError = validateString(body?.company, "company", 300);
  if (companyError) return err(400, companyError);

  const roleError = validateString(body?.role, "role", 300);
  if (roleError) return err(400, roleError);

  if (body?.jobLink !== undefined && (typeof body.jobLink !== "string" || body.jobLink.length > 500)) {
    return err(400, "jobLink must be a string and not exceed 500 characters.");
  }

  const company = body.company.trim();
  const role = body.role.trim();
  const jobLink = typeof body.jobLink === "string" ? body.jobLink.trim() : "";

  console.log(JSON.stringify({ route: "generate-roadmap", company, role }));

  let jobLinkPrompt = "";
  if (jobLink) {
    jobLinkPrompt = `\nReference link provided by candidate (you cannot access its contents, but may infer context from the URL text itself): ${jobLink}\n`;
  }

  const prompt =
    `You are a career prep assistant. Generate a list of 5 to 7 specific, distinct skill areas a ` +
    `candidate should master to be interview-ready for this role:\n\n` +
    `Company: ${company}\n` +
    `Role: ${role}${jobLinkPrompt}\n` +
    `Each skill should be a short, specific phrase (not a full sentence), similar in style to: ` +
    `"React performance optimization", "System design: frontend architecture", "Behavioral: leadership examples". ` +
    `Mix technical and behavioral skills where appropriate for the role.\n\n` +
    `Return strictly as JSON in this exact shape, no markdown fences, no extra text:\n` +
    `{ "skills": [ { "skillName": string }, ... ] }`;

  try {
    const result = await converseJson(prompt);
    if (!result || !Array.isArray(result.skills) || result.skills.length === 0) {
      throw new Error("Model returned a 'skills' field that is not a non-empty array.");
    }
    const cleanSkills = result.skills
      .filter((s) => s && typeof s.skillName === "string" && s.skillName.trim().length > 0)
      .map((s) => ({ skillName: s.skillName.trim() }));

    if (cleanSkills.length === 0) {
      throw new Error("Model returned no valid non-empty skillName strings in the skills array.");
    }

    console.log(JSON.stringify({ route: "generate-roadmap", company, role, count: cleanSkills.length }));
    return respond(200, { skills: cleanSkills });
  } catch (e) {
    console.error(JSON.stringify({ route: "generate-roadmap", error: e.message }));
    return err(500, `Failed to generate roadmap: ${e.message}`);
  }
}

// ─── Main handler ──────────────────────────────────────────────────────────────

export async function handler(event) {
  const rawPath = event.rawPath ?? event.resource ?? "";
  const path = rawPath.replace(/^\/(?:prod|\$default)(?=\/|$)/, "");
  const method = (event.requestContext?.http?.method ?? event.httpMethod ?? "").toUpperCase();

  // Handle CORS preflight
  if (method === "OPTIONS") {
    return {
      statusCode: 200,
      headers: corsHeaders(),
      body: "",
    };
  }

  if (method !== "POST") {
    return err(405, "Method not allowed. Only POST requests are accepted.");
  }

  const body = parseBody(event);
  if (body === null) {
    return err(400, "Request body is missing or not valid JSON.");
  }

  if (path === "/quiz-question") {
    return handleQuizQuestion(body);
  }

  if (path === "/grade-answer") {
    return handleGradeAnswer(body);
  }

  if (path === "/generate-roadmap") {
    return handleGenerateRoadmap(body);
  }

  return err(404, `Unknown route: ${path}`);
}
