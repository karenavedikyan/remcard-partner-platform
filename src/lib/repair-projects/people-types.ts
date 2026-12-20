import type { RepairProjectStageStatus } from "@/lib/repair-projects/detail-types";

export type RepairProjectPersonLoad = {
  projects: number;
  stages: number;
  active: number;
  todo: number;
  done: number;
  tasks: number;
  left: number;
};

export type RepairProjectPersonStageItem = {
  projectId: string;
  projectName: string;
  projectFinishDate: string | null;
  projectStagesTotal: number;
  stageId: string;
  stageL1Id: string;
  stageName: string;
  stageIcon: string;
  status: RepairProjectStageStatus;
  startDate: string | null;
  finishDate: string | null;
  tasks: number;
  tasksDone: number;
};

export type RepairProjectPersonRow = {
  key: string;
  isMe: boolean;
  isStaff: boolean;
  name: string;
  roleLabel: string | null;
  hasAccount: boolean;
  load: RepairProjectPersonLoad;
  items: RepairProjectPersonStageItem[];
};

export type RepairProjectPeopleResponse = {
  people: RepairProjectPersonRow[];
};