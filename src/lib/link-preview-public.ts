import { fetchRemcardUpstream } from "@/lib/remcard-server";
import { LINK_INVITE_PUBLIC_PREVIEW_TIMEOUT_MS } from "@/lib/link-invite-public";
import type { LinkPreviewTopicKey } from "@/lib/link-preview-presentation";

/** Test seam — production code uses fetchRemcardUpstream. */
export const linkPreviewPublicDeps = {
  fetchUpstream: fetchRemcardUpstream,
};

const PREVIEW_TIMEOUT_MS = LINK_INVITE_PUBLIC_PREVIEW_TIMEOUT_MS;

type SenderBody = { senderName?: string | null };
type OfferMetadataBody = { sheet?: { executorName?: string | null } };
type TransferPublicBody = {
  status?: "PENDING" | "INACTIVE" | string;
  fromName?: string | null;
};
type StaffInviteBody = {
  status?: string;
  employer?: { displayName?: string | null };
};

async function fetchSenderName(path: string): Promise<string | null | "invalid"> {
  try {
    const result = await linkPreviewPublicDeps.fetchUpstream<SenderBody>(path, {
      method: "GET",
      signal: AbortSignal.timeout(PREVIEW_TIMEOUT_MS),
    });
    if (!result.ok) {
      return "invalid";
    }
    return result.data.senderName ?? null;
  } catch {
    return "invalid";
  }
}

export async function fetchLinkPreviewSenderForTopic(
  topicKey: LinkPreviewTopicKey,
  token: string,
): Promise<{ valid: boolean; senderName?: string | null }> {
  const trimmed = token.trim();
  if (!trimmed) {
    return { valid: false };
  }

  switch (topicKey) {
    case "worker":
    case "progress":
    case "materials": {
      const paths: Record<string, string> = {
        worker: `/api/public/repair-projects/worker/${encodeURIComponent(trimmed)}`,
        progress: `/api/public/repair-projects/${encodeURIComponent(trimmed)}`,
        materials: `/api/public/repair-material-requests/${encodeURIComponent(trimmed)}`,
      };
      const sender = await fetchSenderName(paths[topicKey]);
      if (sender === "invalid") return { valid: false };
      return { valid: true, senderName: sender };
    }
    case "offer": {
      try {
        const result = await linkPreviewPublicDeps.fetchUpstream<OfferMetadataBody>(
          `/api/public/repair-offers/${encodeURIComponent(trimmed)}`,
          {
            method: "GET",
            signal: AbortSignal.timeout(PREVIEW_TIMEOUT_MS),
          },
        );
        if (!result.ok) return { valid: false };
        return { valid: true, senderName: result.data.sheet?.executorName ?? null };
      } catch {
        return { valid: false };
      }
    }
    case "transfer": {
      try {
        const result = await linkPreviewPublicDeps.fetchUpstream<TransferPublicBody>(
          `/api/public/repair-project-transfers/${encodeURIComponent(trimmed)}`,
          {
            method: "GET",
            signal: AbortSignal.timeout(PREVIEW_TIMEOUT_MS),
          },
        );
        if (!result.ok) return { valid: false };
        if (result.data.status !== "PENDING") return { valid: false };
        return { valid: true, senderName: result.data.fromName ?? null };
      } catch {
        return { valid: false };
      }
    }
    case "staff": {
      try {
        const result = await linkPreviewPublicDeps.fetchUpstream<StaffInviteBody>(
          `/api/invite/${encodeURIComponent(trimmed)}`,
          {
            method: "GET",
            signal: AbortSignal.timeout(PREVIEW_TIMEOUT_MS),
          },
        );
        if (!result.ok) return { valid: false };
        if (result.data.status !== "PENDING" || !result.data.employer) {
          return { valid: false };
        }
        return { valid: true, senderName: result.data.employer.displayName ?? null };
      } catch {
        return { valid: false };
      }
    }
    default:
      return { valid: false };
  }
}