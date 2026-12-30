"use client";

import { Activity, Droplet, Syringe, Wind, Zap } from "lucide-react";
import type { AlsState } from "@/lib/sim/als";
import { DRUG_LABEL } from "@/lib/sim/als";
import { formatClock, type SimState } from "@/lib/sim/state";

const AIRWAY_LABEL: Record<AlsState["airway"], string> = {
  none: "ohne Hilfsmittel",
  bag_mask: "Beutel-Maske",
  supraglottic_airway: "supraglottisch",
  intubation: "Endotrachealtubus",
};

/** Quick actions only pre-fill the input – the learner still decides and can edit the wording. */
export const ALS_QUICK_ACTIONS: { label: string; text: string; icon: typeof Zap }[] = [
  { label: "Rhythmuskontrolle", text: "Kompressionen stoppen, alle schauen auf den Monitor: Rhythmuskontrolle.", icon: Activity },
  { label: "Laden und Schock", text: "Weiterdrücken, während der Defi lädt. Sauerstoff weg, alle zurücktreten, Schock.", icon: Zap },
  { label: "Weiterdrücken", text: "Sofort weiterdrücken, 2 Minuten.", icon: Activity },
  { label: "i.v.-Zugang", text: "Bitte leg einen i.v.-Zugang.", icon: Syringe },
  { label: "Adrenalin", text: "Gib 1 mg Adrenalin i.v.", icon: Syringe },
  { label: "Amiodaron 300", text: "Gib 300 mg Amiodaron i.v.", icon: Syringe },
  { label: "Kapnografie", text: "Schließ die Kapnografie an.", icon: Wind },
];

function Row({ label, value, tone = "text-slate-700 dark:text-slate-200" }: { label: string; value: string; tone?: string }) {
  return (
    <div className="flex items-baseline justify-between gap-2 text-xs">
      <span className="text-slate-500 dark:text-slate-500 dark:text-slate-400">{label}</span>
      <span className={`text-right font-medium ${tone}`}>{value}</span>
    </div>
  );
}

/**
 * Read-only protocol of the ALS engine state (defibrillator, access, drugs, airway).
 * Nothing here evaluates the learner – timing is assessed in the debrief.
 */
export default function AlsPanel({ state }: { state: Pick<SimState, "als" | "elapsed"> }) {
  const s = state.als;
  if (!s) return null;
  const sinceCheck = s.lastCheckAt === null ? null : Math.max(0, state.elapsed - s.lastCheckAt);
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-3 dark:border-slate-700 dark:bg-slate-800">
      <h3 className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-slate-500 dark:text-slate-400"><Zap className="h-3.5 w-3.5" /> Reanimationsprotokoll</h3>
      <div className="space-y-1">
        <Row label="Pads" value={!s.padsOn ? "nicht geklebt" : s.vectorChange ? "antero-posterior" : "antero-lateral"} tone={s.padsOn ? undefined : "text-amber-600 dark:text-amber-400"} />
        <Row label="Rhythmuskontrollen" value={String(s.checks)} />
        <Row label="Schocks" value={String(s.shocks)} />
        <Row label="Seit letzter Kontrolle" value={sinceCheck === null ? "–" : `≈ ${formatClock(sinceCheck)}`} />
        <Row label="Zugang" value={s.access === "none" ? (s.ivAttempts ? `keiner (${s.ivAttempts}× i.v. fehlgeschlagen)` : "keiner") : s.access === "iv" ? "i.v." : "i.o."} />
        <Row label="Atemweg" value={AIRWAY_LABEL[s.airway] + (s.oxygen ? " · O₂" : "")} />
        <Row label="Kapnografie" value={s.capnography ? "angeschlossen" : "nicht angeschlossen"} />
      </div>
      <p className="mb-1 mt-3 flex items-center gap-1 text-xs font-semibold text-slate-500 dark:text-slate-400"><Droplet className="h-3 w-3" /> Medikamente</p>
      {s.drugs.length === 0 ? (
        <p className="text-xs text-slate-500 dark:text-slate-400">Noch keine.</p>
      ) : (
        <ul className="space-y-0.5">
          {s.drugs.map((d, i) => (
            <li key={i} className="flex justify-between gap-2 text-xs text-slate-700 dark:text-slate-200">
              <span>{DRUG_LABEL[d.drug]}</span>
              <span className="font-mono text-slate-500 dark:text-slate-400">≈ {formatClock(d.t)}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
