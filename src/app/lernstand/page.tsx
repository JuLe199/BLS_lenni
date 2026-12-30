import Lernstand from "@/components/klinik/Lernstand";
import { ALL_CASES } from "@/data/cases";

export const metadata = { title: "Lernstand – eLS" };

export default function Page() {
  return <Lernstand simulationen={ALL_CASES.map((c) => ({ id: c.id, title: c.title }))} />;
}
