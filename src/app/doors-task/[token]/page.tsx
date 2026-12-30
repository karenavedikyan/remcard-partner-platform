import type { Metadata } from "next";
import { DoorCalcCrewTaskPublicView } from "@/components/doorCalculator/DoorCalcCrewTaskPublicView";

export const dynamic = "force-dynamic";

type PageProps = {
  params: Promise<{ token: string }>;
};

export const metadata: Metadata = {
  title: "Задание монтажникам — RemCard",
  robots: { index: false, follow: false },
};

export default async function DoorCalcCrewTaskPublicPage(props: PageProps) {
  const params = await props.params;
  const token = decodeURIComponent(params.token ?? "").trim();
  return <DoorCalcCrewTaskPublicView token={token} />;
}