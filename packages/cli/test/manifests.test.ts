import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..", "..");

const MANIFESTS: ReadonlyArray<readonly [string, Record<string, string>]> = [
  [
    ".claude-plugin/marketplace.json",
    { name: "string", owner: "object", plugins: "array" },
  ],
  [
    ".claude-plugin/plugin.json",
    { name: "string", version: "string", description: "string" },
  ],
  [
    ".cursor-plugin/plugin.json",
    { name: "string", version: "string", description: "string" },
  ],
  [
    "gemini-extension.json",
    { name: "string", version: "string", description: "string", contextFileName: "string" },
  ],
];

describe("marketplace manifests", () => {
  for (const [rel, required] of MANIFESTS) {
    it(`validates ${rel}`, () => {
      const raw = fs.readFileSync(path.join(REPO_ROOT, rel), "utf8");
      const json = JSON.parse(raw);
      for (const [key, kind] of Object.entries(required)) {
        const value = json[key];
        if (kind === "object") expect(value, `${rel}.${key}`).toBeTypeOf("object");
        else if (kind === "array") expect(Array.isArray(value), `${rel}.${key}`).toBe(true);
        else expect(value, `${rel}.${key}`).toBeTypeOf(kind);
      }
    });
  }

  it("names every manifest spare and versions 0.1.0", () => {
    for (const [rel] of MANIFESTS) {
      const json = JSON.parse(fs.readFileSync(path.join(REPO_ROOT, rel), "utf8"));
      expect(json.name).toBe("spare");
      const version = json.version ?? json.plugins?.[0]?.version;
      expect(version, rel).toBe("0.1.0");
    }
  });
});
