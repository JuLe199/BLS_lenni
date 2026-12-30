import { BedDouble, ClipboardPlus, Stethoscope, Syringe, UserRoundCog } from "lucide-react";
import type { RolleId } from "@/data/klinik/rollen";

const ICON = { "pflege-station": BedDouble, "arzt-station": ClipboardPlus, "arzt-its": Stethoscope, "oa-its": UserRoundCog, "pflege-its": Syringe } satisfies Record<RolleId, typeof BedDouble>;

export default function RolleIcon({ id, className }: { id: RolleId; className?: string }) {
  const I = ICON[id];
  return <I className={className} aria-hidden />;
}
