# Uniwings Admin App

Back office for the Uniwings team: review and approve courses, verify tutors and
their qualifications, handle problem reports and feedback, and manage home page
content. Only `ADMIN` accounts can sign in.

A standalone Next.js app (App Router, next-intl, Tailwind CSS v4), split out of
the `FE` monorepo. The UI kit, API client, translations and shared helpers live
in `src/`.

## Run locally

```sh
pnpm install
cp .env.example .env.local   # points at the local API on http://localhost:3000
pnpm dev                     # http://localhost:5175
```

## Checks

```sh
pnpm check   # format, lint, typecheck, test
pnpm build
```

## API types

```sh
pnpm api:sync       # copy the API's OpenAPI document into openapi/openapi.json
pnpm api:generate   # rebuild src/api/core/generated/schema.ts from it
```

## Layout

| Folder           | What is in it                                                 |
| ---------------- | ------------------------------------------------------------- |
| `src/app`        | Routes (`[locale]` segment: English at `/`, Sinhala at `/si`) |
| `src/components` | Admin screens                                                 |
| `src/api/core`   | Typed API client and React provider                           |
| `src/ui`         | UI kit: components, styles, `cn`                              |
| `src/shared`     | Shared components and helpers                                 |
| `src/i18n`       | Routing, navigation and the English/Sinhala messages          |
| `src/config`     | Brand and environment settings                                |

## Hosting (Vercel)

Set `NEXT_PUBLIC_API_URL` (hosted API), `NEXT_PUBLIC_APP_URL` (this app's address)
and `NEXT_PUBLIC_ENABLE_MOCKS=false`. Sign-in uses a `SameSite=Strict` cookie, so the
app and the API must share a parent domain (for example `admin.uniwings.lk` and
`api.uniwings.lk`), and the API must allow this app's origin.
