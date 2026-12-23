/** Google AI Studio. Chat is Gemini Flash; embeddings stay 1536 so they fit the product column. */
const GEMINI_URL = "https://generativelanguage.googleapis.com/v1beta";

/**
 * Fast, light models first: the bigger ones are often overloaded (503) and
 * slow to say so. Skip a model on 404, 429, 503 or a timeout.
 */
export const GEMINI_CHAT_MODELS = [
  "gemini-3.5-flash-lite",
  "gemini-3.1-flash-lite",
  "gemini-3.5-flash",
  "gemini-3.8-flash",
  "gemini-flash-latest",
  "gemini-2.5-flash",
] as const;

/** Give up on one model after this long and try the next. */
const MODEL_TIMEOUT_MS = 12_000;
/** Stop trying models altogether after this long, so the shopper isn't left waiting. */
const TOTAL_BUDGET_MS = 30_000;

export const GEMINI_CHAT_MODEL = GEMINI_CHAT_MODELS[0];
export const GEMINI_EMBEDDING_MODEL = "gemini-embedding-001";
export const EMBEDDING_DIMS = 1536;

export function geminiKey(): string | null {
  const key = process.env.GEMINI_API_KEY?.trim();
  return key || null;
}

export function geminiHeaders(apiKey: string): HeadersInit {
  return {
    "Content-Type": "application/json",
    "X-goog-api-key": apiKey,
  };
}

export function geminiEndpoint(model: string, action: "generateContent" | "embedContent"): string {
  return `${GEMINI_URL}/models/${model}:${action}`;
}

const SKIP_STATUS = new Set([404, 408, 429, 500, 502, 503]);

/** Try each chat model until one returns text. */
export async function generateGeminiText(input: {
  system: string;
  prompt: string;
  temperature?: number;
  json?: boolean;
}): Promise<string | null> {
  const apiKey = geminiKey();
  if (!apiKey) {
    console.error("[gemini] GEMINI_API_KEY is not set");
    return null;
  }

  const started = Date.now();
  for (const model of GEMINI_CHAT_MODELS) {
    const left = TOTAL_BUDGET_MS - (Date.now() - started);
    if (left <= 1000) break;
    try {
      const res = await fetch(geminiEndpoint(model, "generateContent"), {
        signal: AbortSignal.timeout(Math.min(MODEL_TIMEOUT_MS, left)),
        method: "POST",
        headers: geminiHeaders(apiKey),
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: input.system }] },
          contents: [{ role: "user", parts: [{ text: input.prompt }] }],
          generationConfig: {
            temperature: input.temperature ?? 0.6,
            ...(input.json ? { responseMimeType: "application/json" } : {}),
          },
        }),
      });
      if (!res.ok) {
        if (SKIP_STATUS.has(res.status)) continue;
        // 400/401/403 mean the key or request is wrong for every model: say so in the logs.
        const detail = await res.text().catch(() => "");
        console.error(`[gemini] ${model} ${res.status}: ${detail.slice(0, 300)}`);
        return null;
      }
      const data = (await res.json()) as {
        candidates?: { content?: { parts?: { text?: string }[] } }[];
      };
      const text = data.candidates?.[0]?.content?.parts
        ?.map((part) => part.text ?? "")
        .join("")
        .trim();
      if (text) return text;
    } catch {
      continue;
    }
  }
  return null;
}
