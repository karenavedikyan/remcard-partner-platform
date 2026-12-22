// Synthetic saved profiles for «Кабинет» preview only (in-memory, not real accounts).
const seededRoles = new Set();

const demoPhone = "+7 918 111 22 33";
const demoEmail = "partner.demo@example.remcard";
const demoCity = "Краснодар";

/* Логотип демонстрационной компании в профиле: он же стоит на листе КП. */
const demoLogo = "data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%2096%2096%22%3E%3Crect%20width%3D%2296%22%20height%3D%2296%22%20rx%3D%2220%22%20fill%3D%22%230f6b5c%22%2F%3E%3Cpath%20d%3D%22M22%2054%2048%2030l26%2024%22%20fill%3D%22none%22%20stroke%3D%22%23fff%22%20stroke-width%3D%227%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22%2F%3E%3Cpath%20d%3D%22M32%2052v20h32V52%22%20fill%3D%22none%22%20stroke%3D%22%23fff%22%20stroke-width%3D%227%22%20stroke-linejoin%3D%22round%22%2F%3E%3Crect%20x%3D%2243%22%20y%3D%2258%22%20width%3D%2210%22%20height%3D%2214%22%20fill%3D%22%23f2b84b%22%2F%3E%3C%2Fsvg%3E";
function profileForRole(role) {
  switch (role) {
    case "store":
      return {
        name: "Анна Петрова · демо",
        organization: "Дом материалов · демо",
        city: demoCity,
        contactPhone: demoPhone,
        contactEmail: demoEmail,
        contactTelegram: "@dom_materialov_demo",
        website: "https://demo.remcard.example/store",
        products: ["flooring", "doors", "tiles", "plumbing"],
        services: ["flooring", "doors"],
        stages: ["L1-3", "L1-9", "L1-10"],
        partnerSearchOptIn: true,
      };
    case "company":
      return {
        name: "Алексей Смирнов · демо",
        organization: "РемСтрой · демо",
        logo: demoLogo,
        city: demoCity,
        contactPhone: demoPhone,
        contactEmail: demoEmail,
        contactTelegram: "@remstroy_demo",
        products: ["doors", "windows", "construction"],
        services: ["renovation", "finishing", "engineering"],
        stages: ["L1-0", "L1-7", "L1-10", "L1-11"],
        partnerSearchOptIn: true,
      };
    case "specialist":
      return {
        name: "Игорь Волков · демо",
        city: demoCity,
        contactPhone: "+7 918 222 33 44",
        contactEmail: "specialist.demo@example.remcard",
        services: ["flooring", "doors", "finishing"],
        stages: ["L1-9", "L1-10"],
        partnerSearchOptIn: true,
      };
    case "agent":
      return {
        name: "Мария Козлова · демо",
        city: demoCity,
        contactPhone: "+7 918 333 44 55",
        contactEmail: "agent.demo@example.remcard",
        channel: "https://t.me/demo_agent_channel",
        products: [],
        services: [],
        stages: [],
        partnerSearchOptIn: true,
      };
    case "employee":
      return {
        name: "Алексей Иванов · демо",
        contactPhone: "+7 918 444 55 66",
        contactEmail: "employee.demo@example.remcard",
      };
    default:
      return null;
  }
}

function hasMeaningfulIdentity(draft) {
  return Boolean(String(draft?.name || "").trim());
}

function cloneDraftMap(drafts) {
  return structuredClone(drafts || {});
}

/** Switch preview to cabinet: stash registration drafts, restore cabinet snapshot or seed once. */
export function enterCabinetPreviewDrafts(state, { employerKey = "company", registering = false } = {}) {
  state.previewRegistrationDrafts = cloneDraftMap(state.drafts);
  if (state.previewCabinetDrafts) {
    state.drafts = cloneDraftMap(state.previewCabinetDrafts);
  } else {
    state.drafts = {};
    ensureCabinetPreviewDrafts(state, { screen: "cabinet", registering, employerKey });
    state.previewCabinetDrafts = cloneDraftMap(state.drafts);
  }
}

/** Leave cabinet preview: persist cabinet edits, restore registration drafts (often blank). */
export function leaveCabinetPreviewDrafts(state) {
  state.previewCabinetDrafts = cloneDraftMap(state.drafts);
  state.drafts = cloneDraftMap(state.previewRegistrationDrafts ?? {});
}

/**
 * @param {object} state - roles prototype root state (drafts, screen)
 * @param {{ screen: string, registering?: boolean, role?: string | null, employerKey?: string }} opts
 */
export function ensureCabinetPreviewDrafts(
  state,
  { screen, registering = false, role = null, employerKey = "company" },
) {
  if (screen !== "cabinet" || registering) return;
  const roles = role ? [role] : ["store", "company", "specialist", "agent", "employee"];
  for (const r of roles) {
    if (seededRoles.has(r)) continue;
    const existing = state.drafts[r];
    if (hasMeaningfulIdentity(existing)) {
      seededRoles.add(r);
      continue;
    }
    const seed = profileForRole(r);
    if (!seed) continue;
    state.drafts[r] = { ...(existing || {}), ...seed };
    seededRoles.add(r);
  }
  for (const employer of new Set([employerKey, "store", "company"])) {
    if (seededRoles.has(`employer:${employer}`)) continue;
    const existing = state.drafts[employer];
    if (hasMeaningfulIdentity(existing)) {
      seededRoles.add(`employer:${employer}`);
      continue;
    }
    if (!["store", "company"].includes(employer)) continue;
    const seed = profileForRole(employer);
    if (!seed) continue;
    state.drafts[employer] = { ...(existing || {}), ...seed };
    seededRoles.add(`employer:${employer}`);
  }
}
