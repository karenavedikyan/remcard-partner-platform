#!/usr/bin/env node
import { createServer } from "node:http";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const PORT = Number(process.env.REPAIR_PROJECTS_MOCK_PORT ?? 3901);
const detail = JSON.parse(
  readFileSync(path.join(ROOT, "scripts/fixtures/repair-project-detail-active.json"), "utf8"),
);
const CAL = JSON.parse(
  readFileSync(path.join(ROOT, "scripts/fixtures/repair-projects-calculator-stub.json"), "utf8"),
);
const ESTIMATE_WIRE = JSON.parse(
  readFileSync(path.join(ROOT, "scripts/fixtures/repair-projects-estimate-wire.json"), "utf8"),
);
const NAV = {
  objectType: "apartment-new",
  roomType: null,
  rtStages: [
    "Диагностика",
    "Планирование",
    "Черновые",
    "Инженерия",
    "Чистовая",
    "Оборудование",
    "Приёмка",
    "Сдача",
    "Финиш",
  ].map((name, i) => ({
    id: `L1-${i}`,
    name,
    icon: "hammer",
    works: [{ id: `w${i}`, name, calc: [] }],
  })),
};
createServer((req, res) => {
  const p = new URL(req.url ?? "/", "http://127.0.0.1").pathname;
  const j = (s, b) => {
    res.writeHead(s, { "content-type": "application/json; charset=utf-8" });
    res.end(JSON.stringify(b));
  };
  if (p === "/api/auth/me" && req.method === "GET") {
    j(200, {
      user: {
        id: "smoke-user",
        role: "PRO",
        displayName: "Smoke Master",
        partnerType: "MASTER",
        isBlocked: false,
      },
    });
    return;
  }
  if (p === "/api/account/cabinet-readiness" && req.method === "GET") {
    j(200, {
      nextStep: "ready",
      missingConsents: [],
      canAccessCabinet: true,
      needsProfileOnboarding: false,
      needsProfileCompletion: false,
      isEmployee: false,
      isAdmin: false,
      catalogStatus: "DRAFT",
    });
    return;
  }
  if (p === "/api/pro/context" && req.method === "GET") {
    j(200, {
      role: "PRO",
      branches: [],
      activeBranch: null,
      organization: null,
      teamCapabilities: {
        canOpenTeamSection: false,
        canFetchEmployeesOverview: false,
        canManageEmployeesByBranchId: {},
      },
    });
    return;
  }
  if (p === "/api/pro/repair-projects" && req.method === "GET") {
    j(200, {
      projects: [
        {
          id: detail.r.id,
          name: detail.r.name,
          state: detail.r.state,
          scope: detail.r.scope,
          viewerRole: "lead",
          roleLabel: detail.r.role,
          leadName: "Smoke",
          customerTitle: detail.r.customer?.title ?? null,
          currentStage: { id: "L1-0", name: "Диагностика", index: 1, total: 9 },
          progress: detail.r.progress,
          total: detail.r.estimateTotal,
          totalKind: "estimate",
          estimateRange: { min: detail.r.estimate.min, max: detail.r.estimate.max },
          finishDate: detail.r.finish,
          finishLabel: null,
          doneAt: null,
          myMoves: 1,
        },
      ],
      counts: { all: 1, action: 1, active: 1, done: 0 },
    });
    return;
  }
  if (p === "/api/pro/repair-projects/cmxdibkpf0001215rfxcu1sfv" && req.method === "GET") {
    j(200, detail);
    return;
  }
  if (p === "/api/pro/repair-projects/reference/calculator" && req.method === "GET") {
    j(200, CAL);
    return;
  }
  if (p === "/api/pro/repair-projects/reference/navigator" && req.method === "GET") {
    j(200, NAV);
    return;
  }
  if (p === "/api/pro/repair-projects/estimate" && req.method === "POST") {
    j(200, ESTIMATE_WIRE);
    return;
  }
  j(404, { error: "not found", path: p });
}).listen(PORT, "127.0.0.1", () => {
  console.log(`repair-projects mock listening on ${PORT}`);
});