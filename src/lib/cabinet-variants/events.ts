export const CABINET_VARIANT_CHANGED_EVENT = "remcard:cabinet-presentation-changed";

export function dispatchCabinetVariantChanged(): void {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new Event(CABINET_VARIANT_CHANGED_EVENT));
}