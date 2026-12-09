/**
 * GET /api/pro/repair-projects/:id/files — remcard-navigator files/serialize.ts (M4.2).
 */

export type RepairProjectDocumentFile = {
  id: string;
  name: string;
  kind: string;
  date: string;
  url: string;
  contentType: string;
  showToCustomer: boolean;
  authorMemberId: string;
  createdAt: string;
};

export type RepairProjectStagePhotoFile = {
  id: string;
  stageId: string;
  stageName: string;
  title: string | null;
  url: string;
  category: string;
  showToCustomer: boolean;
  authorName: string;
  createdAt: string;
};

export type RepairProjectFilesResponse = {
  documents: RepairProjectDocumentFile[];
  stagePhotos: RepairProjectStagePhotoFile[];
};

export type PatchRepairProjectFileBody = {
  showToCustomer: boolean;
};