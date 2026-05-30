import { NextResponse } from "next/server";
import { newCase, PERSONA_COOKIE } from "@/lib/session";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Startet einen neuen "Fall": erzeugt eine frische Persona/Szenario/Stil,
// legt sie in einem httpOnly-Cookie ab und gibt nur unverfängliche
// Anzeige-Metadaten an den Client zurück (Lösung bleibt verborgen).
export async function POST() {
  const seed = Math.floor(Math.random() * 2 ** 31);
  const { persona, encoded } = newCase(seed);

  const caseId =
    "C-" +
    seed.toString(36).toUpperCase().padStart(6, "0").slice(-6);

  const res = NextResponse.json({
    caseId,
    // Bewusst NICHT die Identität – nur Atmosphäre/Flavor.
    scenarioLabel: persona.scenario.label,
    startedAt: new Date().toISOString(),
    signal: 1 + Math.floor(Math.random() * 3), // 1-3 Balken
  });

  res.cookies.set(PERSONA_COOKIE, encoded, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60, // 1 Stunde
  });

  return res;
}
