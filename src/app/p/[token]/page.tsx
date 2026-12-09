import type { Metadata } from "next";
import { RepairProjectCustomerPublicView } from "@/components/repair-projects/customer/RepairProjectCustomerPublicView";
import { fetchCalculatorRef } from "@/lib/repair-projects/api";

export const dynamic = "force-dynamic";

type PageProps = {
  params: Promise<{ token: string }>;
};

export async function generateMetadata(): Promise<Metadata> {
  return {
    title: "Ход ремонта по ссылке",
    robots: { index: false, follow: false },
  };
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