"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, useSyncExternalStore } from "react";
import { BookOpen, BookOpenText, BriefcaseMedical, GraduationCap, HeartPulse, Menu, Moon, ShieldCheck, Sun, Users, Workflow, X } from "lucide-react";
import { APP_NAME } from "@/lib/brand";
import { ROLLEN } from "@/data/klinik/rollen";
import { useRolle } from "@/lib/fortschritt";

function subscribeDark(cb: () => void) {
  window.addEventListener("els-darkmode", cb);
  return () => window.removeEventListener("els-darkmode", cb);
}

function useDark() {
  return useSyncExternalStore(subscribeDark, () => document.documentElement.classList.contains("dark"), () => false);
}

function toggleDark() {
  const next = !document.documentElement.classList.contains("dark");
  document.documentElement.classList.toggle("dark", next);
  localStorage.setItem("els_dark", String(next));
  window.dispatchEvent(new Event("els-darkmode"));
}

function NavContent({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();
  const dark = useDark();
  const rolleId = useRolle();
  const rolle = ROLLEN.find((r) => r.id === rolleId);
  const link = (href: string, label: string, Icon: typeof Users, active = pathname.startsWith(href)) => (
    <Link
      href={href}
      onClick={onNavigate}
      aria-current={active ? "page" : undefined}
      className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${active ? "bg-white/10 text-white" : "text-slate-300 hover:bg-white/5 hover:text-white"}`}
    >
      <Icon className="h-4 w-4 shrink-0" aria-hidden /> {label}
    </Link>
  );

  return (
    <div className="flex h-full flex-col">
      <Link href="/" onClick={onNavigate} className="block px-6 pb-5 pt-6">
        <p className="text-xl font-bold tracking-tight text-white">
          {APP_NAME.slice(0, 1)}
          <span className="text-resus">{APP_NAME.slice(1)}</span>
        </p>
        <p className="text-xs text-slate-400">Reanimation im Krankenhaus</p>
      </Link>

      <nav className="min-h-0 flex-1 space-y-1 overflow-y-auto px-3">
        {link("/", "Rolle wählen", Users, pathname === "/")}
        {rolle && link(`/rolle/${rolle.id}`, rolle.name, HeartPulse, pathname.endsWith(`/${rolle.id}`))}
        {link("/lernstand", "Lernstand", GraduationCap)}
        <p className="px-3 pb-1 pt-5 text-xs font-medium text-slate-400">Nachschlagen</p>
        {link("/algorithmus", "Algorithmus", Workflow)}
        {link("/material", "Material", BriefcaseMedical)}
        {link("/wissen", "Wissen", BookOpen)}
        {link("/leitlinie", "Leitlinie", BookOpenText)}
        {link("/methode", "Quellen und KI", ShieldCheck)}
      </nav>

      <div className="border-t border-white/10 p-3">
        <button onClick={toggleDark} className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-sm text-slate-300 hover:bg-white/5 hover:text-white">
          {dark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />} {dark ? "Helle Ansicht" : "Dunkle Ansicht"}
        </button>
        <p className="px-3 pt-2 text-xs leading-snug text-slate-400">Zum Üben. Ersetzt keinen Reanimationskurs und keine Hausstandards.</p>
      </div>
    </div>
  );
}

export default function Sidebar() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 bg-navy lg:block">
        <NavContent />
      </aside>
      <div className="fixed inset-x-0 top-0 z-40 flex h-14 items-center justify-between bg-navy px-4 lg:hidden">
        <Link href="/" className="text-base font-bold text-white">
          {APP_NAME.slice(0, 1)}
          <span className="text-resus">{APP_NAME.slice(1)}</span>
        </Link>
        <button onClick={() => setOpen(true)} className="rounded-lg p-2 text-white" aria-label="Menü öffnen">
          <Menu className="h-5 w-5" />
        </button>
      </div>
      {open && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-slate-900/60" onClick={() => setOpen(false)} />
          <aside className="absolute inset-y-0 left-0 w-72 bg-navy">
            <button onClick={() => setOpen(false)} className="absolute right-3 top-3 rounded-lg p-2 text-slate-300" aria-label="Menü schließen">
              <X className="h-5 w-5" />
            </button>
            <NavContent onNavigate={() => setOpen(false)} />
          </aside>
        </div>
      )}
    </>
  );
}
