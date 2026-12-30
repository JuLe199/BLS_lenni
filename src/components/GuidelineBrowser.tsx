"use client";

import { useEffect, useMemo, useState } from "react";
import { Search, ExternalLink } from "lucide-react";
import { GUIDELINES, type GuidelineId, type Passage } from "@/lib/guideline";

const KIND_LABEL: Record<Passage["kind"], string> = {
  recommendation: "Empfehlung",
  figure: "Abbildung/Tabelle (abgeschrieben)",
  definition: "Definition",
  evidence: "Evidenz",
};

export default function GuidelineBrowser() {
  const [q, setQ] = useState("");
  const [gid, setGid] = useState<GuidelineId>("bls");
  useEffect(() => {
    const fromUrl = new URLSearchParams(window.location.search).get("g");
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (fromUrl === "als" || fromUrl === "bls") setGid(fromUrl);
  }, []);
  const G = GUIDELINES[gid];
  const groups = useMemo(() => {
    const needle = q.trim().toLowerCase();
    const list = GUIDELINES[gid].passages.filter((p) => !needle || (p.title + " " + p.text).toLowerCase().includes(needle));
    const map = new Map<string, Passage[]>();
    for (const p of list) map.set(p.section, [...(map.get(p.section) ?? []), p]);
    return Array.from(map.entries());
  }, [q, gid]);

  return (
    <div className="mx-auto max-w-4xl px-4 pb-24 pt-6 sm:px-6 lg:pt-10">
      <h1 className="text-2xl font-bold text-slate-900 dark:text-white sm:text-3xl">Leitlinie im Original</h1>
      <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
        Alle Aussagen der App stützen sich auf diese Passagen. Der Text ist das englische Original (ohne Literaturnummern),
        Abbildungen sind von Hand abgeschrieben. Quelle: {G.source.authors}{" "}
        <em>{G.source.title}</em>. {G.source.journal}.{" "}
        <a href={`https://doi.org/${G.source.doi}`} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-0.5 text-blue-600 hover:underline dark:text-blue-400">
          doi:{G.source.doi} <ExternalLink className="h-3 w-3" />
        </a>
      </p>
      <div className="mt-4 inline-flex rounded-xl border border-slate-200 bg-white p-1 dark:border-slate-700 dark:bg-slate-800">
        {(["bls", "als"] as GuidelineId[]).map((id) => (
          <button key={id} onClick={() => setGid(id)} className={`rounded-lg px-4 py-1.5 text-sm font-semibold ${gid === id ? "bg-blue-500 text-white" : "text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-700"}`}>
            {GUIDELINES[id].source.short} <span className="font-normal opacity-70">({GUIDELINES[id].passages.length})</span>
          </button>
        ))}
      </div>
      <div className="sticky top-14 z-10 mt-3 bg-background/90 py-2 backdrop-blur lg:top-0">
        <label className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 dark:border-slate-700 dark:bg-slate-800">
          <Search className="h-4 w-4 text-slate-400" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Suche auf Englisch, z. B. mattress" className="w-full bg-transparent text-base outline-none dark:text-white" />
        </label>
      </div>
      <div className="mt-4 space-y-8">
        {groups.map(([section, ps]) => (
          <section key={section}>
            <h2 className="mb-3 text-sm font-semibold text-slate-500 dark:text-slate-400">{section}</h2>
            <div className="space-y-3">
              {ps.map((p) => (
                <article key={p.id} id={p.id} className="card scroll-mt-24 !p-5">
                  <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                    <h3 className="font-semibold text-slate-900 dark:text-white">{p.title}</h3>
                    <span className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                      <span className="rounded bg-slate-100 px-1.5 py-0.5 dark:bg-slate-700">{KIND_LABEL[p.kind]}</span>
                      S. {p.page}
                    </span>
                  </div>
                  <p className="text-sm leading-relaxed text-slate-700 dark:text-slate-300">{p.text}</p>
                </article>
              ))}
            </div>
          </section>
        ))}
        {groups.length === 0 && <p className="text-sm text-slate-500">Keine Passage zu „{q}“ gefunden.</p>}
      </div>
    </div>
  );
}
