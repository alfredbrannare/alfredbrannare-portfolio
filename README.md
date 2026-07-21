# Alfred Brännare — Portfolio

A full-stack personal developer portfolio for **Alfred Brännare**, a system developer specializing in Java and JavaScript. The site presents an animated hero, a skills showcase, a projects timeline, and a contact form — with a self-hosted admin CMS so the project and skill content is managed through the site itself rather than hardcoded.

It's a monorepo with a **Next.js** frontend and a **Spring Boot** backend, tied together as a pnpm workspace.

## Tech stack

**Frontend** (`frontend/`)

- Next.js 16 (App Router, React 19) + TypeScript
- Tailwind CSS v4, shadcn/ui built on Base UI, `lucide-react`
- TanStack Query for data fetching, `next-themes` for dark mode, `sonner` for toasts
- anime.js v4 for SVG line-drawing and scroll-driven animations

**Backend** (`backend/`)

- Spring Boot 4 on Java 25 (Spring Web MVC, Data JPA, Validation, Actuator)
- PostgreSQL with Flyway migrations
- Spring Security + OAuth2 client (GitHub login), MapStruct, Lombok
- AWS S3 SDK v2 against Cloudflare R2 for image storage
- Testcontainers (Postgres, LocalStack) for integration tests

## Features

- **Home** (`/`) — single-page composition of Hero → Skills → Projects → Contact.
- **Hero** — an animated, single-stroke SVG line-drawing of a self-portrait that draws itself on load (anime.js `createDrawable` + staggered strokes).
- **Skills** — tabbed grid of tech-stack icons grouped by type, served from the backend.
- **Projects** — a scroll-synced timeline of recent projects on the home page, plus a full grid at `/projects`. Each card has a cover-image lightbox, expandable description, tech-stack chips, and source / live-demo links.
- **Contact** — a form that posts directly to [Web3Forms](https://web3forms.com/), plus GitHub and LinkedIn links.
- **Admin CMS** (`/admin`) — GitHub-OAuth-gated (restricted to a single owner email) CRUD for projects and skills, including image upload to R2 and a live icon picker sourced from the DevIcon and Simple Icons CDN indexes.

## Project structure

```
alfredbrannare-portfolio/
├── frontend/        Next.js app (pnpm workspace package)
│   └── src/
│       ├── app/           App Router pages: /, /admin, /projects
│       ├── components/    shared + shadcn/ui primitives
│       └── features/      auth, contact, hero, project, skill
├── backend/         Spring Boot app (Maven, standalone)
│   └── src/main/java/se/alfredbrannare/backend/
│       ├── project/       CRUD for portfolio projects
│       ├── skill/         CRUD for skills
│       ├── security/      GitHub OAuth2, /api/me, /api/csrf
│       ├── storage/       R2 (S3-compatible) uploads
│       └── common/        global exception handling
│       └── resources/db/migration/   Flyway migrations
├── docker-compose.yml     local Postgres 18
└── pnpm-workspace.yaml
```

## Getting started

### Prerequisites

- Node.js 22+ and [pnpm](https://pnpm.io/) 10
- JDK 25
- Docker (for the local Postgres database)

### 1. Database

```bash
docker compose up db     # starts postgres:18 on :5432
```

Requires a root `.env` with `POSTGRES_DB`, `POSTGRES_USER`, `POSTGRES_PASSWORD`, and (for admin login) `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET`, `ALLOWED_GITHUB_LOGIN`.

### 2. Backend

```bash
cd backend
./mvnw spring-boot:run    # http://localhost:8080
```

Configuration is read from `backend/src/main/resources/application.properties` (env vars with localhost defaults). Required, without defaults:

- `SPRING_SECURITY_OAUTH2_CLIENT_REGISTRATION_GITHUB_CLIENT_ID` / `..._CLIENT_SECRET` — GitHub OAuth app
- `APP_ADMIN_EMAIL` — the single GitHub-verified email allowed into `/admin`
- `R2_ENDPOINT`, `R2_ACCESS_KEY`, `R2_SECRET_KEY`, `R2_BUCKET`, `R2_PUBLIC_BASE`, `R2_REGION` — Cloudflare R2 storage

Optional: `SPRING_DATASOURCE_URL/USERNAME/PASSWORD`, `PORT` (8080), `APP_FRONTEND_URL` (`http://localhost:3000`).

### 3. Frontend

```bash
pnpm install            # from repo root (workspace install)
cd frontend
pnpm dev                # http://localhost:3000
```

Requires `frontend/.env.local` with:

- `NEXT_PUBLIC_WEB3FORMS_ACCESS_KEY` — contact form
- `NEXT_PUBLIC_OAUTH_LOGIN_URL` — backend GitHub login URL

## Common commands

**Frontend** (from `frontend/`)

| Command | Description |
| --- | --- |
| `pnpm dev` | Start the dev server |
| `pnpm build` | Production build |
| `pnpm start` | Serve the production build |
| `pnpm lint` | Run ESLint |
| `pnpm format` / `pnpm format:check` | Prettier write / check |

**Backend** (from `backend/`)

| Command | Description |
| --- | --- |
| `./mvnw spring-boot:run` | Run the dev server |
| `./mvnw verify` | Build and run tests |
| `./mvnw spotless:apply` / `spotless:check` | Format Java / check formatting |

## Tooling

- **Formatting** — Prettier (frontend), Spotless with google-java-format (backend).
- **Pre-commit hooks** — Husky + lint-staged run Prettier on staged frontend files; the Maven build hook additionally runs Spotless on the backend.
- **CI** — GitHub Actions (`.github/workflows/ci.yml`) runs `./mvnw verify` + `spotless:check` for the backend and `pnpm format:check` for the frontend on PRs and pushes to `main`.

## License

No license file is currently present in the repository.
