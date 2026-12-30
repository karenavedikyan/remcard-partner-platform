import type { OrganizationDoorQuotePerson } from "@/lib/organization-door-quotes/types";

export type DoorDeskResponsibleBulkApi = {
  fetchOptions: () => Promise<{ users: OrganizationDoorQuotePerson[] }>;
  postBulk: (body: {
    ids: string[];
    responsibleUserId: string | null;
  }) => Promise<{ done: string[] }>;
};