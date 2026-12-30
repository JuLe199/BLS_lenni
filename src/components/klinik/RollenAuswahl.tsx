"use client";

import Link from "next/link";
import { ArrowRight, CheckCircle2 } from "lucide-react";
import { GEMEINSAME_ZIELE, ROLLEN, type Rolle } from "@/data/klinik/rollen";
import { setRolle, useRolle, useStand } from "@/lib/fortschritt";
import RolleIcon from "@/components/klinik/RolleIcon";

function Karte({ r }: { r: Rolle }) {
  const aktiv = useRolle() === r.id;
  const stand = useStand()[r.id];
  return (
    <Link
      href={`/rolle/${r.id}`}
      onClick={() => setRolle(r.id)}
      className={`card group flex items-start gap-4 !p-5 ${aktiv ? "ring-2 ring-resus/60" : ""}`}
    >
      <span className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl text-white ${r.bereich === "team" ? "bg-resus" : "bg-navy dark:bg-slate-600"}`}>
        <RolleIcon id={r.id} className="h-6 w-6" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-lg font-semibold leading-snug text-slate-900 dark:text-white">{r.name}</span>
        {r.zusatz && <span className="block text-sm text-slate-500 dark:text-slate-400">{r.zusatz}</span>}
        <span className="mt-2 block text-sm leading-relaxed text-slate-600 dark:text-slate-300">{r.aufgabe}</span>
        {(aktiv || stand?.beste != null) && (
          <span className="mt-3 flex flex-wrap gap-3 text-xs font-medium">
            {aktiv && <span className="text-resus">Zuletzt gewählt</span>}
            {stand?.beste != null && <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-300"><CheckCircle2 className="h-3.5 w-3.5" /> Bestes Ergebnis {stand.beste} %</span>}
          </span>
        )}
      </span>
      <ArrowRight className="mt-3 h-5 w-5 shrink-0 text-slate-400 transition-transform group-hover:translate-x-0.5" aria-hidden />
    </Link>
  );
}

export default function RollenAuswahl() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:py-12">
      <h1 className="text-3xl font-bold leading-tight text-slate-900 dark:text-white sm:text-4xl">Wer bist du im Team?</h1>
      <p className="mt-3 max-w-2xl text-base leading-relaxed text-slate-600 dark:text-slate-300">
        Wähle deine Rolle bei der Reanimation im Krankenhaus. Du bekommst einen eigenen Fall mit den Lernzielen, die zu deiner Aufgabe passen.
      </p>
      {([
        ["station", "Auf der Normalstation", "Ihr seid zuerst da und assistiert später dem Reanimationsteam."],
        ["team", "Im Reanimationsteam", "Ihr kommt von der Intensivstation und übernehmt die erweiterten Maßnahmen."],
      ] as const).map(([b, titel, text]) => (
        <section key={b} className="mt-8">
          <h2 className="text-lg font-semibold text-slate-900 dark:text-white">{titel}</h2>
          <p className="mb-3 text-sm text-slate-500 dark:text-slate-400">{text}</p>
          <div className="grid gap-4 md:grid-cols-2">{ROLLEN.filter((r) => r.bereich === b).map((r) => <Karte key={r.id} r={r} />)}</div>
        </section>
      ))}
      <section className="mt-10 border-t border-slate-200 pt-6 dark:border-slate-700">
        <h2 className="text-lg font-semibold text-slate-900 dark:text-white">Das lernen alle</h2>
        <ul className="mt-3 grid gap-x-8 gap-y-3 sm:grid-cols-2">
          {GEMEINSAME_ZIELE.map((z) => (
            <li key={z.id}>
              <p className="font-medium text-slate-900 dark:text-white">{z.titel}</p>
              <p className="text-sm text-slate-600 dark:text-slate-300">{z.text}</p>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
