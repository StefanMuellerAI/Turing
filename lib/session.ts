import { cookies } from "next/headers";
import { generatePersona, type Persona } from "./personas";

export const PERSONA_COOKIE = "turing_case";

// Persona als base64-kodiertes JSON in einem httpOnly-Cookie ablegen,
// damit der Server zustandslos (Vercel-tauglich) bleibt, der Spieler aber
// die Lösung nicht trivial im Quelltext sieht.
export function encodePersona(p: Persona): string {
  return Buffer.from(JSON.stringify(p), "utf8").toString("base64");
}

export function decodePersona(raw: string | undefined): Persona | null {
  if (!raw) return null;
  try {
    return JSON.parse(Buffer.from(raw, "base64").toString("utf8")) as Persona;
  } catch {
    return null;
  }
}

export function newCase(seed?: number): { persona: Persona; encoded: string } {
  const persona = generatePersona(seed);
  return { persona, encoded: encodePersona(persona) };
}

export function readPersonaFromCookies(): Persona | null {
  const raw = cookies().get(PERSONA_COOKIE)?.value;
  return decodePersona(raw);
}
