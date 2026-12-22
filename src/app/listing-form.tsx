"use client";

import { useState, type ChangeEvent, type FormEvent } from "react";
import type { Flag } from "@/domain/content-checks";
import type { Feature, ListingInput } from "@/domain/listing";
import {
  buildPayload,
  GENERIC_ERROR,
  mapError,
  type FieldName,
  type FormState,
  type MappedError,
} from "./listing-form-utils";
import styles from "./listing-form.module.css";

// Typed Records: the compiler fails if the domain adds a value we have no label for.
const PROPERTY_TYPE_LABELS: Record<ListingInput["propertyType"], string> = {
  apartment: "Apartment",
  house: "House",
  studio: "Studio",
};

const FEATURE_LABELS: Record<Feature, string> = {
  balcony: "Balcony",
  elevator: "Elevator",
  parking: "Parking",
  garden: "Garden",
  furnished: "Furnished",
  pets_allowed: "Pets allowed",
};

const FLAG_LABELS: Record<Flag["code"], string> = {
  unsupported_claim: "Unsupported claim",
  discriminatory: "Discriminatory language",
  banned_word: "Banned word",
};

interface GenerateResponse {
  description: string;
  flags: Flag[];
}

const INITIAL: FormState = {
  propertyType: "apartment",
  rooms: "",
  sizeSqm: "",
  floor: "",
  neighbourhood: "",
  monthlyRentEur: "",
  features: [],
};

export function ListingForm() {
  const [form, setForm] = useState<FormState>(INITIAL);
  const [pending, setPending] = useState(false);
  const [errors, setErrors] = useState<MappedError>({ fieldErrors: {} });
  const [flags, setFlags] = useState<Flag[]>([]);
  const [description, setDescription] = useState<string | null>(null);
  const [copyState, setCopyState] = useState<"idle" | "copied" | "failed">("idle");

  function clearFieldError(name: FieldName) {
    setErrors((prev) => {
      if (!prev.fieldErrors[name]) return prev;
      const fieldErrors = { ...prev.fieldErrors };
      delete fieldErrors[name];
      return { ...prev, fieldErrors };
    });
  }

  function onText(name: Exclude<keyof FormState, "features" | "propertyType">) {
    return (e: ChangeEvent<HTMLInputElement>) => {
      setForm((f) => ({ ...f, [name]: e.target.value }));
      clearFieldError(name);
    };
  }

  function onFeature(feature: Feature, checked: boolean) {
    setForm((f) => ({
      ...f,
      features: checked ? [...f.features, feature] : f.features.filter((x) => x !== feature),
    }));
    clearFieldError("features");
  }

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (pending) return;
    setPending(true);
    setErrors({ fieldErrors: {} });
    setCopyState("idle");

    try {
      const res = await fetch("/api/listings/generate", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(buildPayload(form)),
      });
      const body: unknown = await res.json().catch(() => null);

      if (!res.ok) {
        setErrors(mapError(res.status, body));
        return;
      }
      const data = body as GenerateResponse;
      setDescription(data.description);
      setFlags(data.flags);
    } catch {
      setErrors({ fieldErrors: {}, general: GENERIC_ERROR });
    } finally {
      setPending(false);
    }
  }

  async function onCopy() {
    if (description === null) return;
    try {
      await navigator.clipboard.writeText(description);
      setCopyState("copied");
      setTimeout(() => setCopyState("idle"), 2000);
    } catch {
      setCopyState("failed");
    }
  }

  const fe = errors.fieldErrors;

  // Shared a11y props for a field with an optional error message.
  const a11y = (name: FieldName) => ({
    "aria-invalid": fe[name] ? true : undefined,
    "aria-describedby": fe[name] ? `${name}-error` : undefined,
  });
  const fieldError = (name: FieldName) =>
    fe[name] ? (
      <p id={`${name}-error`} className={styles.error}>
        {fe[name]}
      </p>
    ) : null;

  return (
    <div className={styles.wrapper}>
      <form className={styles.form} onSubmit={onSubmit} aria-busy={pending}>
        <div className={styles.field}>
          <label htmlFor="propertyType">Property type</label>
          <select
            id="propertyType"
            value={form.propertyType}
            onChange={(e) => {
              setForm((f) => ({ ...f, propertyType: e.target.value as FormState["propertyType"] }));
              clearFieldError("propertyType");
            }}
            {...a11y("propertyType")}
          >
            {(Object.keys(PROPERTY_TYPE_LABELS) as FormState["propertyType"][]).map((t) => (
              <option key={t} value={t}>
                {PROPERTY_TYPE_LABELS[t]}
              </option>
            ))}
          </select>
          {fieldError("propertyType")}
        </div>

        <div className={styles.field}>
          <label htmlFor="rooms">Rooms</label>
          <input
            id="rooms"
            type="number"
            inputMode="numeric"
            min={1}
            max={10}
            step={1}
            required
            value={form.rooms}
            onChange={onText("rooms")}
            {...a11y("rooms")}
          />
          {fieldError("rooms")}
        </div>

        <div className={styles.field}>
          <label htmlFor="sizeSqm">Size (sqm)</label>
          <input
            id="sizeSqm"
            type="number"
            inputMode="decimal"
            min={10}
            max={1000}
            step="any"
            required
            value={form.sizeSqm}
            onChange={onText("sizeSqm")}
            {...a11y("sizeSqm")}
          />
          {fieldError("sizeSqm")}
        </div>

        <div className={styles.field}>
          <label htmlFor="floor">Floor (optional)</label>
          <input
            id="floor"
            type="number"
            inputMode="numeric"
            step={1}
            value={form.floor}
            onChange={onText("floor")}
            {...a11y("floor")}
          />
          {fieldError("floor")}
        </div>

        <div className={styles.field}>
          <label htmlFor="neighbourhood">Neighbourhood</label>
          <input
            id="neighbourhood"
            type="text"
            maxLength={60}
            required
            value={form.neighbourhood}
            onChange={onText("neighbourhood")}
            {...a11y("neighbourhood")}
          />
          {fieldError("neighbourhood")}
        </div>

        <div className={styles.field}>
          <label htmlFor="monthlyRentEur">Monthly rent in EUR (optional)</label>
          <input
            id="monthlyRentEur"
            type="number"
            inputMode="numeric"
            step={1}
            value={form.monthlyRentEur}
            onChange={onText("monthlyRentEur")}
            {...a11y("monthlyRentEur")}
          />
          {fieldError("monthlyRentEur")}
        </div>

        <fieldset className={`${styles.field} ${styles.wide} ${styles.features}`}>
          <legend>Features</legend>
          <div className={styles.checkboxes}>
            {(Object.keys(FEATURE_LABELS) as Feature[]).map((feature) => (
              <label key={feature} className={styles.checkbox} htmlFor={`feature-${feature}`}>
                <input
                  id={`feature-${feature}`}
                  type="checkbox"
                  checked={form.features.includes(feature)}
                  onChange={(e) => onFeature(feature, e.target.checked)}
                />
                {FEATURE_LABELS[feature]}
              </label>
            ))}
          </div>
          {fieldError("features")}
        </fieldset>

        {errors.general && (
          <p className={`${styles.wide} ${styles.error}`} role="alert">
            {errors.general}
          </p>
        )}

        <button type="submit" className={`${styles.wide} ${styles.primary}`} disabled={pending}>
          {pending ? "Generating..." : "Generate description"}
        </button>
      </form>

      {description !== null && (
        <section className={styles.result} aria-label="Generated description">
          {flags.length > 0 && (
            <div className={styles.warning} role="alert">
              <strong>Review before publishing</strong>
              <ul>
                {flags.map((flag, i) => (
                  <li key={`${flag.code}-${i}`}>
                    <span className={styles.flagCode}>{FLAG_LABELS[flag.code]}:</span> {flag.message}
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className={styles.field}>
            <label htmlFor="description">Description</label>
            <textarea
              id="description"
              rows={10}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
            <p className={styles.hint}>Checks apply to the generated text, not to your edits.</p>
          </div>

          <div className={styles.copyRow}>
            <button type="button" className={styles.secondary} onClick={onCopy}>
              {copyState === "copied" ? "Copied" : "Copy"}
            </button>
            {copyState === "failed" && (
              <span className={styles.error} role="status">
                Copy failed. Select the text and copy it manually.
              </span>
            )}
          </div>
        </section>
      )}
    </div>
  );
}
