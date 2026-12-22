export type SiteClientLeadAssignmentStatus =
  | "NEW"
  | "SENT"
  | "ACCEPTED"
  | "IN_PROGRESS"
  | "SOLD"
  | "REFUSED"
  | "THINKING";

export type SiteClientLeadPatchStatus = "ACCEPTED" | "IN_PROGRESS" | "SOLD" | "REFUSED";

export type SiteClientLeadContactVia = string | null;

export type SiteClientLeadListLead = {
  id: string;
  createdAt: string;
  category: string | null;
  stage: string | null;
  comment: string | null;
  addressCity: string | null;
  contactVia: SiteClientLeadContactVia;
  clientUserId: string | null;
  clientUser: { displayName: string } | null;
};

export type SiteClientLeadAssignmentRow = {
  id: string;
  status: SiteClientLeadAssignmentStatus;
  refuseReason: string | null;
  createdAt: string;
  lead: SiteClientLeadListLead;
};

export type SiteClientLeadsListResponse = {
  assignments: SiteClientLeadAssignmentRow[];
  total: number;
};

export type SiteClientLeadDetailResponse = SiteClientLeadListLead & {
  status?: SiteClientLeadAssignmentStatus;
  refuseReason?: string | null;
};

export type SiteClientLeadReplyRow = {
  id: string;
  createdAt: string;
  text: string;
  isMine: boolean;
};

export type SiteClientLeadRepliesResponse = {
  replies: SiteClientLeadReplyRow[];
};