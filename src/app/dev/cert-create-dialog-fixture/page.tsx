import { notFound } from "next/navigation";
import { CertCreateDialogFixtureClient } from "./CertCreateDialogFixtureClient";

type Props = {
  searchParams: Promise<{ theme?: string; step?: string }>;
};

function asTheme(raw: string | undefined): "light" | "dark" {
  return raw === "dark" ? "dark" : "light";
}

function asStep(raw: string | undefined): 1 | 2 {
  return raw === "2" ? 2 : 1;
}

/** Dev-only visual harness for «Создать сертификат» dialog (steps 1–2). */
export default async function CertCreateDialogFixturePage({ searchParams }: Props) {
  if (process.env.NODE_ENV === "production") {
    notFound();
  }
  const params = await searchParams;
  return (
    <CertCreateDialogFixtureClient theme={asTheme(params.theme)} initialStep={asStep(params.step)} />
  );
}
