import { ImageResponse } from "next/og";
import { OG_ACCENT, OgBrandHeader } from "@/lib/og-image-brand";
import {
  linkPreviewTopicOgVisual,
  type LinkPreviewOgIcon,
  type LinkPreviewTopicKey,
} from "@/lib/link-preview-presentation";
import { LINK_PREVIEW_OG_FONT_FAMILY, linkPreviewOgFonts } from "@/lib/link-preview-og-fonts";

export const LINK_PREVIEW_OG_SIZE = { width: 1200, height: 630 } as const;
export const LINK_PREVIEW_OG_CONTENT_TYPE = "image/png";

/** Layout at 1200×630 — matches reference/prototype link-previews.html. */
const LAYOUT = {
  brandLeft: 64,
  brandTop: 56,
  tileTop: 103,
  tileSize: 180,
  tileRadius: 43,
  sloganTop: 310,
  labelTop: 461,
  footTop: 556,
  footHorizontal: 64,
} as const;

const ICON_PATHS: Record<LinkPreviewOgIcon, string> = {
  tasks:
    "M8 11l2.5 2.5L15 9M19 11h9M8 19l2.5 2.5L15 17M19 19h9M8 27l2.5 2.5L15 25M19 27h9",
  offer: "M11 6h10l6 6v18H11zM21 6v6h6M15 19h8M15 24h8",
  progress: "M6 29h6v-6h6v-6h6v-6h6",
  box: "M18 6l11 5.5v13L18 30 7 24.5v-13zM7 11.5L18 17l11-5.500M18 17v13",
  transfer: "M7 13h19M21 8l5 5-5 5M29 23H10M15 18l-5 5 5 5",
  partners: "M13 15a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM5 28c0-4.5 3.500-8 8-8s8 3.500 8 8M24 16a3.500 3.500 0 1 0 0-7M25 20.500c3.500.6 6 3.600 6 7.500",
  talk: "M6 8h17v12H14l-5 4v-4H6zM27 15h3v11h-3v4l-5-4h-5",
  staff: "M15 16a5 5 0 1 0 0-10 5 5 0 0 0 0 10zM5 30c0-5.500 4.500-10 10-10s10 4.500 10 10M28 9v8M24 13h8",
};

export function linkPreviewOgImageAlt(topicKey: LinkPreviewTopicKey): string {
  const visual = linkPreviewTopicOgVisual[topicKey];
  return `${visual.slogan.join(" ")}. ${visual.label}`;
}

function LinkPreviewOgCanvas({
  topicKey,
}: {
  topicKey: LinkPreviewTopicKey;
}) {
  const visual = linkPreviewTopicOgVisual[topicKey];
  const iconPath = ICON_PATHS[visual.icon];
  const fontFamily = LINK_PREVIEW_OG_FONT_FAMILY;

  return (
    <div
      style={{
        width: LINK_PREVIEW_OG_SIZE.width,
        height: LINK_PREVIEW_OG_SIZE.height,
        position: "relative",
        display: "flex",
        fontFamily,
        background: "linear-gradient(165deg, #ffffff 0%, #f5f5f4 55%, #fdeeed 100%)",
      }}
    >
      <div
        style={{
          position: "absolute",
          top: -80,
          right: -80,
          width: 320,
          height: 320,
          borderRadius: "50%",
          background: `radial-gradient(circle, ${OG_ACCENT}22 0%, transparent 70%)`,
        }}
      />
      <div
        style={{
          position: "absolute",
          left: LAYOUT.brandLeft,
          top: LAYOUT.brandTop,
          display: "flex",
        }}
      >
        <OgBrandHeader showPartnersSubtitle={visual.showPartnersSubtitle} fontFamily={fontFamily} />
      </div>
      <div
        style={{
          position: "absolute",
          left: 0,
          top: LAYOUT.tileTop,
          width: LINK_PREVIEW_OG_SIZE.width,
          display: "flex",
          justifyContent: "center",
        }}
      >
        <div
          style={{
            width: LAYOUT.tileSize,
            height: LAYOUT.tileSize,
            borderRadius: LAYOUT.tileRadius,
            background: OG_ACCENT,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            boxShadow: "0 12px 28px rgba(193, 43, 47, 0.22)",
          }}
        >
          <svg viewBox="0 0 36 36" width={113} height={113} aria-hidden>
            <path
              d={iconPath}
              fill="none"
              stroke="#ffffff"
              strokeWidth={2.4}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </div>
      </div>
      <div
        style={{
          position: "absolute",
          left: 0,
          top: LAYOUT.sloganTop,
          width: LINK_PREVIEW_OG_SIZE.width,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          textAlign: "center",
          fontSize: 60,
          fontWeight: 800,
          color: "#1a1f1d",
          lineHeight: 1.12,
          letterSpacing: -1.4,
        }}
      >
        {visual.slogan.map((line) => (
          <span key={line} style={{ display: "block", whiteSpace: "nowrap" }}>
            {line}
          </span>
        ))}
      </div>
      <div
        style={{
          position: "absolute",
          left: 0,
          top: LAYOUT.labelTop,
          width: LINK_PREVIEW_OG_SIZE.width,
          display: "flex",
          justifyContent: "center",
          fontSize: 29,
          fontWeight: 700,
          color: OG_ACCENT,
          lineHeight: 1.2,
          textAlign: "center",
        }}
      >
        {visual.label}
      </div>
      <div
        style={{
          position: "absolute",
          left: LAYOUT.footHorizontal,
          right: LAYOUT.footHorizontal,
          top: LAYOUT.footTop,
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
        }}
      >
        <span style={{ fontSize: 16, color: "#68716e", fontWeight: 600 }}>{visual.footerSiteName}</span>
        <span style={{ fontSize: 18, color: "#68716e", fontWeight: 700 }}>prof.remcard.ru</span>
      </div>
    </div>
  );
}

export function renderLinkPreviewOgImage(topicKey: LinkPreviewTopicKey) {
  return new ImageResponse(<LinkPreviewOgCanvas topicKey={topicKey} />, {
    ...LINK_PREVIEW_OG_SIZE,
    fonts: linkPreviewOgFonts(),
  });
}

/** Measure layout anchors from rendered PNG (verification helper). */
export function linkPreviewOgLayoutSpec() {
  return { ...LAYOUT, canvas: LINK_PREVIEW_OG_SIZE };
}