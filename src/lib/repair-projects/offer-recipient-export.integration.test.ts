// @vitest-environment node
/**
 * Живой бэкенд: REPAIR_PROJECTS_E2E=1, REMCARD_API_BASE_URL, REMCARD_E2E_TOKEN (cookie remcard-token).
 * Без этих переменных блок describe.skipIf — зелёный прогон в CI без стенда.
 */
import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { buildWizardOfferWireBody } from "@/lib/repair-projects/draft-api";
import { DRAFT_WIZARD_E2E_CALC } from "@/lib/repair-projects/draft-wizard-api.fixtures";
import { repairProjectExportFallbackFilename } from "@/lib/repair-projects/export-filename";
import type { PostWizardOfferResponse } from "@/lib/repair-projects/draft-types";
import type { RepairProjectOfferResponse } from "@/lib/repair-projects/offer-types";
import {
  buildCreatePayload,
  freshWizardState,
  resolveWizardWorks,
} from "@/lib/repair-projects/wizard-mapper";
import { wizardSnapshotFromState } from "@/lib/repair-projects/wizard-draft-serialize";
import type { RepairCalculatorRef, RepairNavigatorRef } from "@/lib/repair-projects/wizard-types";
import { mapCalculatorWire, mapNavigatorWire } from "@/lib/repair-projects/wizard-api";
import type { ProxyResponseResult } from "@/lib/remcard-proxy";
import { buildProxyNextResponse, proxyRemcardRequest } from "@/lib/remcard-proxy";
import { parseContentDispositionFilename } from "@/lib/proxy-content-disposition";

const liveE2e =
  process.env.REPAIR_PROJECTS_E2E === "1" &&
  Boolean(process.env.REMCARD_API_BASE_URL?.trim()) &&
  Boolean(process.env.REMCARD_E2E_TOKEN?.trim());

function decodeJson<T>(result: ProxyResponseResult): T {
  if (!result.ok || !result.body) {
    throw new Error(!result.ok ? result.body : "empty upstream body");
  }
  return JSON.parse(new TextDecoder().decode(result.body)) as T;
}

describe.skipIf(!liveE2e)("repair projects offer recipient and export (live backend)", () => {
  const cookie = `remcard-token=${process.env.REMCARD_E2E_TOKEN?.trim() ?? ""}`;
  const origin = process.env.NEXT_PUBLIC_APP_URL?.trim() || "http://127.0.0.1:3000";

  let calc: RepairCalculatorRef;
  let navigator: RepairNavigatorRef;

  async function upstream(method: string, pathname: string, search: string, body?: unknown) {
    const result = await proxyRemcardRequest({
      method,
      pathname,
      search,
      contentType: body === undefined ? null : "application/json",
      cookieHeader: cookie,
      origin: method === "GET" || method === "HEAD" ? null : origin,
      bodyText: body === undefined ? undefined : JSON.stringify(body),
    });
    expect(result.ok).toBe(true);
    if (!result.ok) {
      throw new Error(result.body);
    }
    return result;
  }

  async function postWizardOfferWire(wire: Record<string, unknown>) {
    return decodeJson<PostWizardOfferResponse>(
      await upstream("POST", "/api/pro/repair-projects/wizard/offer", "", wire),
    );
  }

  async function fetchOffer(projectId: string) {
    return decodeJson<RepairProjectOfferResponse>(
      await upstream("GET", `/api/pro/repair-projects/${projectId}/offer`, ""),
    );
  }

  function baseWizardState() {
    const state = freshWizardState();
    Object.assign(state.obj, DRAFT_WIZARD_E2E_CALC);
    state.kind = "foreman";
    state.step = 2;
    state.custMode = "later";
    state.works = new Set(resolveWizardWorks(state, navigator, calc));
    return state;
  }

  function wizardOfferWire(state: ReturnType<typeof baseWizardState>, draftProjectId?: string) {
    const create = buildCreatePayload(state, calc, navigator, "");
    const wizard = wizardSnapshotFromState(state);
    const wire = buildWizardOfferWireBody({
      create,
      wizard,
      draftProjectId,
    });
    return wire;
  }

  beforeAll(async () => {
    const calcWire = decodeJson<Parameters<typeof mapCalculatorWire>[0]>(
      await upstream("GET", "/api/pro/repair-projects/reference/calculator", ""),
    );
    calc = mapCalculatorWire(calcWire);
    const navWire = decodeJson<Parameters<typeof mapNavigatorWire>[0]>(
      await upstream(
        "GET",
        "/api/pro/repair-projects/reference/navigator",
        `?objectType=${encodeURIComponent(DRAFT_WIZARD_E2E_CALC.objectType)}`,
      ),
    );
    navigator = mapNavigatorWire(navWire);
  });

  it("creates draft, updates customer on sheet, then clears «Без имени»", async () => {
    const state = baseWizardState();
    const firstWire = wizardOfferWire(state);
    firstWire.customer = null;
    const created = await postWizardOfferWire(firstWire);
    const projectId = created.projectId;
    expect(projectId).toBeTruthy();

    state.draftProjectId = projectId;
    state.custMode = "new";
    state.custKind = "person";
    state.members = [{ name: "Мария Новая", main: true, access: "" }];
    await postWizardOfferWire(wizardOfferWire(state, projectId));
    let offer = await fetchOffer(projectId);
    expect(offer.sheet.recipientName).toBe("Мария Новая");

    state.members = [{ name: "Второе имя", main: true, access: "" }];
    await postWizardOfferWire(wizardOfferWire(state, projectId));
    offer = await fetchOffer(projectId);
    expect(offer.sheet.recipientName).toBe("Второе имя");

    state.custMode = "later";
    state.members = [{ name: "", main: true, access: "" }];
    await postWizardOfferWire(wizardOfferWire(state, projectId));
    offer = await fetchOffer(projectId);
    expect(offer.sheet.recipientName).toBeNull();
  });

  it("export customer/full pdf and zip filenames differ by version", async () => {
    const state = baseWizardState();
    const firstWire = wizardOfferWire(state);
    firstWire.customer = null;
    const created = await postWizardOfferWire(firstWire);
    const projectId = created.projectId;

    state.draftProjectId = projectId;
    state.step = 4;
    state.custMode = "new";
    state.custKind = "person";
    state.members = [{ name: "E2E Export", main: true, access: "" }];
    const finishCreate = buildCreatePayload(state, calc, navigator, "");
    await upstream("POST", "/api/pro/repair-projects", "", {
      ...finishCreate,
      draftProjectId: projectId,
    });

    const detail = decodeJson<{ r: { name: string } }>(
      await upstream("GET", `/api/pro/repair-projects/${projectId}`, ""),
    );
    const projectName = detail.r.name;

    const cases = [
      { version: "customer" as const, format: "pdf" as const },
      { version: "full" as const, format: "pdf" as const },
      { version: "customer" as const, format: "zip" as const },
    ];
    const names = new Set<string>();
    for (const body of cases) {
      const result = await upstream(
        "POST",
        `/api/pro/repair-projects/${projectId}/export`,
        "",
        body,
      );
      expect(result.contentDisposition).toBeTruthy();
      const header = buildProxyNextResponse(result).headers.get("content-disposition");
      const name = parseContentDispositionFilename(header);
      expect(name).toBeTruthy();
      expect(name).toBe(repairProjectExportFallbackFilename(projectName, body.version, body.format));
      names.add(name!);
    }
    expect(names.size).toBe(cases.length);
  });
});

describe("repair project export filename helpers (node)", () => {
  let server: Server;
  let stubBase = "";

  function stubExportLabel(version: string, format: string) {
    const v = version === "full" ? "full" : "customer";
    if (format === "zip") {
      return v === "full" ? "полный архив" : "архив для заказчика";
    }
    return v === "full" ? "полный отчёт" : "отчёт для заказчика";
  }

  beforeAll(async () => {
    server = createServer(async (request, response) => {
      const url = new URL(request.url ?? "/", "http://127.0.0.1");
      if (url.pathname.endsWith("/export") && request.method === "POST") {
        const chunks: Buffer[] = [];
        for await (const chunk of request) chunks.push(Buffer.from(chunk));
        const body = JSON.parse(Buffer.concat(chunks).toString("utf8")) as {
          version?: string;
          format?: string;
        };
        const label = stubExportLabel(body.version ?? "customer", body.format ?? "pdf");
        const ext = body.format === "zip" ? "zip" : "pdf";
        const filename = `Квартира — ${label}.${ext}`;
        response.writeHead(200, {
          "content-type": "application/pdf",
          "content-disposition": `attachment; filename="x.${ext}"; filename*=UTF-8''${encodeURIComponent(filename)}`,
        });
        response.end("%PDF-1");
        return;
      }
      response.writeHead(404);
      response.end();
    });
    await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", () => resolve()));
    stubBase = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
    process.env.REMCARD_API_BASE_URL = stubBase;
    process.env.NEXT_PUBLIC_APP_URL = "http://127.0.0.1:3000";
    process.env.REMCARD_PROXY_TRUST_LOOPBACK_ORIGIN = "1";
  });

  afterAll(async () => {
    await new Promise<void>((resolve, reject) =>
      server.close((err) => (err ? reject(err) : resolve())),
    );
  });

  it("proxy + parser yield distinct version labels for pdf and zip", async () => {
    const collected: string[] = [];
    for (const body of [
      { version: "customer" as const, format: "pdf" as const },
      { version: "full" as const, format: "pdf" as const },
      { version: "customer" as const, format: "zip" as const },
    ]) {
      const result = await proxyRemcardRequest({
        method: "POST",
        pathname: "/api/pro/repair-projects/pr-1/export",
        search: "",
        contentType: "application/json",
        cookieHeader: "remcard-token=t",
        origin: "http://127.0.0.1:3000",
        bodyText: JSON.stringify(body),
      });
      expect(result.ok).toBe(true);
      if (!result.ok) return;
      const fromHeader = parseContentDispositionFilename(result.contentDisposition);
      const fallback = repairProjectExportFallbackFilename("Квартира", body.version, body.format);
      expect(fromHeader).toBe(fallback);
      collected.push(fromHeader!);
    }
    expect(new Set(collected).size).toBe(3);
  });
});