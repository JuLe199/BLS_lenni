"use client";

import { useState } from "react";
import { ArrowDown, RotateCw, Zap } from "lucide-react";
import type { BelegId } from "@/data/klinik/belege";
import BelegListe from "@/components/klinik/BelegListe";

type Pfad = "schock" | "kein";
const PFAD: Record<Pfad, { name: string; rhythmen: string; schritte: string[]; belege: BelegId[] }> = {
  schock: { name: "Defibrillierbar", rhythmen: "VF, pVT", schritte: ["1 Schock, erster mit mindestens 150 J (biphasisch)", "Sofort 2 Minuten weiterdrücken", "Nach dem 3. Schock: Adrenalin 1 mg und Amiodaron 300 mg", "Nach dem 5. Schock: Amiodaron 150 mg", "VF hält nach 3 Schocks an: Vektorwechsel erwägen"], belege: ["algo_schockbar", "energie", "laden", "adrenalin_dritter", "amio_300", "amio_150", "vektor"] },
  kein: { name: "Nicht defibrillierbar", rhythmen: "PEA, Asystolie", schritte: ["Kein Schock", "Adrenalin 1 mg so früh wie möglich", "Sofort 2 Minuten weiterdrücken", "Adrenalin alle 3 bis 5 Minuten wiederholen"], belege: ["algo_nicht_schockbar", "adrenalin_frueh", "adrenalin_wdh"] },
};
const Pfeil = () => <ArrowDown className="mx-auto my-2 h-5 w-5 text-slate-400" aria-hidden />;

export default function Algorithmus() {
  const [p, setP] = useState<Pfad>("schock");
  return (
    <div className="mx-auto max-w-5xl px-4 pb-24 pt-6 sm:px-6 lg:pt-10">
      <h1 className="text-2xl font-bold text-slate-900 dark:text-white sm:text-3xl">Algorithmus im Krankenhaus</h1>
      <p className="mt-2 max-w-2xl text-slate-600 dark:text-slate-300">Der gemeinsame Ablauf für alle Teammitglieder. Wähle einen Rhythmus, um den passenden Weg zu sehen.</p>
      <div className="mt-6 grid gap-8 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <div>
          <div className="rounded-xl bg-navy px-5 py-4 text-center font-semibold text-white dark:bg-slate-700">Keine Reaktion und keine normale Atmung</div>
          <Pfeil />
          <div className="grid gap-2 sm:grid-cols-3">
            {[["Rufen", "Reanimationsteam alarmieren"], ["Drücken", "CPR 30:2 sofort beginnen"], ["Holen", "Notfallwagen und Defibrillator"]].map(([a, b]) => (
              <div key={a} className="rounded-xl border border-slate-300 bg-white px-4 py-3 text-center dark:border-slate-600 dark:bg-slate-800"><p className="font-semibold text-slate-900 dark:text-white">{a}</p><p className="text-sm text-slate-600 dark:text-slate-300">{b}</p></div>
            ))}
          </div>
          <Pfeil />
          <div className="rounded-xl border-2 border-slate-900 bg-white px-5 py-4 text-center font-semibold text-slate-900 dark:border-slate-300 dark:bg-slate-800 dark:text-white">Rhythmus beurteilen</div>
          <Pfeil />
          <div className="grid grid-cols-2 gap-2">
            {(["schock", "kein"] as const).map((k) => (
              <button key={k} onClick={() => setP(k)} aria-pressed={p === k} className={`rounded-xl border-2 px-3 py-3 text-center transition-colors ${p === k ? (k === "schock" ? "border-resus-dark bg-resus-dark text-white" : "border-blue-700 bg-blue-700 text-white") : "border-slate-300 bg-white text-slate-800 hover:border-slate-500 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100"}`}>
                <span className="flex items-center justify-center gap-1.5 font-semibold">{k === "schock" && <Zap className="h-4 w-4" aria-hidden />}{PFAD[k].name}</span>
                <span className="block text-sm opacity-90">{PFAD[k].rhythmen}</span>
              </button>
            ))}
          </div>
          <ol className="mt-3 space-y-2">
            {PFAD[p].schritte.map((t, i) => (
              <li key={t} className="flex gap-3 rounded-xl bg-white px-4 py-3 ring-1 ring-slate-200 dark:bg-slate-800 dark:ring-slate-700"><span className="font-bold tabular-nums text-slate-400">{i + 1}</span><span className="text-slate-800 dark:text-slate-100">{t}</span></li>
            ))}
          </ol>
          <p className="mt-3 flex items-center gap-2 text-sm font-medium text-slate-700 dark:text-slate-200"><RotateCw className="h-4 w-4" aria-hidden /> Nach 2 Minuten: Rhythmus erneut beurteilen, Drückende wechseln.</p>
        </div>
        <div className="space-y-6">
          <section>
            <h2 className="font-semibold text-slate-900 dark:text-white">Währenddessen</h2>
            <ul className="mt-2 list-disc space-y-1 pl-5 text-slate-700 dark:text-slate-200">
              <li>Gut drücken, Pausen kurz halten</li><li>Sauerstoff geben, Kapnografie nutzen</li><li>Früh i.v.-Zugang, sonst i.o.</li><li>Mit Tubus oder i-gel durchgehend drücken</li>
            </ul>
          </section>
          <section>
            <h2 className="font-semibold text-slate-900 dark:text-white">Reversible Ursachen</h2>
            <div className="mt-2 grid grid-cols-2 gap-4 text-slate-700 dark:text-slate-200">
              <div><p className="font-medium">4 H</p><ul className="text-sm leading-relaxed"><li>Hypoxie</li><li>Hypovolämie</li><li>Hypo-/Hyperkaliämie, metabolisch</li><li>Hypo-/Hyperthermie</li></ul></div>
              <div><p className="font-medium">HITS</p><ul className="text-sm leading-relaxed"><li>Herzbeuteltamponade</li><li>Intoxikation</li><li>Thrombose (koronar, pulmonal)</li><li>Spannungspneumothorax</li></ul></div>
            </div>
          </section>
          <section>
            <h2 className="font-semibold text-slate-900 dark:text-white">Direkt nach ROSC</h2>
            <p className="mt-1 text-slate-700 dark:text-slate-200">ABCDE, SpO₂ 94 bis 98 %, normaler PaCO₂, systolisch über 100 mmHg, 12-Kanal-EKG, Ursache behandeln, Temperatur kontrollieren.</p>
          </section>
          <section className="border-t border-slate-200 pt-4 dark:border-slate-700">
            <h2 className="mb-2 font-semibold text-slate-900 dark:text-white">Belege: {PFAD[p].name}</h2>
            <BelegListe ids={[...PFAD[p].belege, "ursachen_4h_hits", "rosc_ziele"]} />
          </section>
        </div>
      </div>
    </div>
  );
}
