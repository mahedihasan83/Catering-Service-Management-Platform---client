# CaterPro — Catering Service Management Platform (Client)

> **Catering, thoughtfully served.**  
> A complete, role-based front end for discovering catering packages, requesting event bookings, running a catering
> kitchen, and overseeing an entire catering marketplace — built with Next.js App Router, BetterAuth, JWT and Tailwind CSS.

This repository contains the **client application** for CaterPro. It talks to a separate Express + MongoDB API server
(contract documented in [`docs/API_CONTRACT.md`](docs/API_CONTRACT.md)). Authentication is hosted inside Next.js via
BetterAuth (`/api/auth/*`); protected API calls are authorised with a short-lived JWT sent as `Authorization: Bearer`.

## 🌐 Live URL

- **Deployed client (live):** `_Add the final deployment URL here — e.g. https://caterpro-client.vercel.app_`
- **Local development:** `http://localhost:3000`
- **Express API server:** separate repository (see [`docs/API_CONTRACT.md`](docs/API_CONTRACT.md))

> Update this section with the real Vercel/Node URL after deployment. The same URL must be set as `NEXT_PUBLIC_APP_URL`
> and `BETTER_AUTH_URL`, and registered as the Google OAuth redirect origin.

---

## ✨ What's inside

### Public site
- **Home** — editorial hero, live package search bar, how-it-works steps, featured packages, popular categories,
  testimonials and a partner call-to-action.
- **Catering packages** (`/packages`) — server-driven search, category and price filters, sorting (price, newest,
  popular), pagination, URL-synced state, wishlist heart for signed-in customers and polished skeleton/empty states.
- **Package details** (`/packages/[id]`) — cover image, pricing, full embedded menu with food categories and dish
  photos, manager business profile, rating summary, wishlist toggle, and a protected booking request CTA.
- **Booking request** (`/packages/[id]/book`) — authenticated customer flow with RHF + Zod validation, live fixed total
  estimate (`pricePerPerson × guestCount`), server-computed final total and redirect to the new booking.
- **About**, **Contact** (with validated enquiry form + FAQ) and **404 / error boundaries** designed in the same
  editorial style.
- **Floating CaterPro Assistant** — Gemini-backed chat widget (through `POST /api/ai/chat`) available for guests and
  signed-in users, with suggested prompts, loading/error states and recommended package cards.

### Authentication & security
- **BetterAuth** with MongoDB adapter: email + password and optional Google OAuth.
- **JWT plugin** — the client fetches a signed token from `GET /api/auth/token` and attaches it to every protected API
  request; Express verifies it against `GET /api/auth/jwks`.
- **Role system** (`customer` / `manager` / `admin`): new sign-ups are always `customer`; roles and `isActive` are
  `input: false` fields that cannot be self-assigned — only admins can promote users or create managers.
- **Server-side route guards** on `/dashboard/**` (session check + role layout + inactive-manager redirect to
  `/unauthorized?reason=inactive`), so refreshing or deep-linking private routes is safe.
- **Protected image upload route** (`/api/upload`) keeps the ImgBB key server-side (5 MB limit, image MIME + magic-byte
  signature validation, same-origin check, 15s upstream timeout, trusted ImgBB host check); the reusable `ImageUpload`
  component also allows pasting an image URL.
- **Hardened auth & browser defaults**: BetterAuth rate limiting on email sign-in/sign-up, production-only localhost
  trusted origins, sanitized `callbackUrl` redirects (no open redirects), JWT cache cleared on login/logout, and
  security headers (`X-Content-Type-Options`, `X-Frame-Options`, CSP frame-ancestors, `Referrer-Policy`,
  `Permissions-Policy`, HSTS, `poweredByHeader: false`) in `next.config.ts`.

### Customer dashboard (`/dashboard/customer`)
- **Overview** — greeting, five stat cards, monthly spend area chart, booking status donut, recent bookings and quick
  links.
- **Explore packages** — the same rich explorer inside the dashboard shell.
- **My bookings** — status filter tabs, paginated booking cards and refresh.
- **Booking details** — full progress tracker, event details, menu snapshot, price breakdown, payment attempts,
  manager contact card, activity timeline; cancel while `pending`; quotation PDF download; **Pay Now** only when the
  event is `completed` and unpaid; verified review form once `completed` + `paid`.
- **Payment history** — summary stats and every gateway attempt with transaction reference and status.
- **Wishlist** — saved packages with instant removal.
- **Profile** — avatar upload, personal details via `authClient.updateUser`.

### Manager dashboard (`/dashboard/manager`)
- **Overview** — revenue stats (total revenue, awaiting payment, bookings, completed events, packages…), monthly
  revenue chart, status donut, recent booking activity, completed-but-unpaid follow-up list and top packages.
- **My packages** — CRUD with embedded menu item editor (name, description, food category, optional photo), cover
  image upload, availability switch, category selector, featured flag and delete confirmation.
- **Booking requests** — searchable, status-filtered, paginated list and detail page.
- **Booking detail** — accept (optional note) / decline (required reason) pending requests; advance accepted events
  strictly `confirmed → preparation → in_progress → completed`; customer contact card; payment summary. Managers can
  never mark a booking paid.
- **Events** — month-grouped agenda with scope filters (all / upcoming / ongoing / completed).
- **Payments** — revenue summary, completed events awaiting payment and full transaction list.
- **Events** — agenda with scope filters and direct links to update event progress from the booking detail page.
- **Business profile** — public business fields (name, description, contact, address, cover image) plus personal
  details.
- **Notification bell** — live updates for new requests, confirmed events, completed-unpaid follow-ups and verified
  payments.

### Admin console (`/dashboard/admin`)
- **Overview** — platform stats, monthly revenue chart, status distribution, top packages, recent transactions and
  shortcut tiles.
- **Managers** — search, add manager dialog (creates an authorised account with credentials + business details),
  activate/deactivate with confirmation, and a detail dialog showing profile, packages and bookings.
- **Customers** — search, role filter tabs, account detail dialog with booking history and a role-change dialog
  supporting customer/manager/admin transitions (self-change blocked in UI; server protects the last admin).
- **Packages** — searchable, category/availability-filtered, paginated catalogue with visibility toggle, full edit
  dialog (including menu items), public-page link and removal.
- **Categories** — create/edit/delete dialog with cover image upload and package counts.
- **All bookings** — search + status/payment/manager/event-date-range/flagged filters, audit detail dialog (parties,
  event, payment records), and flag/unflag with a reason.
- **Transactions** — summary metrics (revenue, successful, pending, failed, refunded), a dedicated “completed events
  awaiting payment” panel, search + status tabs, paginated ledger and gateway detail dialog with copyable transaction
  ID and raw response.
- **Profile** — personal account settings.
- **Notification bell** — updates for flagged bookings, new requests, completed events awaiting payment and verified
  payments.

### Payment result pages
- `/payment/success`, `/payment/failed`, `/payment/cancel` read the gateway's query parameters and call
  `POST /api/payments/verify` server-side, then display verifying / verified / pending / failed / unconfirmed states
  with clear next actions. No payment is ever treated as successful without server verification.

### Design system
- Custom **editorial hospitality** identity: forest-pine green (`#1f4d3a`), saffron gold, warm paper cream, ink and
  terracotta accents; serif display headings (Fraunces), humanist body (Manrope) and mono details (Geist Mono).
- **Full-site light & dark mode** driven by semantic color tokens (`app/globals.css` `.dark` palette) with
  system-preference detection, persistent selection, a toggle in the public navbar, auth screens and dashboard
  top bar, and a `D` keyboard shortcut. Subtle paper-grain texture, arch imagery, generous rounded cards,
  asymmetric compositions and motion-enhanced reveals work in both themes.
- Responsive mobile / tablet / desktop layouts, accessible labels/roles, focus-visible rings, reduced-clutter forms.
- Consistent UX primitives: skeleton loaders, empty states, error-with-retry states, Sonner toasts, confirmation
  dialogs, a real notification center (accepted/rejected/quotation/payment/status updates) and friendly API error
  messages.

---

## 🧱 Tech stack

| Layer | Choice |
| --- | --- |
| Framework | Next.js 16 (App Router, React 19, TypeScript strict) |
| Styling | Tailwind CSS v4, Base UI / shadcn base-nova primitives, custom tokens & utilities in `app/globals.css` |
| Auth | BetterAuth + `@better-auth/mongo-adapter`, JWT plugin (`/api/auth/token`, `/api/auth/jwks`), Google OAuth |
| Data fetching | Typed `fetch` wrapper in `lib/api.ts` (JWT cache, single 401 retry, envelope unwrapping) + `useAsyncData` hook |
| Forms & validation | React Hook Form + Zod (`lib/validations.ts`) |
| Charts | Recharts via `components/dashboard/charts.tsx` (area trend + donut) |
| Motion | `motion` reveals, CSS keyframes, Sonner toasts |
| PDF | `jspdf` quotation generator (`lib/pdf.ts`) |
| Icons | `lucide-react` + hand-crafted brand SVGs (X, Facebook, Instagram, LinkedIn) |
| Dates & formatting | `date-fns`, BDT (`৳`) currency formatting |

### 📦 npm packages used

**Runtime dependencies** (from `package.json`): `next`, `react`, `react-dom`, `better-auth`,
`@better-auth/mongo-adapter`, `mongodb`, `@base-ui/react`, `shadcn`, `@shadcn/react`,
`class-variance-authority`, `motion`, `sonner`, `recharts`, `lucide-react`, `date-fns`, `jspdf`,
`react-hook-form`, `@hookform/resolvers`, `zod`, `next-themes`, `cmdk`, `embla-carousel-react`,
`input-otp`, `react-day-picker`, `react-resizable-panels`, `shiki`, `tw-animate-css`, `cn`.

**Dev dependencies:** `typescript`, `tailwindcss`, `@tailwindcss/postcss`, `eslint`, `eslint-config-next`,
`prettier`, `prettier-plugin-tailwindcss`, `@types/node`, `@types/react`, `@types/react-dom`.

| Package | Used for |
| --- | --- |
| `next` 16 + `react` 19 | App Router pages, route handlers, server-side auth guards |
| `better-auth` + `@better-auth/mongo-adapter` + `mongodb` | Email/password + Google auth, sessions, JWT plugin, MongoDB user storage |
| `@base-ui/react` + `shadcn` + `class-variance-authority` | Accessible dialogs, menus, sheets, buttons and dashboard primitives |
| `tailwindcss` v4 + `tw-animate-css` | Custom editorial design tokens, responsive layout, motion utilities |
| `motion` | Page/section reveal animations |
| `sonner` | Toast notifications for actions, errors and payment verification |
| `recharts` | Revenue/spending area charts and status donut charts |
| `react-hook-form` + `@hookform/resolvers` + `zod` | Client form state and schema validation |
| `lucide-react` | UI icons (plus custom SVG social/brand icons) |
| `jspdf` | Client-side quotation PDF export |
| `date-fns` | Date formatting utilities |
| `next-themes` | System-aware light/dark theme provider, toggle and persistence |

---

## 🚀 Getting started

### 1. Prerequisites
- Node.js 20+ and npm
- A MongoDB instance (local `mongodb://127.0.0.1:27017/caterpro` or MongoDB Atlas)
- The CaterPro Express API server running (default `http://localhost:5000`) — see [`docs/API_CONTRACT.md`](docs/API_CONTRACT.md)

### 2. Install & configure
```bash
npm install
cp .env.example .env.local   # or edit the existing .env
```

Fill in the variables below. Only `NEXT_PUBLIC_*` values reach the browser.

| Variable | Scope | Required | Description |
| --- | --- | --- | --- |
| `NEXT_PUBLIC_APP_URL` | Client (public) | ✅ | Public URL of this Next.js app (e.g. `http://localhost:3000`). Used for auth callbacks, uploads, metadata and PDFs. |
| `BETTER_AUTH_URL` | Server | ✅ | Base URL BetterAuth issues sessions/tokens for. Must equal the deployed client URL (no trailing slash). |
| `BETTER_AUTH_SECRET` | Server | ✅ | 32+ character random secret for signing sessions/JWTs (`openssl rand -hex 32`). |
| `MONGODB_URI` | Server | ✅ | MongoDB connection string for BetterAuth (`user`, `session`, `account`, `jwks`). If the URI has no database path (common with Atlas `mongodb+srv://…/`), the client uses **`caterpro`** — the same database as the Express API. |
| `GOOGLE_CLIENT_ID` | Server | optional | Google OAuth client ID. Google sign-in is enabled only when both Google values are present. |
| `GOOGLE_CLIENT_SECRET` | Server | optional | Google OAuth client secret. |
| `NEXT_PUBLIC_API_URL` | Client (public) | ✅ | Base URL of the Express API (no trailing slash, no `/api` suffix), e.g. `http://localhost:5000`. |
| `IMGBB_API_KEY` | Server | optional* | ImgBB API key used by `/api/upload` to host uploaded images. Without it, users can still paste image URLs. |

\* Uploads require the key; the paste-URL fallback keeps package/profile forms usable without it.

Google OAuth redirect URI to register in Google Cloud Console (for the OAuth 2.0 **Web application** client that
owns `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET`):  
`<BETTER_AUTH_URL>/api/auth/callback/google`  
For local development that is exactly `http://localhost:3000/api/auth/callback/google`.

Also add the matching origin under **Authorized JavaScript origins** (`http://localhost:3000` locally).

> **If Google shows "Error 400: redirect_uri_mismatch"** (or the login screen redirects back with
> `?error=redirect_uri_mismatch`): the OAuth client does not contain the callback URL printed above. Copy the exact
> URI into Google Cloud Console → APIs & Services → Credentials → your OAuth 2.0 Client ID → **Authorized redirect
> URIs**, save, wait a minute and retry. The app now also translates OAuth error codes (`access_denied`,
> `state_mismatch`, `redirect_uri_mismatch`, etc.) into clear messages on the login/register forms.

### 3. Run
```bash
# terminal 1 — MongoDB (if running locally), e.g. mongod --dbpath ...
# terminal 2 — Express API server (separate repo) on http://localhost:5000

npm run dev
# open http://localhost:3000
```

> **Note:** If MongoDB is not reachable, public pages still render, but sign-in / sign-up and dashboard guards that
> read the BetterAuth session will fail gracefully (`getServerSession` returns `null`) and API calls will show
> friendly error states. Start MongoDB before testing auth flows.

### 4. Create the first admin / manager
- Customers self-register at `/register` (always get the `customer` role).
- There is no public way to become a manager or admin by design. Bootstrap your first admin directly in MongoDB
  (set `user.role = "admin"` on the account you registered), then sign in and use **Admin → Managers → Add manager**
  to create authorised catering partners. Admins can also change a customer's role to **Admin** or **Manager** from
  **Admin → Customers → Role** (the UI blocks changing your own role; the server must also refuse demoting the last
  remaining admin).

---

## 📜 Scripts

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start Next.js dev server |
| `npm run build` | Production build |
| `npm start` | Serve the production build |
| `npm run lint` | ESLint |
| `npm run typecheck` | `tsc --noEmit` |
| `npm run format` | Prettier write for `**/*.{ts,tsx}` |

---

## 🗂 Project structure

```
app/
  (site)/                     Public site group (Navbar + Footer + Assistant)
    page.tsx                  Home
    packages/                 Explorer, details, booking request
    about/, contact/
    payment/{success,failed,cancel}/
    unauthorized/
    error.tsx
  (auth)/                     Login & register with split editorial shell
  dashboard/
    layout.tsx                Server session guard + DashboardShell
    page.tsx                  Role-based redirect
    {customer,manager,admin}/ Role layouts + feature pages
  api/
    auth/[...all]/route.ts    BetterAuth handler
    upload/route.ts           Session-protected ImgBB upload
  layout.tsx, globals.css, not-found.tsx, error.tsx

components/
  admin/ manager/ customer/    Dashboard feature clients
  dashboard/                   Shell, stats, charts, states, dialogs, pagination, image upload, progress
  packages/                    Explorer, details, booking request
  home/ site/ auth/ payment/ ai/
  ui/                          shadcn base-nova primitives (Base UI)

lib/
  api.ts                      Typed API client, JWT cache, upload helper
  security.ts                 Safe callback-URL sanitizer + image magic-byte detector
  auth.ts, auth-client.ts, session.ts
  validations.ts              Zod schemas shared by forms
  format.ts                   Currency, dates, status labels/styles, food categories, next-status map
  pdf.ts                      Quotation PDF generator
  site-data.ts                Static editorial content

handoff documents/
  docs/API_CONTRACT.md        Full backend contract, auth/JWT, workflows, server checklist
  .env.example                Documented environment variables
```

---

## 🔄 How the core flows work

1. **Booking request** — a signed-in customer opens a package, submits event date, type, guest count, location,
   contact phone and optional instructions. The client previews `pricePerPerson × guestCount`; the server computes and
   stores the authoritative total with `status: "pending"`, `paymentStatus: "unpaid"`.
2. **Manager review** — the manager accepts (booking becomes `confirmed`, optional note) or declines with a reason
   (`rejected`). Accepted bookings move strictly through `preparation → in_progress → completed`.
3. **Pay after service** — only once `completed` does the customer see **Pay Now** on the booking page. The server
   rejects partial/duplicate payments; it creates a gateway checkout session and redirects. On return, the result page
   calls `/api/payments/verify`; the gateway callback remains the source of truth. Paid attempts show in payment
   history; failed/cancelled attempts can be retried.
4. **Reviews** — unlock only for `completed` + `paid` bookings (one per booking), reinforcing verified feedback.
5. **Quotation PDF** — available from `confirmed` onwards; generated client-side with jsPDF from the booking snapshot.
6. **Wishlist** — customers toggle packages from cards/details; stored on the server and listed in the dashboard.
7. **AI assistant** — the floating widget posts the conversation to `POST /api/ai/chat`; the backend grounds replies
   in live packages and may return recommended package cards.

---

## 🔐 Environment & deployment notes

- **Vercel / Node hosting for this client**: set all eight variables in the project settings. `BETTER_AUTH_URL` and
  `NEXT_PUBLIC_APP_URL` must be the final HTTPS site URL; register
  `https://<your-domain>/api/auth/callback/google` as a Google OAuth redirect URI.
- **Express API**: set its own `CLIENT_URL` to the deployed client origin, configure CORS for that origin (methods
  `GET, POST, PUT, PATCH, DELETE, OPTIONS`; headers `Content-Type, Authorization, Accept`), and allow it to fetch
  `<CLIENT_URL>/api/auth/jwks` for JWT verification. When the API runs on a different host (Render/Railway/VM), avoid
  cold-start 504s by keeping the service warm or on a paid instance; the client shows friendly retry states for
  network/5xx errors.
- **Payment gateway**: the client sends the customer to `gatewayUrl` returned by `/api/payments/initiate`. Configure
  gateway success/fail/cancel URLs to point at `${CLIENT_URL}/payment/success|failed|cancel` and the server callback/IPN
  at the Express API. Verification and "paid" transitions must happen server-side.
- **ImgBB**: `IMGBB_API_KEY` stays server-side in `/api/upload`; images are served via remote URLs and rendered with
  `SafeImage` (unoptimized to support any external host).
- **Light & dark themes** ship out of the box: `ThemeProvider` uses `next-themes` (`attribute="class"`,
  `defaultTheme="system"`, `enableSystem`), remembers the choice in `localStorage`, and exposes `ThemeToggle` +
  the `D` hotkey. Every page/component uses semantic tokens (`bg-card`, `text-foreground`, `border-border`, etc.)
  with dedicated dark values in `app/globals.css`, so both themes stay consistent across public pages, auth screens
  and all dashboards.

---

## ✅ Verification & commit history

- `npx tsc --noEmit` passes with zero errors.
- `npm run build` is used to validate the production bundle.
- Live auth/payment/API round-trips depend on local MongoDB + the separate Express server; during client development
  these were not available locally, so the full contract is codified in [`docs/API_CONTRACT.md`](docs/API_CONTRACT.md)
  for the backend team.
- Development history is split into small, meaningful conventional commits: foundation & design system, BetterAuth +
  JWT, shared types/API client, layout, home, packages explorer/details/booking, auth pages, about/contact, dashboard
  shell + customer workspace, manager workspace, admin console, payment result pages, error/404 pages, docs and UX
  polish.

---

## 📌 Out of scope in this repository

- The Express + MongoDB business API (packages, bookings, payments, reviews, admin endpoints, AI proxy) lives in a
  separate server project — this client is coded against the contract in `docs/API_CONTRACT.md`.
- Payment gateway merchant credentials, Gemini API key and ImgBB key are **not** included (configure in `.env`).
