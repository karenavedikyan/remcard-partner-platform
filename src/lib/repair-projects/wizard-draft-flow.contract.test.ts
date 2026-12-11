// @vitest-environment node
/**
 * Сквозной контракт черновика (stub remcardFetch по DRAFT-WIZARD-API.md).
 */
import { beforeEach, describe, expect, it, vi } from "vitest";
import { freshWizardState } from "@/lib/repair-projects/wizard-mapper";
import { wizardSnapshotFromState } from "@/lib/repair-projects/wizard-draft-serialize";
import type { RepairCalculatorRef, RepairNavigatorRef } from "@/lib/repair-projects/wizard-types";
import { runWizardCreateFlow } from "@/lib/repair-projects/wizard-create-flow";
import { DRAFT_API } from "@/lib/repair-projects/draft-api";
import {
  DRAFT_WIZARD_E2E_CALC,
  DRAFT_WIZARD_E2E_CUSTOMER,
} from "@/lib/repair-projects/draft-wizard-api.fixtures";

type Store = {
  drafts: Map<
    string,
    {
      title: string;
      offerId: string;
      publicToken: string;
      wizard: ReturnType<typeof wizardSnapshotFromState>;
    }
  >;
  finished: Set<string>;
};

const store: Store = { drafts: new Map(), finished: new Set() };

vi.mock("@/lib/api-client", async (importOriginal) => {
  const orig = await importOriginal<typeof import("@/lib/api-client")>();
  return {
    ...orig,
    remcardFetch: async (path: string, init?: { method?: string; body?: unknown }) => {
      const method = (init?.method ?? "GET").toUpperCase();

      if (path === "/api/pro/repair-projects" && method === "POST") {
        const body = init?.body as {
          draftProjectId?: string;
          calculatorAnswers?: Record<string, unknown>;
          workIds?: string[];
        };
        if (!body.draftProjectId) {
          return { r: { id: "pr-new", name: "Новый" } };
        }
        const row = store.drafts.get(body.draftProjectId);
        if (!row) throw new orig.RemcardApiError(400, "Черновик не найден");
        store.finished.add(body.draftProjectId);
        store.drafts.delete(body.draftProjectId);
        return { r: { id: body.draftProjectId, name: row.title, stages: [{ id: "st-1" }] } };
      }

      if (path === DRAFT_API.wizardOffer && method === "POST") {
        const body = init?.body as {
          draftProjectId?: string;
          wizard: { step: number; answers: Record<string, unknown> };
          customer?: { mode: string };
        };
        expect(body.customer?.mode).not.toBe("later");
        const id = body.draftProjectId ?? `dr-${store.drafts.size + 1}`;
        const existing = store.drafts.get(id);
        const offerId = existing?.offerId ?? `off-${id}`;
        const publicToken = existing?.publicToken ?? `tok-${id}`;
        const entry = {
          title: "Квартира тест",
          offerId,
          publicToken,
          wizard: {
            step: body.wizard.step as 1 | 2 | 3 | 4,
            answers: body.wizard.answers as ReturnType<typeof wizardSnapshotFromState>["answers"],
          },
        };
        store.drafts.set(id, entry);
        return {
          projectId: id,
          offer: {
            id: offerId,
            number: "КП-TEST",
            publicToken,
            status: "draft",
            offerRepair: 1,
          },
          wizard: body.wizard,
        };
      }

      const draftMatch = path.match(/^\/api\/pro\/repair-projects\/drafts\/([^/]+)$/);
      if (draftMatch && method === "GET") {
        const id = decodeURIComponent(draftMatch[1]!);
        const row = store.drafts.get(id);
        if (!row) throw new orig.RemcardApiError(404, "Черновик не найден");
        return {
          projectId: id,
          offer: {
            id: row.offerId,
            number: "КП-TEST",
            publicToken: row.publicToken,
            status: "draft",
            offerRepair: 1,
          },
          wizard: { step: row.wizard.step, answers: row.wizard.answers },
        };
      }
      if (draftMatch && method === "DELETE") {
        store.drafts.delete(decodeURIComponent(draftMatch[1]!));
        return { ok: true };
      }
      throw new Error(`unexpected remcardFetch ${method} ${path}`);
    },
  };
});

const calc = {
  kinds: { foreman: { label: "Прораб", whole: true, works: ["electric"] } },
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

describe("wizard draft flow e2e (contract stub)", () => {
  beforeEach(() => {
    store.drafts.clear();
    store.finished.clear();
  });

  it("offer creates draft, repeat updates same offer, complete uses POST /repair-projects", async () => {
    const state = freshWizardState();
    Object.assign(state.obj, DRAFT_WIZARD_E2E_CALC);
    state.custMode = "new";
    state.custKind = "person";
    state.members = [{ name: "Иван", main: true, access: "" }];

    const first = await runWizardCreateFlow(
      state,
      calc,
      navigator,
      [],
      "offer",
      { fromOfferWho: true },
    );
    expect(first.ok).toBe(true);
    if (!first.ok) return;
    expect(store.drafts.has(first.projectId)).toBe(true);

    const again = await runWizardCreateFlow(
      { ...state, draftProjectId: first.projectId, step: 2 },
      calc,
      navigator,
      [],
      "offer",
      { fromOfferWho: true },
    );
    expect(again.ok).toBe(true);
    if (!again.ok) return;
    expect(again.projectId).toBe(first.projectId);
    expect(store.drafts.size).toBe(1);

    state.draftProjectId = first.projectId;
    state.step = 4;
    state.works = new Set(["electric"]);
    state.custMode = "existing";
    state.clientAppealId = "appeal-1";
    const done = await runWizardCreateFlow(
      state,
      calc,
      navigator,
      [{ appealId: "appeal-1", label: "Клиент" }],
      "project",
    );
    expect(done.ok).toBe(true);
    expect(store.drafts.has(first.projectId)).toBe(false);
    expect(store.finished.has(first.projectId)).toBe(true);
  });
});