"use client";

import { useCallback, useEffect, useRef, useState } from "react";

type Role = "observer" | "captive";
type Msg = { id: string; role: Role; text: string };
type CaseInfo = {
  caseId: string;
  scenarioLabel: string;
  startedAt: string;
  signal: number;
};
type Reveal = {
  correct: boolean;
  fooled: boolean;
  reveal: {
    name: string;
    age: number;
    occupation: string;
    origin: string;
    scenario: string;
    style: string;
    mood: string;
  };
};
type Stats = { cases: number; correct: number; fooled: number };

// Ein Burst = eine einzelne Chat-Blase. Optional mit einem "draft", der
// sichtbar getippt und wieder verworfen wird, bevor der echte Text kommt.
type Burst = { draft?: string; text: string };

const uid = () => Math.random().toString(36).slice(2);
const STATS_KEY = "turing_stats_v1";

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const rnd = (min: number, max: number) => min + Math.random() * (max - min);

function splitBursts(text: string): Burst[] {
  return text
    .split("[[next]]")
    .map((s) => s.trim())
    .filter(Boolean)
    .map((raw) => {
      const m = raw.match(/^\[\[draft\]\]([\s\S]*?)\[\[\/draft\]\]([\s\S]*)$/);
      if (m) {
        const draft = m[1].trim();
        const text = m[2].trim();
        if (text) return { draft: draft || undefined, text };
        // Falls kein finaler Text: behandle draft als normalen Text
        return { text: draft };
      }
      return { text: raw };
    })
    .filter((b) => b.text.length > 0);
}

// Verzögerung NACH dem Tippen eines Zeichens – nervöser, ungleichmäßiger
// Mensch: Grundtempo mit Jitter, längere Pausen an Satzzeichen/Wortgrenzen
// und gelegentliches Stocken.
function charDelay(ch: string): number {
  let d = rnd(55, 115); // Grundtempo, eher langsam/angespannt
  if (",".includes(ch)) d += rnd(180, 340);
  else if (".!?…".includes(ch)) d += rnd(300, 650);
  else if (ch === " ") d += rnd(20, 140);
  // gelegentliches Stocken (Hand zittert / horcht / überlegt)
  if (Math.random() < 0.05) d += rnd(350, 900);
  return d;
}

export default function Page() {
  const [caseInfo, setCaseInfo] = useState<CaseInfo | null>(null);
  const [messages, setMessages] = useState<Msg[]>([]);
  const [live, setLive] = useState<string>(""); // aktuell sichtbarer Tipp-Text
  const [phase, setPhase] = useState<"idle" | "thinking" | "typing">("idle");
  const [busy, setBusy] = useState(false);
  const [input, setInput] = useState("");
  const [reveal, setReveal] = useState<Reveal | null>(null);
  const [stats, setStats] = useState<Stats>({ cases: 0, correct: 0, fooled: 0 });
  const [error, setError] = useState<string | null>(null);

  const feedRef = useRef<HTMLDivElement>(null);
  const startedRef = useRef(false);
  // Token, um laufende Animationen abzubrechen (neuer Fall / neue Nachricht).
  const runRef = useRef(0);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STATS_KEY);
      if (raw) setStats(JSON.parse(raw));
    } catch {}
  }, []);

  const saveStats = (s: Stats) => {
    setStats(s);
    try {
      localStorage.setItem(STATS_KEY, JSON.stringify(s));
    } catch {}
  };

  useEffect(() => {
    feedRef.current?.scrollTo({ top: feedRef.current.scrollHeight });
  }, [messages, live, phase]);

  // Tippt `text` Zeichen für Zeichen in die Live-Blase, ausgehend von `start`.
  const typeString = useCallback(
    async (text: string, start: string, token: number): Promise<string> => {
      let cur = start;
      for (const ch of text) {
        if (token !== runRef.current) return cur;
        cur += ch;
        setLive(cur);
        await sleep(charDelay(ch));
      }
      return cur;
    },
    []
  );

  // Löscht die Live-Blase zeichenweise (schnelleres Backspace-Tempo).
  const backspace = useCallback(
    async (from: string, token: number): Promise<string> => {
      let cur = from;
      while (cur.length) {
        if (token !== runRef.current) return cur;
        cur = cur.slice(0, -1);
        setLive(cur);
        await sleep(rnd(28, 60));
      }
      return cur;
    },
    []
  );

  // Spielt einen Burst ab: Denkpause -> (optional Entwurf tippen, zögern,
  // verwerfen) -> echten Text tippen -> als Blase festschreiben.
  const playBurst = useCallback(
    async (b: Burst, first: boolean, token: number) => {
      setPhase("thinking");
      setLive("");
      await sleep(first ? rnd(700, 1900) : rnd(300, 1000));
      if (token !== runRef.current) return;

      setPhase("typing");
      let cur = "";
      if (b.draft) {
        cur = await typeString(b.draft, "", token);
        if (token !== runRef.current) return;
        await sleep(rnd(450, 1100)); // innehalten, zweifeln
        cur = await backspace(cur, token);
        if (token !== runRef.current) return;
        setPhase("thinking");
        await sleep(rnd(250, 650));
        if (token !== runRef.current) return;
        setPhase("typing");
      }
      cur = await typeString(b.text, cur, token);
      if (token !== runRef.current) return;

      setMessages((prev) => [
        ...prev,
        { id: uid(), role: "captive", text: cur },
      ]);
      setLive("");
    },
    [typeString, backspace]
  );

  // Holt die Modell-Antwort komplett ein und spielt sie dann menschlich ab.
  const respond = useCallback(
    async (history: Msg[]) => {
      const token = ++runRef.current;
      setBusy(true);
      setPhase("thinking");
      setLive("");
      setError(null);

      let full = "";
      try {
        const res = await fetch("/api/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            messages: history.map((m) => ({ role: m.role, text: m.text })),
          }),
        });
        if (!res.ok || !res.body) {
          const j = await res.json().catch(() => ({}));
          throw new Error(j.error || "Verbindung fehlgeschlagen.");
        }
        const reader = res.body.getReader();
        const dec = new TextDecoder();
        while (true) {
          const { value, done } = await reader.read();
          if (done) break;
          full += dec.decode(value, { stream: true });
        }
      } catch (e: any) {
        if (token === runRef.current) {
          setError(e?.message || "Unbekannter Fehler.");
          setBusy(false);
          setPhase("idle");
        }
        return;
      }

      if (token !== runRef.current) return;

      if (full.includes("[[Verbindung unterbrochen")) {
        setError("Verbindung unterbrochen.");
        setBusy(false);
        setPhase("idle");
        return;
      }

      const bursts = splitBursts(full);
      for (let i = 0; i < bursts.length; i++) {
        if (token !== runRef.current) return;
        await playBurst(bursts[i], i === 0 && messages.length <= 1, token);
      }

      if (token === runRef.current) {
        setBusy(false);
        setPhase("idle");
      }
    },
    [playBurst, messages.length]
  );

  const startCase = useCallback(async () => {
    runRef.current++; // laufende Animation abbrechen
    setReveal(null);
    setMessages([]);
    setLive("");
    setInput("");
    setError(null);
    setPhase("thinking");
    try {
      const res = await fetch("/api/session", { method: "POST" });
      const info = (await res.json()) as CaseInfo;
      setCaseInfo(info);
      await respond([]);
    } catch {
      setError("Fall konnte nicht gestartet werden.");
      setBusy(false);
      setPhase("idle");
    }
  }, [respond]);

  useEffect(() => {
    if (startedRef.current) return;
    startedRef.current = true;
    startCase();
  }, [startCase]);

  const send = async () => {
    const text = input.trim();
    if (!text || busy || reveal) return;
    const next = [...messages, { id: uid(), role: "observer" as Role, text }];
    setMessages(next);
    setInput("");
    await respond(next);
  };

  const decide = async (guess: "human" | "ai") => {
    if (busy || reveal) return;
    try {
      const res = await fetch("/api/verdict", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ guess }),
      });
      const data = (await res.json()) as Reveal;
      setReveal(data);
      saveStats({
        cases: stats.cases + 1,
        correct: stats.correct + (data.correct ? 1 : 0),
        fooled: stats.fooled + (data.fooled ? 1 : 0),
      });
    } catch {
      setError("Urteil konnte nicht übermittelt werden.");
    }
  };

  const startTime = caseInfo
    ? new Date(caseInfo.startedAt).toLocaleTimeString("de-DE", {
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
      })
    : "--:--:--";

  return (
    <div className="app">
      <header className="topbar">
        <div className="brand">
          <span className="logo">TURING</span>
          <span className="sub">// BEOBACHTUNGSTERMINAL</span>
        </div>
        <div className="meta">
          <span>
            <span className="dot" />
            LIVE
          </span>
          <span>
            FALL <b>{caseInfo?.caseId ?? "------"}</b>
          </span>
          <span>
            START <b>{startTime}</b>
          </span>
        </div>
      </header>

      <div className="banner">
        SIMULATION — alle Personen, Orte und Notlagen sind{" "}
        <b>frei erfunden</b>. Deine Aufgabe: ein abgefangenes Signal beobachten
        und entscheiden, ob am anderen Ende ein <b>Mensch</b> oder eine{" "}
        <b>KI</b> tippt.
      </div>

      <main className="screen">
        <div className="screen-head">
          <span>EINGEHENDES SIGNAL · UNBEKANNTE QUELLE</span>
          <span className="signal" title={`Signal ${caseInfo?.signal ?? 0}/3`}>
            {[0, 1, 2].map((i) => (
              <i
                key={i}
                className={caseInfo && i < caseInfo.signal ? "on" : ""}
                style={{ height: `${6 + i * 3}px` }}
              />
            ))}
          </span>
        </div>

        <div className="feed" ref={feedRef}>
          {messages.length === 0 && phase === "idle" && (
            <div className="sysline">… warte auf Signal …</div>
          )}

          {messages.map((m) => (
            <div key={m.id} className={`row ${m.role}`}>
              <div className="bubble">{m.text}</div>
            </div>
          ))}

          {busy && (phase === "thinking" || phase === "typing") && (
            <div className="row captive">
              <div className="bubble">
                {phase === "typing" && live ? (
                  <>
                    {live}
                    <span className="cursor" />
                  </>
                ) : (
                  <span className="typing">
                    <span />
                    <span />
                    <span />
                  </span>
                )}
              </div>
            </div>
          )}

          {error && <div className="sysline">⚠ {error}</div>}
        </div>

        <div className="composer">
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") send();
            }}
            placeholder={
              reveal
                ? "Fall abgeschlossen — starte einen neuen Fall"
                : "Antworten / nachhaken …"
            }
            disabled={busy || !!reveal}
            maxLength={500}
          />
          <button
            className="btn-send"
            onClick={send}
            disabled={busy || !!reveal || !input.trim()}
          >
            SENDEN
          </button>
        </div>
      </main>

      <div className="verdict">
        <span className="q">DEIN URTEIL ÜBER DIE QUELLE:</span>
        <div className="actions">
          <button
            className="btn-human"
            onClick={() => decide("human")}
            disabled={busy || !!reveal || messages.length === 0}
          >
            ◉ ECHTER MENSCH
          </button>
          <button
            className="btn-ai"
            onClick={() => decide("ai")}
            disabled={busy || !!reveal || messages.length === 0}
          >
            ◈ KI
          </button>
        </div>
      </div>

      <div className="footer">
        TURING TEST GAME · Antworten werden von einem KI-Modell erzeugt ·
        rein fiktiv
      </div>

      {reveal && (
        <div className="overlay">
          <div className="card">
            <div className="stamp">AUFLÖSUNG</div>
            <h2 className={reveal.correct ? "ok" : "fooled"}>
              {reveal.correct ? "RICHTIG ERKANNT" : "GETÄUSCHT"}
            </h2>
            <div className="truth">
              Es war eine <b>KI</b>.{" "}
              {reveal.fooled
                ? "Du hast sie für einen Menschen gehalten."
                : "Du hast die Maschine entlarvt."}
            </div>

            <div className="dossier">
              <div>
                <span className="k">Tarn-Identität</span>
                <span className="v">
                  {reveal.reveal.name}, {reveal.reveal.age}
                </span>
              </div>
              <div>
                <span className="k">Rolle</span>
                <span className="v">
                  {reveal.reveal.occupation} {reveal.reveal.origin}
                </span>
              </div>
              <div>
                <span className="k">Szenario</span>
                <span className="v">{reveal.reveal.scenario}</span>
              </div>
              <div>
                <span className="k">Tippstil</span>
                <span className="v">{reveal.reveal.style}</span>
              </div>
              <div>
                <span className="k">Verfassung</span>
                <span className="v">{reveal.reveal.mood}</span>
              </div>
            </div>

            <div className="stats">
              <span>
                <b>{stats.cases}</b> Fälle
              </span>
              <span>
                <b>{stats.correct}</b> erkannt
              </span>
              <span>
                <b>{stats.fooled}</b> getäuscht
              </span>
            </div>

            <button className="again" onClick={startCase}>
              ▸ NÄCHSTER FALL
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
