"use client";

import { useCallback, useEffect, useRef, useState } from "react";

const NOETIG = 20;
const FENSTER = 10;

/** Tippübung: 20 Kompressionen, bewertet wird die Frequenz der letzten 10 Abstände. */
export default function TaktUebung({ onFertig }: { onFertig: (ok: boolean) => void }) {
  const zeiten = useRef<number[]>([]);
  const [n, setN] = useState(0);
  const [rate, setRate] = useState<number | null>(null);
  const [versuche, setVersuche] = useState(0);
  const [ende, setEnde] = useState(false);

  const tipp = useCallback(() => {
    if (ende) return;
    const jetzt = performance.now();
    const z = zeiten.current;
    if (z.length && jetzt - z[z.length - 1] > 2500) z.length = 0;
    z.push(jetzt);
    const l = z.slice(-(FENSTER + 1));
    const r = l.length > 3 ? Math.round((60000 * (l.length - 1)) / (l[l.length - 1] - l[0])) : null;
    setN(z.length);
    setRate(r);
    if (z.length >= NOETIG && r !== null) {
      const ok = r >= 100 && r <= 120;
      zeiten.current = [];
      setN(0);
      setVersuche((v) => v + 1);
      if (ok) {
        setEnde(true);
        onFertig(true);
      }
    }
  }, [ende, onFertig]);

  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (e.code !== "Space" || e.repeat) return;
      const t = e.target as HTMLElement;
      if (t.closest("input,textarea,button,a")) return;
      e.preventDefault();
      tipp();
    };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [tipp]);

  const pos = rate === null ? null : Math.min(100, Math.max(0, ((rate - 60) / 100) * 100));
  const hinweis = rate === null ? "Bereit" : rate < 100 ? "Zu langsam" : rate > 120 ? "Zu schnell" : "Im Zielbereich";
  return (
    <div>
      <button
        type="button"
        onPointerDown={(e) => { e.preventDefault(); tipp(); }}
        onKeyDown={(e) => { if ((e.key === " " || e.key === "Enter") && !e.repeat) { e.preventDefault(); tipp(); } }}
        disabled={ende}
        className="flex h-40 w-full touch-manipulation select-none flex-col items-center justify-center rounded-2xl bg-navy text-white transition-transform active:scale-[0.985] disabled:opacity-80 dark:bg-slate-700"
      >
        <span className="text-4xl font-bold tabular-nums">{rate ?? "–"}<span className="ml-1 text-base font-medium">pro Minute</span></span>
        <span className="mt-2 text-sm text-slate-200">{ende ? "Geschafft" : n === 0 && versuche === 0 ? "Hier drücken" : `${n} von ${NOETIG}`}</span>
      </button>
      <div className="relative mt-4 h-3 rounded-full bg-slate-200 dark:bg-slate-700" aria-hidden>
        <div className="absolute inset-y-0 rounded-full bg-emerald-500" style={{ left: "40%", width: "20%" }} />
        {pos !== null && <div className="absolute -top-1 h-5 w-1.5 rounded-full bg-slate-900 transition-[left] dark:bg-white" style={{ left: `calc(${pos}% - 3px)` }} />}
      </div>
      <div className="relative mt-1 h-5 text-xs tabular-nums text-slate-500 dark:text-slate-400" aria-hidden>
        <span className="absolute left-0">60</span><span className="absolute left-[40%] -translate-x-1/2">100</span><span className="absolute left-[60%] -translate-x-1/2">120</span><span className="absolute right-0">160</span>
      </div>
      <p className="mt-1 text-sm font-medium text-slate-800 dark:text-slate-100" aria-live="polite">
        {hinweis}{versuche > 0 && !ende && ". Noch nicht im Zielbereich, drücke weiter für den nächsten Versuch."}
      </p>
      {!ende && (
        <button type="button" className="mt-2 text-sm font-medium text-slate-600 underline underline-offset-2 hover:text-slate-900 dark:text-slate-300" onClick={() => { setEnde(true); onFertig(false); }}>
          Ohne diese Übung weitermachen
        </button>
      )}
    </div>
  );
}
