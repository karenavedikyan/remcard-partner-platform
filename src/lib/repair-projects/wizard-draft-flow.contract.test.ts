// @vitest-environment node
/**
 * Сквозной контракт черновика мастера (in-memory stub до feat/repair-projects-draft-backend).
 */
import { beforeEach, describe, expect, it, vi } from "vitest";
import { freshWizardState } from "@/lib/repair-projects/wizard-mapper";
import { wizardSnapshotFromState } from "@/lib/repair-projects/wizard-draft-serialize";
import type { RepairCalculatorRef, RepairNavigatorRef } from "@/lib/repair-projects/wizard-types";
import { runWizardCreateFlow } from "@/lib/repair-projects/wizard-create-flow";
import { DRAFT_API } from "@/lib/repair-projects/draft-api";

type Store = {
  drafts: Map<
    string,
    {
      title: string;
      offerId: string;
      wizard: ReturnType<typeof wizardSnapshotFromState>;
      offerNumber: string;
    }
  >;
};

const store: Store = { drafts: new Map() };

vi.mock("@/lib/api-client", async (importOriginal) => {
  const orig = await importOriginal<typeof import("@/lib/api-client")>();
  return {
    ...orig,
    remcardFetch: async (path: string, init?: { method?: string; body?: unknown }) => {
      const method = (init?.method ?? "GET").toUpperCase();
      if (path === DRAFT_API.wizardOffer && method === "POST") {
        const body = init?.body as {
          draftProjectId?: string;
          wizard: ReturnType<typeof wizardSnapshotFromState>;
        };
        const id = body.draftProjectId ?? `dr-${store.drafts.size + 1}`;
        const entry = {
          title: "Квартира тест",
          offerId: `off-${id}`,
          wizard: body.wizard,
          offerNumber: "КП-TEST",
        };
        store.drafts.set(id, entry);
        return {
          projectId: id,
          offer: { id: entry.offerId, number: entry.offerNumber },
          wizard: body.wizard,
        };
      }
      if (path === DRAFT_API.wizardComplete && method === "POST") {
        const body = init?.body as { draftProjectId: string };
        const row = store.drafts.get(body.draftProjectId);
        if (!row) throw new orig.RemcardApiError(404, "Черновик не найден");
        store.drafts.delete(body.draftProjectId);
        return { projectId: body.draftProjectId, name: row.title, state: "waiting" };
      }
      const getMatch = path.match(/\/api\/pro\/repair-projects\/([^/]+)\/wizard$/);
      if (getMatch && method === "GET") {
        const id = decodeURIComponent(getMatch[1]!);
        const row = store.drafts.get(id);
        if (!row) throw new orig.RemcardApiError(404, "Черновик не найден");
        return {
          projectId: id,
          title: row.title,
          offerId: row.offerId,
          wizard: row.wizard,
          offerNumber: row.offerNumber,
        };
      }
      const delMatch = path.match(/\/api\/pro\/repair-projects\/([^/]+)\/wizard-draft$/);
      if (delMatch && method === "DELETE") {
        store.drafts.delete(decodeURIComponent(delMatch[1]!));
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
  });

  it("offer who creates draft, repeat updates same id, complete removes draft", async () => {
    const state = freshWizardState();
    state.obj.objectType = "apartment-new";
    state.obj.stage = "bare";
    state.obj.segment = "comfort";
    state.custMode = "later";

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
    const done = await runWizardCreateFlow(state, calc, navigator, [], "project");
    expect(done.ok).toBe(true);
    expect(store.drafts.has(first.projectId)).toBe(false);
  });
});