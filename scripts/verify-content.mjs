#!/usr/bin/env node
/**
 * Content integrity check – run with `npm run verify:content`.
 *
 * Fails if any case
 *  - cites a guideline passage id that does not exist,
 *  - has a teaching quote that is not VERBATIM in its passage,
 *  - has duplicate checklist/pitfall/fact ids,
 *  - has a checklist without critical items or an AED without rhythms,
 *  - has a monitor ECG sequence that contradicts the AED rhythm sequence.
 *
 * Uses Node's built-in TypeScript type stripping (Node ≥ 22.18).
 */
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const guideline = JSON.parse(readFileSync(path.join(root, "src/data/guideline/bls-2025.json"), "utf8"));
const { BLS_CASES } = await import(path.join(root, "src/data/cases/bls.ts"));
const { ALS_CASES } = await import(path.join(root, "src/data/cases/als.ts"));
const ALL = [...BLS_CASES, ...ALS_CASES];

const alsGuideline = JSON.parse(readFileSync(path.join(root, "src/data/guideline/als-2025.json"), "utf8"));
const norm = (s) => s.toLowerCase().replace(/min⁻¹/g, "min").replace(/kg⁻¹/g, "kg").replace(/µg/g, "ug").replace(/[^a-z0-9]/g, "");
const passages = new Map([...guideline.passages, ...alsGuideline.passages].map((p) => [p.id, p]));
if (passages.size !== guideline.passages.length + alsGuideline.passages.length) {
  console.error("✗ duplicate passage ids across the BLS and ALS knowledge bases");
  process.exit(1);
}
const errors = [];
let quotes = 0;
let refs = 0;

for (const c of ALL) {
  const where = (s) => `[${c.id}] ${s}`;
  const seen = new Set();
  for (const group of [c.checklist, c.pitfalls, c.facts]) {
    for (const x of group) {
      if (seen.has(x.id) && !c.facts.includes(x)) errors.push(where(`duplicate id ${x.id}`));
      if (!c.facts.includes(x)) seen.add(x.id);
    }
  }
  const factIds = new Set();
  for (const f of c.facts) {
    if (factIds.has(f.id)) errors.push(where(`duplicate fact id ${f.id}`));
    factIds.add(f.id);
  }
  for (const x of [...c.checklist, ...c.pitfalls]) {
    if (!x.refs?.length) errors.push(where(`${x.id} has no guideline refs`));
    for (const r of x.refs ?? []) {
      refs++;
      if (!passages.has(r)) errors.push(where(`${x.id}: unknown passage "${r}"`));
    }
  }
  if (!c.checklist.some((x) => x.critical)) errors.push(where("no critical checklist item"));
  if (c.aed && !c.aed.rhythms.length) errors.push(where("AED without rhythm sequence"));
  if (c.module === "als") {
    if (!c.als) errors.push(where("ALS case without als config"));
    else {
      if (c.als.rosc && c.als.rosc.atCheck > c.als.rhythms.length) errors.push(where("rosc.atCheck beyond the rhythm sequence"));
      const autoItems = new Set(["rhythm_decisions", "adrenaline_early_nonshockable", "adrenaline_after_third_shock", "amiodarone_after_third_shock", "amiodarone_after_fifth_shock", "vector_change", "vascular_access", "io_after_failed_iv", "capnography", "fluids_given"]);
      const autoPits = new Set(["shock_nonshockable", "missed_shock", "adrenaline_too_early", "amiodarone_too_early", "amiodarone_nonshockable", "adrenaline_same_cycle"]);
      for (const x of c.checklist) if (x.auto && !autoItems.has(x.auto)) errors.push(where(`${x.id}: unknown auto rule ${x.auto}`));
      for (const x of c.pitfalls) if (x.auto && !autoPits.has(x.auto)) errors.push(where(`${x.id}: unknown auto pitfall ${x.auto}`));
      if (!c.checklist.some((x) => !x.auto)) errors.push(where("ALS case without AI-assessed items"));
    }
  }
  if (c.monitor) {
    const shockable = new Set(["vf", "pvt"]);
    if (!c.aed) errors.push(where("monitor without AED (the ECG is derived from the AED analyses)"));
    else {
      if (c.monitor.ecg.length !== c.aed.rhythms.length) errors.push(where("monitor.ecg and aed.rhythms differ in length"));
      c.monitor.ecg.forEach((r, i) => {
        const want = c.aed.rhythms[i];
        if (want && (shockable.has(r) ? "shockable" : "non-shockable") !== want)
          errors.push(where(`monitor.ecg[${i}] = ${r} contradicts aed.rhythms[${i}] = ${want}`));
      });
    }
    if (c.monitor.rosc && !c.facts.some((f) => f.id === c.monitor.rosc.afterFact))
      errors.push(where(`monitor.rosc.afterFact "${c.monitor.rosc.afterFact}" is not a fact id`));
  }
  for (const t of c.teaching) {
    quotes++;
    const p = passages.get(t.ref);
    if (!p) {
      errors.push(where(`teaching: unknown passage "${t.ref}"`));
      continue;
    }
    if (!norm(p.text).includes(norm(t.quote))) errors.push(where(`teaching quote not verbatim in ${t.ref}: "${t.quote.slice(0, 80)}…"`));
  }
}

// Geführte Fälle (src/data/klinik): Belege wörtlich, Verweise gültig, Aufgaben lösbar
const { BELEGE } = await import(path.join(root, "src/data/klinik/belege.ts"));
const { GEMEINSAME_ZIELE, ROLLEN } = await import(path.join(root, "src/data/klinik/rollen.ts"));
const { FAELLE } = await import(path.join(root, "src/data/klinik/faelle.ts"));
const benutzt = new Set();
const pruefeBelege = (wo, ids) => {
  for (const id of ids ?? []) {
    benutzt.add(id);
    if (!BELEGE[id]) errors.push(`${wo}: unbekannter Beleg "${id}"`);
  }
};
for (const [id, b] of Object.entries(BELEGE)) {
  const p = passages.get(b.ref);
  if (!p) errors.push(`[beleg ${id}] unbekannte Passage "${b.ref}"`);
  else if (norm(b.quote).length < 15) errors.push(`[beleg ${id}] Zitat zu kurz`);
  else if (!norm(p.text).includes(norm(b.quote))) errors.push(`[beleg ${id}] nicht wörtlich in ${b.ref}: "${b.quote.slice(0, 90)}…"`);
}
let schritte = 0;
for (const r of ROLLEN) {
  const ziele = [...GEMEINSAME_ZIELE, ...r.ziele];
  const zielIds = new Set(ziele.map((z) => z.id));
  if (zielIds.size !== ziele.length) errors.push(`[${r.id}] doppelte Lernziel-id`);
  for (const z of ziele) pruefeBelege(`[${r.id}/${z.id}]`, z.belege);
  for (const s of r.simulationen) if (!ALL.some((c) => c.id === s)) errors.push(`[${r.id}] unbekannte Simulation "${s}"`);
  const fall = FAELLE.find((f) => f.rolle === r.id);
  if (!fall) {
    errors.push(`[${r.id}] kein Fall`);
    continue;
  }
  const geuebt = new Set();
  const keys = new Set();
  for (const q of fall.sequenzen)
    for (const s of q.schritte) {
      schritte++;
      const wo = `[fall ${r.id}/${q.id}/${s.id}]`;
      if (keys.has(`${q.id}/${s.id}`)) errors.push(`${wo} doppelte id`);
      keys.add(`${q.id}/${s.id}`);
      if (!zielIds.has(s.ziel)) errors.push(`${wo} unbekanntes Lernziel "${s.ziel}"`);
      geuebt.add(s.ziel);
      pruefeBelege(wo, s.belege);
      if (!s.belege.length && !s.praxis && s.art !== "material") errors.push(`${wo} weder Beleg noch Praxishinweis`);
      if (s.art === "einzel" || s.art === "mehrfach") {
        const richtig = s.optionen.filter((o) => o.ok).length;
        if (s.art === "einzel" ? richtig !== 1 : richtig < 2) errors.push(`${wo} ${richtig} richtige Antworten`);
        if (richtig === s.optionen.length) errors.push(`${wo} keine falsche Antwort`);
        if (new Set(s.optionen.map((o) => o.text)).size !== s.optionen.length) errors.push(`${wo} doppelte Antwort`);
      }
      if (s.art === "reihenfolge" && new Set(s.folge).size !== s.folge.length) errors.push(`${wo} doppelter Eintrag`);
    }
  for (const z of zielIds) if (!geuebt.has(z)) errors.push(`[${r.id}] Lernziel "${z}" wird im Fall nicht geübt`);
}

if (errors.length) {
  console.error(`✗ ${errors.length} content error(s):\n` + errors.map((e) => "  - " + e).join("\n"));
  process.exit(1);
}
console.log(`✓ ${ROLLEN.length} geführte Fälle · ${schritte} Schritte · ${Object.keys(BELEGE).length} Belege wörtlich geprüft · ${ALL.length} Simulationen · ${refs} Verweise · ${quotes} Lehrzitate (${passages.size} Passagen).`);
