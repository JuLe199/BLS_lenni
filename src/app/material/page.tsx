import Notfallwagen from "@/components/klinik/Notfallwagen";

export const metadata = { title: "Material – eLS" };

export default function Page() {
  return (
    <div className="mx-auto max-w-3xl px-4 pb-24 pt-6 sm:px-6 lg:pt-10">
      <h1 className="text-2xl font-bold text-slate-900 dark:text-white sm:text-3xl">Material des Reanimationsteams</h1>
      <p className="mb-6 mt-2 text-slate-600 dark:text-slate-300">Öffne die Fächer und sieh nach, was wo liegt und wofür es gebraucht wird.</p>
      <Notfallwagen />
    </div>
  );
}
