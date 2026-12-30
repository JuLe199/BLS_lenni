# eLS – Reanimation im Krankenhaus

Fallbasiertes E-Learning zur **innerklinischen Reanimation** Erwachsener. Am Anfang wählen Lernende ihre Rolle:

| Rolle | Fall |
|---|---|
| Pflege Normalstation | Herr Albers, Kammerflimmern |
| Assistenzarzt Normalstation (oder in Ausbildung) | Frau Keller, PEA bei Lungenembolie |
| Assistenzarzt Intensivstation (oder PJler) | Herr Yilmaz, Kammerflimmern |
| Oberarzt Intensivstation | Herr Novak, PEA bei Blutung |
| Pflegekraft Intensivstation (oder in Weiterbildung) | Frau Lindner, refraktäres Kammerflimmern |

Alle Rollen üben Auffindesituation und Atmung, CPR, AED mit Klebepositionen und den allgemeinen Algorithmus. Dazu kommen eigene
Lernziele je Rolle. Die Rollen des Reanimationsteams haben zusätzlich eine Materialsequenz, die man überspringen kann.

- **Geführte Fälle** `/fall/[rolle]`: fest geschrieben, ohne KI, ohne Zugangscode
- **Nachschlagen**: `/algorithmus`, `/material`, `/wissen`, `/leitlinie`
- **Freie Simulationen** `/simulation/[id]` und **Teamleader fragen**: mit KI (Gemini), Zugangscode nötig
- **Lernstand** `/lernstand`: wird nur im Browser gespeichert (localStorage)

Stack: Next.js 16, React 19, Tailwind 4. Node.js ≥ 22.18.

## Starten

```bash
npm install
npm run dev
```

`.env.local` (nicht einchecken), nur für die KI-Funktionen:

```
GEMINI_API_KEY=...
GEMINI_MODEL=gemini-4-hydrogen      # Standard
GEMINI_THINKING_LEVEL=low           # low | medium | high
APP_ACCESS_CODE=...                 # in Produktion Pflicht
AI_BUDGET_MS=25000                  # muss unter dem Zeitlimit des Hosters liegen
```

## Inhalte ändern

| Was | Wo |
|---|---|
| Rollen und Lernziele | `src/data/klinik/rollen.ts` |
| Geführte Fälle | `src/data/klinik/faelle.ts` |
| Belege (deutsche Aussage + wörtliches Zitat) | `src/data/klinik/belege.ts` |
| Material | `src/data/klinik/material.ts` |
| Simulationen | `src/data/cases/bls.ts`, `src/data/cases/als.ts` |
| Leitlinientext (ERC 2025, aus den PDFs erzeugt) | `src/data/guideline/*.json`, `npm run guideline:build`, `npm run guideline:build:als` |

Nach jeder Änderung `npm run verify:content` ausführen. Das prüft unter anderem, dass jedes Zitat wörtlich in der Leitlinie steht,
jede Frage lösbar ist und jedes Lernziel im Fall vorkommt. Aussagen, die nicht in der Leitlinie stehen, gehören in `praxis`
und erscheinen als „Aus der Praxis“. `npm run test:als` prüft das Regelwerk der Simulationen.

## Schutz vor falschen KI-Aussagen

- Die KI bekommt nur Leitlinienpassagen als Quelle; jedes Zitat wird wörtlich geprüft (`src/lib/sim/guards.ts`).
- Ein zweiter, unabhängiger Aufruf prüft, ob die Aussage aus dem Zitat folgt (`src/lib/sim/entailment.ts`). Sonst wird sie ausgeblendet.
- Rhythmus, AED, Defibrillator, Medikamentenzeiten, ROSC und Punkte bestimmt festes Regelwerk (`src/lib/sim/{state,als,scoring}.ts`).

## Veröffentlichen

Netlify mit Git-Deploy; `GEMINI_API_KEY` und `APP_ACCESS_CODE` dort als Umgebungsvariablen setzen.

Der Leitlinientext gehört dem European Resuscitation Council / Elsevier. Die Nutzung vor einer öffentlichen Bereitstellung klären.
Die App ist ein Übungswerkzeug und ersetzt weder Reanimationskurs noch Hausstandards.
