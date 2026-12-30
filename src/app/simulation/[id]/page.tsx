import { notFound } from "next/navigation";
import { ALL_CASES, getAnyCase } from "@/data/cases";
import { toPublicCase } from "@/lib/cases/public";
import CasePlayer from "@/components/CasePlayer";

export const generateStaticParams = () => ALL_CASES.map((c) => ({ id: c.id }));

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const c = getAnyCase((await params).id);
  if (!c) notFound();
  return <CasePlayer key={c.id} pc={toPublicCase(c)} />;
}
