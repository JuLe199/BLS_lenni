"use client";

import Link from "next/link";
import { ArrowRight, CheckCircle2, MessageSquareText, Play, Users } from "lucide-react";
import { GEMEINSAME_ZIELE, type Lernziel, type Rolle } from "@/data/klinik/rollen";
import type { Fall } from "@/data/klinik/faelle";
import { LEER, useStand, zielStand } from "@/lib/fortschritt";
import RolleIcon from "@/components/klinik/RolleIcon";

export interface SimKurz { id: string; title: string; teaser: string; minutes: number }

function Ziele({ ziele, stand }: { ziele: Lernziel[]; stand: ReturnType<typeof zielStand> }) {
  return (
    <ul className="divide-y divide-slate-100 dark:divide-slate-700/60">
      {ziele.map((z) => {
        const s = stand[z.id];
        const fertig = s && s.von === s.gesamt && s.ok === s.gesamt;
        return (
          <li key={z.id} className="flex items-start gap-3 py-3">
            <CheckCircle2 className={`mt-0.5 h-5 w-5 shrink-0 ${fertig ? "text-emerald-600 dark:text-emerald-400" : "text-slate-300 dark:text-slate-600"}`} aria-hidden />
            <span className="min-w-0 flex-1">
              <span className="block font-medium text-slate-900 dark:text-white">{z.titel}</span>
              <span className="block text-sm leading-relaxed text-slate-600 dark:text-slate-300">{z.text}</span>
            </span>
            {s && s.von > 0 && <span className="shrink-0 text-sm tabular-nums text-slate-500 dark:text-slate-400">{s.ok} von {s.gesamt}</span>}
          </li>
        );
      })}
    </ul>
  );
}

export default function RollenSeite({ rolle, fall, simulationen }: { rolle: Rolle; fall: Fall; simulationen: SimKurz[] }) {
  const stand = useStand()[rolle.id] ?? LEER;
  const ziele = zielStand(rolle.id, stand);
  const begonnen = Object.keys(stand.antworten).length > 0;
  return (
    <div className="mx-auto max-w-5xl px-4 pb-24 pt-6 sm:px-6 lg:pt-10">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className={`flex h-11 w-11 items-center justify-center rounded-xl text-white ${rolle.bereich === "team" ? "bg-resus" : "bg-navy dark:bg-slate-600"}`}><RolleIcon id={rolle.id} className="h-5 w-5" /></span>
          <div>
            <h1 className="text-2xl font-bold leading-tight text-slate-900 dark:text-white">{rolle.name}</h1>
            {rolle.zusatz && <p className="text-sm text-slate-500 dark:text-slate-400">{rolle.zusatz}</p>}
          </div>
        </div>
        <Link href="/" className="btn-secondary !px-4 !py-2"><Users className="h-4 w-4" /> Rolle wechseln</Link>
      </div>

      <section className="mt-6 rounded-2xl bg-navy p-6 text-white sm:p-8">
        <p className="text-sm text-slate-300">{fall.ort}</p>
        <h2 className="mt-1 text-2xl font-bold">Dein Fall: {fall.titel}</h2>
        <p className="mt-2 text-sm font-medium text-slate-200">{fall.patient}</p>
        <p className="mt-3 max-w-2xl leading-relaxed text-slate-200">{fall.intro}</p>
        <div className="mt-5 flex flex-wrap items-center gap-4">
          <Link href={`/fall/${rolle.id}`} className="btn-resus"><Play className="h-4 w-4" /> {begonnen ? "Fall fortsetzen" : stand.beste !== null ? "Fall wiederholen" : "Fall starten"}</Link>
          <span className="text-sm text-slate-300">Etwa {fall.minuten} Minuten{stand.beste !== null && `, bestes Ergebnis ${stand.beste} %`}</span>
        </div>
      </section>

      <div className="mt-8 grid gap-x-10 gap-y-8 md:grid-cols-2">
        <section>
          <h2 className="text-lg font-semibold text-slate-900 dark:text-white">Deine Lernziele</h2>
          <Ziele ziele={rolle.ziele} stand={ziele} />
        </section>
        <section>
          <h2 className="text-lg font-semibold text-slate-900 dark:text-white">Lernziele für alle</h2>
          <Ziele ziele={GEMEINSAME_ZIELE} stand={ziele} />
        </section>
      </div>

      <section className="mt-10">
        <h2 className="text-lg font-semibold text-slate-900 dark:text-white">Ablauf des Falls</h2>
        <ol className="mt-3 grid gap-2 sm:grid-cols-2">
          {fall.sequenzen.map((s, i) => (
            <li key={s.id} className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm dark:border-slate-700 dark:bg-slate-800">
              <span className="font-semibold tabular-nums text-slate-400">{i + 1}</span>
              <span className="min-w-0 flex-1 font-medium text-slate-800 dark:text-slate-100">{s.titel}</span>
              {s.ueberspringbar && <span className="text-xs text-slate-500 dark:text-slate-400">überspringbar</span>}
            </li>
          ))}
        </ol>
      </section>

      <section className="mt-10">
        <h2 className="text-lg font-semibold text-slate-900 dark:text-white">Frei üben mit KI</h2>
        <p className="mt-1 max-w-2xl text-sm text-slate-600 dark:text-slate-300">Hier schreibst du selbst, was du tust und sagst. Die KI erzählt, wie es weitergeht. Dafür brauchst du den Zugangscode.</p>
        <div className="mt-3 grid gap-3 md:grid-cols-2">
          {simulationen.map((s) => (
            <Link key={s.id} href={`/simulation/${s.id}`} className="card group flex items-start gap-3 !p-5">
              <MessageSquareText className="mt-0.5 h-5 w-5 shrink-0 text-knowledge" aria-hidden />
              <span className="min-w-0 flex-1">
                <span className="block font-semibold text-slate-900 dark:text-white">{s.title}</span>
                <span className="mt-1 block text-sm text-slate-600 dark:text-slate-300">{s.teaser}</span>
              </span>
              <ArrowRight className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" aria-hidden />
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
