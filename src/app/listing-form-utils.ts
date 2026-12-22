import type { Feature, ListingInput } from "@/domain/listing";

export type FieldName = keyof ListingInput;

/** Form values kept as strings so empty/partial input is representable. */
export interface FormState {
  propertyType: ListingInput["propertyType"];
  rooms: string;
  sizeSqm: string;
  floor: string;
  neighbourhood: string;
  monthlyRentEur: string;
  features: Feature[];
}

export const GENERIC_ERROR = "Something went wrong generating the description. Please try again.";
const INVALID_INPUT_ERROR = "Please check the highlighted fields and try again.";

const FIELD_NAMES: readonly FieldName[] = [
  "propertyType",
  "rooms",
  "sizeSqm",
  "floor",
  "neighbourhood",
  "features",
  "monthlyRentEur",
];

/** Converts form strings to the API payload. Empty optionals are omitted (schema is strict). */
export function buildPayload(state: FormState): Record<string, unknown> {
  const payload: Record<string, unknown> = {
    propertyType: state.propertyType,
    rooms: Number(state.rooms),
    sizeSqm: Number(state.sizeSqm),
    neighbourhood: state.neighbourhood.trim(),
    features: state.features,
  };
  if (state.floor.trim() !== "") payload.floor = Number(state.floor);
  if (state.monthlyRentEur.trim() !== "") payload.monthlyRentEur = Number(state.monthlyRentEur);
  return payload;
}

export interface MappedError {
  fieldErrors: Partial<Record<FieldName, string>>;
  general?: string;
}

/** Maps a non-2xx API response to per-field messages or one friendly message. */
export function mapError(status: number, body: unknown): MappedError {
  if (status !== 400) return { fieldErrors: {}, general: GENERIC_ERROR };

  const issues = (body as { issues?: unknown } | null)?.issues;
  if (!Array.isArray(issues)) return { fieldErrors: {}, general: GENERIC_ERROR };

  const fieldErrors: Partial<Record<FieldName, string>> = {};
  for (const issue of issues) {
    const { path, message } = (issue ?? {}) as { path?: unknown; message?: unknown };
    if (typeof path !== "string" || typeof message !== "string") continue;
    const field = path.split(".")[0] as FieldName;
    // Unknown keys fall through to the general message below.
    if (FIELD_NAMES.includes(field) && !fieldErrors[field]) fieldErrors[field] = message;
  }

  if (Object.keys(fieldErrors).length === 0) return { fieldErrors, general: GENERIC_ERROR };
  return { fieldErrors, general: INVALID_INPUT_ERROR };
}
