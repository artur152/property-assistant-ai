# CLAUDE.md

## Context

Take-home task, 2.5h budget. Build a thin vertical slice. No over-engineering:
no extra abstractions, configs, or features beyond what the slice needs.

## Stack
Next.js (App Router), TypeScript (strict), Zod, Vitest, Anthropic SDK.
- Next.js docs for the installed version: `node_modules/next/dist/docs/`. Read them before using Next.js APIs.

## Architecture (src/)

- `app/` — UI and API routes. API routes get services from the container.
- `services/` — use-case logic. Depends on `domain/` only; receives `LLMProvider` via injection.
- `domain/` — types, Zod schemas, interfaces (e.g. `LLMProvider`). No framework or SDK imports.
- `integrations/` — implement domain interfaces: `AnthropicProvider`, `MockProvider`.
- `server/container.ts` — the only composition root and the only place allowed to import
  `integrations/`. Picks the provider by env `LLM_PROVIDER` (`anthropic` | `mock`) and injects it into services.
- Dependency direction: app -> server/container -> services -> domain <- integrations.

## Config & Security

- Server-only env in `.env.local` (git-ignored): `ANTHROPIC_API_KEY`, `ANTHROPIC_MODEL`, `LLM_PROVIDER`.
- Never expose the API key to the client. Never hardcode the model name; read `ANTHROPIC_MODEL`.
- UI never calls the LLM directly; always go through an API route.
- Validate all user input and all LLM output with Zod.
- Never render AI output as raw HTML (no `dangerouslySetInnerHTML`).

## Dependencies

- Exact versions only (no `^` or `~`). Commit the lockfile.
- Ask before adding any new package.

## Testing & Verification

- Vitest. Use `MockProvider` in tests; no real API calls.
- After every change run `npx tsc --noEmit` and `npm test`. Fix failures before reporting done.

## Workflow

- Before any multi-file change, show a plan first and wait for approval.

## Style

- Comments and commit messages: short, technical English.
- Markdown docs: no strikethrough (~~). After editing a .md file, grep it for stray markdown markers (~~, unclosed ``` or **)
  before reporting done.
