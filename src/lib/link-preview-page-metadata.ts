import type { Metadata } from "next";
import { appConfig } from "@/lib/config";
import {
  buildLinkPreviewMetadata,
  type LinkPreviewTopicKey,
} from "@/lib/link-preview-presentation";
import { fetchLinkPreviewSenderForTopic } from "@/lib/link-preview-public";

export async function buildThemedPublicPageMetadata(input: {
  topicKey: Exclude<LinkPreviewTopicKey, "invite" | "discussion">;
  token: string;
  pagePathPrefix: string;
}): Promise<Metadata> {
  const origin = appConfig.appUrl;
  const token = decodeURIComponent(input.token ?? "").trim();
  const pageUrl = token
    ? `${origin}${input.pagePathPrefix}/${encodeURIComponent(token)}`
    : `${origin}${input.pagePathPrefix}/`;

  if (!token) {
    return buildLinkPreviewMetadata({
      topicKey: input.topicKey,
      pageUrl,
      appOrigin: origin,
      valid: false,
    });
  }

  const preview = await fetchLinkPreviewSenderForTopic(input.topicKey, token);
  return buildLinkPreviewMetadata({
    topicKey: input.topicKey,
    pageUrl,
    appOrigin: origin,
    senderName: preview.senderName,
    valid: preview.valid,
  });
}

export async function buildProjectsTransferPageMetadata(
  transferToken: string | undefined,
): Promise<Metadata | null> {
  if (!transferToken?.trim()) {
    return null;
  }
  const origin = appConfig.appUrl;
  const token = transferToken.trim();
  const pageUrl = `${origin}/projects?transfer=${encodeURIComponent(token)}`;
  const preview = await fetchLinkPreviewSenderForTopic("transfer", token);
  return buildLinkPreviewMetadata({
    topicKey: "transfer",
    pageUrl,
    appOrigin: origin,
    senderName: preview.senderName,
    valid: preview.valid,
  });
}

export async function buildStaffInviteAcceptPageMetadata(
  token: string | undefined,
): Promise<Metadata> {
  const origin = appConfig.appUrl;
  const trimmed = token?.trim() ?? "";
  const pageUrl = trimmed
    ? `${origin}/invite/accept?token=${encodeURIComponent(trimmed)}`
    : `${origin}/invite/accept`;

  if (!trimmed) {
    return buildLinkPreviewMetadata({
      topicKey: "staff",
      pageUrl,
      appOrigin: origin,
      valid: false,
    });
  }

  const preview = await fetchLinkPreviewSenderForTopic("staff", trimmed);
  return buildLinkPreviewMetadata({
    topicKey: "staff",
    pageUrl,
    appOrigin: origin,
    senderName: preview.senderName,
    valid: preview.valid,
  });
}