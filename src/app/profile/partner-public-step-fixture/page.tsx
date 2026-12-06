import { notFound } from "next/navigation";
import { PartnerPublicStepFixtureClient } from "./PartnerPublicStepFixtureClient";

type Props = {
  searchParams: Promise<{ mode?: string }>;
};

export default async function PartnerPublicStepFixturePage({ searchParams }: Props) {
  if (process.env.NODE_ENV === "production") {
    notFound();
  }
  const sp = await searchParams;
  const mode = sp.mode === "filled" ? "filled" : "empty";
  return (
    <main style={{ padding: 16, maxWidth: mode === "empty" ? 1280 : 1280, margin: "0 auto" }}>
      <PartnerPublicStepFixtureClient mode={mode} />
    </main>
  );
}