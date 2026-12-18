// @vitest-environment node
import { describe, expect, it } from "vitest";
import { freshWizardState } from "@/lib/repair-projects/wizard-mapper";
import type { RepairCalculatorRef, RepairNavigatorRef } from "@/lib/repair-projects/wizard-types";
import {
  buildWizardDraftPutInputFromState,
  buildWizardDraftPutWireBody,
  createWizardDraftSaveQueue,
} from "@/lib/repair-projects/wizard-draft-save-logic";
import { DRAFT_WIZARD_E2E_CALC } from "@/lib/repair-projects/draft-wizard-api.fixtures";

const calc = {
  kinds: { foreman: { label: "Прораб", whole: true, works: ["electric"] } },
  cities: [{ id: "krasnodar", label: "Краснодар", cost: 1 }],
} as unknown as RepairCalculatorRef;

const navigator = {
  objectType: "apartment-new",
  roomType: null,
  stages: [
    {
      id: "L1-7",
      title: "Инженерия",
      icon: "zap",
      works: [{ id: "electric", name: "Электрика", calc: [] }],
    },
  ],
} as RepairNavigatorRef;

describe("wizard-draft-save-logic", () => {
  it("buildWizardDraftPutWireBody omits draftProjectId, linkMaster and sees", () => {
    const state = freshWizardState();
    Object.assign(state.obj, DRAFT_WIZARD_E2E_CALC);
    state.step = 3;
    const input = buildWizardDraftPutInputFromState(state, calc, navigator, []);
    const body = buildWizardDraftPutWireBody(input);
    expect(body).toHaveProperty("wizard");
    expect(body).toHaveProperty("calculatorAnswers");
    expect(body).not.toHaveProperty("draftProjectId");
    expect(body).not.toHaveProperty("linkMaster");
    expect(body).not.toHaveProperty("sees");
    expect((body.wizard as { step: number }).step).toBe(3);
  });

  it("createWizardDraftSaveQueue never runs two saves in parallel", async () => {
    const queue = createWizardDraftSaveQueue();
    let inFlight = 0;
    let maxInFlight = 0;
    const gates = [promiseGate(), promiseGate()];

    queue.enqueue(async () => {
      inFlight++;
      maxInFlight = Math.max(maxInFlight, inFlight);
      await gates[0]!.p;
      inFlight--;
    });
    queue.enqueue(async () => {
      inFlight++;
      maxInFlight = Math.max(maxInFlight, inFlight);
      await gates[1]!.p;
      inFlight--;
    });

    await Promise.resolve();
    expect(maxInFlight).toBe(1);
    gates[0]!.resolve();
    await Promise.resolve();
    await Promise.resolve();
    expect(maxInFlight).toBe(1);
    gates[1]!.resolve();
    await queue.flush();
    expect(inFlight).toBe(0);
  });

  it("second queued save runs after the first finishes", async () => {
    const order: string[] = [];
    const queue = createWizardDraftSaveQueue();
    const gate = promiseGate();

    queue.enqueue(async () => {
      order.push("a-start");
      await gate.p;
      order.push("a-end");
    });
    queue.enqueue(async () => {
      order.push("b");
    });

    await Promise.resolve();
    expect(order).toEqual(["a-start"]);
    gate.resolve();
    await queue.flush();
    expect(order).toEqual(["a-start", "a-end", "b"]);
  });
});

function promiseGate() {
  let resolve!: () => void;
  const p = new Promise<void>((r) => {
    resolve = r;
  });
  return { p, resolve };
}