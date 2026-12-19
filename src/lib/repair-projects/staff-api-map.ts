import type {
  RepairProjectStaffListWireResponse,
  RepairProjectStaffRow,
} from "@/lib/repair-projects/staff-types";

export type RepairProjectStaffListResponse = {
  staff: RepairProjectStaffRow[];
};

export function mapRepairProjectStaffListWire(
  wire: RepairProjectStaffListWireResponse,
): RepairProjectStaffListResponse {
  return {
    staff: (wire.staff ?? []).map((row) => ({
      employeePublicId: row.publicId,
      name: row.name,
      roleLabel: row.position,
    })),
  };
}