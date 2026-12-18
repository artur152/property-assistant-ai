# Architecture

## System diagram

Pilot target; slice implements Anthropic.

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

- Client -> IdP/backend: IdP authenticates agents and issues SSO tokens; backend checks signature and expiry. Form sends structured unit facts and neighbourhood, validated and PII-guarded before use.
- Backend -> vendor: prompt contains style guide and validated facts only; excludes exact address, personal data, and agent identity. Credentials stay server-side.
- Vendor -> client/logs: generated text is Zod-validated and content-checked; client gets plain-text draft + flags. Logs keep counts/timings only, never prompts with PII or agent identity.

**Changes for the 40k-unit multi-country rollout**

- Select per-country style guide (language, voice, local rules) from listing country.
- Route to in-region Bedrock/Vertex for residency.
- Cache static style-guide prefix to cut cost and latency.
- Rate-limit per agent/country at API; back off on vendor quota limits.

## ADR-1 (Architecture Decision Record): Overall structure

- **Context:** 2.5h slice; 10-20-agent pilot, 40k units across countries; 3-4 devs. Rewriting 40k/year is ~110 generations/day; vendor rate limits, not the app, are the bottleneck.
- **Options:** (a) plain monolith; (b) modular monolith: layered Next.js `src/`; (c) separate services: React + Node/Express API, or microservices.
- **Rejected (a):** no layer boundaries; LLM calls tangled with logic, hard to swap or test.
- **Rejected (c):** two deploys, CORS, network contract; overkill for 3-4 devs and 10-20 agents.
- **Decision:** (b) modular monolith.
- **Pros:** one deploy/command, no CORS, fastest to build.
- **Cons:** UI/API scale together; boundaries rely on convention (CLAUDE.md, review), not build (lint import rule later). LLM calls take 10-30s; check hosting request limits or use streaming.
- **Exit path:** `services/` and `domain/` have no Next.js imports; move them to Node if mobile or other clients appear.

## ADR-2 (Architecture Decision Record): LLM provider integration

- **Context:** in-region hosting may be required; vendor undecided; tests must not call real APIs.
- **Options:** (a) call vendor SDK in service; (b) multi-provider framework (LangChain / Vercel AI SDK); (c) own narrow `LLMProvider` interface in `domain/`, adapters in `integrations/`, selected in `src/server/container.ts` by `LLM_PROVIDER`.
- **Rejected (a)/(b):** (a) couples services to one SDK and needs network test mocks; (b) adds heavy abstraction for one call and lags vendor features.
- **Decision:** (c).
- **Cons:** lowest common denominator; add vendor features (prompt caching, structured output) deliberately to interface. Vendor switches affect output quality; re-evaluate prompts and checks.
- **Rollout:** choose adapter per country for residency; fallback on outage or rate limits.

## ADR-3 (Architecture Decision Record): Data sent to the LLM vendor

- **Context:** external AI compliance, GDPR, possible residency rule.
- **Options:** (a) send everything, rely on DPA/zero retention; (b) free text + PII redaction; (c) allow-list structured form via `domain/` Zod schema, approved fields only, neighbourhood not exact address, no free text.
- **Rejected:** (a) data leaves perimeter; legal, not technical, control. (b) redaction is never 100%; names can slip through free text.
- **Decision:** (c), plus DPA and zero retention always; in-region provider if residency is required.
- **Cons:** no free-text notes may reduce description richness; neighbourhood loses location selling points; maintain allow-list per country.

## Design patterns

| Pattern | Where | Why |
|---|---|---|
| Adapter | `LLMProvider` adapters in `integrations/` | Swap vendors without changing services. |
| Dependency Injection + Composition Root | `src/server/container.ts` | Inject `LLMProvider`; tests inject `MockProvider`. |
| Validation at trust boundaries | Zod schemas in `domain/` | Check untrusted input and LLM output before use. |
| Layered architecture — one-way dependencies | `src/` layers | `services/` and `domain/` stay framework-free (ADR-1). |
| Not used: Repository | — | Listings are static JSON; add repository with a real database. |
| Not used: prompt Builder/Template classes | — | `buildPrompt(facts, styleGuide)` is enough and testable. |

## Cross-cutting concerns

| Concern | Approach |
|---|---|
| Privacy & compliance | Allow-list input (ADR-3); no PII to vendor/logs; DPA + zero retention always; in-region provider if residency required. |
| AI risks: injection | Short structured fields; facts as data; output checks; human review. |
| AI risks: hallucination | Flag claims not supported by input. |
| AI risks: voice | Use a versioned style guide. |
| AI risks: quality | Track flag rate/edit distance; 20-30 golden cases per prompt change. |
| Cost, performance, scale | Cache style prefix; rate-limit agents; timeout + one retry; fallback (ADR-2); configure by country. |
| Observability | Log request ID, latency, tokens, cost, flags, provider; never prompts with PII. Alert on error/cost spikes. |

## Team & delivery

- 4 devs: (1) UI/form + mobile; (2) API, validation, PII guard; (3) LLM adapters, prompts, golden set; (4) SSO, hosting, observability.
- Build first: `LLMProvider` interface, `MockProvider`, and Zod schemas.
- Stable contracts enable parallel work from day one.
