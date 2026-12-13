import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { OWN_ADDED_NOTE } from "@/lib/own-direction-notices";

const REPO_ROOT = path.resolve(import.meta.dirname, "../..");
const STRINGS_PATH = path.join(
  REPO_ROOT,
  "test-data/repair-path/prototype-strings.json",
);

type PrototypeStrings = {
  OWN_ADDED_NOTE: string;
  ROLE_MAP_PHRASES: string[];
  ADMIN_TAXONOMY_PHRASES: string[];
};

const prototypeStrings: PrototypeStrings = JSON.parse(
  readFileSync(STRINGS_PATH, "utf8"),
);

function readSrc(rel: string): string {
  return readFileSync(path.join(REPO_ROOT, rel), "utf8");
}

describe("repair-path prototype interface strings", () => {
  it("matches direction-options OWN_ADDED_NOTE fixture", () => {
    expect(OWN_ADDED_NOTE).toBe(prototypeStrings.OWN_ADDED_NOTE);
  });

  it("includes role-map picker phrases in RepairPathPicker", () => {
    const picker = readSrc("components/repair-path/RepairPathPicker.tsx");
    const selection = readSrc("lib/repair-path/selection.ts");
    const bundle = `${picker}\n${selection}`;
    for (const phrase of prototypeStrings.ROLE_MAP_PHRASES) {
      expect(bundle.includes(phrase), phrase).toBe(true);
    }
  });

  it("includes admin taxonomy phrases in cabinet admin UI", () => {
    const adminClient = readSrc("app/admin/taxonomy/AdminTaxonomyClient.tsx");
    const adminLabels = readSrc("lib/admin-taxonomy/labels.ts");
    const bundle = `${adminClient}\n${adminLabels}`;
    for (const phrase of prototypeStrings.ADMIN_TAXONOMY_PHRASES) {
      expect(bundle.includes(phrase), phrase).toBe(true);
    }
  });
});