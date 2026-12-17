// @vitest-environment node
import { describe, expect, it } from "vitest";
import { buildWizardOfferWireBody } from "@/lib/repair-projects/draft-api";
import { wizardSnapshotFromState } from "@/lib/repair-projects/wizard-draft-serialize";
import { freshWizardState } from "@/lib/repair-projects/wizard-mapper";
import {
  buildWizardWorkerLinkWireBody,
  linkMembersFromDraftWorkerLinks,
  personKeyFromLinkDisplayName,
  publicTokenFromWorkerApiUrl,
  wizardLinkMasterPublicUrl,
} from "@/lib/repair-projects/wizard-worker-link-logic";
import { repairProjectWorkerPublicUrl } from "@/lib/repair-projects/worker-public-ui";

describe("wizard-worker-link-logic", () => {
  it("extracts token from worker API path", () => {
    expect(publicTokenFromWorkerApiUrl("/api/public/repair-projects/worker/tok-abc")).toBe(
      "tok-abc",
    );
    expect(wizardLinkMasterPublicUrl("/api/public/repair-projects/worker/tok-abc")).toBe(
      repairProjectWorkerPublicUrl("tok-abc"),
    );
  });

  it("builds wizard/worker-link wire on top of offer body", () => {
    const state = freshWizardState();
    state.works = new Set(["w1"]);
    state.workAssignees = {
      w1: { kind: "link", displayName: "Сергей" },
    };
    const create = {
      calculatorAnswers: { scope: "whole" },
      scope: "whole" as const,
      specializationKind: "foreman",
      workIds: ["w1"],
    };
    const wizard = wizardSnapshotFromState(state);
    const body = buildWizardWorkerLinkWireBody({
      create,
      wizard,
      draftProjectId: "dr-1",
      linkMaster: { displayName: "Сергей" },
      sees: { customer: false, amount: true },
    });
    const offerOnly = buildWizardOfferWireBody({ create, wizard, draftProjectId: "dr-1" });
    expect(body).toEqual({
      ...offerOnly,
      linkMaster: { displayName: "Сергей" },
      sees: { customer: false, amount: true },
    });
  });

  it("restores link members from draft workerLinks by master name", () => {
    const workAssignees = {
      w1: { kind: "link" as const, displayName: "Сергей" },
    };
    const links = linkMembersFromDraftWorkerLinks(
      [{ memberId: "m1", name: "Сергей", workerUrl: "/api/public/repair-projects/worker/t1" }],
      workAssignees,
    );
    expect(links[personKeyFromLinkDisplayName("Сергей")]).toEqual({
      memberId: "m1",
      workerUrl: "/api/public/repair-projects/worker/t1",
    });
  });
});