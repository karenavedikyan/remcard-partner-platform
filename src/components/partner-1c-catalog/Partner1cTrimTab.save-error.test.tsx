import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  E2E_LINKED_DOOR_KEY,
  E2E_TRIM_KIT_CHECK_ID,
  resetTrimKitFixtures,
} from "@/lib/partner-catalog-trim/fixtures";
import * as trimApi from "@/lib/partner-catalog-trim/api";
import { Partner1cTrimTab } from "./Partner1cTrimTab";

describe("Partner1cTrimTab save error", () => {
  beforeEach(() => {
    resetTrimKitFixtures();
    vi.restoreAllMocks();
  });

  it("показывает ошибку на экране комплекта и сохраняет отметки дверей", async () => {
  vi.spyOn(trimApi, "savePartnerTrimKit").mockRejectedValueOnce(new Error("network"));

  const user = userEvent.setup();
  const onOpenKit = vi.fn();
  const { rerender } = render(
    <Partner1cTrimTab openKitId="" onOpenKit={onOpenKit} onCloseKit={() => undefined} />,
  );

  await waitFor(() => {
    expect(screen.getByTestId(`pc-trim-${E2E_TRIM_KIT_CHECK_ID}`)).toBeTruthy();
  });

  await user.click(screen.getByTestId(`pc-trim-${E2E_TRIM_KIT_CHECK_ID}`));
  expect(onOpenKit).toHaveBeenCalledWith(E2E_TRIM_KIT_CHECK_ID);

  rerender(
    <Partner1cTrimTab
      openKitId={E2E_TRIM_KIT_CHECK_ID}
      onOpenKit={onOpenKit}
      onCloseKit={() => undefined}
    />,
  );

  const linked = document.querySelector(
    `[data-trim-door="${E2E_LINKED_DOOR_KEY}"]`,
  ) as HTMLInputElement;
  expect(linked.checked).toBe(true);
  await user.click(linked);
  expect(linked.checked).toBe(false);

  await user.click(screen.getByTestId("pc-trim-save"));

  await waitFor(() => {
    expect(screen.getByTestId("pc-trim-save-error")).toHaveTextContent(
      "Не удалось сохранить привязку.",
    );
  });
  expect(linked.checked).toBe(false);
  });

  it("сбрасывает ошибку сохранения при открытии другого комплекта", async () => {
    vi.spyOn(trimApi, "savePartnerTrimKit").mockRejectedValueOnce(new Error("network"));

    const user = userEvent.setup();
    const { rerender } = render(
      <Partner1cTrimTab
        openKitId={E2E_TRIM_KIT_CHECK_ID}
        onOpenKit={() => undefined}
        onCloseKit={() => undefined}
      />,
    );

    await waitFor(() => expect(screen.getByTestId("pc-trim-save")).toBeTruthy());
    await user.click(screen.getByTestId("pc-trim-save"));
    await waitFor(() => expect(screen.getByTestId("pc-trim-save-error")).toBeTruthy());

    rerender(
      <Partner1cTrimTab openKitId="k-auto-gray" onOpenKit={() => undefined} onCloseKit={() => undefined} />,
    );

    await waitFor(() => {
      expect(screen.queryByTestId("pc-trim-save-error")).toBeNull();
    });
  });
});