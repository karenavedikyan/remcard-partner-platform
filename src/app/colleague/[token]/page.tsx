import type { Metadata } from "next";
import { DoorColleaguePublicView } from "@/components/doorCalculator/DoorColleaguePublicView";

export const dynamic = "force-dynamic";

type PageProps = {
  params: Promise<{ token: string }>;
};

export const metadata: Metadata = {
  title: "Расчёт от коллеги — RemCard",
  robots: { index: false, follow: false },
};

export default async function DoorColleaguePublicPage(props: PageProps) {
  const params = await props.params;
  const token = decodeURIComponent(params.token ?? "").trim();
  return <DoorColleaguePublicView token={token} />;
}