import type { Metadata } from "next";
import { RepairProjectWorkerPublicView } from "@/components/repair-projects/worker/RepairProjectWorkerPublicView";

export const dynamic = "force-dynamic";

type PageProps = {
  params: Promise<{ token: string }>;
};

export async function generateMetadata(): Promise<Metadata> {
  return {
    title: "Мои задачи по ссылке",
    robots: { index: false, follow: false },
  };
}

export default async function RepairProjectWorkerPublicPage(props: PageProps) {
  const params = await props.params;
  const token = decodeURIComponent(params.token ?? "").trim();
  return <RepairProjectWorkerPublicView token={token} />;
}