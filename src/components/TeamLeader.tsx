"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { Lock, MessageCircleQuestion, Send, ShieldCheck, Trash2, UserRound, X } from "lucide-react";
import { CitationChip } from "@/components/GuidelineCitation";
import { clearAccessCode, getAccessCode, setAccessCode } from "@/lib/progress";
import type { VerifiedCitation } from "@/lib/sim/chat";

interface Statement {
  text: string;
  citations: VerifiedCitation[];
}
interface Exchange {
  question: string;
  status: "loading" | "answered" | "unanswerable" | "error";
  statements?: Statement[];
  partial?: boolean;
  error?: string;
}

const EXAMPLES = [
  "Wann gebe ich bei Kammerflimmern das erste Adrenalin?",
  "Wann gebe ich Amiodaron und in welcher Dosis?",
  "Was mache ich, wenn das Flimmern nach drei Schocks bleibt?",
  "Wie tief und wie schnell soll ich drücken?",
  "Was sind die reversiblen Ursachen?",
];

const EVENT = "els-ask";

/** Opens the Team Leader drawer from anywhere, optionally with a pre-filled question. */
export function askTeamLeader(prefill = "") {
  window.dispatchEvent(new CustomEvent(EVENT, { detail: prefill }));
}

export default function TeamLeader() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [log, setLog] = useState<Exchange[]>([]);
  const [needCode, setNeedCode] = useState<{ question: string; error: string } | null>(null);
  const [code, setCode] = useState("");
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const endRef = useRef<HTMLDivElement>(null);
  const busy = log.some((e) => e.status === "loading");
  const inCase = /^\/simulation\//.test(pathname);

  useEffect(() => {
    const onAsk = (e: Event) => {
      const prefill = (e as CustomEvent<string>).detail ?? "";
      setOpen(true);
      if (prefill) setInput(prefill);
      setTimeout(() => inputRef.current?.focus(), 50);
    };
    window.addEventListener(EVENT, onAsk);
    return () => window.removeEventListener(EVENT, onAsk);
  }, []);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [log, open]);

  const ask = async (q: string) => {
    const question = q.trim();
    if (!question || busy) return;
    const prevAnswered = [...log].reverse().find((e) => e.status === "answered");
    const previous = prevAnswered ? { question: prevAnswered.question, answer: (prevAnswered.statements ?? []).map((s) => s.text).join(" ") } : null;
    setInput("");
    setLog((l) => [...l, { question, status: "loading" }]);
    const settle = (patch: Partial<Exchange>) =>
      setLog((l) => l.map((e, i) => (i === l.length - 1 ? { ...e, ...patch } : e)));
    try {
      const ac = getAccessCode();
      const res = await fetch("/api/ask", {
        method: "POST",
        headers: { "Content-Type": "application/json", ...(ac ? { "x-access-code": ac } : {}) },
        body: JSON.stringify({ question, previous }),
      });
      // Bricht der Hoster ab (Zeitlimit), kommt statt JSON eine HTML-Seite zurück.
      const data = await res.json().catch(() => ({ error: "Die Antwort hat zu lange gedauert. Bitte versuche es noch einmal." }));
      if (res.status === 401 || (res.status === 503 && String(data.error).includes("APP_ACCESS_CODE"))) {
        clearAccessCode();
        setLog((l) => l.slice(0, -1));
        setInput(question);
        setNeedCode({ question, error: res.status === 503 ? data.error : ac ? "Der Zugangscode stimmt nicht." : "" });
        return;
      }
      if (!res.ok || data.error) {
        const base = data.error ?? data.errorMessage ?? "Das hat nicht geklappt.";
        return settle({ status: "error", error: `${base} (HTTP ${res.status}${data.detail ? ` – ${data.detail}` : ""})` });
      }
      if (!data.answerable) return settle({ status: "unanswerable" });
      settle({ status: "answered", statements: data.statements, partial: data.partial });
    } catch {
      settle({ status: "error", error: "Keine Verbindung. Bitte versuche es noch einmal." });
    }
  };

  const submitCode = () => {
    setAccessCode(code.trim());
    const q = needCode?.question ?? "";
    setNeedCode(null);
    setCode("");
    if (q) setTimeout(() => ask(q), 0);
  };

  return (
    <>
      {!open && !inCase && (
        <button
          onClick={() => {
            setOpen(true);
            setTimeout(() => inputRef.current?.focus(), 50);
          }}
          className="fixed bottom-5 right-4 z-40 flex items-center gap-2 rounded-full bg-knowledge p-3.5 text-sm font-semibold text-white shadow-lg sm:px-4 sm:py-3 shadow-knowledge/30 transition-transform hover:scale-[1.03] sm:bottom-6 sm:right-6"
          aria-label="Teamleader fragen"
        >
          <MessageCircleQuestion className="h-5 w-5" />
          <span className="hidden sm:inline">Teamleader fragen</span>
        </button>
      )}

      {open && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-[2px]" onClick={() => setOpen(false)} />
          <aside className="relative flex h-full w-full max-w-md flex-col bg-slate-50 shadow-2xl dark:bg-slate-900" role="dialog" aria-label="Teamleader fragen">
            <header className="flex items-start gap-3 bg-navy px-4 py-4 text-white">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-knowledge"><UserRound className="h-5 w-5" /></span>
              <div className="min-w-0 flex-1">
                <p className="font-semibold">Teamleader fragen</p>
                <p className="text-xs leading-snug text-slate-300">Antwortet nur aus den ERC-Leitlinien 2025, jede Aussage mit wörtlichem Zitat.</p>
              </div>
              {log.length > 0 && (
                <button onClick={() => setLog([])} className="rounded-lg p-1.5 text-slate-300 hover:bg-white/10" aria-label="Verlauf löschen" title="Verlauf löschen">
                  <Trash2 className="h-4 w-4" />
                </button>
              )}
              <button onClick={() => setOpen(false)} className="rounded-lg p-1.5 text-slate-300 hover:bg-white/10" aria-label="Schließen">
                <X className="h-5 w-5" />
              </button>
            </header>

            <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-4 py-4">
              {log.length === 0 && (
                <div>
                  <p className="text-sm text-slate-600 dark:text-slate-300">Frag alles zur Reanimation von Erwachsenen. Steht es nicht in den Leitlinien, sagt der Teamleader das, statt zu raten.</p>
                  <p className="mb-2 mt-4 text-xs font-semibold text-slate-500 dark:text-slate-400">Beispiele</p>
                  <div className="flex flex-col gap-1.5">
                    {EXAMPLES.map((e) => (
                      <button key={e} onClick={() => ask(e)} className="rounded-xl bg-white px-3 py-2 text-left text-sm text-slate-700 ring-1 ring-slate-200 hover:ring-knowledge/50 dark:bg-slate-800 dark:text-slate-200 dark:ring-slate-700">
                        {e}
                      </button>
                    ))}
                  </div>
                </div>
              )}
              {log.map((e, i) => (
                <div key={i} className="space-y-2">
                  <div className="ml-auto w-fit max-w-[85%] rounded-2xl rounded-tr-sm bg-blue-600 px-3.5 py-2 text-sm text-white">{e.question}</div>
                  {e.status === "loading" && (
                    <p className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-500 dark:text-slate-400">
                      <span className="flex gap-1">
                        <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-slate-400 [animation-delay:-0.3s]" />
                        <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-slate-400 [animation-delay:-0.15s]" />
                        <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-slate-400" />
                      </span>
                      Schaut in den Leitlinien nach …
                    </p>
                  )}
                  {e.status === "answered" && (
                    <div className="rounded-2xl rounded-tl-sm bg-white p-3.5 shadow-sm ring-1 ring-slate-200 dark:bg-slate-800 dark:ring-slate-700">
                      <p className="mb-2 flex items-center gap-1 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                        <ShieldCheck className="h-3.5 w-3.5" /> Zitate geprüft
                      </p>
                      <div className="space-y-3">
                        {e.statements?.map((s, k) => (
                          <div key={k}>
                            <p className="text-sm leading-relaxed text-slate-800 dark:text-slate-100">{s.text}</p>
                            {s.citations.map((c, j) => (
                              <p key={j} className="mt-1 text-xs leading-relaxed text-slate-500 dark:text-slate-500 dark:text-slate-400">
                                <span className="italic">„{c.quote}“</span> <CitationChip passageId={c.passageId} quote={c.quote} compact />
                              </p>
                            ))}
                          </div>
                        ))}
                      </div>
                      {e.partial && <p className="mt-2 text-xs text-amber-600 dark:text-amber-400">Teile der Antwort ließen sich nicht belegen und wurden weggelassen.</p>}
                    </div>
                  )}
                  {e.status === "unanswerable" && (
                    <div className="rounded-2xl rounded-tl-sm bg-white p-3.5 text-sm text-slate-600 shadow-sm ring-1 ring-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:ring-slate-700">
                      Dazu findet sich in den ERC-Leitlinien 2025 keine belegbare Antwort. Formuliere die Frage anders oder sieh direkt in der Leitlinie nach.
                    </div>
                  )}
                  {e.status === "error" && <p className="text-xs text-rose-600 dark:text-rose-400">{e.error}</p>}
                </div>
              ))}
              <div ref={endRef} />
            </div>

            {needCode && (
              <form
                onSubmit={(ev) => {
                  ev.preventDefault();
                  submitCode();
                }}
                className="border-t border-slate-200 bg-white px-4 py-3 dark:border-slate-700 dark:bg-slate-800"
              >
                <p className="mb-2 flex items-center gap-1.5 text-sm font-semibold text-slate-900 dark:text-white"><Lock className="h-4 w-4 text-blue-500" /> Zugangscode</p>
                <p className="mb-2 text-xs text-slate-500 dark:text-slate-500 dark:text-slate-400">Die KI-Funktionen sind geschützt. Gib den Zugangscode ein.</p>
                <div className="flex gap-2">
                  <input type="password" autoFocus value={code} onChange={(e) => setCode(e.target.value)} className="min-w-0 flex-1 rounded-xl border border-slate-200 px-3 py-2 text-base dark:border-slate-600 dark:bg-slate-700 dark:text-white" />
                  <button type="submit" disabled={!code.trim()} className="btn-primary !py-2">Freischalten</button>
                </div>
                {needCode.error && <p className="mt-1 text-xs text-rose-600">{needCode.error}</p>}
              </form>
            )}

            <form
              onSubmit={(ev) => {
                ev.preventDefault();
                ask(input);
              }}
              className="flex items-end gap-2 border-t border-slate-200 bg-white px-3 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] dark:border-slate-700 dark:bg-slate-800"
            >
              <textarea
                ref={inputRef}
                value={input}
                rows={2}
                maxLength={600}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    ask(input);
                  }
                }}
                placeholder="Deine Frage an den Teamleader"
                className="min-w-0 flex-1 resize-none rounded-xl border border-slate-200 bg-white px-3 py-2 text-base leading-snug focus:border-knowledge focus:outline-none focus:ring-2 focus:ring-knowledge/20 dark:border-slate-600 dark:bg-slate-900 dark:text-white"
              />
              <button type="submit" disabled={busy || !input.trim()} className="btn-primary h-[3.25rem] !px-4" aria-label="Frage senden">
                <Send className="h-4 w-4" />
              </button>
            </form>
            <p className="bg-white px-4 pb-2 text-xs text-slate-400 dark:bg-slate-800">Zum Lernen, nicht für Entscheidungen an echten Patienten.</p>
          </aside>
        </div>
      )}
    </>
  );
}
