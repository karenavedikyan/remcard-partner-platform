import assert from "node:assert/strict";
import { afterEach, describe, it } from "node:test";
import { fetchRemcardUpstream } from "@/lib/remcard-server";
import {
  buildProjectsTransferPageMetadata,
  buildStaffInviteAcceptPageMetadata,
  buildThemedPublicPageMetadata,
} from "./link-preview-page-metadata.ts";
import { linkPreviewPublicDeps } from "./link-preview-public.ts";

describe("themed public page metadata", () => {
  const previousAppUrl = process.env.NEXT_PUBLIC_APP_URL;
  process.env.NEXT_PUBLIC_APP_URL = "https://prof.example";

  afterEach(() => {
    linkPreviewPublicDeps.fetchUpstream = fetchRemcardUpstream;
  });

  it("builds worker metadata from public senderName", async () => {
    linkPreviewPublicDeps.fetchUpstream = async () => ({
      ok: true,
      data: { senderName: "Светлый интерьер" },
    });
    const meta = await buildThemedPublicPageMetadata({
      topicKey: "worker",
      token: "abc",
      pagePathPrefix: "/w",
    });
    assert.equal(meta.openGraph?.title, "Светлый интерьер поручает вам задачи по ремонту");
    assert.equal(meta.openGraph?.images?.[0]?.url, "https://prof.example/w/opengraph-image");
  });

  it("builds kp metadata from executorName", async () => {
    linkPreviewPublicDeps.fetchUpstream = async () => ({
      ok: true,
      data: { sheet: { executorName: "Алексей Смирнов" } },
    });
    const meta = await buildThemedPublicPageMetadata({
      topicKey: "offer",
      token: "kp1",
      pagePathPrefix: "/kp",
    });
    assert.equal(
      meta.openGraph?.title,
      "Алексей Смирнов отправляет вам коммерческое предложение",
    );
  });

  it("marks progress invalid when upstream fails", async () => {
    linkPreviewPublicDeps.fetchUpstream = async () => ({
      ok: false,
      status: 404,
      message: "missing",
      configured: true,
    });
    const meta = await buildThemedPublicPageMetadata({
      topicKey: "progress",
      token: "p1",
      pagePathPrefix: "/p",
    });
    assert.equal(meta.openGraph?.title, "Ссылка больше не работает");
  });

  it("builds materials metadata for store sender", async () => {
    linkPreviewPublicDeps.fetchUpstream = async () => ({
      ok: true,
      data: { senderName: "Дом дверей" },
    });
    const meta = await buildThemedPublicPageMetadata({
      topicKey: "materials",
      token: "m1",
      pagePathPrefix: "/m",
    });
    assert.equal(meta.openGraph?.title, "Дом дверей запрашивает цены на материалы");
  });

  it("builds projects transfer metadata before login", async () => {
    linkPreviewPublicDeps.fetchUpstream = async () => ({
      ok: true,
      data: { status: "PENDING", fromName: "Мария Орлова" },
    });
    const meta = await buildProjectsTransferPageMetadata("tr1");
    assert.ok(meta);
    assert.equal(meta.openGraph?.title, "Мария Орлова передаёт вам проект");
    assert.equal(
      meta.openGraph?.url,
      "https://prof.example/projects?transfer=tr1",
    );
    assert.equal(
      meta.openGraph?.images?.[0]?.url,
      "https://prof.example/projects/transfer-preview/opengraph-image",
    );
  });

  it("marks inactive transfer link preview as invalid", async () => {
    linkPreviewPublicDeps.fetchUpstream = async () => ({
      ok: true,
      data: { status: "INACTIVE", fromName: "Мария Орлова" },
    });
    const meta = await buildProjectsTransferPageMetadata("tr1");
    assert.ok(meta);
    assert.equal(meta.openGraph?.title, "Ссылка больше не работает");
  });

  it("returns null transfer metadata without query", async () => {
    assert.equal(await buildProjectsTransferPageMetadata(undefined), null);
  });

  it("builds staff invite accept metadata", async () => {
    linkPreviewPublicDeps.fetchUpstream = async () => ({
      ok: true,
      data: {
        status: "PENDING",
        employer: { displayName: "Светлый интерьер" },
      },
    });
    const meta = await buildStaffInviteAcceptPageMetadata("staff-tok");
    assert.equal(meta.openGraph?.title, "Светлый интерьер приглашает вас в команду");
    assert.equal(
      meta.openGraph?.images?.[0]?.url,
      "https://prof.example/invite/accept/opengraph-image",
    );
  });

  it("restores app url env", () => {
    if (previousAppUrl === undefined) {
      delete process.env.NEXT_PUBLIC_APP_URL;
    } else {
      process.env.NEXT_PUBLIC_APP_URL = previousAppUrl;
    }
  });
});