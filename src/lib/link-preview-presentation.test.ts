import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  buildLinkPreviewMetadata,
  formatLinkPreviewSenderName,
  linkPreviewOgImageUrl,
  linkPreviewTopics,
  LINK_PREVIEW_FALLBACK_DESCRIPTION,
  LINK_PREVIEW_FALLBACK_TITLE,
} from "./link-preview-presentation.ts";

const ORIGIN = "https://prof.example";

describe("link preview presentation", () => {
  const senderCases = [
    { name: "Светлый интерьер", type: "company" },
    { name: "Алексей Смирнов", type: "specialist" },
    { name: "Дом дверей", type: "store" },
    { name: "Мария Орлова", type: "agent" },
  ] as const;

  for (const [topicKey, topic] of Object.entries(linkPreviewTopics)) {
    it(`topic ${topicKey} has table copy and OG route`, () => {
      assert.equal(linkPreviewOgImageUrl(ORIGIN, topicKey as keyof typeof linkPreviewTopics), `${ORIGIN}${topic.openGraphPath}`);
      const sample = topic.title("Тестовый партнёр");
      assert.match(sample, /Тестовый партнёр/);
      assert.ok(topic.description.length > 0 || topicKey === "invite" || topicKey === "discussion");
    });
  }

  for (const sender of senderCases) {
    it(`worker title for ${sender.type}`, () => {
      const meta = buildLinkPreviewMetadata({
        topicKey: "worker",
        pageUrl: `${ORIGIN}/w/tok`,
        appOrigin: ORIGIN,
        senderName: sender.name,
        valid: true,
      });
      assert.equal(meta.openGraph?.title, `${sender.name} поручает вам задачи по ремонту`);
      assert.equal(meta.openGraph?.siteName, "RemCard PROF");
    });
  }

  it("uses executor name on offer and RemCard site name", () => {
    const meta = buildLinkPreviewMetadata({
      topicKey: "offer",
      pageUrl: `${ORIGIN}/kp/tok`,
      appOrigin: ORIGIN,
      senderName: "Студия ремонта",
      valid: true,
    });
    assert.equal(
      meta.openGraph?.title,
      "Студия ремонта отправляет вам коммерческое предложение",
    );
    assert.equal(meta.openGraph?.siteName, "RemCard");
    assert.equal(meta.openGraph?.images?.[0]?.url, `${ORIGIN}/kp/opengraph-image`);
  });

  it("falls back sender name when empty", () => {
    assert.equal(formatLinkPreviewSenderName("  "), "Партнёр RemCard");
    const meta = buildLinkPreviewMetadata({
      topicKey: "materials",
      pageUrl: `${ORIGIN}/m/tok`,
      appOrigin: ORIGIN,
      senderName: " ",
      valid: true,
    });
    assert.equal(meta.openGraph?.title, "Партнёр RemCard запрашивает цены на материалы");
  });

  it("returns invalid preview copy and default cabinet image", () => {
    const meta = buildLinkPreviewMetadata({
      topicKey: "progress",
      pageUrl: `${ORIGIN}/p/tok`,
      appOrigin: ORIGIN,
      valid: false,
    });
    assert.equal(meta.openGraph?.title, LINK_PREVIEW_FALLBACK_TITLE);
    assert.equal(meta.description, LINK_PREVIEW_FALLBACK_DESCRIPTION);
    assert.equal(meta.openGraph?.images?.[0]?.url, `${ORIGIN}/opengraph-image`);
    assert.equal(meta.twitter?.card, "summary_large_image");
    assert.equal(meta.referrer, "no-referrer");
  });

  it("covers staff and discussion slogans", () => {
    const staff = buildLinkPreviewMetadata({
      topicKey: "staff",
      pageUrl: `${ORIGIN}/invite/accept?token=x`,
      appOrigin: ORIGIN,
      senderName: "Бригада",
      valid: true,
    });
    assert.equal(staff.openGraph?.title, "Бригада приглашает вас в команду");

    const discussion = buildLinkPreviewMetadata({
      topicKey: "discussion",
      pageUrl: `${ORIGIN}/invite/discussion/t`,
      appOrigin: ORIGIN,
      senderName: "Иван",
      description: "Нейтральное описание",
      valid: true,
    });
    assert.equal(discussion.openGraph?.title, "Иван приглашает обсудить сотрудничество");
  });
});