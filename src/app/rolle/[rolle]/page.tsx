import { notFound } from "next/navigation";
import { ROLLEN, getRolle } from "@/data/klinik/rollen";
import { fallVon } from "@/data/klinik/faelle";
import { getAnyCase } from "@/data/cases";
import RollenSeite from "@/components/klinik/RollenSeite";

export const generateStaticParams = () => ROLLEN.map((r) => ({ rolle: r.id }));

export default async function Page({ params }: { params: Promise<{ rolle: string }> }) {
  const rolle = getRolle((await params).rolle);
  const fall = rolle && fallVon(rolle.id);
  if (!rolle || !fall) notFound();
  const simulationen = rolle.simulationen.flatMap((id) => {
    const c = getAnyCase(id);
    return c ? [{ id: c.id, title: c.title, teaser: c.teaser, minutes: c.minutes }] : [];
  });
  return <RollenSeite rolle={rolle} fall={fall} simulationen={simulationen} />;
}
