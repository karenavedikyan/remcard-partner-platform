import { notFound } from "next/navigation";
import {
  PartnerInviteFixtureClient,
  type InviteFixtureScene,
} from "./PartnerInviteFixtureClient";

type Props = {
  searchParams: Promise<{ scene?: string; theme?: string }>;
};

function asScene(raw: string | undefined): InviteFixtureScene {
  if (
    raw === "issue" ||
    raw === "issue-terms" ||
    raw === "issue-terms-sent" ||
    raw === "error" ||
    raw === "restrictions"
  ) {
    return raw;
  }
  return "receive";
}

function asTheme(raw: string | undefined): "light" | "dark" {
  return raw === "dark" ? "dark" : "light";
}

/** Превью окна приглашения партнёра (только dev). */
export default async function PartnerInviteFixturePage({ searchParams }: Props) {
  if (process.env.NODE_ENV === "production") {
    notFound();
  }
  const params = await searchParams;
  const scene = asScene(params.scene);
  const theme = asTheme(params.theme);

  return <PartnerInviteFixtureClient scene={scene} theme={theme} />;
}
