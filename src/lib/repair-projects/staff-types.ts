/** Активные сотрудники организации для поручений в проектах (GET …/repair-projects/staff). */

export type RepairProjectStaffWireRow = {
  publicId: string;
  name: string;
  position: string | null;
};

/** Тело ответа бэкенда Б13. */
export type RepairProjectStaffListWireResponse = {
  staff: RepairProjectStaffWireRow[];
};

/** Строка для UI и POST assign (после нормализации). */
export type RepairProjectStaffRow = {
  employeePublicId: string;
  name: string;
  roleLabel?: string | null;
};