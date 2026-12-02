import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

describe("partner taxonomy source", () => {
  it("keeps pro and public fetch paths distinct", () => {
    const dir = dirname(fileURLToPath(import.meta.url));
    const source = readFileSync(join(dir, "partner-taxonomy.ts"), "utf8");
    assert.match(source, /\/api\/pro\/partner-taxonomy/);
    assert.match(source, /\/api\/public\/partner-taxonomy/);
    assert.match(source, /export async function fetchPublicPartnerTaxonomy/);
  });
});
