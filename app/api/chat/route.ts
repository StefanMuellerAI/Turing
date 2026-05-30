import { NextResponse } from "next/server";
import { getClient, MODEL } from "@/lib/anthropic";
import { buildSystemPrompt, OPENING_INSTRUCTION } from "@/lib/prompt";
import { readPersonaFromCookies } from "@/lib/session";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type ClientMessage = { role: "observer" | "captive"; text: string };

// Streamt die Antwort der (fiktiven) gefangenen Person als reinen Text.
// Der Client rendert den Stream live und teilt am Ende an `[[next]]` in
// mehrere Chat-Blasen auf.
export async function POST(req: Request) {
  const persona = readPersonaFromCookies();
  if (!persona) {
    return NextResponse.json(
      { error: "Kein aktiver Fall. Bitte Seite neu laden." },
      { status: 409 }
    );
  }

  let body: { messages?: ClientMessage[] };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Ungültige Anfrage." }, { status: 400 });
  }

  const history = Array.isArray(body.messages) ? body.messages : [];

  // observer -> user, captive -> assistant
  const messages = history.map((m) => ({
    role: (m.role === "observer" ? "user" : "assistant") as
      | "user"
      | "assistant",
    content: String(m.text || "").slice(0, 4000),
  }));

  // Erste Nachricht: leere History -> Modell mit Eröffnungs-Anweisung anstoßen.
  if (messages.length === 0) {
    messages.push({ role: "user", content: OPENING_INSTRUCTION });
  }

  let client;
  try {
    client = getClient();
  } catch (e: any) {
    return NextResponse.json(
      { error: e?.message || "Server nicht konfiguriert." },
      { status: 500 }
    );
  }

  const system = buildSystemPrompt(persona);
  const encoder = new TextEncoder();

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      try {
        const anthropicStream = await client.messages.create({
          model: MODEL,
          max_tokens: 600,
          temperature: 1,
          system,
          messages,
          stream: true,
        });

        for await (const event of anthropicStream) {
          if (
            event.type === "content_block_delta" &&
            event.delta.type === "text_delta"
          ) {
            controller.enqueue(encoder.encode(event.delta.text));
          }
        }
      } catch (err: any) {
        const msg =
          "\n[[Verbindung unterbrochen: " +
          (err?.message || "unbekannter Fehler") +
          "]]";
        controller.enqueue(encoder.encode(msg));
      } finally {
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "no-store",
    },
  });
}
