import { AdminTaxonomyClient } from "./AdminTaxonomyClient";
import { requireProfPlatformAdmin } from "@/lib/prof-admin-session";

export const dynamic = "force-dynamic";

export default async function AdminTaxonomyPage() {
  await requireProfPlatformAdmin("/admin/taxonomy");
  return <AdminTaxonomyClient />;
}