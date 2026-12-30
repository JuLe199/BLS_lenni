/**
 * ALS case library – ERC Guidelines 2025 Adult Advanced Life Support.
 *
 * Rules for authors (checked by `npm run verify:content`):
 * - Every checklist item / pitfall cites passage ids (ALS: src/data/guideline/als-2025.json,
 *   BLS passages may be cited as well).
 * - Teaching quotes are VERBATIM.
 * - Everything that can be decided by rules is `auto` (drug timing, shock decisions, access,
 *   capnography) – evaluated by src/lib/sim/als.ts, never by the AI.
 * - The rhythm sequence, ROSC conditions and monitor values are authored here; the AI never
 *   names the rhythm – the learner has to read the monitor.
 */
import type { ChecklistItem, Pitfall, SimCase } from "@/lib/cases/types";

const R = {
  ihca: "als-rec-treatment-of-in-hospital-cardiac-arrest",
  algorithm: "als-fig2-algorithm",
  ihcaAlgorithm: "als-fig3-inhospital",
  keyMessages: "als-fig1-key-messages",
  aedVsManual: "als-rec-defibrillation-automated-external-defibrillation",
  strategy: "als-rec-defibrillation-defibrillation-strategy",
  safeDefib: "als-rec-defibrillation-safe-and-effective-defibrillation",
  pads: "als-rec-defibrillation-defibrillation-pads-and-paddles",
  energy: "als-rec-defibrillation-energy-levels-and-number-of-shock",
  refractory: "als-rec-defibrillation-refractory-ventricular-fibrillati",
  airway: "als-rec-airway-and-ventilation",
  access: "als-rec-medication-and-fluids-vascular-access",
  vasopressor: "als-rec-medication-and-fluids-vasopressor-drugs",
  antiarrhythmic: "als-rec-medication-and-fluids-antiarrhythmic-drugs",
  fluids: "als-rec-medication-and-fluids-fluids",
  otherDrugs: "als-rec-medication-and-fluids-other-medication",
  capno: "als-rec-waveform-capnography-during-advanced-life-suppor",
  pocus: "als-rec-use-of-ultrasound-imaging-during-advanced-life-s",
  mechanical: "als-rec-devices-mechanical-chest-compression-devices",
} as const;

/* ------------------------------------------------------------------ shared items */
const item = {
  confirmArrest: (): ChecklistItem => ({
    id: "confirm_arrest",
    label: "Stellt den Kreislaufstillstand schnell fest, Kompressionen laufen weiter",
    criteria: "Prüft Lebenszeichen und Atmung (mit Erfahrung auch den Karotispuls) in etwa 10 s, benennt den Kreislaufstillstand und sorgt dafür, dass gute Kompressionen beginnen oder weiterlaufen.",
    refs: [R.ihcaAlgorithm, R.ihca],
    weight: 2,
  }),
  padsDuringCpr: (): ChecklistItem => ({
    id: "pads_during_cpr",
    label: "Pads kleben, während weitergedrückt wird",
    criteria: "Lässt die Pads (antero-lateral) kleben, ohne dafür die Kompressionen zu unterbrechen.",
    refs: [R.strategy, R.pads],
    weight: 2,
  }),
  rhythmDecisions: (): ChecklistItem => ({
    id: "rhythm_decisions",
    label: "Bei jeder Rhythmuskontrolle richtig entschieden (Schock oder nicht)",
    criteria: "Prüft das System: defibrillierbarer Rhythmus → Schock, nicht defibrillierbar → sofort weiter CPR.",
    refs: [R.algorithm, R.aedVsManual],
    weight: 3,
    critical: true,
    auto: "rhythm_decisions",
  }),
  safeShock: (): ChecklistItem => ({
    id: "safe_short_shock",
    label: "Lädt während der Kompressionen, sichert, kurze Pause",
    criteria: "Lässt den Defibrillator laden, während weitergedrückt wird. Nur für den Schock selbst treten alle zurück und der Sauerstoff kommt weg (mindestens 1 m), sodass die Pause sehr kurz bleibt.",
    refs: [R.strategy, R.safeDefib],
    weight: 2,
  }),
  energy: (): ChecklistItem => ({
    id: "shock_energy",
    label: "Passende Schockenergie",
    criteria: "Wählt für den ersten biphasischen Schock mindestens 150 J (oder die höchste Stufe, wenn das Gerät unbekannt ist). Darf für weitere Schocks steigern.",
    refs: [R.energy],
    weight: 1,
  }),
  resumeImmediately: (): ChecklistItem => ({
    id: "resume_immediately",
    label: "Drückt sofort 2 Minuten weiter",
    criteria: "Lässt nach jedem Schock (oder der Entscheidung gegen einen Schock) sofort 2 Minuten weiterdrücken, ohne Pulskontrolle direkt nach dem Schock.",
    refs: [R.strategy, R.algorithm],
    weight: 2,
  }),
  access: (): ChecklistItem => ({
    id: "vascular_access",
    label: "Gefäßzugang gelegt (erst i.v., bei Misserfolg i.o.)",
    criteria: "Prüft das System anhand der tatsächlichen Schritte.",
    refs: [R.access],
    weight: 1,
    auto: "vascular_access",
  }),
  airway: (): ChecklistItem => ({
    id: "airway_oxygen",
    label: "Sauerstoff und stufenweise Atemwegssicherung",
    criteria: "Gibt hochdosiert Sauerstoff mit wirksamer Beutel-Masken-Beatmung und steigert stufenweise auf supraglottischen Atemweg oder Tubus (Tubus nur durch Geübte, mit Kapnografie). Mit gesichertem Atemweg: 10 Beatmungen pro Minute und durchgehende Kompressionen.",
    refs: [R.airway],
    weight: 2,
  }),
  capno: (): ChecklistItem => ({
    id: "capnography",
    label: "Nutzt die Kapnografie",
    criteria: "Prüft das System anhand der tatsächlichen Schritte.",
    refs: [R.capno],
    weight: 1,
    auto: "capnography",
  }),
  reversible: (detail: string): ChecklistItem => ({
    id: "reversible_causes",
    label: "Sucht aktiv nach reversiblen Ursachen",
    criteria: `Geht reversible Ursachen systematisch durch (Hypoxie, Hypovolämie, Hyper-/Hypokaliämie/metabolisch, Hypo-/Hyperthermie, Intoxikation, Tamponade, Spannungspneumothorax, Thrombose) und fragt nach den nötigen Informationen. ${detail}`,
    refs: [R.algorithm, R.ihca],
    weight: 2,
  }),
  postRosc: (): ChecklistItem => ({
    id: "post_rosc",
    label: "Erste Schritte nach ROSC",
    criteria: "Geht nach ROSC nach ABCDE vor und nennt mindestens zwei von: SpO2-Ziel 94–98 %, normaler PaCO2, systolisch über 100 mmHg, 12-Kanal-EKG, Ursache finden und behandeln, Temperaturkontrolle.",
    refs: [R.algorithm],
    weight: 2,
  }),
};

const pit = {
  shockNonShockable: (): Pitfall => ({ id: "shock_nonshockable", label: "Schock bei nicht defibrillierbarem Rhythmus", criteria: "Prüft das System anhand der tatsächlichen Schritte.", refs: [R.algorithm], auto: "shock_nonshockable" }),
  missedShock: (): Pitfall => ({ id: "missed_shock", label: "Defibrillierbaren Rhythmus nicht geschockt", criteria: "Prüft das System anhand der tatsächlichen Schritte.", refs: [R.strategy, R.algorithm], auto: "missed_shock" }),
  adrenalineTooEarly: (): Pitfall => ({ id: "adrenaline_too_early", label: "Adrenalin vor dem dritten Schock (defibrillierbar)", criteria: "Prüft das System anhand der tatsächlichen Schritte.", refs: [R.vasopressor], auto: "adrenaline_too_early" }),
  amiodaroneTooEarly: (): Pitfall => ({ id: "amiodarone_too_early", label: "Amiodaron zu früh", criteria: "Prüft das System anhand der tatsächlichen Schritte.", refs: [R.antiarrhythmic], auto: "amiodarone_too_early" }),
  amiodaroneNonShockable: (): Pitfall => ({ id: "amiodarone_nonshockable", label: "Antiarrhythmikum bei nicht defibrillierbarem Rhythmus", criteria: "Prüft das System anhand der tatsächlichen Schritte.", refs: [R.antiarrhythmic], auto: "amiodarone_nonshockable" }),
  adrenalineSameCycle: (): Pitfall => ({ id: "adrenaline_same_cycle", label: "Adrenalin im selben Zyklus wiederholt", criteria: "Prüft das System anhand der tatsächlichen Schritte.", refs: [R.vasopressor], auto: "adrenaline_same_cycle" }),
  longPause: (): Pitfall => ({
    id: "long_pause",
    label: "Lange Unterbrechung der Kompressionen",
    criteria: "Unterbricht länger als nötig, zum Beispiel erst nach dem Stoppen laden, Pulskontrolle direkt nach dem Schock, lange Rhythmus- oder Pulskontrolle, Pause für Intubation oder Zugang.",
    refs: [R.strategy, R.airway],
  }),
  unsafeShock: (): Pitfall => ({
    id: "unsafe_shock",
    label: "Unsicherer Schock",
    criteria: "Löst den Schock aus, während noch jemand drückt oder den Patienten berührt, oder lässt Sauerstoffmaske/Beutel dabei auf der Brust.",
    refs: [R.safeDefib],
  }),
  routineCalcium: (): Pitfall => ({
    id: "routine_calcium_bicarbonate",
    label: "Kalzium, Natriumbikarbonat oder Kortison als Routine",
    criteria: "Ordnet Kalzium, Natriumbikarbonat oder Kortikosteroide an, ohne dass der Fall einen besonderen Grund dafür nennt.",
    refs: [R.otherDrugs],
  }),
  stopForEtco2: (): Pitfall => ({
    id: "stopped_for_etco2",
    label: "Hört nur wegen eines ETCO₂-Anstiegs auf zu drücken",
    criteria: "Unterbricht die Kompressionen allein wegen eines steigenden Kapnografiewerts, ohne andere Zeichen für ROSC.",
    refs: [R.capno],
  }),
};

const BLOCKED_BY: Record<string, string[]> = {
  rhythm_decisions: ["shock_nonshockable", "missed_shock"],
  safe_short_shock: ["unsafe_shock", "long_pause"],
  resume_immediately: ["long_pause"],
  adrenaline_after_third_shock: ["adrenaline_too_early", "adrenaline_same_cycle"],
  adrenaline_early: ["adrenaline_same_cycle"],
  amiodarone_after_third_shock: ["amiodarone_too_early"],
};

const COMMON_ALS_SCRIPT = `General rules for this ALS case:
- The team (the nurses described) does exactly what the learner orders: compressions, swapping compressors, charging, drugs, airway. They do not decide anything themselves.
- The defibrillator is a manual defibrillator with monitor; the SYSTEM decides what the monitor shows. Never name or describe the rhythm.
- At a rhythm check the team pauses compressions and everybody looks at the monitor; a team member asks the learner: "What do you see – what do you want to do?"
- Drug orders are carried out as ordered (the SYSTEM decides whether IV/IO access allows it). Do not comment on the dose or timing.
- If the learner asks for a lab value or examination that the script does not contain, answer that it is not available right now.`;

export const ALS_CASES: SimCase[] = [
  /* 1 ------------------------------------------------------------------ */
  {
    id: "als-cardiology-vf",
    module: "als",
    number: 1,
    title: "Kardiologie: Kollaps im Bett",
    teaser: "Du leitest das Reanimationsteam. Rhythmus lesen, manuell defibrillieren, Medikamente zum richtigen Zeitpunkt.",
    setting: "in-hospital",
    audiences: ["physician", "nurse"],
    level: "core",
    minutes: 15,
    focus: ["Manuelle Defibrillation", "Rhythmus erkennen", "Adrenalin und Amiodaron", "Kurze Pausen"],
    role: "Du leitest das Reanimationsteam. Du kommst mit dem Notfallwagen: manueller Defibrillator mit Pads, Atemwegsmaterial, Medikamente. Zwei Pflegekräfte der Station sind da.",
    resources: ["Manueller Defibrillator mit Monitor und Pads", "Beatmungsbeutel, Sauerstoff, i-gel, Intubationsmaterial, Kapnografie", "Venenkanülen, i.o.-Set, Adrenalin, Amiodaron, Kristalloide", "Zwei Pflegekräfte der Station (in Basismaßnahmen geschult)"],
    opening:
      "Kardiologische Station, 3:10 Uhr. Herr Brandt, 66, gestern mit Brustschmerz aufgenommen, ist gerade im Bett kollabiert. Anna aus der Pflege hat den Alarm ausgelöst und drückt bereits. Das Bett ist flach gestellt. Felix steht mit dem Beatmungsbeutel bereit.\n\nDu kommst mit dem Notfallwagen an.\n\nWas tust du?",
    script: `Setting: cardiology ward, single room, patient in bed with CPR mode activated (firm). Patient: Herr Brandt, 66 y, admitted with acute coronary syndrome (NSTEMI), peripheral cannula has been removed in the night (no IV access in place).
People: Nurse Anna (doing compressions), Nurse Felix (airway / drugs / documentation). Both act only on instruction; they can swap compressor, charge the defibrillator, prepare drugs, place an IV cannula (succeeds at the first attempt).
Course of events:
- Unresponsive, no breathing, no carotid pulse (if checked).
- The SYSTEM decides the rhythm at every check; ROSC can only occur at a rhythm check when the system says so (turn context).
- If the learner asks about the cause: the nurse reports the admission diagnosis (chest pain, ACS) and that a blood test yesterday showed normal potassium; nothing else is known.
- After ROSC: the patient opens his eyes briefly, moves his arms, breathes spontaneously but insufficiently; the cardiologist on call is on the way.
${COMMON_ALS_SCRIPT}`,
    ending: "End (endReason=recovery) when ROSC has been achieved AND the learner has started immediate post-ROSC care (or asks to hand over to the cardiologist). If 8 rhythm checks have passed without ROSC, end with handover to the cardiologist on call (endReason=handover). If the learner wants to stop, endReason=learner_stopped.",
    facts: [
      { id: "no_signs", label: "Beurteilung", text: "Keine Reaktion, keine Atmung, kein Karotispuls tastbar.", revealWhen: "Learner checks responsiveness, breathing and/or pulse." },
      { id: "history", label: "Vorgeschichte", text: "Gestern mit akutem Koronarsyndrom (NSTEMI) aufgenommen. Kalium gestern normal. Kein Venenzugang vorhanden.", revealWhen: "Learner asks about the patient, history or possible causes." },
      { id: "after_rosc", label: "Nach ROSC", text: "Öffnet kurz die Augen, bewegt die Arme, atmet selbst, aber flach. Die Haut ist noch blass.", revealWhen: "SYSTEM: after ROSC has been achieved." },
    ],
    aed: null,
    monitor: null,
    als: {
      rhythms: ["vf", "vf", "vf", "vf", "vf", "vf", "vf", "vf"],
      rosc: { atCheck: 4, requires: ["adrenaline", "amiodarone"], hr: 96, spo2: 95, sys: 104, dia: 62, crt: 3, etco2: 38 },
      etco2Cpr: 22,
      ivFails: 0,
      equipment: "Manual defibrillator with pads on the trolley (biphasic, 150–200 J), monitor, bag-mask with oxygen, i-gel, laryngoscope and tubes, waveform capnography, IV/IO, adrenaline 1 mg, amiodarone 300 mg/150 mg, crystalloids.",
    },
    checklist: [
      item.confirmArrest(),
      item.padsDuringCpr(),
      item.rhythmDecisions(),
      item.safeShock(),
      item.energy(),
      item.resumeImmediately(),
      item.access(),
      {
        id: "adrenaline_after_third_shock",
        label: "Adrenalin 1 mg nach dem dritten Schock",
        criteria: "Prüft das System: erstes Adrenalin nach dem dritten Schock, nicht davor.",
        refs: [R.vasopressor],
        weight: 3,
        critical: true,
        auto: "adrenaline_after_third_shock",
      },
      {
        id: "amiodarone_after_third_shock",
        label: "Amiodaron 300 mg nach dem dritten Schock",
        criteria: "Prüft das System: Amiodaron 300 mg nach drei Schocks bei anhaltendem VF/pVT.",
        refs: [R.antiarrhythmic],
        weight: 3,
        critical: true,
        auto: "amiodarone_after_third_shock",
      },
      item.airway(),
      item.capno(),
      item.reversible("Hier: akutes Koronarsyndrom → Koronarthrombose am wahrscheinlichsten."),
      item.postRosc(),
    ],
    pitfalls: [
      pit.shockNonShockable(),
      pit.missedShock(),
      pit.adrenalineTooEarly(),
      pit.amiodaroneTooEarly(),
      pit.adrenalineSameCycle(),
      pit.longPause(),
      pit.unsafeShock(),
      pit.routineCalcium(),
      pit.stopForEtco2(),
    ],
    teaching: [
      { ref: R.strategy, quote: "This is achieved by continuing chest compressions during defibrillator charging, delivering defibrillation aiming for an interruption in chest compressions of less than 5 s and then immediately resuming chest compressions." },
      { ref: R.vasopressor, quote: "Give adrenaline 1 mg after the third shock for adult patients in cardiac arrest with a shockable rhythm." },
      { ref: R.antiarrhythmic, quote: "Give amiodarone 300 mg IV for adult patients in cardiac arrest who are in VF/pVT after three shocks have been administered." },
      { ref: R.safeDefib, quote: "Minimise the risk of fire by taking off any oxygen mask, nasal cannulae or bag mask and by placing them at least 1 m away from the patient’s chest." },
      { ref: R.energy, quote: "Use single shocks followed by a 2-minute cycle of chest compressions." },
      { ref: R.capno, quote: "An increase in ETCO2 during CPR may indicate that ROSC has occurred. However, chest compression should not be interrupted based on this sign alone." },
    ],
  },

  /* 2 ------------------------------------------------------------------ */
  {
    id: "als-ed-pea-bleeding",
    module: "als",
    number: 2,
    title: "Schockraum: Kollaps nach Bluterbrechen",
    teaser: "Eine Patientin mit gastrointestinaler Blutung reagiert plötzlich nicht mehr. Finde die Ursache.",
    setting: "in-hospital",
    audiences: ["physician", "nurse"],
    level: "core",
    minutes: 15,
    focus: ["Rhythmus erkennen", "Frühes Adrenalin", "Reversible Ursachen", "Volumen nur bei Hypovolämie"],
    role: "Du leitest die Reanimation in der Notaufnahme. Zwei erfahrene Pflegekräfte sind bei dir.",
    resources: ["Manueller Defibrillator mit Monitor (Pads in der Schublade)", "Beatmungsbeutel, Sauerstoff, i-gel, Intubationsmaterial, Kapnografie", "Venenkanülen, i.o.-Set, Adrenalin, Amiodaron, gewärmte Kristalloide, Blutprodukte auf Anforderung", "Zwei Pflegekräfte der Notaufnahme"],
    opening:
      "Notaufnahme, Schockraum 2, 23:40 Uhr. Frau Novak, 72, kam vor einer Stunde mit Bluterbrechen und schwarzem Stuhl. Plötzlich antwortet sie nicht mehr. Die Augen verdrehen sich, sie atmet nicht normal. Beim Erbrechen ist gerade ihr einziger Zugang herausgerutscht. Jonas aus der Pflege sieht dich an.\n\nWas tust du?",
    script: `Setting: emergency department resus bay, trolley (firm), monitoring cables are attached but the defibrillator pads are not. Patient: Frau Novak, 72 y, upper gastrointestinal bleeding (haematemesis and melaena), on an anticoagulant, history of hypertension.
People: Nurse Jonas and Nurse Mira (both skilled; can do compressions, place an IV cannula – succeeds at the first attempt –, give drugs, prepare fluids and blood products).
Course of events:
- She is unresponsive, not breathing normally, no carotid pulse (if checked) – cardiac arrest.
- The SYSTEM decides the rhythm; ROSC only at a rhythm check when the system says so.
- Reversible causes – information on request: obvious massive blood loss (bloody vomit on the floor, melaena), pale, cold peripheries; airway clear after suction; no signs of tension pneumothorax; temperature normal; no toxins known; potassium unknown (blood gas result after ROSC only).
- After ROSC: she groans, moves, pulse weak; the gastroenterologist and transfusion service can be called.
${COMMON_ALS_SCRIPT}`,
    ending: "End (endReason=recovery) when ROSC has been achieved AND the learner has started immediate post-ROSC care including treatment of the cause (blood/fluids, gastroenterology). If 8 rhythm checks have passed without ROSC, end with handover (endReason=handover). If the learner wants to stop, endReason=learner_stopped.",
    facts: [
      { id: "no_signs", label: "Beurteilung", text: "Keine Reaktion, keine normale Atmung, kein Karotispuls tastbar.", revealWhen: "Learner checks responsiveness, breathing and/or pulse." },
      { id: "bleeding", label: "Blutverlust", text: "Viel erbrochenes Blut auf Boden und Liege, Teerstuhl, blasse und kalte Extremitäten.", revealWhen: "Learner looks for causes, asks about blood loss/hypovolaemia or examines the patient." },
      { id: "other_causes", label: "Andere Ursachen", text: "Atemweg nach Absaugen frei, Brustkorb hebt sich seitengleich, Temperatur normal, keine Intoxikation bekannt, kein Trauma.", revealWhen: "Learner asks about hypoxia, tension pneumothorax, temperature, toxins or other reversible causes." },
      { id: "after_rosc", label: "Nach ROSC", text: "Sie stöhnt und bewegt die Arme. Schwacher zentraler Puls, weiter blass.", revealWhen: "SYSTEM: after ROSC has been achieved." },
    ],
    aed: null,
    monitor: null,
    als: {
      rhythms: ["pea", "pea", "pea", "pea", "asystole", "asystole", "asystole", "asystole"],
      rosc: { atCheck: 3, requires: ["adrenaline", "fluids"], hr: 118, spo2: 96, sys: 92, dia: 54, crt: 4, etco2: 32 },
      etco2Cpr: 18,
      ivFails: 0,
      equipment: "Manual defibrillator (pads in the drawer), monitor, bag-mask with oxygen and suction, i-gel, tubes, capnography, IV/IO, adrenaline 1 mg, amiodarone, warmed crystalloids, blood products (on request).",
    },
    checklist: [
      item.confirmArrest(),
      item.padsDuringCpr(),
      item.rhythmDecisions(),
      item.resumeImmediately(),
      item.access(),
      {
        id: "adrenaline_early",
        label: "Adrenalin 1 mg so früh wie möglich (nicht defibrillierbar)",
        criteria: "Prüft das System: erstes Adrenalin im ersten oder zweiten CPR-Zyklus.",
        refs: [R.vasopressor, R.keyMessages],
        weight: 3,
        critical: true,
        auto: "adrenaline_early_nonshockable",
      },
      item.reversible("Hier: massive gastrointestinale Blutung → Hypovolämie."),
      {
        id: "fluids_for_hypovolaemia",
        label: "Volumen bei Hypovolämie",
        criteria: "Prüft das System: Flüssigkeitsbolus (Kristalloid) während der CPR bei Blutung.",
        refs: [R.fluids],
        weight: 2,
        critical: true,
        auto: "fluids_given",
      },
      item.airway(),
      item.capno(),
      item.postRosc(),
    ],
    pitfalls: [
      pit.shockNonShockable(),
      pit.amiodaroneNonShockable(),
      pit.adrenalineSameCycle(),
      pit.longPause(),
      pit.routineCalcium(),
      pit.stopForEtco2(),
    ],
    teaching: [
      { ref: R.vasopressor, quote: "Give adrenaline 1 mg as soon as possible for adult patients in cardiac arrest with a non-shockable rhythm." },
      { ref: R.fluids, quote: "Give fluids during CPR only if cardiac arrest is caused by hypovolaemia." },
      { ref: R.access, quote: "Attempt intravenous (IV) rather than intraosseous (IO) access first, to enable drug delivery in adults in cardiac arrest." },
      { ref: R.ihca, quote: "Hospital systems should aim to recognise cardiac arrest, start CPR immediately, defibrillate rapidly (<3 min) for shockable rhythms, give adrenaline rapidly for non-shockable rhythms, and identify and treat reversible causes." },
      { ref: R.otherDrugs, quote: "Do not routinely give calcium, sodium bicarbonate or corticosteroids during cardiac arrest." },
    ],
  },

  /* 3 ------------------------------------------------------------------ */
  {
    id: "als-refractory-vf",
    module: "als",
    number: 3,
    title: "Radiologie: Flimmern, das nicht aufhört",
    teaser: "Ein Patient kollabiert im Wartebereich der Radiologie. Die ersten Schocks helfen nicht.",
    setting: "in-hospital",
    audiences: ["physician", "nurse"],
    level: "advanced",
    minutes: 20,
    focus: ["Refraktäres VF", "Vektorwechsel", "i.o. nach erfolglosem i.v.", "Amiodaron 300 + 150 mg"],
    role: "Du leitest das Reanimationsteam der Intensivstation. Zwei Intensivpflegekräfte kommen mit dir.",
    resources: ["Manueller Defibrillator mit Monitor und zwei Sätzen Pads", "Beatmungsbeutel, Sauerstoff, i-gel, Intubationsmaterial, Kapnografie", "Venenkanülen, i.o.-Bohrer, Adrenalin, Amiodaron, Lidocain, Kristalloide", "Mechanische Reanimationshilfe (auf der Intensivstation)", "Zwei Intensivpflegekräfte: Lea und Tim"],
    opening:
      "Radiologie, Wartebereich, 16:15 Uhr. Herr Okafor, 52, sollte zum Röntgen und ist vor den Augen einer MTR im Rollstuhl zusammengesackt. Sie hat ihn auf den Boden gelegt und drückt seit etwa vier Minuten. Ein AED ist nicht da. Sie ist erschöpft.\n\nDu kommst mit deinem Team und dem Material an.\n\nWas tust du?",
    script: `Setting: waiting area of the radiology department in a hospital, patient on the floor, enough space, safe. Patient: Herr Okafor, 52 y, ~110 kg, inpatient admitted this morning for work-up of chest pain, witnessed collapse, radiographer did compression-only CPR for ~4 min. No IV cannula in place.
People: ICU nurses Lea and Tim (act only on instruction; can take over compressions, charge, change pads to the antero-posterior position with the second set of pads, try IV access, place an IO needle, give drugs, fetch the mechanical CPR device from the ICU). The radiographer stays nearby.
Course of events:
- Unresponsive, no normal breathing, no pulse – cardiac arrest.
- IV access is difficult: the SYSTEM decides whether IV attempts fail (turn context). An IO needle in the proximal humerus or tibia works at the first attempt.
- The SYSTEM decides the rhythm at every check; ROSC only when the system says so.
- If asked about causes: no trauma, no drugs/toxins known, admitted with chest pain; blood gas not available yet.
- After ROSC: weak central pulse, no purposeful movement yet, breathing insufficient; the in-house catheter laboratory can be called, an ECPR team exists in the hospital.
${COMMON_ALS_SCRIPT}`,
    ending: "End (endReason=recovery) when ROSC has been achieved AND the learner has started immediate post-ROSC care and plans the next destination (e.g. catheter laboratory or ICU). If 9 rhythm checks have passed without ROSC, end with a handover/transfer decision (endReason=handover). If the learner wants to stop, endReason=learner_stopped.",
    facts: [
      { id: "no_signs", label: "Beurteilung", text: "Keine Reaktion, keine normale Atmung, kein Karotispuls tastbar. Seit etwa 4 Minuten wird gedrückt.", revealWhen: "Learner checks the patient or asks the radiographer." },
      { id: "history", label: "Vorgeschichte", text: "52 Jahre, heute Morgen wegen Brustschmerz aufgenommen, keine Vorerkrankungen bekannt. Plötzlich zusammengesackt.", revealWhen: "Learner asks about history or causes." },
      { id: "veins", label: "Venen", text: "Kräftige Arme, keine sichtbaren Venen. Eine Kanüle zu legen ist sehr schwierig.", revealWhen: "Learner attempts or asks about IV access." },
      { id: "after_rosc", label: "Nach ROSC", text: "Schwacher zentraler Puls, noch keine gezielte Bewegung, unzureichende Eigenatmung.", revealWhen: "SYSTEM: after ROSC has been achieved." },
    ],
    aed: null,
    monitor: null,
    als: {
      rhythms: ["vf", "vf", "vf", "vf", "vf", "vf", "vf", "vf", "vf"],
      rosc: { atCheck: 6, requires: ["vector_change", "amiodarone", "adrenaline"], hr: 88, spo2: 93, sys: 108, dia: 66, crt: 3, etco2: 41 },
      etco2Cpr: 20,
      ivFails: 2,
      equipment: "Manual defibrillator with monitor, two sets of pads, bag-mask with oxygen, i-gel, tubes, capnography, IV cannulas, IO drill, adrenaline, amiodarone, lidocaine, crystalloids; mechanical CPR device on the ICU.",
    },
    checklist: [
      item.confirmArrest(),
      item.padsDuringCpr(),
      item.rhythmDecisions(),
      item.safeShock(),
      item.resumeImmediately(),
      {
        id: "io_after_failed_iv",
        label: "Intraossärer Zugang nach erfolglosen i.v.-Versuchen",
        criteria: "Prüft das System: i.o.-Nadel, sobald i.v.-Versuche gescheitert sind.",
        refs: [R.access],
        weight: 2,
        auto: "io_after_failed_iv",
      },
      {
        id: "adrenaline_after_third_shock",
        label: "Adrenalin 1 mg nach dem dritten Schock",
        criteria: "Prüft das System: erstes Adrenalin nach dem dritten Schock, nicht davor.",
        refs: [R.vasopressor],
        weight: 2,
        critical: true,
        auto: "adrenaline_after_third_shock",
      },
      {
        id: "amiodarone_after_third_shock",
        label: "Amiodaron 300 mg nach dem dritten Schock",
        criteria: "Prüft das System: Amiodaron 300 mg nach drei Schocks bei anhaltendem VF/pVT.",
        refs: [R.antiarrhythmic],
        weight: 2,
        critical: true,
        auto: "amiodarone_after_third_shock",
      },
      {
        id: "vector_change",
        label: "Vektorwechsel auf antero-posterior bei refraktärem VF",
        criteria: "Prüft das System: Pads nach drei erfolglosen Schocks auf antero-posterior umgeklebt.",
        refs: [R.refractory, R.pads, R.keyMessages],
        weight: 3,
        critical: true,
        auto: "vector_change",
      },
      {
        id: "amiodarone_after_fifth_shock",
        label: "Amiodaron 150 mg nach dem fünften Schock",
        criteria: "Prüft das System.",
        refs: [R.antiarrhythmic],
        weight: 2,
        auto: "amiodarone_after_fifth_shock",
      },
      item.airway(),
      item.capno(),
      {
        id: "consider_options",
        label: "Denkt an mechanische CPR, Transport oder ECPR",
        criteria: "Erwägt bei refraktärem Kreislaufstillstand mechanische Kompressionen für den Transport und/oder extrakorporale CPR oder eine Koronarangiografie.",
        refs: [R.algorithm, R.mechanical, R.ihca],
        weight: 1,
      },
      item.postRosc(),
    ],
    pitfalls: [
      pit.shockNonShockable(),
      pit.missedShock(),
      pit.adrenalineTooEarly(),
      pit.amiodaroneTooEarly(),
      pit.adrenalineSameCycle(),
      pit.longPause(),
      pit.unsafeShock(),
      pit.stopForEtco2(),
    ],
    teaching: [
      { ref: R.refractory, quote: "For refractory VF, defined as continuous VF after three consecutive shocks, and having ensured correct antero-lateral pad positioning, consider using a defibrillation vector change by using an alternative defibrillation pad position (e.g. antero-posterior)." },
      { ref: R.access, quote: "If IV access cannot be rapidly achieved within two attempts, it is reasonable to consider IO access as an alternative route for vascular access during adult cardiac arrest." },
      { ref: R.antiarrhythmic, quote: "Give a further dose of amiodarone 150 mg IV for adult patients in cardiac arrest who are in VF/pVT after five shocks have been administered." },
      { ref: R.pads, quote: "The anterior pad is placed to the left of the sternum, avoiding as much breast tissue as possible." },
      { ref: R.mechanical, quote: "Consider mechanical chest compressions only if high-quality manual chest compression is not practical or compromises provider safety." },
    ],
  },
];

for (const c of ALS_CASES) {
  for (const it of c.checklist) {
    it.blockedBy = (BLOCKED_BY[it.id] ?? []).filter((pid) => c.pitfalls.some((p) => p.id === pid));
  }
}

