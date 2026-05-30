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

const uid = () => Math.random().toString(36).slice(2);
const STATS_KEY = "turing_stats_v1";

function splitBubbles(text: string): string[] {
  return text
    .split("[[next]]")
    .map((s) => s.trim())
    .filter(Boolean);
}

export default function Page() {
  const [caseInfo, setCaseInfo] = useState<CaseInfo | null>(null);
  const [messages, setMessages] = useState<Msg[]>([]);
  const [live, setLive] = useState<string>(""); // gerade streamender Text
  const [busy, setBusy] = useState(false); // Modell antwortet
  const [input, setInput] = useState("");
  const [reveal, setReveal] = useState<Reveal | null>(null);
  const [stats, setStats] = useState<Stats>({ cases: 0, correct: 0, fooled: 0 });
  const [error, setError] = useState<string | null>(null);

  const feedRef = useRef<HTMLDivElement>(null);
  const startedRef = useRef(false);

  // Stats aus localStorage laden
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

  // Autoscroll
  useEffect(() => {
    feedRef.current?.scrollTo({ top: feedRef.current.scrollHeight });
  }, [messages, live, busy]);

  // Stream von /api/chat lesen
  const streamReply = useCallback(async (history: Msg[]) => {
    setBusy(true);
    setLive("");
    setError(null);
    let acc = "";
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
      // kleine künstliche "Tipp"-Verzögerung für Realismus
      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        acc += dec.decode(value, { stream: true });
        setLive(acc.replace(/\[\[next\]\]/g, "\n"));
      }
    } catch (e: any) {
      setError(e?.message || "Unbekannter Fehler.");
    } finally {
      const bubbles = splitBubbles(acc);
      if (bubbles.length) {
        setMessages((prev) => [
          ...prev,
          ...bubbles.map((t) => ({ id: uid(), role: "captive" as Role, text: t })),
        ]);
      }
      setLive("");
      setBusy(false);
    }
  }, []);

  // Neuen Fall starten
  const startCase = useCallback(async () => {
    setReveal(null);
    setMessages([]);
    setLive("");
    setInput("");
    setError(null);
    try {
      const res = await fetch("/api/session", { method: "POST" });
      const info = (await res.json()) as CaseInfo;
      setCaseInfo(info);
      // Eröffnungsnachricht holen (leere History)
      await streamReply([]);
    } catch (e: any) {
      setError("Fall konnte nicht gestartet werden.");
    }
  }, [streamReply]);

  // Beim ersten Laden automatisch starten (jeder Besuch = neuer Fall)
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
    await streamReply(next);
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
          {messages.length === 0 && !live && !busy && (
            <div className="sysline">… warte auf Signal …</div>
          )}

          {messages.map((m) => (
            <div key={m.id} className={`row ${m.role}`}>
              <div className="bubble">{m.text}</div>
            </div>
          ))}

          {busy && (
            <div className="row captive">
              <div className="bubble">
                {live ? (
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
