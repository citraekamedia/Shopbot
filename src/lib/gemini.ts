// Gemini API calls run only on the server (or in the maintenance CLI).
export const GEMINI_CHAT_MODEL = "gemini-3.5-flash-lite";
export const GEMINI_EMBEDDING_MODEL = "gemini-embedding-001";
export const GEMINI_EMBEDDING_DIMENSIONS = 1536;

type Turn = { role: "user" | "assistant"; content: string };
type GeminiPart = { text?: string; thought?: boolean };

export function isGeminiConfigured(): boolean {
  return Boolean(process.env.GEMINI_API_KEY?.trim());
}

async function geminiRequest<T>(model: string, method: "generateContent" | "embedContent", body: object): Promise<T> {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) throw new Error("GEMINI_API_KEY is not configured in the server environment.");

  const response = await fetch(
    "https://generativelanguage.googleapis.com/v1beta/models/" + model + ":" + method,
    {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey },
      body: JSON.stringify(body),
      cache: "no-store",
      signal: AbortSignal.timeout(25_000),
    },
  );
  if (!response.ok) {
    // Do not log the API key, input, or provider response body.
    const hint = response.status === 401 || response.status === 403
      ? "Check the API key and its permissions."
      : response.status === 404 ? "Check access to the configured Gemini model."
      : response.status === 429 ? "Gemini quota or rate limit exceeded."
      : "Try again or check the Gemini API status.";
    throw new Error("Gemini API error (" + response.status + "). " + hint);
  }
  return response.json() as Promise<T>;
}

export async function generateGeminiText(systemPrompt: string, history: Turn[], userMessage: string): Promise<string> {
  const contents = [
    ...history.slice(-10).map((m) => ({
      role: m.role === "assistant" ? "model" : "user",
      parts: [{ text: m.content }],
    })),
    { role: "user", parts: [{ text: userMessage }] },
  ];
  const response = await geminiRequest<{
    candidates?: Array<{ content?: { parts?: GeminiPart[] }; finishReason?: string }>;
  }>(GEMINI_CHAT_MODEL, "generateContent", {
    systemInstruction: { parts: [{ text: systemPrompt }] },
    contents,
    generationConfig: { temperature: 0.7, maxOutputTokens: 1024, thinkingConfig: { thinkingLevel: "MINIMAL" } },
  });
  const answer = response.candidates?.[0]?.content?.parts
    ?.filter((part) => !part.thought)
    .map((part) => part.text ?? "").join("").trim();
  if (!answer) throw new Error("Gemini did not return a text response.");
  return answer;
}

export async function embedGeminiText(text: string, taskType: "RETRIEVAL_DOCUMENT" | "RETRIEVAL_QUERY"): Promise<number[]> {
  const response = await geminiRequest<{ embedding?: { values?: number[] } }>(
    GEMINI_EMBEDDING_MODEL, "embedContent", {
      model: "models/" + GEMINI_EMBEDDING_MODEL,
      content: { parts: [{ text }] },
      taskType,
      outputDimensionality: GEMINI_EMBEDDING_DIMENSIONS,
    },
  );
  const values = response.embedding?.values;
  if (!Array.isArray(values) || values.length !== GEMINI_EMBEDDING_DIMENSIONS || !values.every(Number.isFinite)) {
    throw new Error("Gemini returned an invalid embedding.");
  }
  const norm = Math.sqrt(values.reduce((sum, value) => sum + value * value, 0));
  if (!Number.isFinite(norm) || norm === 0) throw new Error("Gemini returned an invalid embedding norm.");
  return values.map((value) => value / norm);
}
