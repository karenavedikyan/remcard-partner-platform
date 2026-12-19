import type { Metadata } from "next";
import { Suspense } from "react";
import { StaffInviteAccept } from "@/components/invite/StaffInviteAccept";
import { buildStaffInviteAcceptPageMetadata } from "@/lib/link-preview-page-metadata";

export const dynamic = "force-dynamic";

type PageProps = {
  searchParams: Promise<{ token?: string }>;
};

export async function generateMetadata({ searchParams }: PageProps): Promise<Metadata> {
  const params = await searchParams;
  return buildStaffInviteAcceptPageMetadata(params.token);
}

export default function StaffInviteAcceptPage() {
  return (
    <Suspense
      fallback={
        <main style={{ padding: "2rem", fontFamily: "system-ui" }}>Загружаем приглашение…</main>
      }
    >
      <StaffInviteAccept />
    </Suspense>
  );
}
