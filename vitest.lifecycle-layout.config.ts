import path from "path";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "src"),
    },
  },
  test: {
    include: [
      "src/lib/repair-projects/lifecycle-layout.e2e.test.ts",
      "src/lib/repair-projects/member-sees-layout.e2e.test.ts",
      "src/lib/repair-projects/ownership-layout.e2e.test.ts",
      "src/lib/repair-projects/team-stage-rights-layout.e2e.test.ts",
      "src/lib/repair-projects/people-layout.e2e.test.ts",
      "src/lib/repair-projects/wizard-offer-who.e2e.test.ts",
      "src/lib/repair-projects/wizard-step3-layout.e2e.test.ts",
      "src/components/layout/messenger-cabinet-chrome.e2e.test.ts",
      "src/components/repair-projects/offer/offer-draft-cust-sheet-snap.e2e.test.ts",
      "src/components/repair-projects/offer/offer-brand-snap.e2e.test.tsx",
      "src/components/repair-projects/purchases/material-request-sender-snap.e2e.test.tsx",
      "src/components/repair-projects/purchases/material-request-sellers-snap.e2e.test.tsx",
      "src/lib/repair-projects/worker-public-layout.e2e.test.ts",
      "src/lib/repair-projects/wizard-draft-worker-link-layout.e2e.test.ts",
      "src/lib/repair-projects/staff-cabinet-layout.e2e.test.tsx",
      "src/lib/repair-projects/staff-create-projects-layout.e2e.test.tsx",
      "src/components/doorCalculator/door-calculator-catalog-step3-layout.e2e.test.tsx",
      "src/components/doorCalculator/door-calculator-door-search.e2e.test.tsx",
      "src/components/doorCalculator/door-calculator-d14-quote-button.e2e.test.tsx",
      "src/components/doorCalculator/door-calculator-d16-result-360.e2e.test.tsx",
    ],
    exclude: [],
    environment: "node",
    testTimeout: 120_000,
  },
});