/**
 * Zeitbudget für KI-Anfragen. Netlify bricht Funktionen nach einer festen Zeit ab und liefert dann
 * eine HTML-Fehlerseite. Deshalb enden wir vorher selbst: Zusatzaufrufe (Reparatur) entfallen, wenn
 * die Zeit knapp wird, und jeder Aufruf wird spätestens am Ende des Budgets abgebrochen.
 */
export function startBudget(ms = Number(process.env.AI_BUDGET_MS) || 25_000) {
  const ende = Date.now() + ms;
  const rest = () => Math.max(0, ende - Date.now());
  return { rest, signal: () => AbortSignal.timeout(Math.max(1, rest())) };
}
