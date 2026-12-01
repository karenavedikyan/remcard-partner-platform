import "@/app/globals.css";
import { createRoot } from "react-dom/client";
import { ThemeProvider } from "@/contexts/ThemeContext";
import { PartnerLinkInvitePanel } from "@/components/partners/PartnerLinkInvitePanel";
import type { ProProfileResponse } from "@/lib/types";

const withDirections = {
  user: {
    id: "u1",
    displayName: "Аурум Дорс",
    partnerType: "STORE",
    partnerActivities: ["STORE"],
    storeCategories: [],
    specializations: [],
  },
  organization: { id: "o1", name: "Аурум Дорс", partnerType: "STORE", catalogStatus: "APPROVED", branchCount: 1 },
  workingProfile: {
    productCategoryIds: ["doors", "flooring"],
    serviceSpecializationIds: [],
    navigatorStageIds: [],
    primaryDirection: null,
    effectiveProductCategoryIds: ["doors", "flooring"],
    effectiveServiceSpecializationIds: [],
    partnerSearchVisible: true,
    partnerSearchOptIn: true,
    partnerSearchOptInExplicit: true,
    workingDirectionsTouched: true,
    partnerWorkMode: null,
    areas: [],
    partnershipContactName: null,
    partnershipContactPhone: null,
    partnershipContactEmail: null,
  },
  programs: [],
} as unknown as ProProfileResponse;

const withoutDirections = {
  ...withDirections,
  workingProfile: {
    ...withDirections.workingProfile!,
    productCategoryIds: [],
    effectiveProductCategoryIds: [],
  },
} as unknown as ProProfileResponse;

const params = new URLSearchParams(window.location.search);
const mode = params.get("mode") === "blocked" ? "blocked" : "categories";

createRoot(document.getElementById("root")!).render(
  <ThemeProvider>
    <div style={{ padding: 16, maxWidth: 720, margin: "0 auto" }}>
      <PartnerLinkInvitePanel
        meProfile={mode === "blocked" ? withoutDirections : withDirections}
        wizard
        showSectionTitle
      />
    </div>
  </ThemeProvider>,
);
