import type { ApiErrorBody } from "@/lib/api-client";
import { RemcardApiError } from "@/lib/api-client";
import type {
  RepairProjectRouteStage,
  RepairProjectRouteTask,
  RepairProjectViewer,
} from "@/lib/repair-projects/detail-types";
import { formatRub, pluralRu } from "@/lib/repair-projects/format";
import type {
  MaterialRequestDto,
  MaterialRequestStatus,
  PurchaseRow,
  StagePurchasesPayload,
} from "@/lib/repair-projects/purchase-types";
import type { RepairProjectViewerRole } from "@/lib/repair-projects/types";

export const MATERIAL_REQUEST_STATUS: Record<
  MaterialRequestStatus,
  [label: string, tone: "" | "accent" | "good"]
> = {
  draft: ["Черновик", ""],
  sent: ["Заявка отправлена", "accent"],
  replied: ["Есть ответы", "accent"],
  chosen: ["Продавец выбран", "accent"],
  bought: ["Куплено", "good"],
  cancelled: ["Отменена", ""],
};

export function memberHasTaskOnStage(
  memberId: string | null,
  tasks: Array<Pick<RepairProjectRouteTask, "responsibleMemberId">>,
): boolean {
  if (!memberId) return false;
  return tasks.some((t) => t.responsibleMemberId === memberId);
}

export function canReadPurchases(viewer: RepairProjectViewer): boolean {
  return viewer.role != null;
}

export function canMutatePurchasesOnStage(
  viewer: RepairProjectViewer,
  stage: RepairProjectRouteStage,
): boolean {
  if (stage.status === "done") return false;
  if (viewer.role === "lead" || viewer.isLead) return true;
  if (viewer.role === "executor") {
    return memberHasTaskOnStage(viewer.memberId, stage.tasks);
  }
  return false;
}

export function canMutatePurchasesLoose(
  viewerRole: RepairProjectViewerRole | null,
  stageDone: boolean,
): boolean {
  if (stageDone) return false;
  if (viewerRole === "lead") return true;
  if (viewerRole === "executor") return true;
  return false;
}

export function canEditMaterialRequest(viewer: RepairProjectViewer): boolean {
  return viewer.isLead || viewer.role === "lead";
}

export function purchaseRowsBySource(payload: StagePurchasesPayload): {
  calc: PurchaseRow[];
  own: PurchaseRow[];
} {
  const calc: PurchaseRow[] = [];
  const own: PurchaseRow[] = [];
  for (const row of payload.items) {
    if (row.source === "calc") calc.push(row);
    else own.push(row);
  }
  return { calc, own };
}

export function purchaseRowSubtitle(row: PurchaseRow): string {
  if (row.source === "calc") {
    const qty = row.qty?.trim() || (row.qtyNumber != null ? String(row.qtyNumber) : "—");
    const sum = row.priceHint != null ? formatRub(row.priceHint) : "—";
    const from = row.calcTitle ? `расчёт «${row.calcTitle}»` : "из расчёта";
    return `${qty} · ${sum} · ${from}`;
  }
  if (row.memoMaterialId) {
    return row.unit ? `из памятки навигатора · ${row.unit}` : "из памятки навигатора";
  }
  return row.unit ? `своя позиция · ${row.unit}` : "своя позиция";
}

export function materialRequestLive(req: MaterialRequestDto | null | undefined): boolean {
  return Boolean(req?.touched && req.status !== "draft");
}

function materialRequestLineCountLabel(n: number): string {
  if (!n) return "Позиции не выбраны";
  return `${n} ${pluralRu(n, "позиция", "позиции", "позиций")} в заявке`;
}

export function materialRequestBrief(req: MaterialRequestDto): string {
  if (req.brief?.trim()) return req.brief.trim();
  return materialRequestLineCountLabel(req.lines.length);
}

/** Сводка в блоке «Что в заявке»: черновик — выбор из открытых покупок, иначе — состав заявки. */
export function materialRequestPickSummary(
  req: MaterialRequestDto,
  openItemCount: number,
): string {
  if (req.status === "draft") {
    return `Позиции: ${req.lines.length} из ${openItemCount}`;
  }
  return materialRequestLineCountLabel(req.lines.length);
}

export function boardShowLabel(
  show: "todo" | "done",
  nTodo: number,
  nDone: number,
  money: number,
  filtered: boolean,
): string {
  if (show === "todo") {
    if (!nTodo) return "открытых покупок нет";
    const tail = money ? ` · по расчётам ${formatRub(money)}` : "";
    return `${nTodo} ${pluralRu(nTodo, "позиция", "позиции", "позиций")}${tail}`;
  }
  const base = `${nDone} ${pluralRu(nDone, "позиция", "позиции", "позиций")}`;
  return filtered ? `${base} · по фильтру` : base;
}

export function bodyForPurchaseError(body: ApiErrorBody | null): string | null {
  return body?.error?.trim() || body?.message?.trim() || null;
}

export function purchaseApiMessage(err: unknown): string {
  if (err instanceof RemcardApiError) {
    const fromBody = bodyForPurchaseError(err.body ?? null);
    if (fromBody) return fromBody;
    if (err.status === 403) return "Недостаточно прав для этой операции";
    if (err.status === 409) return "Действие сейчас недоступно. Обновите страницу и повторите.";
    if (err.status === 400) return err.message || "Проверьте данные и повторите";
    return err.message || "Не удалось выполнить операцию";
  }
  return "Не удалось выполнить операцию";
}

export function materialRequestPublicUrl(token: string): string {
  const path = `/m/${encodeURIComponent(token)}`;
  if (typeof window !== "undefined" && window.location?.origin) {
    return `${window.location.origin}${path}`;
  }
  return path;
}

/** @deprecated API send returns `/api/public/...`; показывайте страницу `/m/:token`. */
export function materialRequestPublicUrlFromApiPath(relativeOrAbsolute: string): string {
  const m = relativeOrAbsolute.match(/\/repair-material-requests\/([^/?#]+)/);
  if (m?.[1]) return materialRequestPublicUrl(decodeURIComponent(m[1]));
  if (relativeOrAbsolute.startsWith("http://") || relativeOrAbsolute.startsWith("https://")) {
    return relativeOrAbsolute;
  }
  if (typeof window !== "undefined" && window.location?.origin) {
    return `${window.location.origin}${relativeOrAbsolute.startsWith("/") ? "" : "/"}${relativeOrAbsolute}`;
  }
  return relativeOrAbsolute;
}