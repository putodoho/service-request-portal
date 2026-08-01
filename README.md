# Customer Service Request Portal

Responsive SPA (React + TypeScript) for managing customer service requests,
built for the SDO Moçambique Web Developer technical challenge.

> Status: Day 0 scaffold — architecture, tooling and CI in place; features in progress.

## Solution overview

<!-- TODO: 2-3 paragraphs once features land: what the app does, main flows. -->

The visual design was prototyped with AI assistance (see
`docs/design-reference.png`) and is implemented manually in React/TypeScript.
All architecture, data-layer, auth and testing decisions are my own.

## Technology and library choices

| Choice                                | Why                                                                                                             |
| ------------------------------------- | --------------------------------------------------------------------------------------------------------------- |
| Vite + React 19 + TypeScript (strict) | Fast dev loop; SPA per requirements; strict TS catches contract misuse                                          |
| TypeScript 5.9 (pinned)               | `openapi-typescript` peer range is `^5.x`; pinning avoids a forced resolution                                   |
| React Router                          | Client-side routing requirement                                                                                 |
| TanStack Query                        | Server-state cache, loading/error states, invalidation after mutations                                          |
| openapi-typescript                    | Types generated from `api/openapi.yaml` — the OAS3 contract is the single source of truth                       |
| MSW (Mock Service Worker)             | API mocking at the network level; same mocks serve dev and tests                                                |
| Vitest + Testing Library              | Fast, Vite-native test runner; user-centric component tests                                                     |
| oxlint + Prettier                     | Linting and consistent formatting (oxlint ships with the Vite template and is significantly faster than ESLint) |

<!-- TODO when added: OIDC library, form/validation (React Hook Form + Zod), styling -->

## Architecture summary

```
api/openapi.yaml          # The API contract (source of truth)
src/
  app/                    # Router, providers, layout shell
  features/
    auth/                 # OIDC integration, route guards
    requests/             # List, detail, create, status transitions
  shared/                 # API client, UI components, utils
  mocks/                  # MSW handlers + seed data
  types/
    api.ts                # GENERATED from the contract (npm run generate:api)
    domain.ts             # Friendly aliases over the generated types
  test/                   # Test setup
```

Feature-based structure: each feature owns its pages, components and hooks.
`src/types/api.ts` is never edited by hand — regenerate with `npm run generate:api`.

## Local setup

```bash
npm ci
cp .env.example .env
npm run dev
```

## OIDC provider configuration

<!-- TODO: Keycloak docker-compose + realm import instructions -->

## Environment variables

See `.env.example`. No real credentials are committed.

## API mocking approach

<!-- TODO: MSW worker in dev, server in tests; seed data; error simulation -->

## Commands

```bash
npm run dev            # Dev server
npm run lint           # oxlint
npm run format:check   # Prettier
npm run typecheck      # tsc
npm test               # Vitest (single run)
npm run build          # Type check + production build
npm run generate:api   # Regenerate types from api/openapi.yaml
```

## Testing strategy

<!-- TODO: expand. Current: unit tests for the status state machine. -->

## GitHub Actions workflow

`.github/workflows/ci.yml` runs on every push/PR: install → lint → format
check → typecheck → tests → build, uploading the production bundle as an
artifact. `main` is kept green at all times.

## Security and accessibility considerations

<!-- TODO -->

## Known limitations

<!-- TODO -->
