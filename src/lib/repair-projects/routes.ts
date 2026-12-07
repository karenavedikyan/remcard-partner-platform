export const REPAIR_PROJECTS_HREF = "/projects";

/** M1.2: after create redirect to list until project card exists. */
export function repairProjectAfterCreatePath(_projectId: string): string {
  return REPAIR_PROJECTS_HREF;
}