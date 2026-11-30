import { AdminSuppliersClient } from "./AdminSuppliersClient";
import { requireProfPlatformAdmin } from "@/lib/prof-admin-session";

export const dynamic = "force-dynamic";

export default async function AdminSuppliersPage() {
  await requireProfPlatformAdmin("/admin/suppliers");
  return <AdminSuppliersClient />;
}