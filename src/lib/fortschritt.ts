"use client";

import { useSyncExternalStore } from "react";
import { FAELLE } from "@/data/klinik/faelle";
import type { RolleId } from "@/data/klinik/rollen";

const ROLLE_KEY = "els_rolle";
const KEY = "els_klinik_v1";
const EVENT = "els-klinik";

export interface FallStand {
  /** Beim ersten Versuch richtig? Schlüssel: "sequenz/schritt". */
  antworten: Record<string, boolean>;
  uebersprungen: string[];
  /** Ergebnis des besten abgeschlossenen Durchgangs in Prozent. */
  beste: number | null;
  /** Antworten des letzten abgeschlossenen Durchgangs. */
  letzte: Record<string, boolean> | null;
}
type Stand = Partial<Record<RolleId, FallStand>>;
export const LEER: FallStand = { antworten: {}, uebersprungen: [], beste: null, letzte: null };
export const BESTANDEN_AB = 80;

const KEIN_STAND: Stand = {};
let raw: string | null = null;
let cache: Stand = KEIN_STAND;
function snapshot(): Stand {
  let r: string | null = null;
  try {
    r = localStorage.getItem(KEY);
    if (r !== raw) {
      cache = r ? (JSON.parse(r) as Stand) : KEIN_STAND;
      raw = r;
    }
  } catch {
    cache = KEIN_STAND;
    raw = r;
  }
  return cache;
}
function subscribe(cb: () => void) {
  window.addEventListener(EVENT, cb);
  window.addEventListener("storage", cb);
  return () => {
    window.removeEventListener(EVENT, cb);
    window.removeEventListener("storage", cb);
  };
}
const emit = () => window.dispatchEvent(new Event(EVENT));

export const useStand = () => useSyncExternalStore(subscribe, snapshot, () => KEIN_STAND);
/** false beim Server-Rendern und bei der Hydration, danach true. */
export const useBereit = () => useSyncExternalStore(() => () => {}, () => true, () => false);

export function updateStand(rolle: RolleId, fn: (s: FallStand) => FallStand) {
  try {
    const cur = snapshot();
    localStorage.setItem(KEY, JSON.stringify({ ...cur, [rolle]: fn(cur[rolle] ?? LEER) }));
  } catch {
    /* Speicher nicht verfügbar: Fortschritt wird nicht behalten */
  }
  emit();
}
export function resetStand() {
  localStorage.removeItem(KEY);
  emit();
}

const lesen = () => {
  try {
    return localStorage.getItem(ROLLE_KEY);
  } catch {
    return null;
  }
};
export const useRolle = () => useSyncExternalStore(subscribe, lesen, () => null) as RolleId | null;
export function setRolle(id: RolleId) {
  try {
    localStorage.setItem(ROLLE_KEY, id);
  } catch {
    /* egal */
  }
  emit();
}

export const prozent = (a: Record<string, boolean>) => {
  const v = Object.values(a);
  return v.length ? Math.round((v.filter(Boolean).length / v.length) * 100) : 0;
};

/** Anteil richtiger Erstantworten je Lernziel; null = noch nicht bearbeitet. */
export function zielStand(rolle: RolleId, stand: FallStand): Record<string, { ok: number; von: number; gesamt: number }> {
  const quelle = Object.keys(stand.antworten).length ? { ...stand.letzte, ...stand.antworten } : (stand.letzte ?? {});
  const out: Record<string, { ok: number; von: number; gesamt: number }> = {};
  for (const seq of FAELLE.find((f) => f.rolle === rolle)?.sequenzen ?? [])
    for (const s of seq.schritte) {
      const z = (out[s.ziel] ??= { ok: 0, von: 0, gesamt: 0 });
      z.gesamt++;
      const a = quelle[`${seq.id}/${s.id}`];
      if (a !== undefined) {
        z.von++;
        if (a) z.ok++;
      }
    }
  return out;
}
