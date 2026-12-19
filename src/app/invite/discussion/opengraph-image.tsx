import {
  LINK_PREVIEW_OG_CONTENT_TYPE,
  LINK_PREVIEW_OG_SIZE,
  linkPreviewOgImageAlt,
  renderLinkPreviewOgImage,
} from "@/lib/link-preview-og";

export const runtime = "nodejs";
export const alt = linkPreviewOgImageAlt("discussion");
export const size = LINK_PREVIEW_OG_SIZE;
export const contentType = LINK_PREVIEW_OG_CONTENT_TYPE;

export default function Image() {
  return renderLinkPreviewOgImage("discussion");
}