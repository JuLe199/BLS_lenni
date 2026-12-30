import type { BelegId } from "@/data/klinik/belege";

export type RolleId = "pflege-station" | "arzt-station" | "arzt-its" | "oa-its" | "pflege-its";

export interface Lernziel {
  id: string;
  titel: string;
  text: string;
  belege: BelegId[];
}

export interface Rolle {
  id: RolleId;
  name: string;
  zusatz?: string;
  bereich: "station" | "team";
  aufgabe: string;
  /** Rollenspezifische Lernziele (die gemeinsamen stehen in GEMEINSAME_ZIELE). */
  ziele: Lernziel[];
  /** Passende freie KI-Simulationen. */
  simulationen: string[];
}

/** Gelten für alle Teammitglieder. */
export const GEMEINSAME_ZIELE: Lernziel[] = [
  { id: "auffinden", titel: "Auffindesituation und Atmung", text: "Du erkennst einen Kreislaufstillstand in höchstens 10 Sekunden und alarmierst sofort.", belege: ["ansprechen", "atemweg_oeffnen", "atmung_10s", "schnappatmung", "im_zweifel", "puls_erfahrene", "rufen_druecken_holen", "nummer_2222", "verzoegerung"] },
  { id: "cpr", titel: "Qualitativ hochwertige CPR", text: "Du drückst im Bett mit richtiger Tiefe, Frequenz und Entlastung und beatmest 30:2.", belege: ["im_bett", "cpr_modus", "nicht_boden", "kein_brett", "druckpunkt", "tiefe", "frequenz", "entlastung", "verhaeltnis", "atemhub", "beatmungspause", "zwei_helfer_maske", "wechsel"] },
  { id: "aed", titel: "AED und Klebepositionen", text: "Du klebst die Pads richtig, ohne die CPR zu unterbrechen, und arbeitest sicher mit dem AED.", belege: ["aed_sofort", "drei_minuten", "pads_waehrend_cpr", "pad_rechts", "pad_links", "pad_haut", "pad_brust", "pad_scham", "pad_schrittmacher", "pad_rasur", "pad_rasur_zeit", "analyse_frei", "schock_frei", "nach_schock", "kein_schock"] },
  { id: "algorithmus", titel: "Allgemeiner Algorithmus", text: "Du kennst den Ablauf der erweiterten Maßnahmen und weißt, was als Nächstes kommt.", belege: ["algo_start", "algo_schockbar", "algo_zwei_minuten", "adrenalin_dritter", "amio_300", "amio_150", "algo_nicht_schockbar", "adrenalin_frueh", "adrenalin_wdh", "ursachen_4h_hits"] },
];

const SAUERSTOFF: Lernziel = { id: "sauerstoff", titel: "Sauerstoff am Wandanschluss", text: "Du schließt den Beatmungsbeutel am Wandanschluss an und machst den Sauerstoff vor dem Schock sicher.", belege: ["o2_hoechste", "o2_weg"] };
const SCHOCK: Lernziel = { id: "aed-schock", titel: "Defibrillation mit dem AED", text: "Du gibst den empfohlenen Schock sicher und ohne Verzögerung, noch bevor das Team da ist.", belege: ["alle_mitarbeitenden", "drei_minuten", "schock_frei", "nach_schock", "aed_team"] };
const SBAR: Lernziel = { id: "uebergabe", titel: "Übergabe nach SBAR", text: "Du übergibst dem Reanimationsteam in unter einer Minute strukturiert.", belege: ["uebergabe_sbar"] };
const MATERIAL: Lernziel = { id: "material", titel: "Material des Reanimationsteams", text: "Du findest jedes Teil im Notfallwagen ohne Suchen.", belege: ["material_standard", "material_fehlt", "team_faehigkeiten"] };

export const ROLLEN: Rolle[] = [
  {
    id: "pflege-station",
    name: "Pflege Normalstation",
    bereich: "station",
    aufgabe: "Du findest den Patienten, startest die Reanimation und bereitest alles für das Team vor.",
    ziele: [
      SAUERSTOFF,
      { id: "zugang", titel: "Zugang überprüfen", text: "Du prüfst, ob der vorhandene Venenzugang sicher nutzbar ist.", belege: ["zugang_meist_da"] },
      SCHOCK,
      { id: "umfeld", titel: "Platz schaffen und Team einweisen", text: "Du machst den Raum arbeitsfähig und sorgst dafür, dass das Team den Weg findet.", belege: ["rufen_druecken_holen"] },
      SBAR,
      { id: "frueherkennung", titel: "Verschlechterung früh erkennen", text: "Du erkennst Warnzeichen vor dem Kreislaufstillstand und rufst rechtzeitig Hilfe.", belege: ["verschlechterung", "fruehwarn", "sorge_zaehlt"] },
    ],
    simulationen: ["bls-ward-night"],
  },
  {
    id: "arzt-station",
    name: "Assistenzarzt Normalstation",
    zusatz: "oder in Ausbildung",
    bereich: "station",
    aufgabe: "Du leitest die ersten Minuten auf Station, bis das Reanimationsteam übernimmt, und assistierst danach.",
    ziele: [
      { id: "erstleitung", titel: "Die ersten Minuten leiten", text: "Du verteilst Aufgaben laut und namentlich, bis das Team übernimmt.", belege: ["team_rollen", "rufen_druecken_holen"] },
      SAUERSTOFF,
      { id: "zugang", titel: "Zugang überprüfen und neu legen", text: "Du erkennst einen unbrauchbaren Zugang und schaffst Ersatz, ohne die CPR zu stören.", belege: ["zugang_meist_da", "zugang_iv_zuerst", "zugang_zwei"] },
      SCHOCK,
      { id: "ursache", titel: "Ursache aus der Akte erkennen", text: "Du lieferst dem Team die Hinweise auf eine reversible Ursache.", belege: ["ursachen_4h_hits", "lyse", "lyse_dauer"] },
      { id: "therapieziel", titel: "Therapieziel klären", text: "Du klärst, was zur Reanimation dokumentiert ist, ohne den Beginn zu verzögern.", belege: ["therapieziel"] },
      SBAR,
    ],
    simulationen: ["bls-ward-night"],
  },
  {
    id: "arzt-its",
    name: "Assistenzarzt Intensivstation",
    zusatz: "oder PJler",
    bereich: "team",
    aufgabe: "Du kommst mit dem Reanimationsteam und übernimmst Defibrillator, Atemweg und Zugang.",
    ziele: [
      MATERIAL,
      { id: "manuell", titel: "Manuelle Defibrillation", text: "Du erkennst den Rhythmus in 5 Sekunden und schockst mit minimaler Pause.", belege: ["aed_team", "manuell_5s", "laden", "nicht_beim_druecken", "energie", "energie_unbekannt"] },
      { id: "atemweg", titel: "Atemweg und Kapnografie", text: "Du sicherst den Atemweg stufenweise nach deinem Können und kontrollierst ihn mit Kapnografie.", belege: ["atemweg_stufen", "intubation_wer", "igel", "zehn_pro_min", "kapno_lage", "kapno_rosc"] },
      { id: "gefaess", titel: "Gefäßzugang i.v. und i.o.", text: "Du legst zügig einen Zugang und weißt, wann du auf i.o. wechselst.", belege: ["zugang_iv_zuerst", "zugang_zwei"] },
      { id: "kommunikation", titel: "Klar kommunizieren", text: "Du bestätigst Anweisungen und sprichst Probleme früh an.", belege: ["team_rollen", "team_treffen"] },
    ],
    simulationen: ["als-cardiology-vf", "als-ed-pea-bleeding"],
  },
  {
    id: "oa-its",
    name: "Oberarzt Intensivstation",
    bereich: "team",
    aufgabe: "Du leitest das Reanimationsteam, suchst die Ursache und triffst die schweren Entscheidungen.",
    ziele: [
      MATERIAL,
      { id: "teamleitung", titel: "Teamleitung", text: "Du verteilst Rollen, behältst den Überblick und hältst die Pausen kurz.", belege: ["team_rollen", "team_treffen", "wechsel"] },
      { id: "ursachen", titel: "Reversible Ursachen behandeln", text: "Du suchst 4 H und HITS systematisch und behandelst die wahrscheinlichste Ursache.", belege: ["ursachen_4h_hits", "volumen", "keine_routine", "sono", "sono_nutzen", "sono_rv", "lyse"] },
      { id: "eskalation", titel: "Eskalieren: mechanische CPR und ECPR", text: "Du erkennst den refraktären Kreislaufstillstand und denkst rechtzeitig an ECPR.", belege: ["mechanisch", "ecpr", "ecpr_zeit"] },
      { id: "beenden", titel: "Fortführen oder beenden", text: "Du entscheidest nicht anhand eines einzelnen Werts.", belege: ["ende_regeln", "ende_etco2", "ende_sono"] },
      { id: "postrosc", titel: "Versorgung nach ROSC", text: "Du setzt die ersten Ziele nach Wiederkehr des Kreislaufs um.", belege: ["rosc_ziele"] },
      { id: "nachbesprechung", titel: "Nachbesprechung", text: "Du führst eine kurze, sachliche Nachbesprechung mit dem ganzen Team.", belege: ["debriefing"] },
    ],
    simulationen: ["als-cardiology-vf", "als-ed-pea-bleeding", "als-refractory-vf"],
  },
  {
    id: "pflege-its",
    name: "Pflegekraft Intensivstation",
    zusatz: "oder in Weiterbildung",
    bereich: "team",
    aufgabe: "Du bereitest Defibrillator, Medikamente und Atemweg vor, denkst einen Schritt voraus und dokumentierst.",
    ziele: [
      MATERIAL,
      { id: "monitoring", titel: "Alarm oder Kreislaufstillstand?", text: "Du deutest Monitor, arterielle Kurve und ETCO₂ immer zusammen mit dem Patienten.", belege: ["puls_erfahrene", "arterie_ziel"] },
      { id: "medikamente", titel: "Medikamente vorbereiten", text: "Du hast das richtige Medikament zum richtigen Zeitpunkt fertig.", belege: ["adrenalin_dritter", "amio_300", "amio_150", "adrenalin_wdh", "arterie_adrenalin"] },
      { id: "atemwegsassistenz", titel: "Atemwegsassistenz und Kapnografie", text: "Du reichst Atemwegsmaterial an und schließt die Kapnografie sofort an.", belege: ["kapno_lage", "kapno_qualitaet", "zehn_pro_min", "beatmer_abluft", "o2_weg"] },
      { id: "vektorwechsel", titel: "Vektorwechsel bei refraktärem VF", text: "Du bereitest neue Pads vor und klebst sie antero-posterior.", belege: ["vektor", "vektor_vorbereiten", "pad_ap_vorne", "pad_ap_hinten"] },
      { id: "protokoll", titel: "Zeit und Protokoll", text: "Du sagst die 2-Minuten-Zyklen an, organisierst den Wechsel und dokumentierst.", belege: ["wechsel", "algo_zwei_minuten"] },
    ],
    simulationen: ["als-refractory-vf", "als-cardiology-vf"],
  },
];

export const getRolle = (id: string) => ROLLEN.find((r) => r.id === id);
export const alleZiele = (r: Rolle): Lernziel[] => [...GEMEINSAME_ZIELE, ...r.ziele];
