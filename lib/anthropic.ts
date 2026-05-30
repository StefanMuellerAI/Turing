import Anthropic from "@anthropic-ai/sdk";

export const MODEL = process.env.TURING_MODEL || "claude-sonnet-4-6";

let client: Anthropic | null = null;

export function getClient(): Anthropic {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    throw new Error(
      "ANTHROPIC_API_KEY ist nicht gesetzt. Bitte als Environment-Variable hinterlegen (siehe .env.example)."
    );
  }
  if (!client) {
    client = new Anthropic({
      apiKey,
      baseURL: process.env.ANTHROPIC_BASE_URL || undefined,
    });
  }
  return client;
}
