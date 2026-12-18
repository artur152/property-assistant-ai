import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { LLMProvider } from "@/domain/llm-provider";
import { ListingService } from "@/services/listing-service";

vi.mock("server-only", () => ({}));

const generate = vi.fn();
const llm: LLMProvider = { generate };

vi.mock("@/server/container", () => ({
  getListingService: () => new ListingService(llm),
}));

import { POST } from "./route";

const validInput = {
  propertyType: "apartment",
  rooms: 3,
  sizeSqm: 70,
  floor: 2,
  neighbourhood: "Old Town",
  features: ["elevator"],
  monthlyRentEur: 1200,
};

const goodText =
  "Bright apartment on the second floor of a well-kept building, with an elevator and a spacious living area. " +
  "Shops and public transport are a short walk away.";

const URL = "http://localhost/api/listings/generate";

function post(body: BodyInit | null, headers?: Record<string, string>) {
  return POST(new Request(URL, { method: "POST", body, headers }));
}

function logged(spy: ReturnType<typeof vi.spyOn>) {
  expect(spy).toHaveBeenCalledTimes(1);
  return JSON.parse(spy.mock.calls[0][0] as string) as Record<string, unknown>;
}

describe("POST /api/listings/generate", () => {
  let log: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    generate.mockReset();
    log = vi.spyOn(console, "log").mockImplementation(() => {});
  });
  afterEach(() => log.mockRestore());

  it("returns 200 with description and flags", async () => {
    generate.mockResolvedValue(goodText);

    const res = await post(JSON.stringify(validInput));

    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ description: goodText, flags: [] });
    expect(res.headers.get("x-request-id")).toBeTruthy();
    const line = logged(log);
    expect(Object.keys(line).sort()).toEqual(["flagCount", "latencyMs", "requestId", "status"]);
    expect(line.requestId).toBe(res.headers.get("x-request-id"));
    expect(line.flagCount).toBe(0);
  });

  it("logs the flag count, never the description", async () => {
    generate.mockResolvedValue(`${goodText} A stunning place. Sorry, no families.`);

    const res = await post(JSON.stringify(validInput));

    expect(res.status).toBe(200);
    expect(logged(log).flagCount).toBe(2);
    expect(String(log.mock.calls[0][0])).not.toContain("stunning");
  });

  it("returns 400 for invalid JSON", async () => {
    const res = await post("{not json");

    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({ error: "invalid_json" });
    expect(logged(log).errorType).toBe("InvalidJson");
    expect(generate).not.toHaveBeenCalled();
  });

  it("returns 400 for an empty body", async () => {
    const res = await post("");

    expect(res.status).toBe(400);
    expect(generate).not.toHaveBeenCalled();
  });

  it("returns 413 when Content-Length is over 10 KB", async () => {
    const res = await post("{}", { "content-length": String(10 * 1024 + 1) });

    expect(res.status).toBe(413);
    expect(logged(log).errorType).toBe("PayloadTooLarge");
    expect(generate).not.toHaveBeenCalled();
  });

  it("returns 413 for a streamed body over 10 KB without Content-Length", async () => {
    const chunk = new TextEncoder().encode("x".repeat(6 * 1024));
    const stream = new ReadableStream<Uint8Array>({
      start(controller) {
        controller.enqueue(chunk);
        controller.enqueue(chunk);
        controller.close();
      },
    });
    const req = new Request(URL, { method: "POST", body: stream, duplex: "half" } as RequestInit);

    const res = await POST(req);

    expect(res.status).toBe(413);
    expect(generate).not.toHaveBeenCalled();
  });

  it("returns 400 with path/message issues and never echoes input values", async () => {
    const sentinel = "SENTINEL-VALUE-123";
    const res = await post(JSON.stringify({ ...validInput, rooms: sentinel, ownerName: sentinel }));
    const text = await res.text();

    expect(res.status).toBe(400);
    const body = JSON.parse(text);
    expect(body.error).toBe("invalid_input");
    expect(body.issues.length).toBeGreaterThan(0);
    for (const issue of body.issues) expect(Object.keys(issue).sort()).toEqual(["message", "path"]);
    expect(text).not.toContain(sentinel);
    expect(logged(log).errorType).toBe("InvalidInputError");
    expect(generate).not.toHaveBeenCalled();
  });

  it("returns 502 with a fixed body when the model output is invalid", async () => {
    generate.mockResolvedValue("Nice flat.");

    const res = await post(JSON.stringify(validInput));

    expect(res.status).toBe(502);
    expect(await res.json()).toEqual({ error: "invalid_model_output" });
    expect(logged(log).errorType).toBe("InvalidOutputError");
  });

  it("returns a generic 500 and leaks nothing when the provider throws", async () => {
    generate.mockRejectedValue(new Error("secret-key-abc"));

    const res = await post(JSON.stringify(validInput));
    const text = await res.text();

    expect(res.status).toBe(500);
    expect(JSON.parse(text)).toEqual({ error: "internal_error" });
    expect(text).not.toContain("secret-key-abc");
    const line = logged(log);
    expect(line.errorType).toBe("Error");
    expect(String(log.mock.calls[0][0])).not.toContain("secret-key-abc");
  });
});
