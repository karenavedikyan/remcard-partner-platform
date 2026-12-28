import type { Metadata } from "next";
import { DoorPurchasePublicView } from "@/components/doorCalculator/DoorPurchasePublicView";

export const dynamic = "force-dynamic";

type PageProps = {
  params: Promise<{ token: string }>;
};

export const metadata: Metadata = {
  title: "Заявка на закупку — RemCard",
  robots: { index: false, follow: false },
};

export default async function DoorPurchasePublicPage(props: PageProps) {
  const params = await props.params;
  const token = decodeURIComponent(params.token ?? "").trim();
  return <DoorPurchasePublicView token={token} />;
}