import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const root = join(process.cwd(), "src");
const catalog = readFileSync(join(root, "generated/ai-gateway/models.d.ts"), "utf8");
const retired = [...catalog.slice(catalog.indexOf("interface ModelRetirements")).matchAll(/"([^"]+)": \{/g)].map((m) => m[1]!);

describe("AI models", () => {
  it("no code calls a model that the gateway has retired", () => {
    expect(retired.length).toBeGreaterThan(0);
    const files = readdirSync(root, { recursive: true, encoding: "utf8" })
      .filter((f) => /\.tsx?$/.test(f) && !f.startsWith("generated") && !f.startsWith("test"));
    const hits = files.flatMap((f) => {
      const text = readFileSync(join(root, f), "utf8");
      return retired.filter((m) => text.includes(`"${m}"`)).map((m) => `${f}: ${m}`);
    });
    expect(hits).toEqual([]);
  });
});
