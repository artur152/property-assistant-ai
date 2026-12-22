import { describe, expect, it } from "vitest";
import { buildPayload, GENERIC_ERROR, mapError, type FormState } from "./listing-form-utils";

const base: FormState = {
  propertyType: "apartment",
  rooms: "3",
  sizeSqm: "72.5",
  floor: "",
  neighbourhood: "  Old Town ",
  monthlyRentEur: "",
  features: ["balcony", "elevator"],
};

describe("buildPayload", () => {
  it("converts numbers, trims, and omits empty optionals", () => {
    expect(buildPayload(base)).toEqual({
      propertyType: "apartment",
      rooms: 3,
      sizeSqm: 72.5,
      neighbourhood: "Old Town",
      features: ["balcony", "elevator"],
    });
  });

  it("includes optionals when filled, including floor 0", () => {
    const payload = buildPayload({ ...base, floor: "0", monthlyRentEur: "950" });
    expect(payload.floor).toBe(0);
    expect(payload.monthlyRentEur).toBe(950);
  });
});

describe("mapError", () => {
  it("maps 400 issues to fields", () => {
    const res = mapError(400, {
      error: "invalid_input",
      issues: [
        { path: "neighbourhood", message: "letters only" },
        { path: "features.0", message: "bad feature" },
        { path: "rooms", message: "too big" },
        { path: "rooms", message: "second message ignored" },
      ],
    });
    expect(res.fieldErrors).toEqual({
      neighbourhood: "letters only",
      features: "bad feature",
      rooms: "too big",
    });
    expect(res.general).toBeDefined();
  });

  it("falls back to the generic message for unknown paths or missing issues", () => {
    expect(mapError(400, { error: "invalid_input", issues: [{ path: "", message: "x" }] })).toEqual({
      fieldErrors: {},
      general: GENERIC_ERROR,
    });
    expect(mapError(400, { error: "invalid_json" })).toEqual({ fieldErrors: {}, general: GENERIC_ERROR });
  });

  it.each([413, 500, 502])("uses one friendly message for %i", (status) => {
    expect(mapError(status, { error: "x" })).toEqual({ fieldErrors: {}, general: GENERIC_ERROR });
  });
});
