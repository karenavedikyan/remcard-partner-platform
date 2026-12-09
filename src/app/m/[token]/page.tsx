import type { Metadata } from "next";
import { RepairProjectMaterialRequestPublicView } from "@/components/repair-projects/purchases/RepairProjectMaterialRequestPublicView";

export const dynamic = "force-dynamic";

type PageProps = {
  params: Promise<{ token: string }>;
};

export async function generateMetadata(): Promise<Metadata> {
  return {
    title: "Заявка на материалы — ответ продавца",
    robots: { index: false, follow: false },
  };
}

export default async function MaterialRequestPublicPage(props: PageProps) {
  const params = await props.params;
  const token = decodeURIComponent(params.token ?? "").trim();
  return <RepairProjectMaterialRequestPublicView token={token} />;
}