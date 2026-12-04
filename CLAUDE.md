# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
npm run dev             # Start development server on http://localhost:3000
npm run build           # Production build (needs a reachable MongoDB — the homepage is prerendered)
npm run start           # Start production server
npm run lint            # ESLint
npm run reset-password  # node scripts/reset-admin-password.cjs <username> <new-password>
```

**First-time setup:**
```bash
npm install
# Copy .env.example to .env.local and fill in values
# Seed the DB (dev only, requires an admin login cookie): POST http://localhost:3000/api/seed
```

## Architecture

### Tech Stack
- **Next.js 15** App Router, TypeScript
- **MongoDB + Mongoose 8** — all content stored as documents
- **Tailwind CSS 3** with `darkMode: ['class']` for shadcn/ui compatibility
- **shadcn/ui** — manually implemented in `components/ui/` (no CLI available)
- **Framer Motion** — scroll-reveal animations and hover effects
- **next-themes** — dark/light toggle via `ThemeProvider`
- **Custom LanguageContext** — EN/AR toggle with `t(en, ar)` helper, persisted to localStorage
- **jose** — JWT in HTTP-only cookie `portfolio_admin_token` (Edge-compatible)
- **@vercel/blob** — media storage in production (local `public/uploads/` in development)
- **@dnd-kit** — drag-to-reorder in the admin (admin-only, never imported by public components)

### Directory Layout

```
app/
  layout.tsx              # Root layout: Providers, Inter/Cairo fonts, theme settings, GA (validated ID)
  page.tsx                # Public portfolio (server component, ISR revalidate=3600)
  globals.css             # CSS variables (light/dark), .glass, .gradient-text utilities
  icon.tsx, opengraph-image.tsx, robots.ts, sitemap.ts, not-found.tsx
  admin/
    AdminShell.tsx        # Client wrapper — sidebar only outside /admin/login
    layout.tsx            # Admin layout (delegates to AdminShell, noindex metadata)
    login/page.tsx
    page.tsx              # Dashboard with stats (dynamic)
    profile/              # Profile singleton (hero, about, contact, social, CV)
    projects/             # CRUD + homepage order (dnd-kit)
    category-groups/      # Project category groups
    experience/, education/, certifications/
    skills/               # Skills with levels, drag-to-reorder per category
    skill-categories/     # Skill categories (slug renames cascade to skills)
    media/                # Media library (Blob in production)
    github/               # Fetch GitHub repos and import as projects
    theme/                # Theme presets (ThemeSettings singleton)
    settings/             # SEO, theme defaults, analytics, footer, sections, admin credentials
    messages/             # Contact form submissions
  api/
    auth/{login,logout,credentials}/route.ts
    profile/route.ts            # GET + PUT singleton (auth)
    settings/route.ts           # GET + PUT singleton (auth)
    theme-settings/route.ts     # GET + PUT singleton (auth)
    projects, experience, education, certifications, skills,
    skill-categories, category-groups/route.ts + [id]/   # list/create + item GET/PUT/DELETE
    {certifications,education,skills,skill-categories,category-groups}/reorder/route.ts
    upload/route.ts             # Upload (auth, 4 MB, type + file-signature check)
    media/route.ts              # List/delete uploads (auth)
    download-cv/route.ts        # Streams the profile CV with a friendly filename
    github/route.ts             # Proxy to GitHub API (auth)
    contact/route.ts            # Public contact form (honeypot + per-IP rate limit)
    messages/route.ts           # Read/mark/delete messages (auth)
    seed/route.ts               # Dev-only: clears + re-seeds all data

components/
  Navbar.tsx, Footer.tsx, ScrollToTop.tsx
  SectionWrapper.tsx      # Framer Motion scroll-reveal wrapper
  sections/               # Hero, About, Skills, Experience, Projects, Certifications,
                          # EducationSection, Contact — all client components (use t())
  providers/Providers.tsx # MotionConfig + ThemeProvider + LanguageProvider + Toaster
  admin/                  # Sidebar, FileUploadField, DashboardQuickActions,
                          # form-fields.tsx (shared F/T/CheckF inputs)
  ui/                     # shadcn/ui components (badge, button, input, label, textarea, toast)

contexts/LanguageContext.tsx  # language, toggleLanguage, isRTL, t(en, ar)
hooks/use-toast.ts            # Toast state manager
lib/
  mongodb.ts              # Mongoose singleton (default export connectDB)
  auth.ts                 # createToken / verifyToken (jose), cookie options
  apiAuth.ts              # requireAuth() / getAuthContext() for route handlers
  admin-credentials.ts    # bcrypt login, lockout, credential updates
  security.ts             # sanitizeString/sanitizeInput, readSanitizedJsonObject, getRequestIp
  api-error.ts            # Maps errors to safe client messages (5xx details are only logged)
  revalidate.ts           # revalidatePublicSite(), saveOrderByIds() (bulk reorder)
  contact-rate-limit.ts   # Per-IP contact limits (ContactRateLimit collection, TTL)
  audit-log.ts            # Writes AuditLog entries for admin actions
  analytics.ts            # Google Analytics ID validation
  upload-limits.ts        # Shared upload size limit (client + server)
  env.ts                  # JWT_SECRET access (dev fallback, short-secret warning)
  seo.ts                  # buildMetadata(), siteUrl()
  icon-map.ts             # Lucide icons selectable for skill categories
  content/                # Data types + server helpers (profile, project, skills, theme…)
  utils.ts                # cn(), slugify(), canOptimizeImage(), formatCertDate()
models/                   # Profile, SiteSettings, ThemeSettings, Project, CategoryGroup,
                          # Experience, Education, Certification, Skill, SkillCategory,
                          # Message, ContactRateLimit, AdminCredential, AuditLog
middleware.ts             # Edge JWT guard — protects /admin/** except /admin/login
next.config.ts            # Blob image host, security headers, CSP (Report-Only)
```

### Authentication Flow
- Credentials stored in MongoDB `AdminCredential` collection (not env vars); bcrypt hashes
- Login → JWT in HTTP-only cookie `portfolio_admin_token` (7-day expiry, sameSite strict)
- 5 failed logins within 10 min lock the account for 15 min
- `middleware.ts` (Edge) guards `/admin/**`; API write routes and `?admin=true` reads call `requireAuth(req)`

### Bilingual Content Pattern
All content models store bilingual fields as `fieldEn` / `fieldAr`. The `LanguageProvider` wraps the app in a `<div dir="rtl/ltr">` and exposes `t(en, ar)` — components use this to render the appropriate string. Arabic font (Cairo) is applied via `[dir="rtl"]` CSS selector in `globals.css`. Use logical Tailwind classes (`ps-*`, `ms-*`, `text-start`) so RTL works.

### Singleton Documents (Profile, SiteSettings, ThemeSettings)
These use `findOneAndUpdate({}, data, { upsert: true, new: true })` to ensure only one document exists. GET routes create an empty document on first access.

### Public Portfolio Data Flow
`app/page.tsx` is a server component with ISR (`revalidate = 3600`). It calls `connectDB()` and queries models directly; CMS writes call `revalidatePublicSite()` so changes appear immediately. Results are serialized with `JSON.parse(JSON.stringify(...))`. In production a DB error is re-thrown so ISR keeps serving the last good page (so `npm run build` fails without a DB).

### Admin Pages
All client components. Fetch via `useEffect → REST API`. Forms use local state + modal pattern. Admin queries use `?admin=true` to bypass `visible: true` filters.

## Environment Variables

| Variable | Required | Description |
|---|---|---|
| `MONGODB_URI` | Yes | MongoDB connection string |
| `JWT_SECRET` | Yes (prod) | `openssl rand -base64 32` (≥ 32 chars; a shorter one logs a warning) |
| `NEXT_PUBLIC_APP_URL` | Recommended | Public base URL for canonical/OG/sitemap/robots |
| `GITHUB_USERNAME` | No | GitHub username for the admin repo import (no default — the route returns 400 if unset) |
| `GITHUB_TOKEN` | No | GitHub personal access token for higher API rate limits |
| `BLOB_READ_WRITE_TOKEN` | Vercel only | Auto-set when a Blob store is linked in Vercel Project Settings |

## Key Patterns

- **Mongoose singleton**: `lib/mongodb.ts` caches on `global._mongooseCache`
- **Next.js 15 async params**: Always `const { id } = await params` in route handlers
- **Request bodies**: use `readSanitizedJsonObject()` — it strips control chars, `$`/dotted keys and `_id`/`__v`/timestamps
- **Errors**: use `getApiErrorDetails()`; never return raw 5xx error messages
- **Skill levels**: `SKILL_LEVEL_VALUES` in `models/Skill.ts` maps level names to numeric % values
- **Slugs**: Projects auto-generate via `slugify(titleEn)`; skills/projects reference their category by slug
- **Images**: `next/image` only optimizes local paths and the Blob host; use `canOptimizeImage()` for `unoptimized`
- **Skills section** (`components/sections/Skills.tsx`): layout and card/pill clamping logic are final — don't change them

## Seeding

```bash
curl -X POST http://localhost:3000/api/seed   # with the admin cookie
```

Clears and re-inserts: Profile, SiteSettings, ThemeSettings, Education (1), Experience (1), Skill categories (6), Skills (31), Certifications (4), Projects (5), Category groups. Blocked in production (403).
