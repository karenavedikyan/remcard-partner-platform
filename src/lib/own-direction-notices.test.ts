import { describe, expect, it } from "vitest";
import {
  ownDirectionInboxBody,
  partnerOwnDirectionInboxCopy,
  OWN_DIRECTION_NAVIGATOR_EXPLANATION,
} from "./own-direction-notices";

describe("own-direction notices", () => {
  it("exports navigator explainer from direction-options prototype", () => {
    expect(OWN_DIRECTION_NAVIGATOR_EXPLANATION).toMatch(/навигаторе ремонта/);
  });

  it("builds partner inbox copy from meta when body is empty", () => {
    const copy = partnerOwnDirectionInboxCopy({
      type: "work_kind",
      title: "",
      body: "",
      meta: { outcome: "APPROVED", partnerWrittenName: "Мастер по бассейнам", catalogName: "Мастер по бассейнам" },
    });
    expect(copy?.title).toMatch(/подтверждён/i);
    expect(copy?.body).toMatch(/Мастер по бассейнам/);
  });

  it("keeps server body when already provided", () => {
    const copy = partnerOwnDirectionInboxCopy({
      type: "work_kind",
      title: "Готово",
      body: "Текст с сервера.",
      meta: { outcome: "APPROVED", partnerWrittenName: "X" },
    });
    expect(copy).toBeNull();
  });

  it("formats rejection with reason", () => {
    expect(
      ownDirectionInboxBody({
        outcome: "REJECTED",
        partnerWrittenName: "Foo",
        rejectReason: "Дубликат",
      }),
    ).toMatch(/Дубликат/);
  });
});