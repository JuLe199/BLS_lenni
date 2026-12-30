/**
 * Geführte Fälle: ein durchgehender Fall je Teammitglied, fest geschrieben (keine KI).
 * Aufbau: gemeinsame Sequenzen (Auffinden, CPR, AED, Algorithmus) + rollenspezifische Sequenzen.
 * Fachaussagen tragen Belege (belege.ts). Was keine Leitlinienaussage ist, steht in `praxis`.
 */
import type { BelegId } from "@/data/klinik/belege";
import type { RolleId } from "@/data/klinik/rollen";
import type { EcgRhythm } from "@/lib/cases/types";

export interface FallMonitor { rhythmus: EcgRhythm; pads: boolean; cpr: boolean; etco2?: number; rosc?: boolean }
export interface Option { text: string; ok?: boolean; warum: string }

interface Basis {
  id: string;
  /** Lernziel-ID (rollen.ts). */
  ziel: string;
  lage: string;
  frage: string;
  belege: BelegId[];
  /** Praxishinweis ohne Leitlinienbeleg. Wird als solcher gekennzeichnet. */
  praxis?: string;
  monitor?: FallMonitor;
}
export type Schritt =
  | (Basis & { art: "einzel" | "mehrfach"; optionen: Option[] })
  /** `folge` steht in der richtigen Reihenfolge. */
  | (Basis & { art: "reihenfolge"; folge: string[] })
  | (Basis & { art: "pads"; variante: "al" | "ap" })
  | (Basis & { art: "takt" })
  | (Basis & { art: "material" });

export interface Sequenz {
  id: string;
  titel: string;
  gemeinsam: boolean;
  ueberspringbar?: boolean;
  schritte: Schritt[];
}
export interface Fall {
  rolle: RolleId;
  titel: string;
  ort: string;
  patient: string;
  intro: string;
  minuten: number;
  sequenzen: Sequenz[];
  ausgang: string;
}

const o = (text: string, warum: string): Option => ({ text, warum });
const r = (text: string, warum: string): Option => ({ text, warum, ok: true });
const mon = (rhythmus: EcgRhythm, x: Partial<FallMonitor> = {}): FallMonitor => ({ rhythmus, pads: true, cpr: false, ...x });

/* ================================================================ gemeinsame Sequenzen */

function auffinden(k: { fund: string; atmung: string; helfer: string; erster?: Schritt }): Sequenz {
  return {
    id: "auffinden", titel: "Auffinden und Atmung prüfen", gemeinsam: true,
    schritte: [
      k.erster ?? {
        id: "reaktion", art: "einzel", ziel: "auffinden", lage: k.fund, frage: "Was tust du zuerst?",
        optionen: [
          r("Kurz auf Gefahren achten, laut ansprechen und an den Schultern schütteln", "So weißt du in wenigen Sekunden, ob eine Reaktion da ist."),
          o("Blutdruck und Sauerstoffsättigung messen", "Das kostet Zeit und beantwortet nicht die entscheidende Frage: Reagiert die Person?"),
          o("Erst die Akte auf Vorerkrankungen prüfen", "Die Akte ist später wichtig. Jetzt zählt der Patient."),
          o("Leise das Zimmer verlassen und später wiederkommen", "Eine fehlende Reaktion musst du immer sofort klären."),
        ],
        belege: ["sicherheit", "ansprechen"],
      },
      {
        id: "atmung", art: "mehrfach", ziel: "auffinden", lage: "Keine Reaktion. Du rufst laut um Hilfe und legst die Person flach auf den Rücken.", frage: "Wie prüfst du die Atmung? Wähle alles Richtige.",
        optionen: [
          r("Kopf nach hinten neigen und Kinn anheben", "Erst der offene Atemweg macht die Prüfung aussagekräftig."),
          r("Sehen, hören und fühlen", "Hebt sich der Brustkorb? Hörst oder spürst du Luft?"),
          r("Nach höchstens 10 Sekunden entscheiden", "Länger zu prüfen verzögert die Kompressionen."),
          o("Mindestens eine Minute beobachten", "Viel zu lang. Höchstens 10 Sekunden."),
          o("Warten, bis das Pulsoxymeter einen Wert zeigt", "Ohne Kreislauf gibt es kein verlässliches Signal."),
        ],
        belege: ["atemweg_oeffnen", "atmung_10s", "puls_erfahrene"],
      },
      {
        id: "schnappatmung", art: "einzel", ziel: "auffinden", lage: k.atmung, frage: "Wie deutest du das?",
        optionen: [
          r("Keine normale Atmung: Kreislaufstillstand", "Bewusstlos und keine normale Atmung bedeutet: sofort reanimieren."),
          o("Die Person atmet noch: stabile Seitenlage", "Seltene, schnappende Atemzüge sind keine normale Atmung."),
          o("Unklar: erst eine Blutgasanalyse abnehmen", "Im Zweifel gehst du vom Kreislaufstillstand aus."),
          o("Tiefer Schlaf: in fünf Minuten erneut schauen", "Wer nicht reagiert und nicht normal atmet, schläft nicht."),
        ],
        belege: ["schnappatmung", "im_zweifel"],
      },
      {
        id: "alarm", art: "einzel", ziel: "auffinden", lage: k.helfer, frage: "Wie verteilst du die ersten Aufgaben?",
        optionen: [
          r("Ich drücke sofort. Die zweite Person alarmiert das Reanimationsteam und holt Notfallwagen und Defibrillator.", "Rufen, drücken und holen laufen gleichzeitig."),
          o("Wir gehen beide den Notfallwagen holen, dann beginnen wir.", "Der Patient bliebe ohne Kompressionen."),
          o("Ich rufe erst den Hintergrunddienst an und frage, ob reanimiert werden soll.", "Die CPR beginnt sofort. Fragen zum Therapieziel klärst du parallel."),
          o("Wir warten gemeinsam auf das Team, damit wir nichts falsch machen.", "Jede Minute ohne CPR verschlechtert die Chancen."),
        ],
        belege: ["rufen_druecken_holen", "nummer_2222", "verzoegerung"],
      },
    ],
  };
}

function cpr(k: { bett: string; optBett?: Option[]; wechsel?: string }): Sequenz {
  return {
    id: "cpr", titel: "Hochwertige CPR", gemeinsam: true,
    schritte: [
      {
        id: "bett", art: "einzel", ziel: "cpr", lage: k.bett, frage: "Wo und wie beginnst du zu drücken?",
        optionen: [
          r("Im Bett bleiben, Bett flach stellen, CPR-Modus der Matratze auslösen und sofort drücken", "Das ist der schnellste Weg zu wirksamen Kompressionen."),
          o("Zu zweit auf den Boden heben und dort drücken", "Das verzögert den Beginn und gefährdet euch und den Patienten."),
          o("Warten, bis jemand ein Reanimationsbrett bringt", "Der ERC empfiehlt kein Brett, und Warten kostet Zeit."),
          o("Oberkörper hoch lagern, damit die Atmung leichter fällt", "Für wirksame Kompressionen muss die Person flach liegen."),
        ],
        belege: ["im_bett", "cpr_modus", "nicht_boden", "kein_brett"],
      },
      {
        id: "qualitaet", art: "mehrfach", ziel: "cpr", lage: "Du stehst neben dem Bett, die Arme sind gestreckt.", frage: "Was macht gute Kompressionen aus? Wähle alles Richtige.",
        optionen: [
          r("Druckpunkt auf der unteren Hälfte des Brustbeins", "Das ist die Mitte des Brustkorbs."),
          r("5 bis 6 cm tief", "Mindestens 5, höchstens 6 cm. Auf weicher Matratze entsprechend tiefer."),
          r("Nach jeder Kompression vollständig entlasten", "Nicht auf dem Brustkorb abstützen."),
          o("3 bis 4 cm tief, um Rippenbrüche zu vermeiden", "Das ist zu flach."),
          o("So schnell wie möglich, gern 140 pro Minute", "Der Zielbereich ist 100 bis 120 pro Minute."),
        ],
        belege: ["druckpunkt", "tiefe", "entlastung"],
      },
      {
        id: "takt", art: "takt", ziel: "cpr", lage: "Jetzt übst du den Rhythmus. Tippe im Takt der Kompressionen auf die Fläche oder drücke die Leertaste.", frage: "Triffst du 100 bis 120 pro Minute?",
        belege: ["frequenz"],
      },
      {
        id: "beatmung", art: "einzel", ziel: "cpr", lage: "Der Beatmungsbeutel ist da. Der Atemweg ist noch nicht gesichert.", frage: "Wie kombinierst du Kompressionen und Beatmung?",
        optionen: [
          r("30 Kompressionen, dann 2 Beatmungen von je etwa 1 Sekunde. Pause höchstens 10 Sekunden.", "So bleibt die Unterbrechung kurz und der Brustkorb hebt sich sichtbar."),
          o("15 Kompressionen, dann 2 Beatmungen", "Bei Erwachsenen gilt 30:2."),
          o("Beutel jede Sekunde kräftig ausdrücken, während weitergedrückt wird", "Zu viel Beatmung schadet. Ohne gesicherten Atemweg gilt 30:2."),
          o("Kompressionen so lange pausieren, bis die Sättigung steigt", "Ohne Kompressionen fließt kein Blut."),
        ],
        belege: ["verhaeltnis", "atemhub", "beatmungspause", "zwei_helfer_maske"],
      },
    ],
  };
}

function aed(k: { ankunft: string; besonders: Schritt; rhythmus: "schock" | "keiner"; geraet?: string }): Sequenz {
  const g = k.geraet ?? "AED";
  return {
    id: "aed", titel: "AED anbringen und Pads kleben", gemeinsam: true,
    schritte: [
      {
        id: "kleben", art: "einzel", ziel: "aed", lage: k.ankunft, frage: "Was passiert mit den Kompressionen, während die Pads geklebt werden?",
        optionen: [
          r("Sie laufen weiter. Eine Person schaltet ein und klebt, die andere drückt.", "Das Kleben braucht keine Pause."),
          o("Alle halten an, bis beide Pads kleben.", "Das ist eine vermeidbare Pause."),
          o("Erst zwei Minuten zu Ende drücken, dann das Gerät einschalten.", "Der Defibrillator kommt zum Einsatz, sobald er da ist."),
          o("Erst auf das Reanimationsteam warten.", "Alle im Krankenhaus sollen defibrillieren können."),
        ],
        belege: ["aed_sofort", "pads_waehrend_cpr", "drei_minuten"],
      },
      { id: "position", art: "pads", variante: "al", ziel: "aed", lage: "Du ziehst die Schutzfolie ab.", frage: "Wohin gehören die beiden Pads (antero-lateral)?", belege: ["pad_rechts", "pad_links"] },
      k.besonders,
      {
        id: "analyse", art: "einzel", ziel: "aed", lage: `Beide Pads kleben. Das Gerät meldet: „Herzrhythmus wird analysiert.“`, frage: "Was ist jetzt wichtig?",
        monitor: mon(k.rhythmus === "schock" ? "vf" : "pea"),
        optionen: [
          r("Laut „Hände weg“ sagen und schauen, dass niemand den Patienten berührt", "Bewegung stört die Analyse."),
          o("Vorsichtig weiterdrücken", "Während der AED-Analyse berührt niemand den Patienten."),
          o("Schnell einen Zugang legen, solange nicht gedrückt wird", "Auch das ist eine Berührung und stört die Analyse."),
        ],
        belege: ["analyse_frei"],
      },
      k.rhythmus === "schock"
        ? {
            id: "ansage", art: "reihenfolge", ziel: "aed", lage: `Der ${g} meldet: „Schock empfohlen. Schocktaste drücken.“`, frage: "Bringe die Schritte in die richtige Reihenfolge.",
            monitor: mon("vf"),
            folge: ["Sauerstoff mindestens 1 m weit weglegen", "„Alle weg vom Patienten“ ansagen und hinschauen", "Schocktaste drücken", "Sofort weiterdrücken, ohne Pulskontrolle"],
            belege: ["o2_weg", "schock_frei", "nach_schock"],
          }
        : {
            id: "ansage", art: "einzel", ziel: "aed", lage: `Der ${g} meldet: „Kein Schock empfohlen.“`, frage: "Was bedeutet das für dich?",
            monitor: mon("pea"),
            optionen: [
              r("Sofort weiterdrücken", "Kein Schock heißt nicht, dass der Kreislauf wieder da ist."),
              o("Der Patient lebt, ich höre auf", "Auch bei Asystolie und PEA empfiehlt der AED keinen Schock."),
              o("Pads umkleben und neu analysieren", "Das verlängert nur die Pause."),
              o("Eine Minute lang den Puls suchen", "Weiterdrücken, bis es Lebenszeichen gibt oder das Gerät erneut analysiert."),
            ],
            belege: ["kein_schock"],
          },
    ],
  };
}

const ADRENALIN_FALSCH = o("Adrenalin 1 mg sofort nach dem ersten Schock", "Bei defibrillierbarem Rhythmus kommt Adrenalin nach dem dritten Schock.");

function algorithmus(k: { lage: string; rhythmus: "schock" | "keiner" }): Sequenz {
  return {
    id: "algorithmus", titel: "Der allgemeine Algorithmus", gemeinsam: true,
    schritte: [
      {
        id: "ablauf", art: "reihenfolge", ziel: "algorithmus", lage: k.lage, frage: "Wie läuft ein Zyklus ab? Bringe ihn in die richtige Reihenfolge.",
        folge: ["CPR 30:2 beginnen, Defibrillator anschließen", "Rhythmus beurteilen", "Defibrillierbar: 1 Schock. Nicht defibrillierbar: kein Schock", "Sofort 2 Minuten weiterdrücken", "Rhythmus erneut beurteilen und Drückende wechseln"],
        belege: ["algo_start", "algo_zwei_minuten", "wechsel"],
      },
      {
        id: "rhythmen", art: "mehrfach", ziel: "algorithmus", lage: "Rhythmuskontrolle: Alle schauen auf den Monitor.", frage: "Bei welchen Rhythmen wird geschockt? Wähle alles Richtige.",
        optionen: [
          r("Kammerflimmern (VF)", "Defibrillierbar."),
          r("Pulslose ventrikuläre Tachykardie (pVT)", "Defibrillierbar."),
          o("Asystolie", "Nicht defibrillierbar: weiterdrücken und früh Adrenalin."),
          o("Pulslose elektrische Aktivität (PEA)", "Nicht defibrillierbar: weiterdrücken und früh Adrenalin."),
        ],
        belege: ["algo_schockbar", "algo_nicht_schockbar"],
      },
      k.rhythmus === "schock"
        ? {
            id: "medikamente", art: "mehrfach", ziel: "algorithmus", lage: "Das Kammerflimmern hält an. Gerade wurde der dritte Schock abgegeben, die Kompressionen laufen wieder.", frage: "Welche Medikamente sind jetzt vorgesehen? Wähle alles Richtige.",
            monitor: mon("vf", { cpr: true }),
            optionen: [
              r("Adrenalin 1 mg i.v.", "Bei defibrillierbarem Rhythmus nach dem dritten Schock, dann alle 3 bis 5 Minuten."),
              r("Amiodaron 300 mg i.v.", "Nach drei Schocks. Nach dem fünften noch einmal 150 mg."),
              o("Kalzium und Natriumbikarbonat", "Beides nicht routinemäßig, nur bei besonderer Indikation."),
              o("Atropin 3 mg", "Atropin kommt im Algorithmus des Kreislaufstillstands nicht vor."),
            ],
            belege: ["adrenalin_dritter", "amio_300", "amio_150", "adrenalin_wdh"],
          }
        : {
            id: "medikamente", art: "einzel", ziel: "algorithmus", lage: "Der Rhythmus ist geordnet, aber es gibt keinen Puls: PEA.", frage: "Wann wird Adrenalin 1 mg gegeben?",
            monitor: mon("pea"),
            optionen: [
              r("So früh wie möglich, dann alle 3 bis 5 Minuten", "Beim nicht defibrillierbaren Rhythmus zählt frühes Adrenalin."),
              o("Erst nach dem dritten Schock", "Das gilt nur für defibrillierbare Rhythmen."),
              o("Gar nicht, nur Volumen", "Volumen ersetzt Adrenalin nicht."),
              o("Einmalig zu Beginn, danach nicht mehr", "Adrenalin wird alle 3 bis 5 Minuten wiederholt."),
            ],
            belege: ["adrenalin_frueh", "adrenalin_wdh"],
          },
      {
        id: "hits", art: "mehrfach", ziel: "algorithmus", lage: "Während gedrückt wird, fragt jemand: „Warum ist das passiert?“", frage: "Welche reversiblen Ursachen gehören zu 4 H und HITS? Wähle alles Richtige.",
        optionen: [
          r("Hypoxie", "Eines der 4 H."),
          r("Hypovolämie", "Eines der 4 H."),
          r("Herzbeuteltamponade", "Gehört zu HITS."),
          r("Thrombose, koronar oder pulmonal", "Gehört zu HITS: Herzinfarkt oder Lungenembolie."),
          o("Hypertonie", "Keine der reversiblen Ursachen."),
          o("Harnwegsinfekt", "Keine der reversiblen Ursachen."),
        ],
        belege: ["ursachen_4h_hits"],
      },
    ],
  };
}

const material = (lage: string, frage: Schritt): Sequenz => ({
  id: "material", titel: "Material des Reanimationsteams", gemeinsam: false, ueberspringbar: true,
  schritte: [
    { id: "wagen", art: "material", ziel: "material", lage, frage: "Öffne alle Fächer und präge dir ein, was wo liegt.", belege: ["material_standard", "material_fehlt"], praxis: "Die Fächer zeigen einen typischen Wagen. Vergleiche ihn bei Schichtbeginn mit dem Wagen in deinem Haus." },
    frage,
  ],
});

/* ================================================================ wiederverwendete Einzelschritte */

const sauerstoff = (lage: string): Schritt => ({
  id: "wandanschluss", art: "reihenfolge", ziel: "sauerstoff", lage, frage: "Wie schließt du den Beatmungsbeutel an? Bringe die Schritte in die richtige Reihenfolge.",
  folge: ["Durchflussmesser in den Sauerstoff-Wandanschluss stecken, bis er einrastet", "Sauerstoffschlauch des Beutels mit dem Durchflussmesser verbinden", "Durchfluss voll aufdrehen, meist 15 l/min", "Prüfen, dass sich der Reservoirbeutel füllt", "Maske aufsetzen und mit der Beatmung beginnen"],
  belege: ["o2_hoechste"],
  praxis: "Die Leitlinie nennt keine Flussrate. 15 l/min ist bei Beuteln mit Reservoir üblich. Achte darauf, dass du nicht versehentlich Druckluft oder Vakuum erwischst.",
});
const o2Weg: Schritt = {
  id: "o2-schock", art: "einzel", ziel: "sauerstoff", lage: "Der nächste Schock steht an. Die Beutel-Maske liegt auf dem Gesicht, der Sauerstoff läuft.", frage: "Was machst du mit dem Sauerstoff?",
  optionen: [
    r("Maske mit Beutel abnehmen und mindestens 1 m vom Brustkorb entfernt halten", "Das senkt die Brandgefahr."),
    o("Maske neben den Kopf auf das Kissen legen", "Zu nah: Der Sauerstoff strömt weiter in Richtung Brustkorb."),
    o("Nichts, moderne Pads sind sicher", "Der Sicherheitsabstand gilt weiterhin."),
  ],
  belege: ["o2_weg"],
};
const sbar = (lage: string, folge: string[]): Schritt => ({
  id: "sbar", art: "reihenfolge", ziel: "uebergabe", lage, frage: "Übergib nach SBAR: Situation, Hintergrund, Einschätzung, Empfehlung. Welche Reihenfolge stimmt?", folge, belege: ["uebergabe_sbar"],
  praxis: "SBAR steht für Situation, Background, Assessment, Recommendation. Gedrückt wird während der Übergabe weiter.",
});
const teamUebernimmt: Schritt = {
  id: "team-da", art: "einzel", ziel: "aed-schock", lage: "Das Reanimationsteam trifft mit einem manuellen Defibrillator ein. Euer AED läuft, die nächste Analyse kommt in etwa einer Minute.", frage: "Wie geht es mit dem Defibrillator weiter?",
  optionen: [
    r("Der AED bleibt vorerst dran. Das Team folgt seinen Ansagen und wechselt möglichst während eines 2-Minuten-Zyklus.", "So entsteht keine zusätzliche Pause."),
    o("AED sofort abreißen, alle halten an, bis der neue angeschlossen ist", "Das erzeugt eine unnötige Pause."),
    o("Beide Geräte gleichzeitig analysieren lassen", "Das verwirrt und verlängert die Pause."),
  ],
  belege: ["aed_team"],
};

/* ================================================================ die fünf Fälle */

export const FAELLE: Fall[] = [
  {
    rolle: "pflege-station",
    titel: "Nachtdienst, Zimmer 12",
    ort: "Innere Medizin, Normalstation, 3:10 Uhr",
    patient: "Herr Albers, 71 Jahre, Lungenentzündung, seit zwei Tagen auf Station",
    intro: "Du machst deinen Rundgang. Am Abend war Herr Albers unruhig und atmete schneller als sonst. Deine Kollegin Mia ist auf dem Flur.",
    minuten: 15,
    sequenzen: [
      auffinden({
        fund: "Herr Albers liegt blass im Bett, der Mund steht offen. Er dreht sich nicht um, als du hereinkommst.",
        atmung: "Du siehst einen einzelnen, schnappenden Atemzug mit einem Schnarchen. Dann sechs Sekunden nichts.",
        helfer: "Mia steht in der Tür. Der Notfallwagen mit dem AED steht am Stützpunkt.",
      }),
      cpr({ bett: "Herr Albers liegt auf einer Wechseldruckmatratze. Am Fußende siehst du einen roten Hebel mit der Aufschrift „CPR“." }),
      aed({
        ankunft: "Mia kommt nach 50 Sekunden mit dem Notfallwagen zurück. Du drückst.",
        rhythmus: "schock",
        besonders: {
          id: "besonders", art: "einzel", ziel: "aed", lage: "Die Brust ist stark behaart. Das linke Pad löst sich am Rand.", frage: "Was tust du?",
          optionen: [
            r("Stelle zügig rasieren und das Pad neu festdrücken, während Mia weiterdrückt", "Der Kontakt zur Haut muss stimmen, und die CPR läuft weiter."),
            o("Pad über das Nachthemd kleben", "Pads gehören auf nackte Haut."),
            o("Pad festhalten, während der Schock abgegeben wird", "Niemand berührt den Patienten beim Schock."),
            o("Auf den Schock verzichten", "Der Schock darf nicht unnötig verzögert werden."),
          ],
          belege: ["pad_rasur", "pad_rasur_zeit", "pad_haut"],
        },
      }),
      {
        id: "assistenz", titel: "Vorbereiten, bis das Team kommt", gemeinsam: false,
        schritte: [
          sauerstoff("Ein dritter Kollege drückt jetzt. Du hast die Hände frei. Der Beatmungsbeutel mit Reservoir liegt noch verpackt da."),
          {
            id: "zugang-pruefen", art: "mehrfach", ziel: "zugang", lage: "Herr Albers hat eine Venenverweilkanüle am linken Unterarm. Das Antibiotikum ist durchgelaufen.", frage: "Wie prüfst du, ob der Zugang nutzbar ist? Wähle alles Richtige.",
            optionen: [
              r("Einstichstelle ansehen: Schwellung, Rötung, lockerer Verband?", "So erkennst du eine Fehllage oder Entzündung."),
              r("Mit NaCl 0,9 % spülen und auf Widerstand und Schwellung achten", "Lässt er sich leicht spülen, ohne anzuschwellen, liegt er wahrscheinlich gut."),
              r("Zugang gut sichtbar freilegen und fixieren", "Das Team findet ihn sofort."),
              o("Vorsorglich ziehen, damit das Team einen neuen legt", "Ein funktionierender Zugang spart wertvolle Zeit."),
              o("Probeweise Adrenalin geben", "Medikamente nur auf ärztliche Anordnung."),
            ],
            belege: ["zugang_meist_da"],
            praxis: "Die Leitlinie beschreibt nicht, wie der Zugang geprüft wird. Die Schritte sind übliche Pflegepraxis.",
          },
          {
            id: "zweiter-schock", art: "einzel", ziel: "aed-schock", lage: "Zwei Minuten sind um. Der AED analysiert erneut und meldet: „Schock empfohlen.“ Vom Team ist noch niemand da.", frage: "Was tust du?",
            monitor: mon("vf"),
            optionen: [
              r("Alle weg, Schock auslösen, sofort weiterdrücken", "Du darfst und sollst defibrillieren. Das Team muss dafür nicht da sein."),
              o("Auf den Arzt warten, denn ein Schock ist ärztliche Aufgabe", "Alle Mitarbeitenden sollen mit dem AED defibrillieren können."),
              o("Erst noch zwei Minuten drücken", "Ein empfohlener Schock wird nicht aufgeschoben."),
            ],
            belege: ["alle_mitarbeitenden", "schock_frei", "nach_schock"],
          },
          o2Weg,
          {
            id: "umfeld", art: "mehrfach", ziel: "umfeld", lage: "Gleich kommen vier Personen mit Gerät in das Zweibettzimmer.", frage: "Was bereitest du vor? Wähle alles Richtige.",
            optionen: [
              r("Nachttisch und Stühle weg, Bett von der Wand abrücken, Kopfteil abnehmen", "Am Kopfende braucht das Team Platz für den Atemweg."),
              r("Licht an und Absaugung bereitstellen", "Beides wird sofort gebraucht."),
              r("Mitpatienten abschirmen oder aus dem Zimmer bringen", "Das schützt ihn und schafft Platz."),
              r("Jemanden an den Aufzug schicken, der das Team einweist", "So geht keine Zeit mit Suchen verloren."),
              o("Alle Kolleginnen der Station ins Zimmer holen", "Zu viele Personen stören. Wer keine Aufgabe hat, bleibt draußen."),
            ],
            belege: ["rufen_druecken_holen"],
            praxis: "Raum und Einweisung stehen nicht im Einzelnen in der Leitlinie. Sie sind bewährte Praxis.",
          },
        ],
      },
      algorithmus({ lage: "Das Reanimationsteam ist da. Damit du mitdenken kannst, musst du den Ablauf kennen.", rhythmus: "schock" }),
      {
        id: "uebergabe", titel: "Übergabe und Rückblick", gemeinsam: false,
        schritte: [
          sbar("Die Teamleiterin fragt: „Was ist passiert?“", ["„Kreislaufstillstand, gefunden um 3:10 Uhr, CPR sofort begonnen.“", "„Herr Albers, 71, Lungenentzündung, seit gestern Abend schneller und unruhig.“", "„AED hat zweimal geschockt, der Zugang links ist geprüft und läuft.“", "„Bitte übernehmt Defibrillator und Atemweg. Ich bleibe zum Drücken hier.“"]),
          teamUebernimmt,
          {
            id: "warnzeichen", art: "mehrfach", ziel: "frueherkennung", lage: "Herr Albers hat wieder einen Kreislauf und kommt auf die Intensivstation. Ihr schaut euch den Abend noch einmal an: Atemfrequenz 26, neu verwirrt.", frage: "Was hätte früher helfen können? Wähle alles Richtige.",
            optionen: [
              r("Frühwarnscore erheben und engmaschiger messen", "So wird eine Verschlechterung sichtbar."),
              r("Den Arzt oder das Notfallteam rufen, auch wenn nur das Bauchgefühl warnt", "Klinische Sorge reicht als Grund."),
              o("Abwarten, bis der Blutdruck fällt", "Dann ist es oft spät. Warnzeichen kommen früher."),
              o("Zur Beruhigung ein Schlafmittel geben", "Neue Verwirrtheit ist ein Warnzeichen und kein Schlafproblem."),
            ],
            belege: ["verschlechterung", "fruehwarn", "sorge_zaehlt"],
          },
        ],
      },
    ],
    ausgang: "Nach dem dritten Schock hat Herr Albers wieder einen tastbaren Puls. Er wird auf die Intensivstation verlegt.",
  },

  {
    rolle: "arzt-station",
    titel: "Visite in der Unfallchirurgie",
    ort: "Unfallchirurgie, Normalstation, 10:20 Uhr",
    patient: "Frau Keller, 68 Jahre, fünfter Tag nach Hüftoperation",
    intro: "Du bist auf Visite. Aus Zimmer 7 ruft die Bettnachbarin: „Schnell, ihr geht es nicht gut!“ Pflegefachmann Deniz ist bei dir.",
    minuten: 16,
    sequenzen: [
      auffinden({
        fund: "Frau Keller sitzt halb aufrecht im Bett, der Kopf ist zur Seite gefallen, die Lippen sind blau.",
        atmung: "Der Brustkorb hebt sich nicht. Nach acht Sekunden kommt ein kurzer, röchelnder Atemzug.",
        helfer: "Deniz steht neben dir. Die Auszubildende Lina wartet an der Tür.",
      }),
      cpr({ bett: "Das Kopfteil steht hoch. Am Bett gibt es einen Hebel zum schnellen Flachstellen, die Matratze hat ein CPR-Ventil." }),
      aed({
        ankunft: "Lina bringt den AED. Deniz drückt.",
        rhythmus: "keiner",
        besonders: {
          id: "besonders", art: "einzel", ziel: "aed", lage: "Frau Keller trägt einen BH. Das linke Pad passt nicht an die richtige Stelle.", frage: "Was tust du?",
          optionen: [
            r("BH verschieben oder öffnen und das Pad auf die nackte Haut unter die Achsel kleben, neben das Brustgewebe", "Position und Hautkontakt gehen vor."),
            o("Pad auf den BH kleben, um die Intimsphäre zu wahren", "Pads gehören auf nackte Haut. Einen Sichtschutz kann jemand anderes aufstellen."),
            o("Pad mitten auf die Brust kleben", "Brustgewebe möglichst aussparen."),
            o("Auf den AED verzichten und nur drücken", "Der AED gehört so früh wie möglich an die Patientin."),
          ],
          belege: ["pad_haut", "pad_brust", "pad_scham", "pad_links"],
        },
      }),
      {
        id: "leitung", titel: "Die ersten Minuten leiten", gemeinsam: false,
        schritte: [
          {
            id: "rollen", art: "einzel", ziel: "erstleitung", lage: "Inzwischen stehen fünf Personen im Zimmer. Alle schauen dich an.", frage: "Wie leitest du?",
            optionen: [
              r("Ich sage laut, dass ich leite, und gebe jeder Person namentlich eine Aufgabe", "Klare Rollen verhindern Lücken und Doppelarbeit."),
              o("„Kann mal jemand einen Zugang legen?“ in den Raum rufen", "Fühlt sich niemand angesprochen, passiert nichts."),
              o("Selbst drücken, beatmen und nebenbei Anweisungen geben", "So verlierst du den Überblick, solange genug Leute da sind."),
              o("Warten, bis das Team leitet", "Bis dahin braucht es jemanden, der führt."),
            ],
            belege: ["team_rollen"],
            praxis: "Feste Ansprache mit Namen und Rückmeldung („Closed Loop“) ist üblicher Standard im Teamtraining.",
          },
          sauerstoff("Du bittest Lina, die Beatmung vorzubereiten. Sie macht das zum ersten Mal und braucht deine Anleitung."),
          {
            id: "zugang-kaputt", art: "einzel", ziel: "zugang", lage: "Beim Spülen schwillt der Unterarm um die Kanüle an.", frage: "Was machst du?",
            optionen: [
              r("Diesen Zugang nicht mehr nutzen und am anderen Arm einen neuen legen, während weitergedrückt wird", "Der Zugang liegt neben der Vene. Die CPR läuft weiter."),
              o("Mit mehr Druck weiterspülen", "Medikamente würden im Gewebe landen und nicht wirken."),
              o("Kompressionen anhalten, damit der Arm ruhig liegt", "Für einen Zugang wird die CPR nicht unterbrochen."),
              o("Sofort einen zentralen Venenkatheter legen", "Zuerst ein peripherer Zugang. Nach zwei erfolglosen Versuchen kommt i.o. infrage."),
            ],
            belege: ["zugang_iv_zuerst", "zugang_zwei"],
          },
          {
            id: "adrenalin", art: "einzel", ziel: "zugang", lage: "Der neue Zugang läuft. Der AED hat keinen Schock empfohlen. Adrenalin liegt im Notfallwagen, das Team ist noch unterwegs.", frage: "Was ordnest du an?",
            optionen: [
              r("Adrenalin 1 mg i.v. jetzt, danach mit Infusion nachspülen", "Ohne defibrillierbaren Rhythmus zählt frühes Adrenalin."),
              o("Warten, bis das Team da ist", "Du bist Ärztin oder Arzt am Bett, und der Zugang liegt. Warten kostet Zeit."),
              o("Amiodaron 300 mg i.v.", "Amiodaron ist für VF und pVT nach drei Schocks."),
              o("Kalzium und Bikarbonat auf Verdacht", "Beides nicht routinemäßig."),
            ],
            belege: ["adrenalin_frueh", "zugang_meist_da"],
            praxis: "Bist du noch in Ausbildung, bereitest du Adrenalin vor und gibst es nur auf ärztliche Anordnung.",
          },
          {
            id: "schock-arzt", art: "einzel", ziel: "aed-schock", lage: "Bei der nächsten Analyse meldet der AED: „Schock empfohlen.“ Der Rhythmus hat sich geändert.", frage: "Was tust du?",
            monitor: mon("vf"),
            optionen: [
              r("Sauerstoff weg, alle weg, Schock auslösen, sofort weiterdrücken", "Der Schock wird sofort und sicher abgegeben."),
              o("Dem Gerät nicht trauen und auf das Team warten", "Der empfohlene Schock wird nicht aufgeschoben."),
              o("Nach dem Schock den Puls tasten", "Erst zwei Minuten weiterdrücken."),
            ],
            belege: ["schock_frei", "nach_schock", "drei_minuten"],
          },
        ],
      },
      algorithmus({ lage: "Das Reanimationsteam ist auf dem Flur zu hören. Du gehst den Ablauf im Kopf durch, um gut zu übergeben.", rhythmus: "keiner" }),
      {
        id: "uebergabe", titel: "Ursache, Therapieziel und Übergabe", gemeinsam: false,
        schritte: [
          {
            id: "ursache", art: "einzel", ziel: "ursache", lage: "Du liest nach: Seit gestern Schmerzen und Schwellung im linken Unterschenkel. Kurz vor dem Kollaps klagte Frau Keller über plötzliche Atemnot.", frage: "Welche reversible Ursache ist am wahrscheinlichsten?",
            optionen: [
              r("Thrombose: eine Lungenembolie", "Operation, geschwollenes Bein und plötzliche Atemnot passen dazu. Sag es dem Team sofort, denn eine Lyse kommt infrage."),
              o("Hypothermie", "Dafür gibt es keinen Hinweis."),
              o("Intoxikation", "Dafür gibt es keinen Hinweis."),
              o("Spannungspneumothorax", "Ohne Trauma, Punktion oder Beatmung weniger wahrscheinlich."),
            ],
            belege: ["ursachen_4h_hits", "lyse", "lyse_dauer"],
          },
          {
            id: "akte", art: "mehrfach", ziel: "therapieziel", lage: "Die Reanimation läuft. Deniz hat die Akte in der Hand.", frage: "Was suchst du jetzt für das Team heraus? Wähle alles Richtige.",
            optionen: [
              r("Dokumentiertes Therapieziel und Entscheidung zur Reanimation", "Das muss das Team wissen. Die CPR läuft bis zur Klärung weiter."),
              r("Operation, Vorerkrankungen und Blutverdünner", "Wichtig für die Ursache und vor einer Lyse."),
              r("Letzte Laborwerte, vor allem Kalium und Hämoglobin", "Hinweise auf reversible Ursachen."),
              o("Den Entlassungsbrief fertig schreiben", "Das hat Zeit."),
              o("Den Versicherungsstatus", "Für die Reanimation ohne Bedeutung."),
            ],
            belege: ["therapieziel"],
            praxis: "Welche Angaben das Team braucht, ist Praxiswissen. Die Leitlinie fordert eine einheitliche Dokumentation der Therapieziele.",
          },
          sbar("Der Oberarzt kommt herein: „Wer übergibt?“", ["„Kreislaufstillstand seit 10:21 Uhr, sofortige CPR.“", "„Frau Keller, 68, fünfter Tag nach Hüftoperation, seit gestern Beinschwellung.“", "„Zuerst kein Schock, dann ein Schock. Adrenalin einmal gegeben. Ich vermute eine Lungenembolie.“", "„Bitte Leitung übernehmen und eine Lyse prüfen. Ich bleibe für Zugang und Anordnungen.“"]),
          teamUebernimmt,
        ],
      },
    ],
    ausgang: "Das Team übernimmt und gibt bei Verdacht auf Lungenembolie eine Lyse. Nach langer Reanimation kehrt der Kreislauf zurück.",
  },

  {
    rolle: "arzt-its",
    titel: "Konsil auf der Kardiologie",
    ort: "Kardiologie, Normalstation, 14:05 Uhr",
    patient: "Herr Yilmaz, 59 Jahre, Herzinfarkt ohne ST-Hebung, wartet auf die Herzkatheteruntersuchung",
    intro: "Du trägst heute das Reanimationstelefon und bist gerade zum Konsil auf der Station. Im Nachbarbett fasst sich Herr Yilmaz an die Brust und sackt weg. Dein Team ist noch auf der Intensivstation.",
    minuten: 18,
    sequenzen: [
      auffinden({
        fund: "Herr Yilmaz liegt zusammengesunken im Bett. Der Arm hängt über die Bettkante.",
        atmung: "Einige Sekunden zuckt er am ganzen Körper. Danach siehst du langsame, schnappende Atemzüge. Einen Karotispuls tastest du nicht.",
        helfer: "Die Pflegefachfrau Jana kommt dazu. Der AED der Station hängt im Flur.",
      }),
      cpr({ bett: "Normales Stationsbett mit Schaumstoffmatratze. Das Bett steht hoch und das Kopfteil ist aufgestellt. Jana greift nach dem Hebel zum Flachstellen und findet auch die CPR-Taste." }),
      aed({
        ankunft: "Jana ist mit dem AED zurück. Du drückst.",
        rhythmus: "schock",
        besonders: {
          id: "besonders", art: "einzel", ziel: "aed", lage: "Unter dem rechten Schlüsselbein tastest du ein Schrittmachergehäuse.", frage: "Wie klebst du das rechte Pad?",
          optionen: [
            r("Mehr als 8 cm vom Gehäuse entfernt oder in einer anderen Position", "Direkt darüber kann das Gerät beschädigt werden."),
            o("Direkt darüber, die Position ist vorgegeben", "Nicht auf das Gehäuse kleben."),
            o("Gar nicht, bei Schrittmachern ist der AED verboten", "Defibrilliert wird trotzdem, nur mit Abstand."),
            o("Erst den Schrittmacherausweis suchen", "Das verzögert den Schock."),
          ],
          belege: ["pad_schrittmacher"],
        },
      }),
      algorithmus({ lage: "Dein Team kommt mit Notfallwagen und manuellem Defibrillator. Der erste Schock mit dem AED blieb ohne Erfolg.", rhythmus: "schock" }),
      material("Der Notfallwagen steht am Fußende. Du bist heute für Defibrillator, Atemweg und Zugang zuständig.", {
        id: "griff", art: "mehrfach", ziel: "material", lage: "Die Oberärztin sagt: „Wir sichern den Atemweg mit einer i-gel.“", frage: "Was nimmst du aus dem Wagen? Wähle alles Richtige.",
        optionen: [
          r("i-gel in passender Größe", "Der gewünschte Atemweg."),
          r("Kapnografie", "Zur Kontrolle der Beatmung."),
          r("Beatmungsbeutel mit Reservoir", "Wird an die i-gel angeschlossen."),
          r("Absaugung", "Falls Sekret oder Erbrochenes im Weg ist."),
          o("Rasierer", "Den braucht man nur für die Pads."),
          o("Intraossäre Nadel", "Gehört zum Zugang, nicht zum Atemweg."),
        ],
        belege: ["team_faehigkeiten"],
      }),
      {
        id: "defi", titel: "Manuelle Defibrillation", gemeinsam: false,
        schritte: [
          {
            id: "wechsel-defi", art: "einzel", ziel: "manuell", lage: "Der AED klebt und läuft. Du stehst mit dem manuellen Defibrillator daneben.", frage: "Wann stellst du um?",
            monitor: mon("vf", { cpr: true }),
            optionen: [
              r("Während eines laufenden 2-Minuten-Zyklus, solange weitergedrückt wird", "So entsteht keine zusätzliche Pause."),
              o("Mitten in der Analyse des AED", "Das bricht die Analyse ab und verlängert die Pause."),
              o("Nie, der AED muss bis zum Ende dranbleiben", "Geübte sollen möglichst auf manuell wechseln."),
            ],
            belege: ["aed_team"],
          },
          {
            id: "rhythmus", art: "einzel", ziel: "manuell", lage: "Rhythmuskontrolle. Die Kompressionen pausieren, alle schauen auf den Monitor.", frage: "Was siehst du, und was folgt daraus?",
            monitor: mon("vf"),
            optionen: [
              r("Kammerflimmern: schocken", "Unregelmäßige Wellen ohne erkennbare QRS-Komplexe."),
              o("Asystolie: Adrenalin und weiterdrücken", "Bei Asystolie wäre die Linie fast flach."),
              o("PEA: Adrenalin und weiterdrücken", "Bei PEA würdest du geordnete Komplexe sehen."),
              o("Sinusrhythmus: Puls tasten", "Hier gibt es keine geordneten Komplexe."),
            ],
            belege: ["manuell_5s", "algo_schockbar"],
          },
          {
            id: "schock-ablauf", art: "reihenfolge", ziel: "manuell", lage: "Du bedienst den Defibrillator.", frage: "Wie gibst du den Schock mit möglichst kurzer Pause ab?",
            folge: ["Rhythmus in höchstens 5 Sekunden beurteilen", "Weiterdrücken lassen und dabei laden", "Sauerstoff weg, alle außer der drückenden Person treten zurück", "Drücken stoppen, „Alle weg“, Schock auslösen", "Sofort weiterdrücken"],
            belege: ["laden", "nicht_beim_druecken"],
          },
          {
            id: "energie", art: "einzel", ziel: "manuell", lage: "Du kennst dieses biphasische Gerät nicht. Eine Energieempfehlung steht nicht darauf.", frage: "Welche Energie wählst du?",
            optionen: [
              r("Die höchste Stufe, für alle Schocks", "So steht es in der Leitlinie für unbekannte Geräte."),
              o("50 J, um das Herz zu schonen", "Zu wenig. Der erste biphasische Schock hat mindestens 150 J."),
              o("Erst den Hersteller anrufen", "Das kostet Zeit."),
            ],
            belege: ["energie", "energie_unbekannt"],
          },
        ],
      },
      {
        id: "atemweg", titel: "Atemweg, Zugang und Kommunikation", gemeinsam: false,
        schritte: [
          {
            id: "atemweg-wahl", art: "einzel", ziel: "atemweg", lage: "Du hast bisher erst wenige Male intubiert. Die Maskenbeatmung gelingt nur mäßig.", frage: "Was ist jetzt sinnvoll?",
            optionen: [
              r("Maske zu zweit halten und bei Bedarf eine i-gel einlegen", "Stufenweise und passend zu deinem Können."),
              o("Sofort intubieren, der Tubus ist immer das Beste", "Intubieren soll nur, wer damit sehr oft erfolgreich ist."),
              o("Kompressionen anhalten, bis der Atemweg gesichert ist", "Die Pause wäre viel zu lang."),
              o("Auf Beatmung verzichten", "Wirksame Beatmung gehört zur Reanimation."),
            ],
            belege: ["atemweg_stufen", "intubation_wer", "igel", "zwei_helfer_maske"],
          },
          {
            id: "beatmung-igel", art: "einzel", ziel: "atemweg", lage: "Die i-gel liegt, der Brustkorb hebt sich gut.", frage: "Wie wird jetzt beatmet?",
            monitor: mon("vf", { cpr: true, etco2: 19 }),
            optionen: [
              r("10-mal pro Minute, ohne die Kompressionen zu unterbrechen", "Mit supraglottischem Atemweg oder Tubus läuft beides gleichzeitig."),
              o("Weiter 30:2 mit Pausen", "Nur wenn die Beatmung wegen eines Lecks nicht ausreicht."),
              o("25-mal pro Minute", "Zu schnell. Ziel ist 10-mal pro Minute."),
            ],
            belege: ["zehn_pro_min"],
          },
          {
            id: "zugang-its", art: "einzel", ziel: "gefaess", lage: "Der zweite Versuch, eine Vene zu treffen, ist gescheitert. Der dritte Schock wurde gerade abgegeben.", frage: "Wie kommst du zu einem Zugang?",
            optionen: [
              r("Intraossären Zugang legen", "Nach zwei erfolglosen Versuchen ist i.o. sinnvoll."),
              o("So lange weiterstechen, bis eine Vene getroffen ist", "Das verzögert Adrenalin und Amiodaron."),
              o("Medikamente in den Muskel spritzen", "Vorgesehen sind i.v. und i.o."),
            ],
            belege: ["zugang_iv_zuerst", "zugang_zwei"],
          },
          {
            id: "etco2-sprung", art: "einzel", ziel: "atemweg", lage: "Mitten im Zyklus steigt das ETCO₂ von 19 auf 41 mmHg. Andere Lebenszeichen siehst du nicht.", frage: "Was machst du?",
            monitor: mon("vf", { cpr: true, etco2: 41 }),
            optionen: [
              r("Laut melden, weiterdrücken und auf weitere Zeichen achten", "Der Anstieg kann ROSC bedeuten, reicht allein aber nicht zum Anhalten."),
              o("Kompressionen sofort stoppen", "Nicht allein wegen des ETCO₂-Anstiegs."),
              o("Kapnografie abnehmen, sie ist defekt", "Der Anstieg ist ein wichtiges Zeichen."),
            ],
            belege: ["kapno_rosc"],
          },
          {
            id: "closed-loop", art: "einzel", ziel: "kommunikation", lage: "Die Oberärztin sagt: „Bitte Amiodaron 300 Milligramm.“", frage: "Wie antwortest du?",
            optionen: [
              r("„Amiodaron 300 Milligramm, ich ziehe auf.“ Danach: „Amiodaron 300 ist gegeben.“", "Du wiederholst die Anordnung und meldest die Ausführung."),
              o("Kurz nicken und loslegen", "Niemand weiß sicher, ob und was du verstanden hast."),
              o("Nichts sagen, um nicht zu stören", "Das Team braucht die Rückmeldung für das Protokoll."),
            ],
            belege: ["team_rollen", "amio_300"],
            praxis: "Diese Rückmeldung heißt „Closed Loop“. Sie ist Standard im Teamtraining.",
          },
        ],
      },
    ],
    ausgang: "Bei der nächsten Rhythmuskontrolle zeigt sich ein geordneter Rhythmus mit Puls. Herr Yilmaz kommt direkt in das Herzkatheterlabor.",
  },

  {
    rolle: "oa-its",
    titel: "Aufwachbereich der Endoskopie",
    ort: "Endoskopie, Aufwachbereich, 16:40 Uhr",
    patient: "Herr Novak, 72 Jahre, Blutung aus einem Magengeschwür",
    intro: "Du kommst zum Konsil, weil Herr Novak nach der Spiegelung weiter Blut erbricht. Als du an das Bett trittst, verdreht er die Augen. Dein Team ist über das Reanimationstelefon erreichbar.",
    minuten: 18,
    sequenzen: [
      auffinden({
        fund: "Herr Novak ist kaltschweißig und blass. Er antwortet nicht mehr.",
        atmung: "Zwei flache, langsame Atemzüge, dann nichts. Der Karotispuls ist nicht tastbar.",
        helfer: "Der Pfleger Tom steht am Nachbarbett. An der Wand hängt ein AED.",
      }),
      cpr({ bett: "Herr Novak liegt auf einem Klinikbett mit Weichlagerungsmatratze und CPR-Funktion. Es ist auf Oberkörperhochlage gestellt." }),
      aed({
        ankunft: "Tom nimmt den AED von der Wand. Du drückst, bis dein Team da ist.",
        rhythmus: "keiner",
        besonders: {
          id: "besonders", art: "einzel", ziel: "aed", lage: "Der Brustkorb ist mit Blut und Erbrochenem verschmiert.", frage: "Was sagst du Tom?",
          optionen: [
            r("Haut kurz abwischen und die Pads auf die nackte, trockene Haut kleben. Ich drücke weiter.", "Die Pads müssen gut haften."),
            o("Pads einfach darüberkleben", "Auf nasser Haut haften sie schlecht."),
            o("Den Patienten erst waschen und umziehen", "Das dauert viel zu lange."),
          ],
          belege: ["pad_haut", "pads_waehrend_cpr"],
          praxis: "Das Trocknen der Haut ist übliche Praxis. Die Leitlinie fordert den Kontakt zur nackten Haut.",
        },
      }),
      algorithmus({ lage: "Dein Team ist da. Du übernimmst die Leitung und sagst den Ablauf für alle hörbar an.", rhythmus: "keiner" }),
      material("Der Notfallwagen steht bereit. Als Leitung musst du wissen, was verfügbar ist, bevor du es anforderst.", {
        id: "griff", art: "mehrfach", ziel: "material", lage: "Du vermutest eine Blutung als Ursache.", frage: "Welches Material forderst du an? Wähle alles Richtige.",
        optionen: [
          r("Großlumige Venenkanülen und kristalloide Infusion", "Für die Volumengabe."),
          r("BGA-Material", "Hämoglobin, Kalium und Laktat in wenigen Minuten."),
          r("Absaugung", "Blut im Rachen gefährdet den Atemweg."),
          o("Amiodaron", "Kein defibrillierbarer Rhythmus."),
          o("Zweites Set Pads für den Vektorwechsel", "Nur bei refraktärem Kammerflimmern sinnvoll."),
        ],
        belege: ["material_standard", "volumen"],
      }),
      {
        id: "leiten", titel: "Team leiten und Ursache behandeln", gemeinsam: false,
        schritte: [
          {
            id: "position-leitung", art: "einzel", ziel: "teamleitung", lage: "Vier Personen arbeiten am Bett.", frage: "Wo bist du, und was tust du?",
            optionen: [
              r("Am Fußende mit Blick auf Patient und Monitor. Ich verteile Rollen, sage die Zyklen an und fasse zusammen.", "So behältst du den Überblick."),
              o("Am Kopfende, ich intubiere selbst und leite nebenbei", "Wer selbst eine Aufgabe ausführt, verliert leicht den Überblick."),
              o("Vor der Tür am Telefon, das Team ist eingespielt", "Das Team braucht eine erkennbare Leitung."),
            ],
            belege: ["team_rollen", "wechsel"],
            praxis: "Der Platz am Fußende mit freien Händen ist bewährte Praxis. Die Leitlinie betont klare Rollen, nennt aber keinen festen Platz.",
          },
          {
            id: "blutung", art: "mehrfach", ziel: "ursachen", lage: "PEA. Auf dem Boden steht viel frisches Blut.", frage: "Was ordnest du an? Wähle alles Richtige.",
            monitor: mon("pea"),
            optionen: [
              r("Volumen geben und Blutprodukte anfordern", "Die Hypovolämie ist hier die wahrscheinliche Ursache."),
              r("Adrenalin 1 mg sofort", "Nicht defibrillierbarer Rhythmus: so früh wie möglich."),
              r("Blutstillung organisieren: Endoskopie, Radiologie oder Chirurgie dazurufen", "Ohne Stillung der Blutung bleibt die Ursache bestehen."),
              o("Natriumbikarbonat und Kalzium routinemäßig", "Nicht routinemäßig, nur bei besonderer Indikation."),
              o("Lyse", "Eine Lyse kommt bei Lungenembolie infrage. Bei einer Blutung wäre sie gefährlich."),
            ],
            belege: ["volumen", "adrenalin_frueh", "keine_routine"],
            praxis: "Bei schwerer Blutung gilt das Massivtransfusionsprotokoll deines Hauses.",
          },
          {
            id: "ultraschall", art: "einzel", ziel: "ursachen", lage: "Die Assistenzärztin möchte mit dem Ultraschall nach einer Tamponade suchen.", frage: "Wie erlaubst du das?",
            monitor: mon("pea", { cpr: true, etco2: 16 }),
            optionen: [
              r("Schallkopf schon beim Drücken ansetzen und nur in der Rhythmuskontrolle kurz schauen", "Der Ultraschall darf keine zusätzliche Pause erzeugen."),
              o("Kompressionen 30 Sekunden anhalten für ein gutes Bild", "Zu lange Unterbrechung."),
              o("Rechten Ventrikel ansehen: Ist er groß, ist es eine Lungenembolie", "Ein großer rechter Ventrikel allein beweist das nicht."),
            ],
            belege: ["sono", "sono_nutzen", "sono_rv"],
          },
        ],
      },
      {
        id: "entscheiden", titel: "Schwere Entscheidungen", gemeinsam: false,
        schritte: [
          {
            id: "transport", art: "einzel", ziel: "eskalation", lage: "Die Blutung lässt sich nur im Angiografieraum stillen. Dafür muss Herr Novak unter CPR transportiert werden.", frage: "Wie sicherst du die Kompressionen?",
            optionen: [
              r("Mechanische Kompressionshilfe erwägen, angelegt von einem geübten Team mit möglichst kurzer Pause", "Beim Transport ist gutes manuelles Drücken kaum möglich."),
              o("Jemand kniet auf dem fahrenden Bett und drückt", "Das gefährdet die Person und ist wenig wirksam."),
              o("Kompressionen für den Transport aussetzen", "Ohne Kompressionen fließt kein Blut."),
              o("Mechanische Hilfe bei jeder Reanimation sofort einsetzen", "Nur wenn manuelles Drücken nicht praktikabel oder unsicher ist."),
            ],
            belege: ["mechanisch"],
          },
          {
            id: "ecpr", art: "einzel", ziel: "eskalation", lage: "In deinem Haus gibt es ein ECPR-Team.", frage: "Wann denkst du bei nicht defibrillierbarem Rhythmus an das ECPR-Team?",
            optionen: [
              r("Nach etwa 10 Minuten erfolgloser Reanimation, wenn der Patient dafür geeignet erscheint", "Der refraktäre Kreislaufstillstand soll früh erkannt werden."),
              o("Nach frühestens 60 Minuten", "Dann ist das günstige Zeitfenster meist vorbei."),
              o("Bei jedem Kreislaufstillstand sofort", "ECPR ist für ausgewählte Patienten gedacht."),
            ],
            belege: ["ecpr", "ecpr_zeit"],
            praxis: "Eine aktive Blutung spricht oft gegen ECPR, weil dafür Gerinnungshemmer nötig sein können. Entscheide nach den Kriterien deines Hauses.",
          },
          {
            id: "beenden", art: "einzel", ziel: "beenden", lage: "Nach 25 Minuten liegt das ETCO₂ bei 11 mmHg. Jemand fragt: „Hören wir auf?“", frage: "Wie gehst du vor?",
            monitor: mon("pea", { cpr: true, etco2: 11 }),
            optionen: [
              r("Gesamtbild im Team besprechen: Ursache, Verlauf, Vorerkrankungen und Patientenwille", "Kein einzelner Wert entscheidet."),
              o("Ja, ein niedriges ETCO₂ reicht als Grund", "Nicht allein anhand des ETCO₂."),
              o("Ja, eine Abbruchregel aus der Literatur anwenden", "Abbruchregeln sind im Krankenhaus nicht die alleinige Grundlage."),
              o("Ja, wenn das Herz sich im Ultraschall kaum bewegt", "Auch das ist kein alleiniges Kriterium."),
            ],
            belege: ["ende_regeln", "ende_etco2", "ende_sono"],
          },
          {
            id: "rosc", art: "mehrfach", ziel: "postrosc", lage: "Nach Volumen, Blut und Blutstillung ist der Puls tastbar.", frage: "Welche Ziele gibst du jetzt vor? Wähle alles Richtige.",
            monitor: mon("sinus", { rosc: true, etco2: 38 }),
            optionen: [
              r("SpO₂ 94 bis 98 %", "Sauerstoff nach dem Messwert anpassen."),
              r("Systolischer Blutdruck über 100 mmHg", "Mit Volumen, Blut und Vasopressoren."),
              r("12-Kanal-EKG und Ursache weiter behandeln", "Beides gehört zur ersten Phase nach ROSC."),
              r("Temperatur kontrollieren", "Gehört zur Versorgung direkt nach ROSC."),
              o("Kräftig hyperventilieren", "Ziel ist ein normaler PaCO₂."),
              o("Dauerhaft 100 % Sauerstoff, unabhängig vom Messwert", "Sobald messbar, auf 94 bis 98 % einstellen."),
            ],
            belege: ["rosc_ziele"],
          },
          {
            id: "debrief", art: "einzel", ziel: "nachbesprechung", lage: "Herr Novak ist auf der Intensivstation. Das Team steht noch zusammen.", frage: "Wie schließt du den Einsatz ab?",
            optionen: [
              r("Kurze Nachbesprechung anhand der Daten: Pausen, Zeiten, was lief gut, was ändern wir", "So lernt das Team, ohne Schuld zu suchen."),
              o("Den Fehler einer Person vor allen ansprechen", "Persönliche Kritik gehört ins Gespräch zu zweit."),
              o("Sofort alle zurück an die Arbeit schicken", "Ohne Nachbesprechung geht Wissen verloren."),
            ],
            belege: ["debriefing"],
            praxis: "Denke auch an die Angehörigen: Jemand sollte sie früh informieren und begleiten.",
          },
        ],
      },
    ],
    ausgang: "Herr Novak hat wieder einen stabilen Kreislauf. Die Blutung ist gestillt.",
  },

  {
    rolle: "pflege-its",
    titel: "Alarm auf Bettplatz 4",
    ort: "Intensivstation, 22:30 Uhr",
    patient: "Frau Lindner, 64 Jahre, schwere COPD, Maskenbeatmung (NIV), arterielle Druckmessung",
    intro: "Du betreust Frau Lindner. Am Bett laufen EKG, arterielle Druckkurve und Pulsoxymetrie. Am Nachbarplatz arbeitet deine Kollegin Sara, der Assistenzarzt Ben ist auf Station.",
    minuten: 17,
    sequenzen: [
      auffinden({
        fund: "",
        erster: {
          id: "reaktion", art: "einzel", ziel: "monitoring", lage: "Der Monitor alarmiert. Die arterielle Kurve ist plötzlich flach, das EKG unruhig.", frage: "Was tust du zuerst?",
          optionen: [
            r("Zur Patientin schauen, laut ansprechen und anfassen", "Erst die Patientin, dann die Technik."),
            o("Alarm stummschalten und das EKG-Kabel prüfen", "Das kann ein Kabelfehler sein. Ob es einer ist, erkennst du an der Patientin."),
            o("Arterielle Messung neu nullen", "Das kostet Zeit, falls es ein echter Kreislaufstillstand ist."),
            o("Abwarten, ob der Alarm von selbst aufhört", "Ein flacher arterieller Druck braucht sofort eine Antwort."),
          ],
          belege: ["ansprechen", "puls_erfahrene"],
        },
        atmung: "Du nimmst die Maske kurz ab und öffnest den Atemweg. Frau Lindner schnappt einmal nach Luft, dann nichts mehr. Die arterielle Kurve bleibt flach.",
        helfer: "Sara kommt sofort dazu. Der Notfallwagen mit dem Defibrillator steht im Gang.",
      }),
      cpr({ bett: "Frau Lindner liegt auf einem Intensivbett mit Luftkissensystem. Am Bedienfeld gibt es eine CPR-Taste." }),
      aed({
        ankunft: "Sara bringt den Defibrillator. Ben ist unterwegs. Ihr nutzt das Gerät zuerst im AED-Modus.",
        rhythmus: "schock",
        geraet: "Defibrillator im AED-Modus",
        besonders: {
          id: "besonders", art: "einzel", ziel: "aed", lage: "Auf dem Brustkorb kleben EKG-Elektroden, eine genau dort, wo das linke Pad hingehört.", frage: "Was tust du?",
          optionen: [
            r("Störende Elektrode abziehen und das Pad an die richtige Stelle unter die Achsel kleben", "Die korrekte Lage des seitlichen Pads ist entscheidend."),
            o("Pad über die Elektrode kleben", "Dann fehlt der Kontakt zur nackten Haut."),
            o("Pad auf den Bauch kleben", "Dort fließt der Strom nicht richtig durch das Herz."),
          ],
          belege: ["pad_links", "pad_haut"],
        },
      }),
      material("Der Notfallwagen ist offen. Du bereitest vor, was Ben und die Oberärztin gleich brauchen.", {
        id: "griff", art: "mehrfach", ziel: "material", lage: "Die Oberärztin kündigt die Intubation an.", frage: "Was richtest du? Wähle alles Richtige.",
        optionen: [
          r("Videolaryngoskop und Tuben in mehreren Größen", "Videolaryngoskopie wird bevorzugt, wenn sie sofort verfügbar ist."),
          r("Absaugung, eingeschaltet und geprüft", "Muss beim ersten Versuch funktionieren."),
          r("Kapnografie, schon mit dem Monitor verbunden", "Ohne Kapnografie keine Intubation."),
          r("i-gel als Alternative", "Falls die Intubation nicht gelingt."),
          o("Blasenkatheter-Set", "Jetzt nicht wichtig."),
        ],
        belege: ["intubation_wer", "material_fehlt"],
      }),
      algorithmus({ lage: "Das Team ist vollständig. Du stehst am Notfallwagen und denkst immer einen Schritt voraus.", rhythmus: "schock" }),
      {
        id: "vorausdenken", titel: "Vorbereiten und vorausdenken", gemeinsam: false,
        schritte: [
          {
            id: "spritzen", art: "einzel", ziel: "medikamente", lage: "Der zweite Schock ist abgegeben. Es wird gedrückt.", frage: "Was legst du jetzt bereit?",
            monitor: mon("vf", { cpr: true }),
            optionen: [
              r("Adrenalin 1 mg und Amiodaron 300 mg, beschriftet, für die Zeit nach dem dritten Schock", "Beide kommen nach dem dritten Schock. So geht keine Zeit verloren."),
              ADRENALIN_FALSCH,
              o("Nur Amiodaron 150 mg", "150 mg folgen erst nach dem fünften Schock."),
              o("Nichts, erst auf die Anordnung warten", "Vorbereiten darfst du. Gegeben wird auf Anordnung."),
            ],
            belege: ["adrenalin_dritter", "amio_300"],
          },
          {
            id: "arterie", art: "einzel", ziel: "medikamente", lage: "Frau Lindner hat eine arterielle Druckmessung. Die Oberärztin ordnet Adrenalin in kleinen Schritten an.", frage: "Welche Dosis passt zur Leitlinie?",
            optionen: [
              r("Zunächst 50 bis 100 µg i.v. und den arteriellen Druck beobachten", "Das wird bei laufender arterieller Messung vorgeschlagen."),
              o("5 mg i.v.", "Viel zu hoch."),
              o("Zunächst 1 µg i.v.", "Viel zu niedrig."),
            ],
            belege: ["arterie_adrenalin", "arterie_ziel"],
            praxis: "Lass dir jede Dosis laut bestätigen. Milligramm und Mikrogramm werden leicht verwechselt.",
          },
          {
            id: "kapno", art: "einzel", ziel: "atemwegsassistenz", lage: "Der Tubus liegt. Die Beatmung läuft über den Beutel.", frage: "Woran erkennst du, dass der Tubus richtig liegt?",
            monitor: mon("vf", { cpr: true, etco2: 18 }),
            optionen: [
              r("Anhaltende ETCO₂-Kurve in der Kapnografie", "Nur so lässt sich eine Lage in der Speiseröhre sicher ausschließen."),
              o("Beschlagener Tubus", "Das ist unzuverlässig."),
              o("Die Sättigung steigt nach einigen Minuten", "Zu spät und beim Kreislaufstillstand oft nicht messbar."),
            ],
            belege: ["kapno_lage", "kapno_qualitaet"],
          },
          {
            id: "schock-beatmung", art: "einzel", ziel: "atemwegsassistenz", lage: "Der nächste Schock steht an. Der Tubus liegt, der Beutel ist angeschlossen. Die NIV-Maske liegt mit laufendem Sauerstoff noch auf dem Bett.", frage: "Was tust du?",
            optionen: [
              r("Beutel am Tubus lassen, NIV-Maske mindestens 1 m vom Brustkorb entfernen", "Das geschlossene System bleibt dran, die offene Sauerstoffquelle kommt weg."),
              o("Beutel abnehmen und auf die Brust legen", "So strömt Sauerstoff direkt an die Pads."),
              o("Nichts verändern", "Die offene Maske erhöht die Brandgefahr."),
            ],
            belege: ["beatmer_abluft", "o2_weg"],
          },
        ],
      },
      {
        id: "refraktaer", titel: "Refraktäres Kammerflimmern", gemeinsam: false,
        schritte: [
          {
            id: "vektor", art: "einzel", ziel: "vektorwechsel", lage: "Auch der dritte Schock war erfolglos. Die Pads kleben korrekt antero-lateral.", frage: "Was bereitest du vor?",
            monitor: mon("vf", { cpr: true, etco2: 18 }),
            optionen: [
              r("Ein neues Set Pads für die antero-posteriore Position, geklebt bei der nächsten Rhythmuskontrolle", "Ein Vektorwechsel soll bei refraktärem VF erwogen werden."),
              o("Einen zweiten Defibrillator für zwei Schocks gleichzeitig", "Der ERC empfiehlt das nicht als Routine."),
              o("Nichts, wir schocken weiter wie bisher", "Nach drei erfolglosen Schocks soll die Strategie überdacht werden."),
            ],
            belege: ["vektor", "vektor_vorbereiten"],
          },
          { id: "ap", art: "pads", variante: "ap", ziel: "vektorwechsel", lage: "Rhythmuskontrolle. Zu dritt dreht ihr Frau Lindner kurz an.", frage: "Wohin gehören die Pads beim Vektorwechsel (antero-posterior)?", belege: ["pad_ap_vorne", "pad_ap_hinten"] },
          {
            id: "protokoll", art: "mehrfach", ziel: "protokoll", lage: "Du übernimmst Zeit und Protokoll.", frage: "Was sagst du an oder schreibst du auf? Wähle alles Richtige.",
            optionen: [
              r("„Zwei Minuten in 15 Sekunden, Wechsel vorbereiten“", "So steht die nächste Person rechtzeitig bereit."),
              r("Uhrzeit und Nummer jedes Schocks", "Davon hängen die Medikamente ab."),
              r("Uhrzeit und Dosis jedes Medikaments", "Adrenalin alle 3 bis 5 Minuten braucht eine Uhr."),
              o("Erst hinterher alles aus dem Gedächtnis", "Zeiten lassen sich später kaum rekonstruieren."),
              o("Wer aus deiner Sicht schuld war", "Das Protokoll hält Fakten fest."),
            ],
            belege: ["wechsel", "algo_zwei_minuten", "adrenalin_wdh"],
            praxis: "Was genau dokumentiert wird, regelt das Protokoll deines Hauses.",
          },
        ],
      },
    ],
    ausgang: "Nach dem ersten Schock in der neuen Position steigt der arterielle Druck wieder. Frau Lindner hat einen eigenen Kreislauf.",
  },
];

export const fallVon = (rolle: string) => FAELLE.find((f) => f.rolle === rolle);
export const schrittKey = (seq: string, schritt: string) => `${seq}/${schritt}`;
