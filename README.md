# Smart Listing Generator

## 1. Overview

AI assistant that drafts listing descriptions in the brand voice from structured unit facts; the agent reviews, edits and publishes.
Pilot scope: one country, one language, phone-first responsive web app.
See [docs/requirements.md](docs/requirements.md).

## 2. How to run

TODO: single command to install and start.

TODO: `.env.local` setup (git-ignored, server-only):

```
# TODO: final variable list and example values
```

## 3. AI feature: Smart Listing Generator

The agent enters structured unit facts and gets a draft description in the brand voice, with automated flags for unsupported claims and
discriminatory wording.
It was chosen over prospect Q&A because the work is high-volume and repetitive, and every draft is reviewed by an agent, so the risk is low.
Q&A needs live listing data and stronger safeguards and is phase 2.

## 4. What is mocked

TODO

## 5. Architecture

See [docs/architecture.md](docs/architecture.md). TODO

## 6. OWASP Top 10:2025 self-assessment

| ID  | Category                               | Status / mitigation                                                     |
|-----|----------------------------------------|-------------------------------------------------------------------------|
| A01 | Broken Access Control                  | Not in slice: no login. Pilot: SSO check in API route                   |
| A02 | Security Misconfiguration              | Key only in .env.local (gitignored); `server-only` blocks client import |
| A03 | Software Supply Chain Failures         | Pinned versions + lockfile; AGENTS.md from `next` off                   |
| A04 | Cryptographic Failures                 | HTTPS to LLM vendor via SDK; no data stored                             |
| A05 | Injection                              | Zod allow-list input; facts as escaped JSON; output as plain text       |
| A06 | Insecure Design                        | Allow-list (ADR-3); flags advisory; human reviews before publish        |
| A07 | Authentication Failures                | Not in slice: no login. Pilot: company SSO                              |
| A08 | Software or Data Integrity Failures    | LLM output validated with Zod before use                                |
| A09 | Security Logging and Alerting Failures | 1 log line: id, status, latency, flags, error type; no text             |
| A10 | Mishandling of Exceptional Conditions  | Fixed error bodies, no stack; 10 KB body limit                          |

## 7. Prompting log

See [PROMPTS.md](PROMPTS.md).

## 8. With more time

Top 3, prioritized:

1. **Auth + rate limiting.** The slice has no login. Add company SSO check in the API route and a per-agent rate limit (cost and abuse
   control).
2. **Stronger output checks.** Keyword flags have false positives and negatives. Add a golden set of 20-30 inputs with expected flags, run
   it in CI on every prompt or model change, and add a second-model check for unsupported claims.
3. **Cost and latency.** Prompt caching for the static style-guide prefix, streaming the draft to the UI, in-region provider for data
   residency (ADR-2, ADR-3).
