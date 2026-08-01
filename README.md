# Customer Service Request Portal

A responsive Single-Page Application built with React and TypeScript for managing customer service requests, developed for the SDO Moçambique Web Developer technical challenge.

## 📝 About the Documentation

The comments throughout the codebase and this README were 
structured and formatted with the help of an AI tool.

All technical content, architecture decisions, project context, 
and domain knowledge were provided by me. The AI was used 
solely as an organisation and formatting tool, taking my 
notes and instructions and turning them into a clear, 
consistent and readable structure.

The code, logic, and technical decisions are entirely 
my own work.

## Solution overview

The application lets an authenticated user list, search, filter, sort and paginate service requests, view the detail of a single request, create new requests and move a request forward through its lifecycle. All data interaction follows the contract defined in `api/openapi.yaml`, including the less obvious parts of it: optimistic concurrency control through the `version` field, validated status transitions and RFC 7807 (`problem+json`) error responses.

There is no production backend. The data layer is served by a mock built with Mock Service Worker (MSW), implementing the full contract, including pagination, filtering, validation, concurrency conflicts and status transitions. The same mock powers both the development environment and the test suite, so the application is built and tested against one consistent behaviour rather than two. More detail is given in the API mocking section below.

Authentication is handled through an OpenID Connect provider (Keycloak, shipped with a `docker-compose.yml` for local development), with route protection, access token retrieval and explicit handling of an expired session.

The visual design was prototyped with the help of artificial intelligence (see `docs/design-reference.png`) and reviewed manually against the API contract before implementation. That review corrected three points where the generated design diverged from the contract: a field that has no equivalent in the schema, a closed dropdown where the contract requires free text, and raw status enum values shown instead of readable labels. All architecture, data layer, authentication and testing decisions are my own.

## Technology and library choices

Vite, React 19 and TypeScript in strict mode: a fast development loop, a Single Page Application as required, and a strict type checker that reduces the risk of misusing the contract.

React Router: the client side routing solution required by the challenge.

TanStack Query: server state management, covering caching, invalidation after mutations, and loading and error states without repeated manual logic.

openapi-typescript: generates types directly from `api/openapi.yaml`, so the OAS3 contract is the single source of truth for every type used throughout the application.

MSW, Mock Service Worker: mocks the API at the network level, with the same handlers serving the browser in development and Node during tests.

React Hook Form and Zod: client side validation for the create request form, with a schema that mirrors the exact limits defined in the contract.

react-oidc-context and oidc-client-ts: a standard, well maintained OIDC integration, handling session state, silent token renewal and route protection.

Tailwind CSS v4: utility first styling, responsive by default, with design tokens centralised in `src/index.css`.

Vitest, Testing Library and vitest-axe: a fast test runner native to Vite, tests centred on what the user observes rather than implementation detail, and automated accessibility checks.

oxlint and Prettier: linting and consistent formatting. oxlint was chosen for being significantly faster than ESLint while covering the rules that matter for React and TypeScript.

## Architecture summary

```
api/openapi.yaml          The API contract, source of truth
docker-compose.yml        Local Keycloak for development
keycloak/                 Exported realm, imported automatically
docs/                     Design reference

src/
  app/                    Router, AppShell (layout, user menu)
  features/
    auth/                 OIDC configuration, route guard, sign in screen
    requests/
      components/         Presentational components (table, cards, badges, modal)
      hooks/               Data hooks (TanStack Query) and list state (URL)
      pages/               Pages wired to routes
      statusTransitions.ts Status state machine shared between the UI and the mock
  shared/
    api/                  HTTP client, error handling (ApiError), typed endpoints
    components/           Reusable states (loading, empty, error)
    utils/                 Generic utilities (date formatting)
  mocks/                   MSW handlers, in memory database, seed data
  types/                   Contract generated types and domain aliases
```

Principles followed throughout the codebase:

The contract is the authority. Types in `src/types/domain.ts` are derived directly from the generated YAML output, with no parallel hand written data shapes.

A single source for status transitions. `statusTransitions.ts` is imported both by the UI, to decide which buttons to show, and by the mock, to validate the request, so the two halves of the application cannot drift apart.

Data and presentation stay separate. Raw contract values such as `IN_PROGRESS` or `HIGH` never reach the UI directly; the labels layer in `labels.ts` always performs that translation.

List state lives in the URL. Search, filters, sorting and pagination are stored in query parameters rather than local component state, so the browser back button, a page refresh and a shared link all produce the same result.

## Local setup instructions

Prerequisites: Node.js 22 or later, and Docker (only required for the OIDC provider).

```bash
git clone https://github.com/putodoho/service-request-portal.git
cd service-request-portal
npm install
```

To run the application against the mock data only, without real authentication:

```bash
npm run dev
```

To run the full authentication flow, start the local Keycloak first:

```bash
docker compose up -d
npm run dev
```

The application is then available at `http://localhost:5173`.

## OIDC provider configuration

The repository includes a `docker-compose.yml` that starts a Keycloak instance (image `quay.io/keycloak/keycloak:26.0`) in development mode, automatically importing the realm defined in `keycloak/realm-export.json`. No manual configuration in the admin console is required.

The imported realm includes a public client, `service-request-portal`, using PKCE with S256 and no client secret, which is appropriate for a Single Page Application; a test user, `demo` with password `demo1234`; and redirect URIs configured for `http://localhost:5173`.

The Keycloak admin console is available at `http://localhost:8080`, with username `admin` and password `admin`.

The application is designed to work with any standards compliant OpenID Connect provider, such as Auth0 or Okta, by adjusting the environment variables described below.

## Environment variable configuration

Copy `.env.example` to `.env` and adjust as needed:

```
VITE_API_BASE_URL=/api

# Commented out by default: the assumed defaults already match
# the local Keycloak realm described above.
# VITE_OIDC_AUTHORITY=http://localhost:8080/realms/service-requests
# VITE_OIDC_CLIENT_ID=service-request-portal
# VITE_OIDC_REDIRECT_URI=http://localhost:5173/requests
```

No real credentials are included in the repository; `.env.example` documents only the expected structure.

## API mocking approach

There is no production backend. The data layer is implemented with MSW, Mock Service Worker, which intercepts HTTP requests at the network level, so application code can be written exactly as if it were talking to a real API.

The mock, in `src/mocks/`, implements the full contract rather than only the success paths. It covers pagination, search by title or requester, filtering by status and priority, and sorting, following the logic described in the OpenAPI document. It validates the create request payload, including rejecting fields not defined in the schema under `additionalProperties: false`. It enforces optimistic concurrency: a status update sent with a stale `version` returns `409`, exactly as specified. It validates status transitions using the same state machine used by the UI, returning `422` for an invalid transition. Every error response follows the `application/problem+json` shape defined by RFC 7807, including a `traceId`.

The same handlers serve two contexts: `src/mocks/browser.ts`, started in development through a service worker, and `src/mocks/server.ts`, used by the test suite under Node. This removes any risk of the application being validated against a different behaviour than the one it is built with.

The seed data in `src/mocks/seed.ts` generates 45 deterministic requests, covering every combination of status and priority, spread across several pages.

Because the application is mock first by design, it is prepared to be pointed at a real implementation of the same contract in the future by adjusting only the `VITE_API_BASE_URL` variable, with no code changes required.

## Development, lint, test and build commands

```bash
npm run dev            Development server
npm run build           Production build, tsc followed by vite build
npm run preview         Preview of the production build

npm run lint             oxlint
npm run format           Prettier, writing changes
npm run format:check     Prettier, check only
npm run typecheck        Type checking with no emitted files

npm test                 Full test suite, Vitest
npm run test:watch       Test suite in watch mode

npm run generate:api     Regenerates types from api/openapi.yaml
```

## Testing strategy

The suite currently holds 63 tests across 12 files, covering three distinct levels.

Contract tests, in `src/mocks/handlers.test.ts`, exercise the MSW handlers through real fetch calls, confirming the mock faithfully honours the behaviour described in the OpenAPI document: pagination, filtering, authentication, version conflicts and invalid transitions.

Behavioural tests for each relevant page and component, written with Testing Library and centred on what the user observes rather than on implementation detail. These include the full status change flow through the confirmation modal, recovery from a concurrency conflict through the warning banner, and mapping server side validation errors onto the correct form fields.

Automated accessibility tests using vitest-axe, running the axe-core engine against the four main pages of the application, with no violations reported.

Two decisions are worth noting. Tests involving debounced search depend on asynchronous timing; the default timeout for Testing Library's asynchronous queries was raised globally in `src/test/setup.ts` to tolerate slower machines or CI runners, avoiding intermittent failures without masking genuine problems. In addition, the concurrency conflict test uses MSW's `server.use()` to temporarily override the handler for that single test, keeping test isolation intact without mutating the shared in memory database.

## GitHub Actions workflow description

The workflow in `.github/workflows/ci.yml` runs on every push to `main` and on every pull request, executing in sequence: dependency installation, lint, format check, type check, the full test suite, and a production build, with the build artifact uploaded at the end. A failure at any of these steps stops the workflow, so code with quality issues cannot reach `main` unnoticed.

## Security and accessibility considerations

Security. Authentication follows the OpenID Connect standard with PKCE, appropriate for a public application with no backend of its own to hold secrets. The access token is kept in sessionStorage rather than localStorage, limiting its persistence to the current browser tab session. Requests with a missing or expired token are identified through the API's `401` response and result in an explicit session expired screen with a clear call to action to sign in again. No credentials or secrets are included in the repository.

Accessibility. Every form field has an associated label. The status change modal implements a complete accessible dialog pattern: focus moves into the modal on open, is trapped inside it so that Tab cannot escape, the Escape key closes it, and focus returns to the element that opened it on close. Successful status changes are announced to screen readers through an aria live region, since the visual change of the badge alone is not perceivable by that assistive technology. Colour contrast for the status and priority badges was checked and adjusted to meet the minimum AA ratio of 4.5 to 1. Coverage of these aspects is verified automatically on every test suite run through axe-core, rather than relying on manual review alone.

## Known limitations

The production build produces a single bundle above 500 KB after minification. No route based code splitting has been implemented; in an application with more pages, this would be the natural next optimisation step.

The OIDC authentication flow has been validated manually against the local Keycloak described in this document, but is not yet covered by an automated end to end integration test, for example with Playwright.

Two development dependencies report warnings under npm audit. These are transitive dependencies with no impact on the production bundle; the automatic resolution suggested by npm would involve major version changes outside the scope of this challenge, so they were deliberately left unresolved.

The application is mock first by design: any real implementation of the contract described in api/openapi.yaml can be used in its place by adjusting only VITE_API_BASE_URL, with no code changes required.

The category field is accepted as free text, with suggestions offered through a datalist, faithfully reflecting the contract, which does not define a closed enum for this field.
