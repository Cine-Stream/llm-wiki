export type LlmMessage = { role: "system" | "user"; content: string };

export type LlmAnswer = {
  answer: string;
  provider: "local" | "openai-compatible";
};

export async function askLlm(messages: LlmMessage[]): Promise<LlmAnswer> {
  const apiKey = process.env.LLM_API_KEY;
  if (!apiKey) {
    return { answer: "", provider: "local" };
  }

  const baseUrl = (process.env.LLM_BASE_URL ?? "https://api.openai.com/v1").replace(/\/$/, "");
  const model = process.env.LLM_MODEL ?? "gpt-4o-mini";
  const timeout = Number(process.env.LLM_TIMEOUT_MS ?? 30000);
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeout);

  try {
    const response = await fetch(`${baseUrl}/chat/completions`, {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ model, messages, temperature: 0.2 }),
      signal: controller.signal,
    });
    if (!response.ok) {
      const detail = await response.text();
      throw new Error(`LLM respondeu HTTP ${response.status}: ${detail.slice(0, 500)}`);
    }
    const body = await response.json() as { choices?: Array<{ message?: { content?: string } }> };
    return {
      answer: body.choices?.[0]?.message?.content?.trim() ?? "",
      provider: "openai-compatible",
    };
  } finally {
    clearTimeout(timer);
  }
}
