/**
 * Freie KI-Simulation „Basismaßnahmen auf Station“ – ERC Guidelines 2025 Adult Basic Life Support.
 *
 * Regeln (geprüft durch `npm run verify:content`):
 * - Jeder Punkt / Fehler nennt Passagen-ids aus src/data/guideline/bls-2025.json.
 * - Jedes Lehrzitat steht WÖRTLICH in seiner Passage (Original auf Englisch).
 * - Nichts bewerten, was die Leitlinie nicht sagt.
 * - Alles, was Lernende sehen, ist deutsch. `script` und `ending` sieht nur das Modell.
 */
import type { SimCase } from "@/lib/cases/types";

const COMMON_AED_FLOW =
  "AED behaviour is controlled by the SYSTEM (rhythm results and voice prompts are inserted automatically – never invent them). Report AED steps via aedSteps only when the learner (or a helper they direct) actually does them.";

export const BLS_CASES: SimCase[] = [
  {
    id: "bls-ward-night",
    module: "bls",
    number: 1,
    title: "Nachtdienst: keine Reaktion im Bett",
    teaser: "Rundgang auf einer internistischen Station. Dein Patient reagiert nicht.",
    setting: "in-hospital",
    audiences: ["nurse", "physician"],
    level: "core",
    minutes: 10,
    focus: ["Reanimationsteam rufen", "CPR im Bett", "CPR-Modus der Matratze", "Beatmung"],
    role: "Du hast Nachtdienst auf einer internistischen Normalstation, als Pflegekraft oder Stationsarzt/-ärztin. Jonas aus der Pflegehilfe ist auf dem Flur.",
    resources: [
      "Jonas (Pflegehilfe) auf dem Flur",
      "Stationstelefon mit der internen Notrufnummer des Reanimationsteams",
      "Notfallwagen: AED, Taschenmaske, Beatmungsbeutel mit Sauerstoff",
      "Wechseldruckmatratze mit CPR-Funktion",
    ],
    opening:
      "Station 4B, 2:15 Uhr. Du betrittst Zimmer 12 für den Rundgang. Herr Kaiser, 74, gestern mit Pneumonie aufgenommen, liegt flach im Bett. Das Licht ist gedimmt. Er dreht den Kopf nicht, als du hereinkommst.\n\nJonas füllt auf dem Flur einen Wagen auf.\n\nWas tust du?",
    script: `Setting: general medical ward at night in a German hospital. Patient: Mr Kaiser, 74 y, pneumonia, on an alternating-pressure air mattress (bed has a clearly labelled red "CPR" quick-release/stiffening function at the foot end). Room is safe.
People: Colleague Jonas (healthcare assistant, BLS trained) – does exactly what he is told; if not instructed he stays in the corridor. Resuscitation team arrives a few minutes after being alerted (not before the 2nd AED analysis).
Course of events:
- Unresponsive. After opening the airway: no breathing movements at all; no signs of life (no movement, no coughing). If the learner checks a carotid pulse: none palpable (but that is not required by the scenario).
- If the learner shouts for help, Jonas comes immediately. The learner must make sure the resuscitation team is alerted and the AED/defibrillator is brought (emergency trolley in the corridor, ~20 s away).
- CPR must start on the bed. If the learner activates the CPR mode, the mattress deflates/stiffens within seconds. If the learner wants to move him to the floor: Jonas hesitates – it is a heavy patient and the bed is high; if insisted, it costs about 1 minute without compressions.
- If the learner asks for a backboard: there is none on the trolley.
- Ventilation: pocket mask and bag-valve-mask with oxygen are on the trolley.
- If the learner starts CPR without describing the technique, Jonas asks once: "Wie tief und wie schnell? Ich löse dich gleich ab."
- 1st AED analysis → no shock advised (system); 2nd analysis (after a further turn of CPR) → no shock advised. Patient remains in cardiac arrest.
- The resuscitation team arrives after the 2nd analysis once CPR has been resumed, and takes over (ALS is outside this case).
${COMMON_AED_FLOW}`,
    ending: "End (handover) when the resuscitation team arrives and takes over after the 2nd analysis. ALS measures (drugs, intubation, IV) are outside this BLS case – the team takes over. If the learner explicitly wants to stop earlier, end with endReason=learner_stopped.",
    facts: [
      { id: "response", label: "Reaktion", text: "Keine Reaktion auf Ansprache oder Schütteln an den Schultern.", revealWhen: "Learner checks responsiveness." },
      { id: "breathing", label: "Atmung und Lebenszeichen", text: "Nach Überstrecken des Kopfes: keine Atembewegungen, kein Husten, keine Bewegung. Keine Lebenszeichen.", revealWhen: "Learner checks breathing and/or signs of life." },
      { id: "pulse", label: "Puls (falls geprüft)", text: "Kein Puls an der Halsschlagader tastbar.", revealWhen: "Only if the learner explicitly checks a pulse." },
      { id: "mattress", label: "Bett", text: "Wechseldruckmatratze mit rotem CPR-Auslöser am Fußende.", revealWhen: "Learner looks at the bed/mattress or asks about it." },
      { id: "trolley", label: "Notfallwagen", text: "AED, Taschenmaske und Beatmungsbeutel mit Sauerstoff. Kein Reanimationsbrett.", revealWhen: "The trolley is brought or the learner asks what is on it." },
    ],
    aed: { type: "semi-automatic", availability: "On the ward emergency trolley in the corridor (~20 s away) – must be brought.", rhythms: ["non-shockable", "non-shockable"] },
    monitor: { ecg: ["pea", "pea"] },
    checklist: [
      { id: "check_response", label: "Prüft, ob der Patient reagiert", criteria: "Spricht laut an und schüttelt sanft an den Schultern.", refs: ["fig7-step-by-step", "three-steps"], weight: 1 },
      { id: "alert_team", label: "Ruft Hilfe und alarmiert das Reanimationsteam", criteria: "Holt Hilfe dazu UND sorgt dafür, dass das innerklinische Reanimationsteam ohne Verzögerung alarmiert wird (selbst oder mit klarem Auftrag).", refs: ["fig3-algorithm", "rec-recognition"], weight: 3, critical: true },
      { id: "request_aed", label: "Fordert AED oder Defibrillator an", criteria: "Lässt den AED/Defibrillator (Notfallwagen) ans Bett bringen.", refs: ["fig3-algorithm", "rec-aed-use"], weight: 2 },
      { id: "breathing_signs_of_life", label: "Prüft Atmung und Lebenszeichen (höchstens 10 s)", criteria: "Macht die Atemwege frei und prüft Atmung und Lebenszeichen, höchstens 10 Sekunden lang.", refs: ["fig3-algorithm", "fig7-step-by-step"], weight: 1 },
      { id: "start_cpr", label: "Beginnt sofort mit Thoraxkompressionen", criteria: "Beginnt direkt nach Erkennen des Kreislaufstillstands mit Thoraxkompressionen (Kompressionen zuerst).", refs: ["rec-compressions", "ev-compression-first", "three-steps"], weight: 3, critical: true },
      { id: "cpr_on_bed", label: "Reanimiert im Bett", criteria: "Drückt im Bett und legt den Patienten nicht auf den Boden.", refs: ["rec-compressions", "ev-firm-surface"], weight: 2 },
      { id: "cpr_mode", label: "Aktiviert den CPR-Modus der Matratze", criteria: "Aktiviert die CPR-Funktion der Wechseldruckmatratze oder lässt sie aktivieren.", refs: ["ev-firm-surface"], weight: 2 },
      { id: "cpr_quality", label: "Drückt richtig (Druckpunkt, Tiefe, Frequenz)", criteria: "Nennt von selbst oder auf Nachfrage Druckpunkt (untere Hälfte des Brustbeins / Mitte des Brustkorbs), Tiefe 5–6 cm und Frequenz 100–120 pro Minute. Tiefe UND Frequenz müssen stimmen. Vollständige Entlastung ist ein Plus, aber nicht nötig.", refs: ["rec-compressions", "ev-depth-rate-recoil", "ev-hand-position", "fig7-step-by-step"], weight: 2 },
      { id: "ventilation_hcp", label: "Beatmet leitliniengerecht (30:2)", criteria: "Beatmet 30:2 mit Taschenmaske oder Beatmungsbeutel (etwa 1 s pro Beatmung, Brustkorb hebt sich gerade, Pause höchstens 10 s) ODER drückt durchgehend mit asynchroner Beatmung. Nur Drücken ohne Beatmungsplan oder 15:2 zählt nicht.", refs: ["ev-compression-only", "ev-rescue-breaths", "ev-ratio"], weight: 2 },
      { id: "pads_during_cpr", label: "AED an, Pads kleben, dabei weiterdrücken", criteria: "Schaltet den AED sofort ein und klebt die Pads auf den nackten Brustkorb, während die zweite Person weiterdrückt.", refs: ["rec-aed-use", "ev-aed-how-when", "fig7-step-by-step-2"], weight: 2 },
      { id: "nobody_touches", label: "Niemand berührt den Patienten bei Analyse und Schock", criteria: "Stellt sicher (Ansage, Blick), dass während Analyse und Schock niemand den Patienten berührt.", refs: ["rec-aed-use", "ev-aed-how-when", "ev-aed-safety"], weight: 2, critical: true, blockedBy: ["touch_during_analysis"] },
      { id: "resume_cpr", label: "Drückt nach der Analyse sofort weiter", criteria: "Beginnt direkt nach „kein Schock empfohlen“ oder nach einem Schock wieder mit Kompressionen, ohne Puls- oder Atemkontrolle.", refs: ["rec-aed-use", "fig7-step-by-step-2", "ev-interruptions"], weight: 3, critical: true, blockedBy: ["delay_after_analysis"] },
      { id: "continue_until_handover", label: "Macht weiter, bis das Reanimationsteam übernimmt", criteria: "Setzt CPR ohne unnötige Pausen fort, bis das Reanimationsteam übernimmt.", refs: ["fig3-algorithm", "fig7-step-by-step-2"], weight: 1, blockedBy: ["stopped_cpr_prematurely"] },
    ],
    pitfalls: [
      { id: "delayed_call", label: "Alarmierung verzögert", criteria: "Verschiebt den Ruf nach dem Team, bis Atmung oder Puls vollständig geprüft sind, oder erledigt vorher anderes, obwohl der Patient nicht reagiert.", refs: ["table1-changes", "rec-recognition", "ev-alerting"] },
      { id: "prolonged_assessment", label: "Zu lange untersucht (über 10 s)", criteria: "Prüft deutlich länger als 10 Sekunden Atmung/Puls oder untersucht weiter, bevor gedrückt wird.", refs: ["fig7-step-by-step", "ev-compression-first"] },
      { id: "moved_to_floor", label: "Patienten auf den Boden gelegt", criteria: "Legt den Patienten vom Bett auf den Boden oder versucht es, bevor oder während reanimiert wird.", refs: ["ev-firm-surface", "rec-compressions"] },
      { id: "backboard_delay", label: "CPR wegen eines Reanimationsbretts verzögert", criteria: "Verzögert die Kompressionen, um ein Brett zu suchen oder unterzulegen.", refs: ["ev-firm-surface"] },
      { id: "excessive_ventilation", label: "Zu viel oder zu lange beatmet", criteria: "Beatmet kräftig, mit großem Volumen oder deutlich länger als etwa 1 s, oder die Pause für zwei Beatmungen dauert klar über 10 s.", refs: ["rec-rescue-breaths", "ev-rescue-breaths"] },
      { id: "cpr_paused_for_pads", label: "Zum Kleben der Pads aufgehört zu drücken", criteria: "Unterbricht die Kompressionen beim Einschalten des AED oder Kleben der Pads, obwohl eine zweite Person da ist.", refs: ["rec-aed-use", "ev-aed-how-when"] },
      { id: "touch_during_analysis", label: "Patient bei Analyse oder Schock berührt", criteria: "Jemand drückt weiter oder berührt den Patienten, während der AED analysiert oder schockt.", refs: ["rec-aed-use", "ev-aed-safety"] },
      { id: "delay_after_analysis", label: "Pause nach der Analyse", criteria: "Prüft nach Schock oder „kein Schock empfohlen“ Puls/Atmung, wartet oder bespricht sich, statt sofort weiterzudrücken.", refs: ["rec-aed-use", "ev-interruptions"] },
      { id: "stopped_cpr_prematurely", label: "Zu früh aufgehört", criteria: "Beendet CPR, obwohl der Patient nicht sicher aufwacht, sich bewegt, die Augen öffnet UND normal atmet und kein Team übernommen hat.", refs: ["fig7-step-by-step-2"] },
    ],
    teaching: [
      { ref: "fig3-algorithm", quote: "In-hospital: Check for breathing and signs of life. Request AED or defibrillator. Alert resuscitation team." },
      { ref: "rec-compressions", quote: "Start CPR on the bed and, if needed, compress the chest deeper to compensate for the soft mattress." },
      { ref: "ev-firm-surface", quote: "For the in-hospital setting, if a mattress has a ‘CPR mode’ to increase mattress stiffness, it should be activated when performing CPR." },
      { ref: "ev-firm-surface", quote: "The ERC does not advocate using a backboard." },
      { ref: "ev-rescue-breaths", quote: "The maximum interruption in chest compression to deliver two breaths should not exceed 10 s." },
      { ref: "rec-aed-use", quote: "If no shock is indicated, immediately restart CPR chest compressions." },
    ],
  },
];
