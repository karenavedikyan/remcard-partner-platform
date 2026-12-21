import type { CabinetVariant } from "@/lib/cabinet-variants/types";
import { CabinetVariantHomeC1Projects } from "./CabinetVariantHomeC1Projects";

type Props = {
  variant: CabinetVariant;
};

/** Главный список по варианту кабинета (наполнение каркаса главной). */
export function CabinetVariantHomeVariantList({ variant }: Props) {
  if (variant.id === "c1") {
    return <CabinetVariantHomeC1Projects variant={variant} />;
  }
  return null;
}