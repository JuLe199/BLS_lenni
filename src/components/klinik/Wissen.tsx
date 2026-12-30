"use client";

import { useState } from "react";
import { ChevronDown, MessageCircleQuestion } from "lucide-react";
import { GEMEINSAME_ZIELE, ROLLEN, type Lernziel } from "@/data/klinik/rollen";
import { useRolle } from "@/lib/fortschritt";
import BelegListe from "@/components/klinik/BelegListe";
import { askTeamLeader } from "@/components/TeamLeader";

function Thema({ z }: { z: Lernziel }) {
  return (
    <details className="group border-b border-slate-200 py-4 dark:border-slate-700">
      <summary className="flex cursor-pointer list-none items-start gap-3">
        <span className="min-w-0 flex-1"><span className="block font-semibold text-slate-900 dark:text-white">{z.titel}</span><span className="block text-sm text-slate-600 dark:text-slate-300">{z.text}</span></span>
        <ChevronDown className="mt-1 h-5 w-5 shrink-0 text-slate-500 transition-transform group-open:rotate-180" aria-hidden />
      </summary>
      <div className="mt-4"><BelegListe ids={z.belege} /></div>
      <button className="btn-secondary mt-4 !px-4 !py-2" onClick={() => askTeamLeader(`${z.titel}: `)}><MessageCircleQuestion className="h-4 w-4 text-knowledge" /> Teamleader dazu fragen</button>
    </details>
  );
}

export default function Wissen() {
  const gespeichert = useRolle();
  const [wahl, setWahl] = useState<string | null>(null);
  const rolle = ROLLEN.find((r) => r.id === (wahl ?? gespeichert)) ?? ROLLEN[0];
  return (
    <div className="mx-auto max-w-3xl px-4 pb-24 pt-6 sm:px-6 lg:pt-10">
      <h1 className="text-2xl font-bold text-slate-900 dark:text-white sm:text-3xl">Wissen zum Nachlesen</h1>
      <p className="mt-2 text-slate-600 dark:text-slate-300">Jede Aussage hat einen Beleg. Tippe ihn an, um die Originalstelle der ERC-Leitlinie auf Englisch zu sehen.</p>
      <h2 className="mt-8 text-lg font-semibold text-slate-900 dark:text-white">Für alle</h2>
      {GEMEINSAME_ZIELE.map((z) => <Thema key={z.id} z={z} />)}
      <div className="mt-10 flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-semibold text-slate-900 dark:text-white">Für deine Rolle</h2>
        <select aria-label="Rolle" value={rolle.id} onChange={(e) => setWahl(e.target.value)} className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-base dark:border-slate-600 dark:bg-slate-800 dark:text-white">
          {ROLLEN.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
        </select>
      </div>
      {rolle.ziele.map((z) => <Thema key={rolle.id + z.id} z={z} />)}
    </div>
  );
}
