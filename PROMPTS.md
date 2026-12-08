# Prompting log

## 1. CLAUDE.md: encode architecture before any code

**Goal:** give the agent my stack and layer rules up front, so generated code follows them.

**Prompt:**

```
Create CLAUDE.md for this project. Decisions:
- Take-home task, 2.5h budget: thin vertical slice, no over-engineering.
- Stack: Next.js App Router, TypeScript strict, Zod, Vitest, Anthropic SDK.
- Layers in src/: app (UI + API routes) -> services -> domain; integrations implement domain interfaces.
- LLMProvider interface in domain, AnthropicProvider and MockProvider in integrations.
- API key server-only, from .env.local (git-ignored). UI never calls the LLM directly.
- Validate user input and LLM output with Zod. Never render AI output as raw HTML.
- Before any multi-file change, show a plan first.
- Comments and commit messages: short technical English.
Keep it under 40 lines.
```

**Result:** concise CLAUDE.md with layers, dependency direction, security and testing rules. No extra tools added.

**Review:** accepted, but found a gap (see #2).

## 2. Correction: missing composition root

**Goal:** fix a contradiction in the generated rules.

**Problem:** rules said app -> services only, services -> domain only. So no layer was allowed to import integrations/,
yet something must create AnthropicProvider. The agent would break the rule in a random place, most likely inside a
service.

**Prompt:**

```
Update CLAUDE.md:
  1. Add src/server/container.ts as the only composition root: the only place allowed to import integrations/. It picks the provider by env LLM_PROVIDER (anthropic | mock) and injects LLMProvider into services. API routes get services from the container.
  2. Add "Verification": after every change run npx tsc --noEmit and npm test; fix failures before reporting done.
  3. Add "Dependencies": exact versions only (no ^ or ~), commit the lockfile, ask before adding any new package.
  4. Model name comes from env ANTHROPIC_MODEL, never hardcoded.
     Keep the file short.
```

**Result:** Agent added all four rules; file grew to 39 lines.

**Review:** one explicit composition root keeps services provider-agnostic and makes the provider swappable via env (
ADR-2). Also added verification, pinned dependencies and model name from env.

## 3. Part A: interview first, then correct the agent

**Goal:** draft the Part A requirements from my decisions, not from generic assumptions.

**Problem:** I first gave the agent only the business brief. It said "the brief doesn't say what Part A must contain, so
I'll assume…" and interviewed me without the required structure.

**Prompt (after adding the Part A spec to docs/brief.md):**

```
I added the Part A requirements to docs/brief.md. Re-read it.
Change metrics: primary = time per description (A) and adoption (B); D is a guardrail.
Now write docs/requirements.md, max 1 page, following the Part A structure exactly:
- Turn your 8 questions into 6-8 stakeholder questions grouped by Leasing, Marketing, Compliance, IT; mark the 2 that most change the design.
- My answers become the Assumptions section.
- Rough 6-week plan in 4-6 lines.
Show the draft before saving.
```

**Result:** a complete 1-page draft, plus a list of things the agent decided on its own (starred questions, new IT
question, target numbers).

**Review:**

- Accepted the agent's pushback on metrics: safety alone does not show time saved, which is the actual problem in the
  brief.
- Rejected its safety guardrail "<5% of drafts flagged": a flag means the check worked, so flag rate measures model
  quality, not safety. Changed to "0 personal data sent, 0 published descriptions with an unresolved flag".
- Marked the agent's invented targets (-50%, >=70%) as "proposed, confirm with Leasing".


