import Link from "next/link";
import { BELEGE } from "@/data/klinik/belege";
import { ALL_PASSAGES } from "@/lib/guideline";

export const metadata = { title: "Quellen und KI – eLS" };

const TEILE = [
  ["Geführte Fälle ohne KI", "Die fünf Rollenfälle sind fest geschrieben. Fragen, Antworten und Rückmeldungen ändern sich nicht. Sie funktionieren ohne Zugangscode."],
  ["Jede Leitlinienaussage hat einen Beleg", `${Object.keys(BELEGE).length} deutsche Kernaussagen verweisen auf eine wörtliche Stelle in den ERC-Leitlinien 2025 (Basismaßnahmen und erweiterte Maßnahmen). Beim Bauen der App wird automatisch geprüft, dass jedes Zitat genau so in der Leitlinie steht. Die deutschen Sätze sind eigene Übersetzungen, nicht die offizielle GRC-Fassung.`],
  ["Praxishinweise sind gekennzeichnet", "Manches regelt die Leitlinie nicht, zum Beispiel die Flussrate am Wandanschluss oder das Prüfen eines Zugangs. Solche Hinweise stehen unter „Aus der Praxis“. Die Materialliste folgt dem Resuscitation Council UK."],
  ["Freie Simulationen mit KI", "Hier erzählt eine KI die Szene. Rhythmus, Defibrillator, Medikamentenzeiten und Punkte bestimmt festes Regelwerk. Hinweise der KI müssen wörtliche Zitate enthalten und werden geprüft. Was sich nicht belegen lässt, wird nicht angezeigt."],
  ["Teamleader fragen", `Der Teamleader antwortet nur aus ${ALL_PASSAGES.length} Leitlinienpassagen. Findet er nichts Passendes, sagt er das.`],
];

export default function Page() {
  return (
    <div className="mx-auto max-w-3xl px-4 pb-24 pt-6 sm:px-6 lg:pt-10">
      <h1 className="text-2xl font-bold text-slate-900 dark:text-white sm:text-3xl">Quellen und KI</h1>
      <dl className="mt-6 space-y-6">
        {TEILE.map(([t, x]) => (
          <div key={t}><dt className="font-semibold text-slate-900 dark:text-white">{t}</dt><dd className="mt-1 leading-relaxed text-slate-700 dark:text-slate-200">{x}</dd></div>
        ))}
      </dl>
      <h2 className="mt-10 text-lg font-semibold text-slate-900 dark:text-white">Grenzen</h2>
      <ul className="mt-2 list-disc space-y-1.5 pl-5 leading-relaxed text-slate-700 dark:text-slate-200">
        <li>Die App trainiert Entscheidungen. Drücken, Beatmen und Teamarbeit brauchen praktisches Training.</li>
        <li>Es gelten immer die Vorgaben deines Hauses, zum Beispiel Notrufnummer und Kompetenzen.</li>
        <li>Die KI kann falsch einschätzen, welche Maßnahme du beschrieben hast. Das Protokoll in der Auswertung zeigt jede Zuordnung.</li>
        <li>Der Leitlinientext ist urheberrechtlich geschützt (European Resuscitation Council / Elsevier). Kläre die Nutzung, bevor du die App öffentlich anbietest.</li>
      </ul>
      <p className="mt-6"><Link href="/leitlinie" className="font-medium text-blue-700 underline dark:text-blue-300">Alle Leitlinienpassagen ansehen</Link></p>
    </div>
  );
}
