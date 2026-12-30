import { notFound } from "next/navigation";
import { ROLLEN, getRolle } from "@/data/klinik/rollen";
import { fallVon } from "@/data/klinik/faelle";
import FallSpieler from "@/components/klinik/FallSpieler";

export const generateStaticParams = () => ROLLEN.map((r) => ({ rolle: r.id }));

export default async function Page({ params }: { params: Promise<{ rolle: string }> }) {
  const rolle = getRolle((await params).rolle);
  const fall = rolle && fallVon(rolle.id);
  if (!rolle || !fall) notFound();
  return <FallSpieler key={rolle.id} rolle={rolle} fall={fall} />;
}
