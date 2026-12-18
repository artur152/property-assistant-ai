import { describe, expect, it, vi } from "vitest";
import type { LLMProvider } from "@/domain/llm-provider";
import { InvalidInputError, InvalidOutputError, ListingService } from "./listing-service";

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

function fakeLlm(text: string) {
  const generate = vi.fn().mockResolvedValue(text);
  const llm: LLMProvider = { generate };
  return { llm, generate };
}

describe("ListingService.generate", () => {
  it("returns description and no flags for valid input", async () => {
    const { llm, generate } = fakeLlm(goodText);

    const result = await new ListingService(llm).generate(validInput);

    expect(result).toEqual({ description: goodText, flags: [] });
    expect(generate).toHaveBeenCalledTimes(1);
    const { system, user } = generate.mock.calls[0][0];
    expect(system).toContain("v1");
    const match = user.match(/<listing_data>\n([\s\S]*)\n<\/listing_data>/);
    expect(match).not.toBeNull();
    expect(JSON.parse(match![1])).toEqual(validInput);
  });

  it("rejects an extra field without calling the LLM", async () => {
    const { llm, generate } = fakeLlm(goodText);

    await expect(new ListingService(llm).generate({ ...validInput, ownerName: "Jane Doe" })).rejects.toBeInstanceOf(
      InvalidInputError,
    );
    expect(generate).not.toHaveBeenCalled();
  });

  it("rejects digits in neighbourhood without calling the LLM", async () => {
    const { llm, generate } = fakeLlm(goodText);

    await expect(new ListingService(llm).generate({ ...validInput, neighbourhood: "Main Street 5" })).rejects.toBeInstanceOf(
      InvalidInputError,
    );
    expect(generate).not.toHaveBeenCalled();
  });

  it("flags a feature mentioned but not in the input", async () => {
    const { llm } = fakeLlm(`${goodText} Enjoy the sunny balcony in the evening.`);

    const { flags } = await new ListingService(llm).generate(validInput);

    expect(flags).toEqual([expect.objectContaining({ code: "unsupported_claim", message: expect.stringContaining("balcony") })]);
  });

  it("flags a discriminatory phrase", async () => {
    const { llm } = fakeLlm(`${goodText} Sorry, no families.`);

    const { flags } = await new ListingService(llm).generate(validInput);

    expect(flags.map((f) => f.code)).toEqual(["discriminatory"]);
  });

  it("flags a banned word", async () => {
    const { llm } = fakeLlm(`${goodText} A stunning place to live.`);

    const { flags } = await new ListingService(llm).generate(validInput);

    expect(flags.map((f) => f.code)).toEqual(["banned_word"]);
  });

  it("throws InvalidOutputError when the model text is too short", async () => {
    const { llm } = fakeLlm("Nice flat.");

    await expect(new ListingService(llm).generate(validInput)).rejects.toBeInstanceOf(InvalidOutputError);
  });
});
