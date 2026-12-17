// @vitest-environment jsdom
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { WizardHandoutDialog } from "@/components/repair-projects/wizard/WizardHandoutDialog";
import { mapHandoutWorkerPublicUrls } from "@/lib/repair-projects/wizard-assignment-logic";
import { repairProjectWorkerPublicUrl } from "@/lib/repair-projects/worker-public-ui";
import type { RepairNavigatorRef } from "@/lib/repair-projects/wizard-types";

vi.mock("@/lib/config", () => ({
  appConfig: { appUrl: "https://cabinet.example" },
}));

const navigator = { objectType: "apartment-new", roomType: null, stages: [] } as RepairNavigatorRef;

let copied = "";
vi.mock("@/components/ui/CopyButton", () => ({
  CopyButton: (props: {
    value: string;
    resolveValue?: () => Promise<string>;
    "data-testid"?: string;
  }) => (
    <button
      type="button"
      data-testid={props["data-testid"]}
      onClick={async () => {
        copied = props.resolveValue ? await props.resolveValue() : props.value;
      }}
    >
      copy
    </button>
  ),
}));

describe("WizardHandoutDialog", () => {
  it("shows cabinet worker page URL in field and copy, not backend api path", async () => {
    const expected = repairProjectWorkerPublicUrl("pub-tok-xyz");
    const handout = mapHandoutWorkerPublicUrls(
      [
        {
          memberId: "m-link",
          name: "Сергей",
          kind: "link",
          parts: [],
          workerUrl: "/api/public/repair-projects/worker/secret-token",
        },
      ],
      {
        team: {
          members: [
            {
              id: "m-link",
              workerLink: {
                publicToken: "pub-tok-xyz",
                publicUrl: "/api/public/repair-projects/worker/secret-token",
                tokenRevokedAt: null,
                workerLinkSentAt: null,
                readyAt: null,
                comment: null,
              },
            },
          ],
        },
      },
    )!;

    copied = "";
    render(
      <WizardHandoutDialog open handout={handout} navigator={navigator} onDone={() => {}} />,
    );
    const input = screen.getByTestId("rt-share-url") as HTMLInputElement;
    expect(input.value).toBe(expected);
    expect(input.value).not.toContain("/api/public/");
    expect(input.value).toMatch(/\/w\/pub-tok-xyz$/);

    await userEvent.click(screen.getByTestId("rt-wl-0-copy"));
    expect(copied).toBe(expected);
    expect(copied).not.toContain("/api/public/");
  });
});