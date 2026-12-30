import { BELEGE, type BelegId } from "@/data/klinik/belege";
import { CitationChip } from "@/components/GuidelineCitation";

export function BelegZeile({ id }: { id: BelegId }) {
  const b = BELEGE[id];
  return (
    <li className="text-sm leading-relaxed text-slate-700 dark:text-slate-200">
      {b.de} <CitationChip passageId={b.ref} quote={b.quote} compact />
    </li>
  );
}
export default function BelegListe({ ids }: { ids: readonly BelegId[] }) {
  return <ul className="space-y-2">{ids.map((id) => <BelegZeile key={id} id={id} />)}</ul>;
}
