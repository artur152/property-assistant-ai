import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

async function load() {
  vi.resetModules();
  return import("./container");
}

describe("getLLMProvider", () => {
  beforeEach(() => {
    vi.stubEnv("LLM_PROVIDER", "");
    vi.stubEnv("ANTHROPIC_API_KEY", "");
    vi.stubEnv("ANTHROPIC_MODEL", "");
  });
  afterEach(() => vi.unstubAllEnvs());

  it("defaults to the mock provider", async () => {
    const { getLLMProvider } = await load();
    const out = await getLLMProvider().generate({ system: "s", user: "u" });
    expect(out.length).toBeGreaterThan(0);
  });

  it("throws for anthropic without key", async () => {
    vi.stubEnv("LLM_PROVIDER", "anthropic");
    vi.stubEnv("ANTHROPIC_MODEL", "some-model");
    const { getLLMProvider } = await load();
    expect(() => getLLMProvider()).toThrow(/ANTHROPIC_API_KEY/);
  });

  it("throws for anthropic without model", async () => {
    vi.stubEnv("LLM_PROVIDER", "anthropic");
    vi.stubEnv("ANTHROPIC_API_KEY", "key");
    const { getLLMProvider } = await load();
    expect(() => getLLMProvider()).toThrow(/ANTHROPIC_MODEL/);
  });

  it("throws on unknown provider", async () => {
    vi.stubEnv("LLM_PROVIDER", "bogus");
    const { getLLMProvider } = await load();
    expect(() => getLLMProvider()).toThrow(/Unknown LLM_PROVIDER/);
  });
});
