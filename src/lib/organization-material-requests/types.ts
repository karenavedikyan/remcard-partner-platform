import type {
  MaterialRequestPublicSheet,
  MaterialRequestReplyDto,
} from "@/lib/repair-projects/purchase-types";

export type OrganizationMaterialRequestSellerStatus =
  | "new"
  | "replied"
  | "chosen"
  | "done"
  | "declined";

export type OrganizationMaterialRequestListItem = {
  id: string;
  number: string;
  sentAt: string;
  sellerStatus: OrganizationMaterialRequestSellerStatus;
  fulfillment: "delivery" | "pickup";
  positionCount: number;
  projectName: string;
  stageL1Id: string;
  specialistName: string;
  specialistPhone: string | null;
  replyTotal: number | null;
};

export type OrganizationMaterialRequestsListResponse = {
  items: OrganizationMaterialRequestListItem[];
  newCount: number;
};

export type OrganizationMaterialRequestsNewCountResponse = {
  newCount: number;
};

export type OrganizationMaterialRequestSpecialist = {
  name: string;
  phone: string | null;
};

export type OrganizationMaterialRequestDetail = {
  id: string;
  number: string;
  status: OrganizationMaterialRequestSellerStatus;
  canReply: boolean;
  sheet: MaterialRequestPublicSheet;
  specialist: OrganizationMaterialRequestSpecialist;
  reply: MaterialRequestReplyDto | null;
  chosenForUs: boolean;
};

export type OrganizationMaterialRequestDetailResponse = {
  item: OrganizationMaterialRequestDetail;
};

export type OrganizationMaterialRequestReplyResponse = {
  reply: MaterialRequestReplyDto;
};