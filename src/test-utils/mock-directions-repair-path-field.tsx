import type { RepairPathChange } from "@/lib/repair-path/selection";

/** Vitest stub: checkbox «Двери» drives serviceSpecializationIds for legacy direction assertions. */
export function MockDirectionsRepairPathField({
  serviceSpecializationIds,
  productCategoryIds,
  navigatorStageIds = [],
  onChange,
  testIdPrefix,
}: {
  serviceSpecializationIds: string[];
  productCategoryIds: string[];
  navigatorStageIds?: string[];
  onChange: (change: RepairPathChange) => void;
  testIdPrefix?: string;
}) {
  const doorsService = serviceSpecializationIds.includes("doors");
  const doorsProduct = productCategoryIds.includes("doors");
  const engineeringStage = navigatorStageIds.includes("L1-7");
  return (
    <div data-testid={`${testIdPrefix ?? "mock"}-repair-path-field`}>
      <label>
        <input
          type="checkbox"
          aria-label="Двери"
          checked={doorsService || doorsProduct}
          onChange={(e) => {
            const on = e.target.checked;
            onChange({
              productCategoryIds: on ? ["doors"] : [],
              serviceSpecializationIds: on ? ["doors"] : [],
              navigatorStageIds: on ? ["L1-7"] : [],
              ownDirections: [],
              extra: [],
            });
          }}
        />
        Двери
      </label>
      <label>
        <input
          type="checkbox"
          aria-label="Инженерия"
          checked={engineeringStage || serviceSpecializationIds.includes("electrical")}
          onChange={(e) => {
            const on = e.target.checked;
            onChange({
              productCategoryIds: [...productCategoryIds],
              serviceSpecializationIds: on
                ? [...new Set([...serviceSpecializationIds, "electrical"])]
                : serviceSpecializationIds.filter((id) => id !== "electrical"),
              navigatorStageIds: on ? ["L1-7"] : navigatorStageIds.filter((id) => id !== "L1-7"),
              ownDirections: [],
              extra: [],
            });
          }}
        />
        Инженерия
      </label>
    </div>
  );
}