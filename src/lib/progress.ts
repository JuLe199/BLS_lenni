"use client";

import { useSyncExternalStore } from "react";
import type { ChatItem } from "@/lib/sim/chat";
import type { Mode, SimState } from "@/lib/sim/state";

const RESULTS_KEY = "els_results_v1";
const SESSION_PREFIX = "els_session_v1_";
const EVENT = "els-progress";

export interface StoredResult {
  caseId: string;
  date: string;
  score: number;
  passed: boolean;
  mode: Mode;
  /** Checklist item ids that counted (since v2 – older results lack them). */
  done?: string[];
  /** Checklist item ids missed or cancelled by a pitfall. */
  missed?: string[];
}

function read<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function emit() {
  window.dispatchEvent(new Event(EVENT));
}

export function recordResult(r: StoredResult) {
  const all = read<StoredResult[]>(RESULTS_KEY, []);
  all.push(r);
  localStorage.setItem(RESULTS_KEY, JSON.stringify(all.slice(-200)));
  emit();
}

let cachedRaw: string | null = null;
let cachedResults: StoredResult[] = [];
function resultsSnapshot(): StoredResult[] {
  const raw = localStorage.getItem(RESULTS_KEY);
  if (raw !== cachedRaw) {
    cachedRaw = raw;
    cachedResults = raw ? (JSON.parse(raw) as StoredResult[]) : [];
  }
  return cachedResults;
}
const EMPTY: StoredResult[] = [];

function subscribe(cb: () => void) {
  window.addEventListener(EVENT, cb);
  window.addEventListener("storage", cb);
  return () => {
    window.removeEventListener(EVENT, cb);
    window.removeEventListener("storage", cb);
  };
}

export function useResults(): StoredResult[] {
  return useSyncExternalStore(subscribe, resultsSnapshot, () => EMPTY);
}

export function bestResult(results: StoredResult[], caseId: string): StoredResult | null {
  const mine = results.filter((r) => r.caseId === caseId);
  if (!mine.length) return null;
  return mine.reduce((a, b) => (b.score > a.score ? b : a));
}

export interface SavedSession {
  state: SimState;
  items: ChatItem[];
  savedAt: string;
}
export function saveSession(caseId: string, s: SavedSession) {
  localStorage.setItem(SESSION_PREFIX + caseId, JSON.stringify(s));
}
export function loadSession(caseId: string): SavedSession | null {
  return read<SavedSession | null>(SESSION_PREFIX + caseId, null);
}
export function clearSession(caseId: string) {
  localStorage.removeItem(SESSION_PREFIX + caseId);
}

const ACCESS_KEY = "els_access_code";
export function getAccessCode(): string {
  if (typeof window === "undefined") return "";
  return sessionStorage.getItem(ACCESS_KEY) ?? "";
}
export function setAccessCode(code: string) {
  sessionStorage.setItem(ACCESS_KEY, code);
}
export function clearAccessCode() {
  sessionStorage.removeItem(ACCESS_KEY);
}

export function resetProgress() {
  localStorage.removeItem(RESULTS_KEY);
  emit();
}
