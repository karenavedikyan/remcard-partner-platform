import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const CONTRACT_PATH = path.join(
  process.cwd(),
  "src/test-data/repair-path/partner-taxonomy-contract.json",
);
const EXPECTED_SHA256 =
  "aab9de77098eec2fb7dad7c3a5d3a8f17f3708f6f461829b90d68f430af78c4b";

describe("partner-taxonomy-contract.json sample integrity", () => {
  it("matches the backend reference blob sha256", () => {
    const bytes = readFileSync(CONTRACT_PATH);
    const digest = createHash("sha256").update(bytes).digest("hex");
    expect(digest).toBe(EXPECTED_SHA256);
  });
});