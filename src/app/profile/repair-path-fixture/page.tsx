import { notFound } from "next/navigation";
import { RepairPathFixtureClient, type RepairPathFixtureWho } from "./RepairPathFixtureClient";

type Props = {
  searchParams: Promise<{ who?: string }>;
};

function parseWho(raw: string | undefined): RepairPathFixtureWho {
  if (raw === "store" || raw === "company") return raw;
  return "specialist";
}

export default async function RepairPathFixturePage({ searchParams }: Props) {
  if (process.env.NODE_ENV === "production") {
    notFound();
  }
  const sp = await searchParams;
  const who = parseWho(sp.who);
  return (
    <main
      style={{
        maxWidth: 1240,
        margin: "0 auto",
        padding: "24px clamp(16px, 4vw, 32px)",
      }}
    >
      <RepairPathFixtureClient who={who} />
    </main>
  );
}