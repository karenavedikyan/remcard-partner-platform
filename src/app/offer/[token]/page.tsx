import type { Metadata } from "next";
import { DoorOfferPublicView } from "@/components/doorCalculator/DoorOfferPublicView";

export const dynamic = "force-dynamic";

type PageProps = {
  params: Promise<{ token: string }>;
};

export const metadata: Metadata = {
  title: "Коммерческое предложение — RemCard",
  robots: { index: false, follow: false },
};

export default async function DoorOfferPublicPage(props: PageProps) {
  const params = await props.params;
  const token = decodeURIComponent(params.token ?? "").trim();
  return <DoorOfferPublicView token={token} />;
}