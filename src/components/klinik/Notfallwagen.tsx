"use client";

import { useState } from "react";
import { Check, ChevronDown, Zap } from "lucide-react";
import { MATERIAL, MATERIAL_QUELLE } from "@/data/klinik/material";

/** Notfallwagen zum Aufziehen. `onAlleOffen` wird aufgerufen, sobald jedes Fach einmal offen war. */
export default function Notfallwagen({ onAlleOffen }: { onAlleOffen?: () => void }) {
  const [offen, setOffen] = useState<string | null>(null);
  const [gesehen, setGesehen] = useState<string[]>([]);
  const klick = (id: string) => {
    setOffen((o) => (o === id ? null : id));
    if (gesehen.includes(id)) return;
    const neu = [...gesehen, id];
    setGesehen(neu);
    if (neu.length === MATERIAL.length) onAlleOffen?.();
  };
  return (
    <div>
      <div className="overflow-hidden rounded-2xl border-2 border-slate-300 bg-slate-200 p-2 dark:border-slate-600 dark:bg-slate-900">
        {MATERIAL.map((f) => (
          <div key={f.id} className="mb-1.5 overflow-hidden rounded-lg bg-white last:mb-0 dark:bg-slate-800">
            <button type="button" onClick={() => klick(f.id)} aria-expanded={offen === f.id} className="flex w-full items-center gap-3 px-4 py-3 text-left">
              <span className="h-6 w-3 shrink-0 rounded-sm" style={{ background: f.farbe }} aria-hidden />
              <span className="flex-1 font-semibold text-slate-900 dark:text-white">{f.titel}</span>
              {gesehen.includes(f.id) && <Check className="h-4 w-4 text-emerald-600 dark:text-emerald-400" aria-label="angesehen" />}
              <ChevronDown className={`h-4 w-4 text-slate-500 transition-transform ${offen === f.id ? "rotate-180" : ""}`} aria-hidden />
            </button>
            {offen === f.id && (
              <ul className="grid gap-x-6 gap-y-3 border-t border-slate-100 px-4 py-4 dark:border-slate-700 sm:grid-cols-2">
                {f.teile.map((t) => (
                  <li key={t.name} className="text-sm">
                    <p className="font-medium text-slate-900 dark:text-white">{t.name}{t.sofort && <Zap className="ml-1 inline h-3.5 w-3.5 text-resus" aria-label="sofort griffbereit" />}</p>
                    <p className="text-slate-600 dark:text-slate-300">{t.wofuer}</p>
                    {t.tipp && <p className="mt-0.5 text-slate-500 dark:text-slate-400">{t.tipp}</p>}
                  </li>
                ))}
              </ul>
            )}
          </div>
        ))}
      </div>
      <p className="mt-2 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
        <Zap className="mr-0.5 inline h-3 w-3 text-resus" aria-hidden /> muss sofort griffbereit sein. Auswahl nach <a className="underline" href={MATERIAL_QUELLE.url} target="_blank" rel="noopener noreferrer">{MATERIAL_QUELLE.titel}</a>. Die Aufteilung der Fächer ist ein Beispiel.
      </p>
    </div>
  );
}
