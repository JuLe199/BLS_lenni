"use client";

import { useState } from "react";

interface Zone { id: string; label: string; ok?: boolean; x: number; y: number; w: number; h: number; warum: string }

/** Ansicht von vorn: die rechte Seite des Patienten liegt links im Bild. */
const VORN: Zone[] = [
  { id: "r-clav", label: "Unter dem rechten Schlüsselbein", x: 70, y: 92, w: 48, h: 56, warum: "" },
  { id: "sternum", label: "Mitte des Brustbeins", x: 130, y: 146, w: 40, h: 62, warum: "Hier liegt der Druckpunkt." },
  { id: "l-sternal", label: "Links neben dem Brustbein", x: 174, y: 118, w: 34, h: 58, warum: "" },
  { id: "l-schulter", label: "Linke Schulter", x: 212, y: 82, w: 38, h: 42, warum: "Zu hoch, das Herz liegt nicht im Strompfad." },
  { id: "l-axilla", label: "Linke Seite unter der Achsel", x: 222, y: 160, w: 38, h: 74, warum: "" },
  { id: "bauch", label: "Oberbauch", x: 120, y: 238, w: 60, h: 44, warum: "Zu tief." },
];
/** Ansicht von hinten: die linke Seite des Patienten liegt links im Bild. */
const HINTEN: Zone[] = [
  { id: "h-links", label: "Medial des linken Schulterblatts", x: 96, y: 122, w: 42, h: 58, warum: "" },
  { id: "h-rechts", label: "Medial des rechten Schulterblatts", x: 162, y: 122, w: 42, h: 58, warum: "Falsche Seite, das Herz liegt links." },
  { id: "h-lende", label: "Lendenwirbelsäule", x: 120, y: 232, w: 60, h: 46, warum: "Zu tief." },
];
const LOESUNG = { al: ["r-clav", "l-axilla"], ap: ["l-sternal", "h-links"] };
const HAUT = "#e9c3a3";
const LINIE = "#a87b58";

function Koerper({ zonen, hinten, gewaehlt, fertig, loesung, onClick }: { zonen: Zone[]; hinten?: boolean; gewaehlt: string[]; fertig: boolean; loesung: string[]; onClick: (id: string) => void }) {
  return (
    <figure className="w-full max-w-[280px]">
      <svg viewBox="20 10 260 290" className="w-full rounded-xl bg-slate-100 dark:bg-slate-900/60" role="group" aria-label={hinten ? "Rücken" : "Brustkorb von vorn"}>
        <path d="M150 18 c-15 0 -23 10 -23 24 l0 18 c-28 6 -64 13 -84 28 c-13 11 -17 38 -17 66 l0 150 l248 0 l0 -150 c0 -28 -4 -55 -17 -66 c-20 -15 -56 -22 -84 -28 l0 -18 c0 -14 -8 -24 -23 -24z" fill={HAUT} stroke={LINIE} strokeWidth="1.5" />
        <path d="M48 130 L52 300 M252 130 L248 300" stroke={LINIE} strokeWidth="1.5" fill="none" />
        {hinten ? (
          <g stroke={LINIE} strokeWidth="1.8" fill="none">
            <path d="M150 70 L150 290" strokeDasharray="5 5" />
            <path d="M66 104 L96 116 L88 176 Z M234 104 L204 116 L212 176 Z" />
          </g>
        ) : (
          <g stroke={LINIE} strokeWidth="1.8" fill="none">
            <path d="M144 80 C120 76 92 78 66 88 M156 80 C180 76 208 78 234 88" />
            <path d="M150 84 L150 206" strokeDasharray="5 5" />
            <path d="M150 206 C132 212 108 226 92 246 M150 206 C168 212 192 226 208 246" opacity="0.6" />
            <circle cx="100" cy="176" r="3.5" fill={LINIE} />
            <circle cx="200" cy="184" r="3.5" fill={LINIE} />
          </g>
        )}
        {zonen.map((z) => {
          const an = gewaehlt.includes(z.id);
          const ok = loesung.includes(z.id);
          const fill = fertig && an ? (ok ? "#15803d" : "#be123c") : an ? "#0a1b33" : fertig && ok ? "rgba(21,128,61,.25)" : "rgba(255,255,255,.35)";
          return (
            <g key={z.id} role="button" tabIndex={fertig ? -1 : 0} aria-pressed={an} aria-label={z.label} onClick={() => onClick(z.id)}
              onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onClick(z.id); } }}
              className={fertig ? "" : "cursor-pointer"}>
              <rect x={z.x} y={z.y} width={z.w} height={z.h} rx="9" fill={fill} stroke={fertig && ok ? "#15803d" : "#0a1b33"} strokeWidth={an || (fertig && ok) ? 2.5 : 1.3} strokeDasharray={an ? undefined : "4 4"} />
              {an && <text x={z.x + z.w / 2} y={z.y + z.h / 2 + 4} textAnchor="middle" fill="#fff" fontSize="12" fontWeight="700" className="pointer-events-none">Pad</text>}
            </g>
          );
        })}
      </svg>
      <figcaption className="mt-1 flex justify-between text-xs text-slate-500 dark:text-slate-400">
        <span>{hinten ? "linke Seite" : "rechte Seite"}</span>
        <span className="font-medium">{hinten ? "von hinten" : "von vorn"}</span>
        <span>{hinten ? "rechte Seite" : "linke Seite"}</span>
      </figcaption>
    </figure>
  );
}

export default function PadUebung({ variante, onFertig }: { variante: "al" | "ap"; onFertig: (ok: boolean) => void }) {
  const [w, setW] = useState<string[]>([]);
  const [fertig, setFertig] = useState(false);
  const loesung = LOESUNG[variante];
  const zonen = variante === "ap" ? [...VORN, ...HINTEN] : VORN;
  const klick = (id: string) => {
    if (fertig) return;
    setW((c) => (c.includes(id) ? c.filter((x) => x !== id) : c.length >= 2 ? [c[1], id] : [...c, id]));
  };
  const pruefen = () => {
    setFertig(true);
    onFertig(loesung.every((z) => w.includes(z)));
  };
  const p = { gewaehlt: w, fertig, loesung, onClick: klick };
  return (
    <div>
      <div className="flex flex-wrap justify-center gap-6 sm:justify-start">
        <Koerper zonen={VORN} {...p} />
        {variante === "ap" && <Koerper zonen={HINTEN} hinten {...p} />}
      </div>
      {!fertig ? (
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <button className="btn-primary" disabled={w.length !== 2} onClick={pruefen}>Position prüfen</button>
          <span className="text-sm text-slate-500 dark:text-slate-400">{w.length} von 2 Pads geklebt. Rechts und links gelten aus Sicht des Patienten.</span>
        </div>
      ) : (
        <ul className="mt-4 space-y-1.5 text-sm text-slate-700 dark:text-slate-200">
          {zonen.filter((z) => w.includes(z.id) || loesung.includes(z.id)).map((z) => (
            <li key={z.id}>
              <strong className={loesung.includes(z.id) ? "text-emerald-700 dark:text-emerald-300" : "text-rose-700 dark:text-rose-300"}>{loesung.includes(z.id) ? "Richtig" : "Falsch"}:</strong> {z.label}
              {loesung.includes(z.id) && !w.includes(z.id) && " (nicht gewählt)"}{z.warum && !loesung.includes(z.id) && `. ${z.warum}`}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
