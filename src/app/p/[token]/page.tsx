import type { Metadata } from "next";
import { RepairProjectCustomerPublicView } from "@/components/repair-projects/customer/RepairProjectCustomerPublicView";
import { fetchCalculatorRef } from "@/lib/repair-projects/api";
import { buildThemedPublicPageMetadata } from "@/lib/link-preview-page-metadata";

export const dynamic = "force-dynamic";

type PageProps = {
  params: Promise<{ token: string }>;
};

export async function generateMetadata(props: PageProps): Promise<Metadata> {
  const params = await props.params;
  return buildThemedPublicPageMetadata({
    topicKey: "progress",
    token: params.token,
    pagePathPrefix: "/p",
  });
}

export default async function RepairProjectPublicPage(props: PageProps) {
  const params = await props.params;
  const token = decodeURIComponent(params.token ?? "").trim();
  let cityLabelById: Record<string, string> = {};
  try {
    const calc = await fetchCalculatorRef();
    cityLabelById = Object.fromEntries(calc.cities.map((c) => [c.id, c.label]));
  } catch {
    cityLabelById = {};
  }
  return <RepairProjectCustomerPublicView token={token} cityLabelById={cityLabelById} />;
}