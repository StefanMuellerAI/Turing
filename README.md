# TURING — Mensch oder KI?

Ein kleines Web-Spiel als **Turing-Test**. Du bist Beobachter an einem
„Überwachungsterminal“ und fängst ein Signal ab: Am anderen Ende tippt
jemand, der behauptet, in einer Notlage zu stecken und um Hilfe bittet.
Deine Aufgabe ist es, im Gespräch herauszufinden, ob dort ein **echter
Mensch** oder eine **KI** sitzt — und ein Urteil zu fällen.

Hinter jeder „Person“ steckt ein KI-Modell (Anthropic Claude), das so
geprompted ist, dass es sich **so menschlich und realistisch wie möglich**
verhält: Tippfehler, Panik, abgehackte Nachrichten, emotionale
Sprünge, Misstrauen, Wissenslücken — und es bricht **nie** die Rolle,
auch nicht, wenn du es als KI zu entlarven versuchst.

> ⚠️ **Alles ist fiktiv.** Personen, Orte und Notlagen sind frei erfunden
> und werden zufällig generiert. Es ist ein Spiel über das Erkennen von
> KI, keine Darstellung realer Notfälle.

## Was sich bei jedem Besuch ändert

Bei jedem neuen Fall (= jeder Besuch / „Nächster Fall“) wird zufällig neu
gewürfelt:

- **Persona** — Name, Alter, Beruf, Herkunft, kleine Eigenheiten
- **Szenario** — Keller, abgelegenes Haus, Lagerhalle, Wohnung, Transporter …
- **Tippstil & Stimmung** — hastig & fehlerhaft, abgehackt, panisch,
  flüsternd, kontrolliert verzweifelt

Die Auflösung am Ende: Es war **immer eine KI** — die Frage ist nur, ob du
dich täuschen lassen hast. Deine Trefferquote wird lokal im Browser
gespeichert.

## Tech-Stack

- **Next.js 14** (App Router) — läuft lokal und ist Vercel-ready
- **Anthropic SDK** — gestreamte Antworten in Echtzeit
- Zustandslos: die geheime Lösung liegt in einem `httpOnly`-Cookie, nicht
  im Client-Code

## Setup

```bash
npm install
cp .env.example .env.local      # ANTHROPIC_API_KEY eintragen
npm run dev                     # http://localhost:3000
```

### Environment-Variablen

| Variable             | Pflicht | Beschreibung                                            |
| -------------------- | ------- | ------------------------------------------------------- |
| `ANTHROPIC_API_KEY`  | ja      | Dein Anthropic API-Key (`sk-ant-…`)                     |
| `ANTHROPIC_BASE_URL` | nein    | Abweichende Base-URL / Proxy                            |
| `TURING_MODEL`       | nein    | Modell, Standard `claude-sonnet-4-6`                    |

## Deploy auf Vercel

1. Repo mit Vercel verbinden / importieren.
2. `ANTHROPIC_API_KEY` in den Project Environment Variables setzen.
3. Deploy — fertig. Die API-Routen laufen als Serverless Functions.

## Projektstruktur

```
app/
  page.tsx              Beobachtungsterminal (UI, Streaming, Urteil, Auflösung)
  globals.css           Terminal-/Überwachungs-Look
  api/
    session/route.ts    erzeugt pro Besuch eine neue Persona (Cookie)
    chat/route.ts        streamt die In-Character-Antworten von Claude
    verdict/route.ts     wertet das Urteil aus und löst den Fall auf
lib/
  personas.ts           Zufalls-Generator für Persona/Szenario/Stil
  prompt.ts             System-Prompt für maximalen menschlichen Realismus
  anthropic.ts          Client-Konfiguration
  session.ts            Persona <-> Cookie (base64, httpOnly)
```

## Spielregeln (UI)

- Lies die eingehenden Nachrichten und **hak nach** — stell Fangfragen,
  bring die Quelle aus dem Konzept.
- Klick **„ECHTER MENSCH“** oder **„KI“**, wenn du dir sicher genug bist.
- Die Auflösung zeigt die Tarn-Identität und ob du richtig lagst.
- **„Nächster Fall“** startet eine komplett neue Persona.
