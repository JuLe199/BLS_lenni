/** Material des Reanimationsteams. Verfügbarkeit nach RCUK Quality Standards (Acute Care, Erwachsene). */
export const MATERIAL_QUELLE = { titel: "Resuscitation Council UK, Quality Standards: Acute Care, Materialliste Erwachsene", url: "https://www.resus.org.uk/node/524" };

export interface MaterialTeil { name: string; wofuer: string; tipp?: string; sofort?: boolean }
export interface MaterialFach { id: string; titel: string; farbe: string; teile: MaterialTeil[] }

export const MATERIAL: MaterialFach[] = [
  { id: "defi", titel: "Oben: Defibrillator", farbe: "#e5484d", teile: [
    { name: "Manueller Defibrillator mit Monitor", wofuer: "Rhythmus beurteilen und schocken", sofort: true, tipp: "Viele Geräte haben zusätzlich einen AED-Modus. Kläre vorher, wie du ihn einschaltest." },
    { name: "Defibrillationspads und Ersatzset", wofuer: "Ableiten und Schocken; zweites Set für den Vektorwechsel", sofort: true },
    { name: "Rasierer", wofuer: "Wenn Pads auf behaarter Haut nicht kleben" },
    { name: "EKG-Elektroden", wofuer: "Überwachung und 12-Kanal-EKG nach ROSC" },
  ] },
  { id: "atemweg", titel: "Fach A: Atemweg und Beatmung", farbe: "#4f7cff", teile: [
    { name: "Beatmungsbeutel mit Reservoir und Masken", wofuer: "Beatmung mit möglichst viel Sauerstoff", sofort: true },
    { name: "Guedel-Tuben, Größen 2, 3 und 4", wofuer: "Atemweg offen halten", sofort: true },
    { name: "Absaugung mit Yankauer-Sauger", wofuer: "Erbrochenes, Blut oder Sekret entfernen", sofort: true },
    { name: "Supraglottischer Atemweg, z. B. i-gel", wofuer: "Erweiterter Atemweg ohne Laryngoskopie" },
    { name: "Laryngoskop oder Videolaryngoskop, Tuben 6 bis 8", wofuer: "Intubation durch Geübte" },
    { name: "Kapnografie mit Kurve", wofuer: "Tubuslage und CPR-Qualität kontrollieren", sofort: true },
  ] },
  { id: "zugang", titel: "Fach C: Zugang und Infusion", farbe: "#00bfa5", teile: [
    { name: "Venenverweilkanülen in mehreren Größen", wofuer: "Erster Weg für Medikamente" },
    { name: "Intraossärer Zugang", wofuer: "Alternative, wenn i.v. nicht schnell gelingt" },
    { name: "Balancierte Kristalloide oder NaCl 0,9 %", wofuer: "Nachspülen; als Volumen nur bei Hypovolämie" },
    { name: "Spritzen, Kanülen, Blutentnahme- und BGA-Material", wofuer: "Nachspülen und Ursachensuche (Kalium, Hb, Laktat)" },
  ] },
  { id: "medikamente", titel: "Fach D: Medikamente", farbe: "#7b61ff", teile: [
    { name: "Adrenalin 1 mg, mehrere Fertigspritzen", wofuer: "Alle 3 bis 5 Minuten", sofort: true },
    { name: "Amiodaron 300 mg", wofuer: "Nach dem dritten Schock, nach dem fünften noch 150 mg" },
    { name: "Weitere Notfallmedikamente", wofuer: "Nur bei Indikation, z. B. Kalzium bei Hyperkaliämie", tipp: "Kalzium und Bikarbonat gehören nicht zur Routine." },
  ] },
  { id: "extras", titel: "Fach E: Alles Weitere", farbe: "#f59e0b", teile: [
    { name: "Uhr oder Timer und Reanimationsprotokoll", wofuer: "2-Minuten-Zyklen, Schocks und Medikamente festhalten" },
    { name: "Schutzausrüstung und Abwurfbehälter", wofuer: "Eigenschutz" },
    { name: "Ultraschallgerät", wofuer: "Reversible Ursachen suchen, nur durch Geübte" },
    { name: "Algorithmus-Karte", wofuer: "Gemeinsamer Ablauf für alle" },
  ] },
];
