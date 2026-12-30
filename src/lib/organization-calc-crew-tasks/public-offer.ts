import type { OfferPayload } from "@/lib/doorCalculator/types";
import { buildCalcCrewTaskDeskOfferPayload } from "@/lib/organization-calc-crew-tasks/desk-offer";
import type {
  OrganizationCalcCrewTaskListItem,
  PublicCalcCrewTaskGetResponse,
} from "@/lib/organization-calc-crew-tasks/types";

export function buildCalcCrewTaskPublicOfferPayload(
  data: PublicCalcCrewTaskGetResponse,
): OfferPayload {
  const context = data.context.trim();
  const stub: OrganizationCalcCrewTaskListItem = {
    id: "",
    quoteId: null,
    orderNo: null,
    executor: data.executor,
    title: data.title,
    client: "",
    place: context,
    context,
    works: data.works,
    total: data.total,
    status: "work",
    archivedAt: null,
    deletedAt: null,
    purgeAt: null,
    daysLeft: null,
    token: null,
    createdAt: "",
    updatedAt: "",
    responsible: null,
  };
  return buildCalcCrewTaskDeskOfferPayload(stub, "");
}