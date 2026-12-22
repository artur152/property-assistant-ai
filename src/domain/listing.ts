import { z } from "zod";

export const PROPERTY_TYPES = ["apartment", "house", "studio"] as const;
export const FEATURES = ["balcony", "elevator", "parking", "garden", "furnished", "pets_allowed"] as const;

export type Feature = (typeof FEATURES)[number];

/** Allow-list (ADR-3): unknown keys are rejected. */
export const ListingInput = z
  .object({
    propertyType: z.enum(PROPERTY_TYPES),
    rooms: z.number().int().min(1).max(10),
    sizeSqm: z.number().min(10).max(1000),
    floor: z.number().int().optional(),
    // Area name only. No digits: they usually mean a street address (PII).
    neighbourhood: z
      .string()
      .trim()
      .min(1)
      .max(60)
      .regex(/^[\p{L}\s.'-]+$/u, "Area name only, e.g. Old Town. No street address or house numbers."),
    features: z.array(z.enum(FEATURES)).max(10),
    monthlyRentEur: z.number().int().optional(),
  })
  .strict();

export type ListingInput = z.infer<typeof ListingInput>;

export const ListingOutput = z.object({
  description: z.string().min(100).max(1200),
});

export type ListingOutput = z.infer<typeof ListingOutput>;
