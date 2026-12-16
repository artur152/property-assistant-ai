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

| ID  | Category                               | Status / mitigation                                   |
|-----|----------------------------------------|-------------------------------------------------------|
| A01 | Broken Access Control                  | TODO                                                  |
| A02 | Security Misconfiguration              | TODO                                                  |
| A03 | Software Supply Chain Failures         | Pinned versions + lockfile; AGENTS.md from `next` off |
| A04 | Cryptographic Failures                 | TODO                                                  |
| A05 | Injection                              | TODO                                                  |
| A06 | Insecure Design                        | TODO                                                  |
| A07 | Authentication Failures                | TODO                                                  |
| A08 | Software or Data Integrity Failures    | TODO                                                  |
| A09 | Security Logging and Alerting Failures | TODO                                                  |
| A10 | Mishandling of Exceptional Conditions  | TODO                                                  |

## 7. Prompting log

See [PROMPTS.md](PROMPTS.md).

## 8. With more time

TODO: top 3, prioritized.

1. TODO
2. TODO
3. TODO
