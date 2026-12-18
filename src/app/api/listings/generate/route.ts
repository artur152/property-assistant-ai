import { getListingService } from "@/server/container";
import { InvalidInputError, InvalidOutputError } from "@/services/listing-service";

const MAX_BODY_BYTES = 10 * 1024;

class PayloadTooLargeError extends Error {}

// Reads the body with a hard byte cap; the Content-Length header alone can't be trusted.
async function readLimited(request: Request): Promise<Uint8Array> {
  const declared = Number(request.headers.get("content-length"));
  if (declared > MAX_BODY_BYTES) throw new PayloadTooLargeError();
  if (!request.body) return new Uint8Array();

  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.byteLength;
    if (total > MAX_BODY_BYTES) {
      await reader.cancel();
      throw new PayloadTooLargeError();
    }
    chunks.push(value);
  }
  const out = new Uint8Array(total);
  let offset = 0;
  for (const c of chunks) {
    out.set(c, offset);
    offset += c.byteLength;
  }
  return out;
}

export async function POST(request: Request): Promise<Response> {
  const requestId = crypto.randomUUID();
  const start = performance.now();

  // One exit point: sets the request id header and writes the single log line.
  const respond = (status: number, body: unknown, flagCount = 0, errorType?: string): Response => {
    console.log(
      JSON.stringify({
        requestId,
        status,
        latencyMs: Math.round(performance.now() - start),
        flagCount,
        ...(errorType ? { errorType } : {}),
      }),
    );
    return Response.json(body, { status, headers: { "x-request-id": requestId } });
  };

  let raw: Uint8Array;
  try {
    raw = await readLimited(request);
  } catch (err) {
    if (err instanceof PayloadTooLargeError) {
      return respond(413, { error: "payload_too_large" }, 0, "PayloadTooLarge");
    }
    return respond(500, { error: "internal_error" }, 0, err instanceof Error ? err.name : "UnknownError");
  }

  let body: unknown;
  try {
    body = JSON.parse(new TextDecoder().decode(raw));
  } catch {
    return respond(400, { error: "invalid_json" }, 0, "InvalidJson");
  }

  try {
    const result = await getListingService().generate(body);
    return respond(200, result, result.flags.length);
  } catch (err) {
    if (err instanceof InvalidInputError) {
      const issues = err.issues.map(({ path, message }) => ({ path, message }));
      return respond(400, { error: "invalid_input", issues }, 0, err.name);
    }
    if (err instanceof InvalidOutputError) {
      return respond(502, { error: "invalid_model_output" }, 0, err.name);
    }
    return respond(500, { error: "internal_error" }, 0, err instanceof Error ? err.name : "UnknownError");
  }
}
