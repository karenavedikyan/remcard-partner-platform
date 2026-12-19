import type { Metadata } from "next";
import { RepairProjectMaterialRequestPublicView } from "@/components/repair-projects/purchases/RepairProjectMaterialRequestPublicView";
import { buildThemedPublicPageMetadata } from "@/lib/link-preview-page-metadata";

export const dynamic = "force-dynamic";

type PageProps = {
  params: Promise<{ token: string }>;
};

export async function generateMetadata(props: PageProps): Promise<Metadata> {
  const params = await props.params;
  return buildThemedPublicPageMetadata({
    topicKey: "materials",
    token: params.token,
    pagePathPrefix: "/m",
  });
}

export default async function MaterialRequestPublicPage(props: PageProps) {
  const params = await props.params;
  const token = decodeURIComponent(params.token ?? "").trim();
  return <RepairProjectMaterialRequestPublicView token={token} />;
}