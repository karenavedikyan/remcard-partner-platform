/**
 * Subset of remcard-navigator planValidate.ts (COND_PATCH_KEYS and plan shape).
 * Keep in sync when navigator contract changes.
 */

const PLAN_TOP_KEYS = new Set(["own", "items", "conds", "condsOwn", "exclOff", "exclOwn"]);
const COND_PATCH_KEYS = new Set(["on", "value", "val"]);
const COND_OWN_KEYS = new Set(["id", "label", "unit", "value", "val", "off", "on"]);
const PLAN_ITEM_KEYS = new Set(["id", "label", "sum"]);

function unknownKey(path: string, key: string): string {
  return `${path}: unknown field ${key}`;
}

export function validateApiPlanAgainstNavigator(plan: Record<string, unknown>): string | null {
  for (const key of Object.keys(plan)) {
    if (!PLAN_TOP_KEYS.has(key)) return unknownKey("plan", key);
  }

  const own = plan.own;
  if (own !== undefined && (typeof own !== "object" || own === null || Array.isArray(own))) {
    return "plan.own: invalid";
  }

  const items = plan.items;
  if (items !== undefined) {
    if (typeof items !== "object" || items === null || Array.isArray(items)) return "plan.items: invalid";
    for (const [stageId, rows] of Object.entries(items as Record<string, unknown>)) {
      if (!Array.isArray(rows)) return `plan.items.${stageId}: invalid`;
      for (let i = 0; i < rows.length; i++) {
        const row = rows[i];
        if (!row || typeof row !== "object") return `plan.items.${stageId}[${i}]: invalid`;
        for (const key of Object.keys(row as object)) {
          if (!PLAN_ITEM_KEYS.has(key)) return unknownKey(`plan.items.${stageId}[${i}]`, key);
        }
      }
    }
  }

  const conds = plan.conds;
  if (conds !== undefined) {
    if (typeof conds !== "object" || conds === null || Array.isArray(conds)) return "plan.conds: invalid";
    for (const [id, row] of Object.entries(conds as Record<string, unknown>)) {
      if (!row || typeof row !== "object") return `plan.conds.${id}: invalid`;
      for (const key of Object.keys(row as object)) {
        if (!COND_PATCH_KEYS.has(key)) return unknownKey(`plan.conds.${id}`, key);
      }
    }
  }

  const condsOwn = plan.condsOwn;
  if (condsOwn !== undefined) {
    if (!Array.isArray(condsOwn)) return "plan.condsOwn: invalid";
    for (let i = 0; i < condsOwn.length; i++) {
      const row = condsOwn[i];
      if (!row || typeof row !== "object") return `plan.condsOwn[${i}]: invalid`;
      for (const key of Object.keys(row as object)) {
        if (!COND_OWN_KEYS.has(key)) return unknownKey(`plan.condsOwn[${i}]`, key);
      }
    }
  }

  if (plan.exclOff !== undefined && !Array.isArray(plan.exclOff)) return "plan.exclOff: invalid";
  if (plan.exclOwn !== undefined && !Array.isArray(plan.exclOwn)) return "plan.exclOwn: invalid";

  return null;
}