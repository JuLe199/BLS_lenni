"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Check, CheckCircle2, Lightbulb, RotateCcw, SkipForward, X, XCircle } from "lucide-react";
import type { Fall, FallMonitor, Schritt } from "@/data/klinik/faelle";
import { alleZiele, type Rolle } from "@/data/klinik/rollen";
import { BESTANDEN_AB, LEER, prozent, setRolle, updateStand, useBereit, useStand } from "@/lib/fortschritt";
import PatientMonitor, { type MonitorDisplay } from "@/components/PatientMonitor";
import BelegListe from "@/components/klinik/BelegListe";
import PadUebung from "@/components/klinik/PadUebung";
import TaktUebung from "@/components/klinik/TaktUebung";
import Notfallwagen from "@/components/klinik/Notfallwagen";

/** Feste, vom Schritt abhängige Mischung: gleiche Reihenfolge auf Server und Client. */
function mischen<T>(liste: readonly T[], seed: string): T[] {
  let h = 2166136261;
  for (const c of seed) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  const out = [...liste];
  for (let i = out.length - 1; i > 0; i--) {
    h = Math.imul(h ^ (h >>> 15), 2246822519) >>> 0;
    const j = h % (i + 1);
    [out[i], out[j]] = [out[j], out[i]];
  }
  if (liste.length > 1 && out.every((x, i) => x === liste[i])) out.push(out.shift()!);
  return out;
}

function monitorAnzeige(m: FallMonitor): MonitorDisplay {
  const etco2 = m.etco2 ?? null;
  const basis = { rhythm: m.rhythmus, etco2, capnoConnected: etco2 !== null };
  if (m.rosc) return { ...basis, trace: "sinus", rhythmVisible: true, circulation: "spontaneous", hr: 104, spo2: 95, sys: 96, dia: 55, crt: 3, rosc: true };
  return {
    ...basis, trace: !m.pads ? "none" : m.cpr ? "cpr" : m.rhythmus, rhythmVisible: m.pads && !m.cpr, circulation: m.cpr ? "cpr" : "none",
    hr: m.pads && !m.cpr && m.rhythmus === "pea" ? 40 : null, spo2: null, sys: null, dia: null, crt: null, rosc: false,
  };
}

function Auswahl({ s, seed, onFertig }: { s: Extract<Schritt, { art: "einzel" | "mehrfach" }>; seed: string; onFertig: (ok: boolean) => void }) {
  const opt = useMemo(() => mischen(s.optionen, seed), [s, seed]);
  const [w, setW] = useState<number[]>([]);
  const [fertig, setFertig] = useState(false);
  const mehrfach = s.art === "mehrfach";
  const abgeben = (wahl: number[]) => {
    setW(wahl);
    setFertig(true);
    onFertig(opt.every((x, i) => Boolean(x.ok) === wahl.includes(i)));
  };
  const klick = (i: number) => {
    if (fertig) return;
    if (!mehrfach) return abgeben([i]);
    setW((c) => (c.includes(i) ? c.filter((x) => x !== i) : [...c, i]));
  };
  return (
    <div>
      <div className="space-y-2.5">
        {opt.map((x, i) => {
          const an = w.includes(i);
          const cls = !fertig
            ? an ? "border-blue-600 bg-blue-50 dark:border-blue-400 dark:bg-blue-500/15" : "border-slate-300 bg-white hover:border-slate-500 dark:border-slate-600 dark:bg-slate-800 dark:hover:border-slate-400"
            : x.ok ? "border-emerald-600 bg-emerald-50 dark:border-emerald-500 dark:bg-emerald-500/10"
            : an ? "border-rose-600 bg-rose-50 dark:border-rose-500 dark:bg-rose-500/10" : "border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-800";
          return (
            <button key={x.text} type="button" onClick={() => klick(i)} disabled={fertig} aria-pressed={an} className={`flex w-full items-start gap-3 rounded-xl border px-4 py-3.5 text-left transition-colors ${cls}`}>
              <span className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center border ${mehrfach ? "rounded" : "rounded-full"} ${fertig ? (x.ok ? "border-emerald-700 bg-emerald-700 text-white" : an ? "border-rose-700 bg-rose-700 text-white" : "border-slate-300 dark:border-slate-600") : an ? "border-blue-600 bg-blue-600 text-white" : "border-slate-400"}`} aria-hidden>
                {fertig ? (x.ok ? <Check className="h-3.5 w-3.5" /> : an ? <X className="h-3.5 w-3.5" /> : null) : an ? <Check className="h-3.5 w-3.5" /> : null}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block font-medium leading-snug text-slate-900 dark:text-white">{x.text}</span>
                {fertig && <span className="mt-1 block text-sm leading-relaxed text-slate-600 dark:text-slate-300">{mehrfach && x.ok && !an && <strong className="text-rose-700 dark:text-rose-300">Fehlt bei dir. </strong>}{x.warum}</span>}
              </span>
            </button>
          );
        })}
      </div>
      {mehrfach && !fertig && <button className="btn-primary mt-4" disabled={!w.length} onClick={() => abgeben(w)}>Antwort prüfen</button>}
    </div>
  );
}

function Reihenfolge({ s, seed, onFertig }: { s: Extract<Schritt, { art: "reihenfolge" }>; seed: string; onFertig: (ok: boolean) => void }) {
  const items = useMemo(() => mischen(s.folge, seed), [s, seed]);
  const [w, setW] = useState<string[]>([]);
  const [fertig, setFertig] = useState(false);
  const liste = fertig ? s.folge : items;
  return (
    <div>
      <p className="mb-3 text-sm text-slate-600 dark:text-slate-300">{fertig ? "So ist die richtige Reihenfolge:" : "Tippe die Schritte nacheinander an. Noch einmal tippen nimmt einen Schritt zurück."}</p>
      <ol className="space-y-2.5">
        {liste.map((t, i) => {
          const p = w.indexOf(t);
          const ok = fertig && p === i;
          return (
            <li key={t}>
              <button type="button" disabled={fertig} onClick={() => setW((c) => (c.includes(t) ? c.slice(0, c.indexOf(t)) : [...c, t]))}
                className={`flex w-full items-center gap-3 rounded-xl border px-4 py-3.5 text-left ${fertig ? (ok ? "border-emerald-600 bg-emerald-50 dark:border-emerald-500 dark:bg-emerald-500/10" : "border-rose-600 bg-rose-50 dark:border-rose-500 dark:bg-rose-500/10") : p >= 0 ? "border-blue-600 bg-blue-50 dark:border-blue-400 dark:bg-blue-500/15" : "border-slate-300 bg-white hover:border-slate-500 dark:border-slate-600 dark:bg-slate-800"}`}>
                <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-sm font-bold tabular-nums ${fertig ? "bg-slate-900 text-white dark:bg-white dark:text-slate-900" : p >= 0 ? "bg-blue-600 text-white" : "border border-slate-400 text-transparent"}`}>{fertig ? i + 1 : p >= 0 ? p + 1 : "0"}</span>
                <span className="min-w-0 flex-1 font-medium leading-snug text-slate-900 dark:text-white">{t}</span>
                {fertig && !ok && <span className="shrink-0 text-sm text-rose-700 dark:text-rose-300">bei dir: {p + 1}</span>}
              </button>
            </li>
          );
        })}
      </ol>
      {!fertig && <button className="btn-primary mt-4" disabled={w.length !== items.length} onClick={() => { setFertig(true); onFertig(w.every((t, i) => t === s.folge[i])); }}>Reihenfolge prüfen</button>}
    </div>
  );
}

function SchrittAnsicht({ s, seed, onAntwort, onWeiter, letzter }: { s: Schritt; seed: string; onAntwort: (ok: boolean) => void; onWeiter: () => void; letzter: boolean }) {
  const [ok, setOk] = useState<boolean | null>(null);
  const feedback = useRef<HTMLDivElement>(null);
  const fertig = (x: boolean) => {
    setOk(x);
    onAntwort(x);
    setTimeout(() => feedback.current?.scrollIntoView({ behavior: "smooth", block: "nearest" }), 60);
  };
  return (
    <div>
      <p className="max-w-2xl text-lg leading-relaxed text-slate-800 dark:text-slate-100">{s.lage}</p>
      {s.monitor && <div className="mt-4 max-w-xl"><PatientMonitor view={monitorAnzeige(s.monitor)} als compact revealRhythm={ok !== null} /></div>}
      <h2 className="mb-4 mt-6 max-w-2xl text-xl font-bold leading-snug text-slate-900 dark:text-white">{s.frage}</h2>
      {(s.art === "einzel" || s.art === "mehrfach") && <Auswahl s={s} seed={seed} onFertig={fertig} />}
      {s.art === "reihenfolge" && <Reihenfolge s={s} seed={seed} onFertig={fertig} />}
      {s.art === "pads" && <PadUebung variante={s.variante} onFertig={fertig} />}
      {s.art === "takt" && <TaktUebung onFertig={fertig} />}
      {s.art === "material" && <Notfallwagen onAlleOffen={() => fertig(true)} />}

      {ok !== null && (
        <div ref={feedback} className="mt-6 scroll-mb-6">
          <p className={`flex items-center gap-2 text-lg font-bold ${ok ? "text-emerald-700 dark:text-emerald-300" : "text-rose-700 dark:text-rose-300"}`} role="status">
            {ok ? <CheckCircle2 className="h-5 w-5" aria-hidden /> : <XCircle className="h-5 w-5" aria-hidden />} {ok ? "Richtig" : s.art === "takt" ? "Übung ausgelassen" : "Noch nicht ganz"}
          </p>
          <div className="mt-3 rounded-xl bg-slate-100 px-5 py-4 dark:bg-slate-800/70">
            <h3 className="mb-2 text-sm font-semibold text-slate-900 dark:text-white">Das sagt die ERC-Leitlinie 2025</h3>
            <BelegListe ids={s.belege} />
            {s.praxis && (
              <p className="mt-4 flex gap-2 border-t border-slate-200 pt-3 text-sm leading-relaxed text-slate-700 dark:border-slate-700 dark:text-slate-200">
                <Lightbulb className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" aria-hidden /><span><strong>Aus der Praxis:</strong> {s.praxis}</span>
              </p>
            )}
          </div>
          <button className="btn-resus mt-5" onClick={onWeiter}>{letzter ? "Zur Auswertung" : "Weiter"} <ArrowRight className="h-4 w-4" /></button>
        </div>
      )}
    </div>
  );
}

function Auswertung({ rolle, fall, antworten, uebersprungen, onNeu }: { rolle: Rolle; fall: Fall; antworten: Record<string, boolean>; uebersprungen: string[]; onNeu: () => void }) {
  const p = prozent(antworten);
  const ok = p >= BESTANDEN_AB;
  const ziele = alleZiele(rolle).map((z) => {
    const s = fall.sequenzen.flatMap((q) => q.schritte.filter((x) => x.ziel === z.id).map((x) => antworten[`${q.id}/${x.id}`])).filter((x) => x !== undefined);
    return { z, ok: s.filter(Boolean).length, von: s.length };
  });
  const offen = fall.sequenzen.flatMap((q) => q.schritte.filter((x) => antworten[`${q.id}/${x.id}`] === false).map((x) => ({ q, x })));
  return (
    <div className="mx-auto max-w-3xl px-4 pb-24 pt-8 sm:px-6">
      <p className="text-lg leading-relaxed text-slate-800 dark:text-slate-100">{fall.ausgang}</p>
      <div className="mt-6 flex flex-wrap items-baseline gap-x-4 gap-y-1">
        <h1 className="text-4xl font-bold tabular-nums text-slate-900 dark:text-white">{p} %</h1>
        <p className={`text-lg font-semibold ${ok ? "text-emerald-700 dark:text-emerald-300" : "text-amber-700 dark:text-amber-300"}`}>{ok ? "Bestanden" : `Noch nicht bestanden, nötig sind ${BESTANDEN_AB} %`}</p>
      </div>
      <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">Gezählt wird deine erste Antwort. Der Fall trainiert Entscheidungen und ersetzt kein praktisches Reanimationstraining.</p>

      <h2 className="mt-8 text-lg font-semibold text-slate-900 dark:text-white">Deine Lernziele</h2>
      <ul className="mt-2 divide-y divide-slate-200 dark:divide-slate-700">
        {ziele.map(({ z, ok: o, von }) => (
          <li key={z.id} className="flex items-center gap-3 py-2.5">
            <span className="min-w-0 flex-1 font-medium text-slate-800 dark:text-slate-100">{z.titel}</span>
            <span className={`text-sm font-medium tabular-nums ${von === 0 ? "text-slate-500 dark:text-slate-400" : o === von ? "text-emerald-700 dark:text-emerald-300" : "text-amber-700 dark:text-amber-300"}`}>{von === 0 ? "übersprungen" : `${o} von ${von} richtig`}</span>
          </li>
        ))}
      </ul>

      {offen.length > 0 && (
        <>
          <h2 className="mt-8 text-lg font-semibold text-slate-900 dark:text-white">Das wiederholst du am besten</h2>
          <div className="mt-2 space-y-3">
            {offen.map(({ q, x }) => (
              <details key={q.id + x.id} className="rounded-xl border border-slate-200 bg-white px-4 py-3 dark:border-slate-700 dark:bg-slate-800">
                <summary className="cursor-pointer font-medium text-slate-900 dark:text-white">{x.frage.replace(" Wähle alles Richtige.", "")} <span className="font-normal text-slate-500 dark:text-slate-400">({q.titel})</span></summary>
                <div className="mt-3"><BelegListe ids={x.belege} /></div>
              </details>
            ))}
          </div>
        </>
      )}
      {uebersprungen.length > 0 && <p className="mt-6 text-sm text-slate-600 dark:text-slate-300">Das Material kannst du jederzeit <Link href="/material" className="font-medium text-blue-700 underline dark:text-blue-300">nachholen</Link>.</p>}
      <div className="mt-8 flex flex-wrap gap-3">
        <Link href={`/rolle/${rolle.id}`} className="btn-primary">Zurück zu deiner Rolle</Link>
        <button className="btn-secondary" onClick={onNeu}><RotateCcw className="h-4 w-4" /> Fall wiederholen</button>
      </div>
    </div>
  );
}

function Spiel({ rolle, fall }: { rolle: Rolle; fall: Fall }) {
  const stand = useStand()[rolle.id] ?? LEER;
  const [pos, setPos] = useState(() => {
    for (let q = 0; q < fall.sequenzen.length; q++) {
      const seq = fall.sequenzen[q];
      if (stand.uebersprungen.includes(seq.id)) continue;
      const i = seq.schritte.findIndex((s) => stand.antworten[`${seq.id}/${s.id}`] === undefined);
      if (i >= 0) return { q, i };
    }
    return { q: 0, i: 0 };
  });
  const [ende, setEnde] = useState<{ antworten: Record<string, boolean>; uebersprungen: string[] } | null>(null);
  useEffect(() => setRolle(rolle.id), [rolle.id]);

  const seq = fall.sequenzen[pos.q];
  const s = seq.schritte[pos.i];
  const gesamt = fall.sequenzen.reduce((a, q) => a + q.schritte.length, 0);
  const vorher = fall.sequenzen.slice(0, pos.q).reduce((a, q) => a + q.schritte.length, 0) + pos.i;
  const letzteSeq = pos.q === fall.sequenzen.length - 1;

  const abschluss = (st: { antworten: Record<string, boolean>; uebersprungen: string[] }) => {
    const p = prozent(st.antworten);
    updateStand(rolle.id, (x) => ({ antworten: {}, uebersprungen: [], beste: Math.max(x.beste ?? 0, p), letzte: st.antworten }));
    setEnde({ antworten: st.antworten, uebersprungen: st.uebersprungen });
    window.scrollTo({ top: 0 });
  };
  const weiter = () => {
    if (pos.i + 1 < seq.schritte.length) setPos({ q: pos.q, i: pos.i + 1 });
    else if (!letzteSeq) setPos({ q: pos.q + 1, i: 0 });
    else return abschluss(stand);
    window.scrollTo({ top: 0 });
  };
  const ueberspringen = () => {
    // Teilantworten dieser Sequenz zählen nicht mit.
    const antworten = Object.fromEntries(Object.entries(stand.antworten).filter(([k]) => !k.startsWith(`${seq.id}/`)));
    const neu = { ...stand, antworten, uebersprungen: [...stand.uebersprungen, seq.id] };
    updateStand(rolle.id, () => neu);
    if (letzteSeq) return abschluss(neu);
    setPos({ q: pos.q + 1, i: 0 });
    window.scrollTo({ top: 0 });
  };

  if (ende) return <Auswertung rolle={rolle} fall={fall} {...ende} onNeu={() => { setEnde(null); setPos({ q: 0, i: 0 }); window.scrollTo({ top: 0 }); }} />;

  return (
    <div className="mx-auto max-w-3xl px-4 pb-24 pt-5 sm:px-6 lg:pt-8">
      <div className="flex items-center justify-between gap-3 text-sm">
        <Link href={`/rolle/${rolle.id}`} className="inline-flex items-center gap-1.5 text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white"><ArrowLeft className="h-4 w-4" /> {rolle.name}</Link>
        <span className="tabular-nums text-slate-500 dark:text-slate-400">Schritt {vorher + 1} von {gesamt}</span>
      </div>
      <div className="mt-3 flex gap-1" aria-hidden>
        {fall.sequenzen.map((q, i) => (
          <div key={q.id} className="h-1.5 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700" style={{ flexGrow: q.schritte.length }}>
            <div className="h-full bg-resus transition-[width]" style={{ width: i < pos.q ? "100%" : i === pos.q ? `${(pos.i / q.schritte.length) * 100}%` : "0%" }} />
          </div>
        ))}
      </div>
      <div className="mb-6 mt-5 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-base font-semibold text-slate-600 dark:text-slate-300">{seq.titel}</h1>
        {seq.ueberspringbar && <button className="btn-secondary !px-4 !py-2" onClick={ueberspringen}><SkipForward className="h-4 w-4" /> Material überspringen</button>}
      </div>
      {vorher === 0 && (
        <div className="mb-6 border-b border-slate-200 pb-6 dark:border-slate-700">
          <p className="text-sm text-slate-500 dark:text-slate-400">{fall.ort}</p>
          <p className="mt-1 font-semibold text-slate-900 dark:text-white">{fall.patient}</p>
          <p className="mt-2 max-w-2xl leading-relaxed text-slate-700 dark:text-slate-200">{fall.intro}</p>
        </div>
      )}
      <SchrittAnsicht
        key={`${seq.id}/${s.id}`} s={s} seed={`${rolle.id}/${seq.id}/${s.id}`} letzter={letzteSeq && pos.i === seq.schritte.length - 1}
        onAntwort={(ok) => updateStand(rolle.id, (x) => ({ ...x, antworten: { ...x.antworten, [`${seq.id}/${s.id}`]: ok } }))}
        onWeiter={weiter}
      />
    </div>
  );
}

export default function FallSpieler(p: { rolle: Rolle; fall: Fall }) {
  // Der gespeicherte Stand ist erst im Browser bekannt.
  return useBereit() ? <Spiel {...p} /> : <div className="min-h-screen" />;
}
