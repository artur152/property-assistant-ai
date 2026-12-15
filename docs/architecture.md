# Architecture

## System diagram

Target pilot solution. The slice implements the Anthropic path only.

```mermaid
flowchart LR
    subgraph Client["Client (untrusted)"]
        UI["Agent web app<br/>phone / desktop"]
    end

    subgraph IdP["Company identity provider (external, trusted)"]
        SSO["Company SSO<br/>agent auth"]
    end

    subgraph Backend["Our backend (trusted)"]
        API["API route<br/>verifies SSO token"]
        IN["Input validation<br/>+ PII guard"]
        PB["Prompt builder"]
        SG[("Brand style guide<br/>config")]
        LP["LLMProvider<br/>interface"]
        AA["Anthropic adapter<br/>(slice)"]
        BA["Bedrock / Vertex adapter<br/>(pilot option)"]
        OUT["Output validation<br/>+ content checks"]
        RES["Response<br/>draft + flags"]
        LOG[("Logging / metrics<br/>no PII")]
    end

    subgraph Vendor["External LLM vendor"]
        ANT["Anthropic API"]
        BV["Bedrock / Vertex<br/>in-region"]
    end

    UI  -- "login" --> SSO
    SSO -- "token" --> UI
    UI  -- "unit facts + SSO token" --> API
    SSO -. "signing keys" .-> API
    API --> IN --> PB
    SG  --> PB
    PB  --> LP
    LP  --> AA --> ANT
    LP  --> BA --> BV
    ANT --> AA
    BV  --> BA
    LP  --> OUT --> RES
    RES -- "draft + flags" --> UI
    API -. "events, latency, flag counts" .-> LOG
    OUT -. "flag counts" .-> LOG
```

**Data crossing each boundary**

- Client -> identity provider: agent login. The company IdP issues the token; we do not handle credentials.
- Client -> backend: structured unit facts and neighbourhood from the form, plus the SSO token. The backend only
  verifies the token (signature, expiry). Form data is treated as untrusted; Zod-validated and PII-guarded before use.
- Backend -> vendor: only the built prompt (style guide + validated unit facts). No exact address, no personal data, no
  agent identity. API keys / cloud credentials stay server-side.
- Vendor -> backend: generated text only; Zod-validated and content-checked before it reaches the client.
- Backend -> client: draft text plus flags, rendered as plain text. Logs keep counts and timings only, never prompts
  with PII or agent identity.

**Changes for the 40k-unit multi-country rollout**

- Per-country style guide config (language, brand voice, local content rules) selected by the prompt builder from the
  listing's country.
- Per-country region: LLMProvider routed to an in-region Bedrock/Vertex endpoint to meet data-residency rules.
- Caching: prompt caching of the static style-guide prefix to cut cost and latency.
- Rate limiting per agent and per country at the API route, plus backoff on vendor quota limits.

## ADR-1 (Architecture Decision Record): Overall structure

- **Context:** 2.5h slice; pilot for 10-20 agents, later 40k units multi-country; team of 3-4. Load: even rewriting all
  40k units in a year is ~110 generations/day; the real bottleneck is LLM vendor rate limits, not our app.
- **Options:** (a) plain monolith; (b) modular monolith: Next.js with layered `src/`; (c) separate services: React +
  Node/Express API, or microservices.
- **Rejected (a):** no layer boundaries; LLM calls tangled with logic, hard to swap or test.
- **Rejected (c):** two deploys, CORS, a network contract; overkill for 3-4 devs and a 10-20 agent pilot.
- **Decision:** (b) modular monolith.
- **Pros:** one deploy, one command to run, no CORS, fastest to build.
- **Cons:** UI and API scale together; layer boundaries enforced by convention (CLAUDE.md, review), not by the build (
  lint import rule later); LLM calls can take 10-30s, so check serverless request time limits when choosing hosting, or
  use streaming.
- **Exit path:** `services/` and `domain/` have no Next.js imports, so they can move to a separate Node service if a
  mobile app or other clients appear.

## ADR-2 (Architecture Decision Record): LLM provider integration

- **Context:** compliance may require in-region hosting; vendor not chosen yet; tests must not call a real API.
- **Options:** (a) vendor SDK called directly in the service; (b) multi-provider framework (LangChain / Vercel AI SDK);
  (c) own narrow `LLMProvider` interface in `domain/` with adapters in `integrations/`, chosen in
  `src/server/container.ts` by env `LLM_PROVIDER`.
- **Rejected (a)/(b):** (a) ties services to one vendor SDK and needs network mocks in tests; (b) heavy dependency and
  abstraction for a single call, lags behind vendor features.
- **Decision:** (c).
- **Cons:** lowest common denominator: vendor features (prompt caching, structured output) must be added to the
  interface on purpose; switching vendor still changes output quality, so prompts and checks must be re-evaluated.
- **Rollout:** adapter chosen per country for data residency; fallback provider on outage or rate limits.

## ADR-3 (Architecture Decision Record): Data sent to the LLM vendor

- **Context:** compliance concern about external AI vendors; GDPR; possible data-residency rule.
- **Options:** (a) send everything, rely on DPA and zero retention; (b) free-text input plus PII redaction; (c) allow-list
  input: structured form, Zod schema in `domain/` accepts only approved fields, neighbourhood instead of exact address, no free-text field.
- **Rejected:** (a) data still leaves our perimeter, legal not technical control; (b) redaction is never 100%, names in
  free text slip through.
- **Decision:** (c), with DPA + zero retention as a second layer and in-region provider if required.
- **Cons:** no free-text notes, so descriptions may be less rich; neighbourhood loses location selling points; allow-list
  must be maintained per country.

## Design patterns

| Pattern                                        |                   Where                   | Why                                                                                                 |
|------------------------------------------------|:-----------------------------------------:|-----------------------------------------------------------------------------------------------------|
| Adapter                                        | `LLMProvider` adapters in `integrations/` | swap vendor without touching services                                                               |
| Dependency Injection + Composition Root        |         `src/server/container.ts`         | services get `LLMProvider` injected; tests inject `MockProvider`                                    |
| Validation at trust boundaries                 |         Zod schemas in `domain/`          | untrusted input and LLM output never reach logic or UI unchecked                                    |
| Layered architecture — one-way dependencies    |               `src/` layers               | `services/`, `domain/` stay framework-free (see ADR-1 exit path)                                    |
| Not used: Repository                           |                     -                     | listings are static JSON in the slice, form input in the pilot; add it when a real database appears |
| Not used: Builder/Template classes for prompts |                     -                     | a plain `buildPrompt(facts, styleGuide)` function is enough and easy to test                        |

## Cross-cutting concerns

| Concern                  | Approach                                                                                                                                                                                                                      |
|--------------------------|-------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|
| Privacy & compliance     | Allow-list input (ADR-3), no PII to vendor, logs without PII; in-region provider if residency required; DPA + zero retention.                                                                                                 |
| AI risks                 | Injection: short structured fields, facts as data, output checks, human review. Hallucination: flag claims not in input. Voice: versioned style guide. Quality: flag rate, edit distance, 20-30 golden set per prompt change. |
| Cost, performance, scale | Prompt caching of style-guide prefix; rate limit per agent; timeout + one retry; fallback provider (ADR-2); per-country style guide and region.                                                                               |
| Observability            | Log request id, latency, tokens, cost, flag counts, provider; never prompts with PII. Alert on error rate and cost spikes.                                                                                                    |

## Team & delivery

- 4 devs: (1) UI/form + mobile; (2) API, validation, PII guard; (3) LLM adapters, prompts, golden set; (4) SSO, hosting, observability.
- Build first: `LLMProvider` interface + `MockProvider` and the Zod schemas.
- With stable contracts in place, all four work in parallel from day one.
