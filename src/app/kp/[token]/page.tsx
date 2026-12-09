import type { Metadata } from "next";
import { RepairProjectOfferPublicView } from "@/components/repair-projects/offer/RepairProjectOfferPublicView";

export const dynamic = "force-dynamic";

type PageProps = {
  params: Promise<{ token: string }>;
};

export async function generateMetadata(): Promise<Metadata> {
  return {
    title: "Коммерческое предложение по ссылке",
    robots: { index: false, follow: false },
  };
}

export default async function RepairOfferPublicPage(props: PageProps) {
  const params = await props.params;
  const token = decodeURIComponent(params.token ?? "").trim();
  return <RepairProjectOfferPublicView token={token} />;
}