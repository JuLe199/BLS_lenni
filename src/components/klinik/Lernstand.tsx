"use client";

import Link from "next/link";
import { useState } from "react";
import { ROLLEN, alleZiele } from "@/data/klinik/rollen";
import { BESTANDEN_AB, LEER, resetStand, useRolle, useStand, zielStand } from "@/lib/fortschritt";
import { bestResult, resetProgress, useResults } from "@/lib/progress";
import RolleIcon from "@/components/klinik/RolleIcon";

export default function Lernstand({ simulationen }: { simulationen: { id: string; title: string }[] }) {
  const stand = useStand();
  const eigene = useRolle();
  const results = useResults();
  const [frage, setFrage] = useState(false);
  const rollen = [...ROLLEN].sort((a, b) => Number(b.id === eigene) - Number(a.id === eigene));
  return (
    <div className="mx-auto max-w-3xl px-4 pb-24 pt-6 sm:px-6 lg:pt-10">
      <h1 className="text-2xl font-bold text-slate-900 dark:text-white sm:text-3xl">Dein Lernstand</h1>
      <p className="mt-2 text-slate-600 dark:text-slate-300">Ein Fall gilt ab {BESTANDEN_AB} % richtigen ersten Antworten als bestanden. Der Stand wird nur in diesem Browser gespeichert.</p>
      <div className="mt-6 space-y-3">
        {rollen.map((r) => {
          const s = stand[r.id] ?? LEER;
          const z = zielStand(r.id, s);
          const begonnen = Object.values(z).some((x) => x.von > 0);
          return (
            <details key={r.id} open={r.id === eigene} className="rounded-2xl border border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-800">
              <summary className="flex cursor-pointer list-none items-center gap-3 px-5 py-4">
                <RolleIcon id={r.id} className="h-5 w-5 shrink-0 text-slate-500" />
                <span className="min-w-0 flex-1 font-semibold text-slate-900 dark:text-white">{r.name}</span>
                <span className={`text-sm font-medium ${s.beste === null ? "text-slate-500 dark:text-slate-400" : s.beste >= BESTANDEN_AB ? "text-emerald-700 dark:text-emerald-300" : "text-amber-700 dark:text-amber-300"}`}>{s.beste !== null ? `${s.beste} %` : begonnen ? "begonnen" : "offen"}</span>
              </summary>
              <div className="border-t border-slate-100 px-5 pb-5 pt-2 dark:border-slate-700">
                {alleZiele(r).map((l) => {
                  const x = z[l.id] ?? { ok: 0, von: 0, gesamt: 1 };
                  return (
                    <div key={l.id} className="flex items-center gap-4 py-2">
                      <span className="min-w-0 flex-1 text-sm text-slate-800 dark:text-slate-100">{l.titel}</span>
                      <span className="h-2 w-24 shrink-0 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700 sm:w-40" aria-hidden><span className="block h-full bg-emerald-600" style={{ width: `${(x.ok / x.gesamt) * 100}%` }} /></span>
                      <span className="w-14 shrink-0 text-right text-sm tabular-nums text-slate-500 dark:text-slate-400">{x.ok} / {x.gesamt}</span>
                    </div>
                  );
                })}
                <Link href={`/rolle/${r.id}`} className="btn-secondary mt-3 !px-4 !py-2">Zur Rolle</Link>
              </div>
            </details>
          );
        })}
      </div>
      <h2 className="mt-10 text-lg font-semibold text-slate-900 dark:text-white">Freie Simulationen</h2>
      <ul className="mt-2 divide-y divide-slate-200 dark:divide-slate-700">
        {simulationen.map((s) => {
          const b = bestResult(results, s.id);
          return <li key={s.id} className="flex justify-between gap-3 py-3"><Link href={`/simulation/${s.id}`} className="font-medium text-slate-800 hover:underline dark:text-slate-100">{s.title}</Link><span className="text-sm text-slate-500 dark:text-slate-400">{b ? `${b.score} von 100` : "offen"}</span></li>;
        })}
      </ul>
      <div className="mt-8">
        {frage ? (
          <div className="flex flex-wrap items-center gap-3"><span className="text-sm text-slate-700 dark:text-slate-200">Gesamten Lernstand löschen?</span><button className="btn-resus !px-4 !py-2" onClick={() => { resetStand(); resetProgress(); setFrage(false); }}>Löschen</button><button className="btn-secondary !px-4 !py-2" onClick={() => setFrage(false)}>Abbrechen</button></div>
        ) : <button className="btn-secondary !px-4 !py-2" onClick={() => setFrage(true)}>Lernstand zurücksetzen</button>}
      </div>
    </div>
  );
}
