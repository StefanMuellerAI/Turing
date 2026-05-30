import { NextResponse } from "next/server";
import { readPersonaFromCookies, PERSONA_COOKIE } from "@/lib/session";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Wertet das Urteil des Beobachters aus und löst den Fall auf.
// Wahrheit: Es war IMMER eine KI (Turing-Test). "Korrekt" = als KI erkannt.
export async function POST(req: Request) {
  const persona = readPersonaFromCookies();
  if (!persona) {
    return NextResponse.json(
      { error: "Kein aktiver Fall." },
      { status: 409 }
    );
  }

  let body: { guess?: "human" | "ai" };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Ungültige Anfrage." }, { status: 400 });
  }

  const guess = body.guess === "human" ? "human" : "ai";
  const truth = "ai" as const;
  const correct = guess === truth;

  const res = NextResponse.json({
    truth,
    correct,
    fooled: guess === "human", // Beobachter hielt die KI für einen Menschen
    reveal: {
      name: persona.name,
      age: persona.age,
      occupation: persona.occupation,
      origin: persona.origin,
      scenario: persona.scenario.label,
      style: persona.style.label,
      mood: persona.mood,
    },
  });

  // Fall abschließen: Cookie löschen, neuer Besuch = neuer Fall.
  res.cookies.set(PERSONA_COOKIE, "", { path: "/", maxAge: 0 });
  return res;
}
