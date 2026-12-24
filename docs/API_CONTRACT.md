# CaterPro — Client ↔ Server API Contract

This document is the single source of truth for the HTTP contract between the **CaterPro Next.js client**
(this repository) and the **Express / MongoDB API server** (separate project). Every request the client makes is
implemented in [`lib/api.ts`](../lib/api.ts); every payload shape is typed in [`types/index.ts`](../types/index.ts).

---

## 1. Base URLs & topology

| Concern | Owner | Local URL | Notes |
| --- | --- | --- | --- |
| Public site + dashboards | Next.js client | `http://localhost:3000` | `NEXT_PUBLIC_APP_URL` |
| Auth (BetterAuth) | Next.js host | `http://localhost:3000/api/auth/*` | `/api/auth/[...all]` route handler |
| JWT issuance | Next.js host | `GET http://localhost:3000/api/auth/token` | BetterAuth JWT plugin, cookie-authenticated |
| JWKS | Next.js host | `GET http://localhost:3000/api/auth/jwks` | Public keys used by Express to verify JWTs |
| Business API | Express server | `http://localhost:5000/api/*` | `NEXT_PUBLIC_API_URL`; client prefixes every path with `/api` |
| Image uploads | Next.js host | `POST http://localhost:3000/api/upload` | Server-side ImgBB upload (keeps `IMGBB_API_KEY` secret) |

The client calls the Express API **directly from the browser** using the `Authorization: Bearer <jwt>` header and
never sends cookies to the API host (`credentials: "omit"`). Therefore the Express server must allow CORS from the
client origin (see §3.4).

---

## 2. Authentication, JWT & authorisation

### 2.1 How a request is authenticated

1. The user signs in on the Next.js client (email + password or Google OAuth) through BetterAuth at `/api/auth/*`.
   BetterAuth manages the session cookie and the `user` collection in MongoDB.
2. Before calling the Express API, the client fetches a signed JWT from `GET /api/auth/token` (session cookie
   included) and caches it in memory until shortly before `exp`.
3. The client sends `Authorization: Bearer <jwt>` on every protected request.
4. If the API answers `401`, the client clears its token cache, fetches a fresh JWT once, and retries the request
   a single time.
5. Public endpoints (`/packages`, `/packages/:id`, `/categories`, `/testimonials`, `/ai/chat`) are called with
   `auth: "optional"` or `auth: "none"`; the JWT is attached when present but never required.

### 2.2 JWT contents

The BetterAuth JWT plugin is configured with `expirationTime: "7d"` and payload:

```jsonc
{
  "id": "<user id>",
  "email": "user@example.com",
  "name": "User Name",
  "role": "customer | manager | admin",
  "iat": 1730000000,
  "exp": 1730604800,
  "iss": "http://localhost:3000",   // BetterAuth baseURL
  "aud": "http://localhost:3000"
}
```

### 2.3 How Express must verify tokens

```ts
import { createRemoteJWKSet, jwtVerify } from "jose";

const CLIENT_URL = process.env.CLIENT_URL!; // e.g. http://localhost:3000 (no trailing slash)
const JWKS = createRemoteJWKSet(new URL(`${CLIENT_URL}/api/auth/jwks`));

export async function requireAuth(req, res, next) {
  const header = req.headers.authorization ?? "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : null;
  if (!token) return res.status(401).json({ success: false, message: "Authentication required." });
  try {
    const { payload } = await jwtVerify(token, JWKS, {
      issuer: CLIENT_URL,
      audience: CLIENT_URL,
    });
    // Always re-read the live role / isActive from MongoDB; do not trust stale claims alone.
    const user = await users.findOne({ _id: payload.id });
    if (!user) return res.status(401).json({ success: false, message: "Account no longer exists." });
    req.user = { id: String(user._id), email: user.email, name: user.name, role: user.role ?? "customer", isActive: user.isActive ?? true };
    next();
  } catch {
    return res.status(401).json({ success: false, message: "Invalid or expired session token." });
  }
}
```

> **Important:** the Express server must authorize by the **database role** (`user.role`), not only by the token
> claim, so a demotion/deactivation takes effect immediately. Managers with `isActive === false` must receive
> `403` on every `/api/manager/*` route. Role checks are enforced **server-side**; the client guards are UX only.

### 2.4 Role rules

| Capability | Customer | Manager | Admin |
| --- | --- | --- | --- |
| Browse packages/categories/testimonials, AI chat | ✅ | ✅ | ✅ |
| Create booking request (`POST /api/bookings`) | ✅ | ❌ 403 | ❌ 403 |
| Customer dashboard endpoints (`/api/customer/*`) | ✅ own data | ❌ 403 | ❌ 403 |
| Create review (`POST /api/reviews`) | ✅ own completed+paid booking | ❌ | ❌ |
| Pay (`POST /api/payments/initiate`, `/verify`) | ✅ own completed booking | ❌ | ❌ |
| Manager dashboard endpoints (`/api/manager/*`) | ❌ | ✅ (if `isActive`) | ❌ |
| Admin console endpoints (`/api/admin/*`) | ❌ | ❌ | ✅ |

- Default role for every new sign-up (email/password or Google) is `customer`.
- `role` and `isActive` are BetterAuth fields with `input: false` — users cannot self-assign them.
- Only an admin can create/authorise manager accounts (`POST /api/admin/managers`) or change roles
  (`PATCH /api/admin/customers/:id/role`).
- The `manager` role for accounts created via the admin Add Manager flow is written server-side.

---

## 3. Conventions

### 3.1 Envelopes & errors

All responses are JSON. The client accepts **either** a raw payload or a `{ success, data }` envelope:

```jsonc
// success (either form works)
{ "success": true, "data": { /* payload */ } }
{ /* payload */ }

// error (any non-2xx status)
{ "success": false, "message": "Human-readable reason" }
{ "message": "Human-readable reason" }
{ "errors": { "email": "Email already registered" } }
```

The client unwraps `success === true` by returning `data`, and on non-2xx surfaces `message`, `error`, or the
first `errors` field to a toast (`ApiError.message`). Use meaningful HTTP status codes:
`400` validation, `401` unauthenticated, `403` forbidden/inactive, `404` not found, `409` conflict/duplicate,
`422` business-rule violation, `500` unexpected.

### 3.2 Query parameters

Empty/undefined values are omitted by the client. Pagination responses must use `Paginated<T>`:

```ts
interface Paginated<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}
```

### 3.3 Dates, money, IDs

- IDs are strings (Mongo `_id` stringified). Every returned object must include `id` — the client keys lists by `id`.
- Dates are ISO-8601 strings (`eventDate`, `createdAt`, `paidAt`, …).
- Money is a number in BDT (no currency symbols). `currency` is optional (`"BDT"`).
- `eventDate` from booking forms is `YYYY-MM-DD`; accept it as a calendar date (treat as Asia/Dhaka day if converting).

### 3.4 CORS (required on Express)

The client calls the API cross-origin from `NEXT_PUBLIC_APP_URL`:

```ts
app.use(cors({
  origin: [process.env.CLIENT_URL, "http://localhost:3000", "http://127.0.0.1:3000"].filter(Boolean),
  methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization", "Accept"],
  credentials: false,
}));
```

No wildcard `*` is needed. The Next.js client itself has no CORS problem with auth/upload because those routes are
same-origin.

---

## 4. Core object shapes (summary)

```ts
type Role = "customer" | "manager" | "admin";
type BookingStatus = "pending" | "confirmed" | "preparation" | "in_progress" | "completed" | "rejected" | "cancelled";
type PaymentStatus = "unpaid" | "pending" | "paid" | "failed" | "refunded";
type TransactionStatus = "pending" | "paid" | "failed" | "refunded";

interface Package {
  id: string;
  name: string;
  description: string;
  category: { id: string; name: string };
  image: string;
  gallery?: string[];
  pricePerPerson: number;
  minGuests: number;
  menuItems: Array<{ id: string; name: string; description?: string; category: string; image?: string }>;
  additionalInfo?: string;
  managerId: string;
  manager?: { id: string; name: string; email?: string; image?: string; businessName?: string;
              businessDescription?: string; contactNumber?: string; businessAddress?: string;
              businessImage?: string; isActive?: boolean };
  isFeatured?: boolean;
  isAvailable: boolean;
  isVisible?: boolean;
  avgRating?: number;
  reviewCount?: number;
  totalBookings?: number;
  createdAt: string;
  updatedAt?: string;
}

interface Booking {
  id: string;
  bookingCode?: string;                    // human-readable code, e.g. CP-8F3K2A
  customerId: string;
  customer: { id: string; name: string; email?: string; image?: string; phone?: string };
  managerId: string;
  manager?: ManagerSummary;
  packageId: string;
  package: { id: string; name: string; image?: string; category?: string; pricePerPerson: number;
             minGuests?: number; menuItems?: MenuItem[]; additionalInfo?: string }; // snapshot
  eventType?: string;
  eventDate: string;
  location: string;
  guestCount: number;
  specialInstructions?: string;
  contactPhone?: string;
  pricePerPerson: number;
  totalAmount: number;
  currency?: string;
  status: BookingStatus;
  paymentStatus: PaymentStatus;
  payment?: Transaction | null;
  payments?: Transaction[];                // all attempts, newest first (or any order)
  rejectionReason?: string;
  cancelReason?: string;
  managerNote?: string;
  flagged?: boolean;
  flagReason?: string;
  adminNote?: string;
  timeline?: Array<{ status: string; at: string; note?: string }>;
  createdAt: string;
  updatedAt?: string;
}

interface Transaction {
  id: string;
  transactionId: string;                   // gateway reference (unique)
  bookingId: string;
  bookingCode?: string;
  customer?: { id: string; name: string; email?: string; image?: string };
  manager?: { id: string; name: string; businessName?: string };
  packageName?: string;
  amount: number;
  currency?: string;
  method?: string;                         // e.g. "bkash", "card", " nagad", "bank"
  status: TransactionStatus;
  gatewayUrl?: string;
  createdAt: string;
  paidAt?: string | null;
  updatedAt?: string;
  gatewayResponse?: Record<string, unknown>;
}
```

> `booking.package` is a **snapshot** taken when the request is created so later package edits/deletions do not
> rewrite history. `booking.totalAmount` is computed by the server at creation:
> `pricePerPerson × guestCount` — never accepted from the client.

---

## 5. Endpoints

All paths below are relative to **`NEXT_PUBLIC_API_URL/api`** (e.g. `http://localhost:5000/api`).
"AUTH" column: `—` public, `opt` optional JWT, `customer`, `manager`, `admin` = required role.

### 5.1 Public catalogue

| Method | Path | Auth | Query / Body | Response |
| --- | --- | --- | --- | --- |
| `GET` | `/packages` | opt | `search`, `categoryId`, `minPrice`, `maxPrice`, `sort` (`price_asc` \| `price_desc` \| `newest` \| `popular`), `featured` (`true`), `page` (default 1), `limit` (default 9) | `Paginated<Package>` — only visible packages (`isVisible !== false`); search across name, description, menu items, manager business name; `popular` sorts by `totalBookings`/`avgRating` |
| `GET` | `/packages/:id` | opt | — | `Package` (include `manager` summary with business profile fields, `menuItems`, `avgRating`, `reviewCount`). `404` if missing or hidden |
| `GET` | `/categories` | — | — | `Category[]` with `packageCount` (count of visible packages) |
| `GET` | `/testimonials` | — | `limit` (default 6) | `Review[]` (newest/highest rated first, include `packageName` and `customer`) |

### 5.2 AI assistant

| Method | Path | Auth | Body | Response |
| --- | --- | --- | --- | --- |
| `POST` | `/ai/chat` | opt | `{ message: string, history: Array<{ role: "user" \| "assistant", content: string }> }` | `{ reply: string, recommendedPackages?: Package[] }` |

- Backend calls Gemini with a system prompt grounded in **live package data** (names, prices, categories, managers).
- `recommendedPackages` should be 0–3 real `Package` objects the reply refers to; the widget renders package cards
  linking to `/packages/:id`.
- Handle missing/invalid `GEMINI_API_KEY` gracefully (return a helpful fallback `reply` rather than crashing).
- Never expose the Gemini key to the client.

### 5.3 Booking requests

| Method | Path | Auth | Body | Response |
| --- | --- | --- | --- | --- |
| `POST` | `/bookings` | customer | `{ packageId, eventType?, eventDate, location, guestCount, specialInstructions?, contactPhone? }` | `Booking` |

Server-side validation & behaviour:

- Package must exist, be visible and `isAvailable !== false`.
- `guestCount >= package.minGuests` (and a sane maximum).
- `eventDate` must not be in the past.
- `pricePerPerson = package.pricePerPerson`; `totalAmount = round(pricePerPerson * guestCount)` — the client never
  submits a price and any submitted price is ignored/rejected.
- Create with `status: "pending"`, `paymentStatus: "unpaid"`, snapshot fields, generated `bookingCode`, initial
  `timeline` entry. **No payment is collected at request time.**
- If the authenticated user is not a customer → `403`.

### 5.4 Payments (pay-after-service)

| Method | Path | Auth | Body | Response |
| --- | --- | --- | --- | --- |
| `POST` | `/payments/initiate` | customer (owner) | `{ bookingId }` | `{ gatewayUrl?: string, url?: string, transactionId?: string }` |
| `POST` | `/payments/verify` | opt* | `{ bookingId?: string, transactionId?: string, params: Record<string, string> }` | `{ status?: string, booking?: Booking, message?: string }` |

\* `verify` is called by the browser landing on `/payment/success|failed|cancel` after the gateway redirect. If the
session cookie is present the client also has a JWT, but verification must rely on **gateway/server truth**, not on a
client claim. It can be treated as `optional` auth.

Rules the server must enforce:

1. **Only after completion**: `initiate` is allowed only when `booking.status === "completed"` and the caller is the
   booking's customer. Otherwise `422` with a clear message.
2. **No duplicate payment**: reject if `booking.paymentStatus === "paid"` (`409`), if a `pending` transaction for the
   same booking exists (`409` — "Payment already in progress"), or if the amount has already been paid.
3. **Full amount only**: the transaction amount is always `booking.totalAmount`. No partial, advance, negotiated or
   client-specified amount is accepted.
4. Create a `Transaction` with a unique `transactionId` and status `pending`; set `booking.paymentStatus = "pending"`
   (remember previous failed attempts for history). Build the gateway checkout payload with success/fail/cancel URLs:
   - success → `${CLIENT_URL}/payment/success?bookingId=...&transactionId=...`
   - fail → `${CLIENT_URL}/payment/failed?bookingId=...&transactionId=...`
   - cancel → `${CLIENT_URL}/payment/cancel?bookingId=...&transactionId=...`
   (append gateway-specific params to the URL if needed; the client forwards them all to `/payments/verify`).
5. Return the hosted checkout link as `gatewayUrl` (or `url`; the client accepts both).
6. **Gateway callback/IPN must be authoritative.** Never mark a booking paid from a browser redirect alone: verify
   with the gateway server-to-server using the gateway's validation API and the stored `transactionId`/amount.
   Idempotently set `Transaction.status = "paid"`, `paidAt`, `booking.paymentStatus = "paid"`, append timeline. If the
   transaction was already `paid`, do nothing (no duplicate payment, no double revenue).
7. Failed/cancelled attempts set the transaction to `failed` (or keep `pending` while awaiting result) and leave the
   booking payable again (`paymentStatus: "failed"` or `"unpaid"`), so the customer can retry.
8. `verify` resolves the attempt by `transactionId` and/or `bookingId`, re-checks with the gateway if the local record is
   still pending, updates the records, and returns `{ status: "paid" | "pending" | "failed" | "cancelled", booking, message }`.
   The client treats `status` values `paid`/`success`/`successful`/`verified`/`completed`/`captured` or
   `booking.paymentStatus === "paid"` as success.
9. **Managers and admins can never mark a booking paid.** There is no endpoint for manual payment status changes.

### 5.5 Customer endpoints

All require `role === "customer"` and operate only on the caller's own records.

| Method | Path | Query / Body | Response |
| --- | --- | --- | --- |
| `GET` | `/customer/overview` | — | `CustomerOverview` — see below |
| `GET` | `/customer/bookings` | `status?`, `page?`, `limit?` | `Paginated<Booking>` (newest first) |
| `GET` | `/customer/bookings/:id` | — | `Booking` (full detail: manager summary, payment(s), timeline) |
| `PATCH` | `/customer/bookings/:id/cancel` | — | `Booking` — allowed **only while `status === "pending"`**; sets `status: "cancelled"`, optional `cancelReason`, appends timeline. `409`/`422` otherwise |
| `GET` | `/customer/payments` | — | `Transaction[]` (all attempts for the customer's bookings, newest first) |
| `GET` | `/customer/wishlist` | — | `Package[]` (hydrated packages, include `manager` and `category`) |
| `POST` | `/customer/wishlist/:packageId` | — | `{ wishlisted: boolean }` — **toggles** the package in the customer's wishlist |
| `POST` | `/reviews` | `{ bookingId, rating, comment }` | `Review` |

`CustomerOverview`:

```ts
{
  stats: { totalBookings, pendingRequests, confirmedBookings, completedEvents, totalPaid },
  statusBreakdown: Array<{ name: string, value: number }>,     // booking status counts
  monthlySpend: Array<{ month: string, amount: number }>,      // e.g. { month: "2026-01", amount: 54000 }
  recentBookings: Booking[]                                    // latest 4–5
}
```

Review rules (`POST /reviews`):

- Caller must own the booking.
- **Review unlocks only when the booking is `completed` and `paymentStatus === "paid"`**; otherwise `422`.
- `rating` integer 1–5, `comment` 5–600 chars.
- One review per booking; reject duplicates (`409`). Update package `avgRating`/`reviewCount`.

### 5.6 Manager endpoints

All require `role === "manager"` **and** `isActive !== false` (otherwise `403`; the client routes inactive managers
to `/unauthorized?reason=inactive`). Every resource is scoped to `req.user.id` as the owning manager.

| Method | Path | Query / Body | Response |
| --- | --- | --- | --- |
| `GET` | `/manager/overview` | — | `ManagerOverview` |
| `GET` | `/manager/packages` | — | `Package[]` (all own packages, including hidden/unavailable) |
| `GET` | `/manager/packages/:id` | — | `Package` (own) |
| `POST` | `/manager/packages` | `PackageInput` | `Package` |
| `PUT` | `/manager/packages/:id` | `PackageInput` | `Package` |
| `DELETE` | `/manager/packages/:id` | — | `{ deleted?: boolean, archived?: boolean, message?: string }` (soft delete/archive or delete; must not break existing booking snapshots) |
| `GET` | `/manager/bookings` | `status?`, `search?`, `page?`, `limit?` | `Paginated<Booking>` for this manager; search customer name/email, package name, booking code, location |
| `GET` | `/manager/bookings/:id` | — | `Booking` (own; with customer, package snapshot, payments, timeline) |
| `PATCH` | `/manager/bookings/:id/accept` | `{ note?: string }` | `Booking` — only from `pending` → `confirmed`; store optional `managerNote`, append timeline |
| `PATCH` | `/manager/bookings/:id/reject` | `{ reason: string }` | `Booking` — only from `pending` → `rejected`; `reason` required (≥5 chars); store `rejectionReason` |
| `PATCH` | `/manager/bookings/:id/progress` | `{ status: "preparation" \| "in_progress" \| "completed" }` | `Booking` — strict forward-only chain: `confirmed → preparation → in_progress → completed`. Reject any other transition (`409`/`422`). Setting `completed` unlocks customer payment; it must **not** change `paymentStatus` |
| `GET` | `/manager/events` | `scope?` (`all` \| `upcoming` \| `ongoing` \| `completed`) | `Paginated<Booking>` (or `{ items: Booking[] }`). Suggested scope mapping: `upcoming` = `confirmed`; `ongoing` = `preparation`, `in_progress`; `completed` = `completed`; `all` = all confirmed-and-beyond bookings, sorted by `eventDate` ascending. Exclude pending/rejected/cancelled |
| `GET` | `/manager/payments` | — | `ManagerPaymentsResponse` |

`PackageInput` (create/update):

```ts
{
  name: string;                 // 3–100 chars
  description: string;          // 20–1200 chars
  categoryId: string;           // must exist in categories
  image: string;                // URL
  pricePerPerson: number;       // > 0
  minGuests: number;            // integer ≥ 1
  additionalInfo?: string;
  isFeatured?: boolean;         // managers may set; admin may override
  isAvailable?: boolean;
  menuItems: Array<{            // at least 1 embedded menu item
    id?: string;                // preserved when editing
    name: string;
    description?: string;
    category: string;           // one of Main Course, Appetizer, Dessert, Beverage, Side Dish, Salad, Bread, Other
    image?: string;
  }>;
}
```

- Menu items are **embedded** in the package document; edits replace/reconcile the list while keeping provided ids.
- Setting `isAvailable: false` hides booking ability for customers while keeping the package visible (show
  "Unavailable"). `isFeatured` should only affect homepage ordering.
- The manager's `businessName`, `businessDescription`, `contactNumber`, `businessAddress`, `businessImage` live on the
  user document and are updated by the client via BetterAuth `updateUser`, not through the Express API.

`ManagerOverview`:

```ts
{
  stats: {
    totalPackages, totalRequests, confirmedBookings, completedEvents,
    totalRevenue,               // sum of paid transactions for this manager
    awaitingPaymentCount,       // completed bookings with paymentStatus !== "paid"
    awaitingPaymentAmount,      // sum of totalAmount for those bookings
    successfulTransactions
  },
  monthlyRevenue: Array<{ month: string, revenue: number }>,
  statusBreakdown: Array<{ name: string, value: number }>,
  recentBookings: Booking[],
  awaitingPayment: Booking[],   // completed + not paid
  topPackages?: Array<{ name: string, bookings: number, revenue: number }>
}
```

`ManagerPaymentsResponse`:

```ts
{
  items: Transaction[];         // all transactions for this manager's bookings, newest first
  summary: {
    totalReceived: number;      // paid transactions
    successfulTransactions: number;
    pendingAmount: number;      // sum of completed-but-unpaid bookings (and/or pending txns)
    awaitingPaymentBookings: Booking[];
  }
}
```

### 5.7 Admin endpoints

All require `role === "admin"`.

#### Overview

| Method | Path | Response |
| --- | --- | --- |
| `GET` | `/admin/overview` | `AdminOverview` |

```ts
{
  stats: { totalCustomers, totalManagers, totalPackages, totalBookings, completedEvents, totalRevenue },
  monthlyRevenue: Array<{ month: string, revenue: number }>,
  statusBreakdown: Array<{ name: string, value: number }>,
  topPackages: Array<{ name: string, bookings: number, revenue: number }>,
  recentTransactions?: Transaction[]
}
```

#### Managers

| Method | Path | Query / Body | Response |
| --- | --- | --- | --- |
| `GET` | `/admin/managers` | `search?` (name, business, email, phone) | `ManagerProfile[]` |
| `GET` | `/admin/managers/:id` | — | `{ manager: ManagerProfile, packages: Package[], bookings: Booking[] }` |
| `POST` | `/admin/managers` | `{ name, email, password, businessName, contactNumber?, businessAddress?, businessDescription? }` | `ManagerProfile` |
| `PATCH` | `/admin/managers/:id/status` | `{ isActive: boolean }` | `ManagerProfile` |

- `POST /admin/managers` must create the account in BetterAuth's user collection (password hashed consistently with
  BetterAuth — e.g. via BetterAuth's sign-up API/server SDK or the same password hashing scheme), set `role: "manager"`,
  `isActive: true`, and business fields. Duplicate email → `409`.
- Deactivating (`isActive: false`) keeps data and blocks all `/api/manager/*` access + login UX should route them to
  `/unauthorized?reason=inactive`. Reactivating restores access.

`ManagerProfile`:

```ts
{
  id, name, email, image?, phone?, businessName?, businessDescription?, contactNumber?,
  businessAddress?, businessImage?, isActive: boolean, role: "manager",
  packageCount?, bookingCount?, revenue?, createdAt?
}
```

#### Customers / accounts

| Method | Path | Query / Body | Response |
| --- | --- | --- | --- |
| `GET` | `/admin/customers` | `search?`, `role?` (`customer` \| `manager` \| `admin`) | `CustomerProfile[]` |
| `GET` | `/admin/customers/:id` | — | `{ user: CustomerProfile, bookings: Booking[], totalSpent?: number }` |
| `PATCH` | `/admin/customers/:id/role` | `{ role: "customer" \| "manager" \| "admin" }` | `CustomerProfile` |

- Prevent an admin from demoting the last remaining admin / themselves if that would lock the platform out.
- The client UI allows admins to change an account between `customer`, `manager` and `admin` (while blocking
  self-change in the UI), but the server remains the final authority and must validate allowed transitions and
  last-admin protection.

`CustomerProfile`:

```ts
{
  id, name, email, image?, phone?, address?, role: Role, isActive?,
  bookingCount?, totalSpent?, createdAt?
}
```

#### Packages moderation

| Method | Path | Query / Body | Response |
| --- | --- | --- | --- |
| `GET` | `/admin/packages` | `search?`, `categoryId?`, `availability?` (`available` \| `unavailable`), `page?`, `limit?` | `Paginated<Package>` (all packages incl. hidden, include manager summary) |
| `PUT` | `/admin/packages/:id` | `PackageInput` | `Package` |
| `PATCH` | `/admin/packages/:id/visibility` | `{ isVisible: boolean }` | `Package` |
| `DELETE` | `/admin/packages/:id` | — | `{ deleted?: boolean, archived?: boolean, message?: string }` |

- `isVisible: false` hides the package from public listings and blocks new bookings, but keeps it in the admin/manager
  views with a "Hidden" badge.
- Both manager delete and admin delete must preserve booking snapshots.

#### Categories

| Method | Path | Body | Response |
| --- | --- | --- | --- |
| `POST` | `/admin/categories` | `{ name, description?, image? }` | `Category` |
| `PUT` | `/admin/categories/:id` | `{ name, description?, image? }` | `Category` |
| `DELETE` | `/admin/categories/:id` | — | `{ deleted: boolean }` — reject (`409`) if any package still references the category |

#### Bookings oversight

| Method | Path | Query / Body | Response |
| --- | --- | --- | --- |
| `GET` | `/admin/bookings` | `search?`, `status?`, `paymentStatus?`, `managerId?`, `from?`, `to?`, `flagged?` (`true`), `page?`, `limit?` | `Paginated<Booking>` across all managers |
| `GET` | `/admin/bookings/:id` | — | `Booking` (with customer, manager, payments, flags, timeline) |
| `PATCH` | `/admin/bookings/:id/flag` | `{ flagged: boolean, reason?: string, note?: string }` | `Booking` |

- `search` covers customer name/email, manager/business name, package name, `bookingCode`, location.
- Flagging sets `flagged: true`, `flagReason: reason` (required when flagging), optional `adminNote`; unflagging clears
  the flag fields. Flagging is an audit marker only — it must not change booking status or payment status.

#### Transactions

| Method | Path | Query | Response |
| --- | --- | --- | --- |
| `GET` | `/admin/transactions` | `status?`, `search?`, `managerId?`, `page?`, `limit?` | `AdminTransactionsResponse` |
| `GET` | `/admin/transactions/:id` | — | `Transaction` |

`AdminTransactionsResponse`:

```ts
{
  items: Transaction[];
  total: number; page: number; limit: number; totalPages: number;
  summary: {
    totalRevenue: number;   // sum of paid transactions
    successful: number;
    pending: number;
    failed: number;
    refunded: number;
    // NOTE: `total`, pagination fields and `summary` are all at the top level of the response
  }
}
```

> The client types `AdminTransactionsResponse extends Paginated<Transaction>` with `summary` alongside — return
> `items`, `total`, `page`, `limit`, `totalPages`, `summary` as siblings.

---

## 6. Workflow state machines

### 6.1 Booking lifecycle

```
                 accept                preparation          in_progress           completed
pending ───────────────────▶ confirmed ───────────▶ preparation ─────────▶ in_progress ─────────▶ completed
   │                                                                                                 │
   ├── reject(reason) ──▶ rejected                                                                  ▼
   └── customer cancel ─▶ cancelled                                                     paymentStatus → paid
                                                                                        (gateway verified)
```

- Only `pending` bookings may be accepted/rejected/cancelled.
- Manager progress endpoint accepts only the next forward step (strict chain). `completed` cannot be reverted by the
  manager through the client.
- Payment is unlocked **only** when `status === "completed"`.
- Reviews are unlocked **only** when `status === "completed"` **and** `paymentStatus === "paid"`.
- Quotation PDF (client-generated via jsPDF) is offered for `confirmed`, `preparation`, `in_progress`, `completed`.

### 6.2 Payment lifecycle

```
unpaid ──initiate──▶ pending ──gateway verified──▶ paid
                        │
                        ├── gateway failure/cancel ──▶ failed ──initiate──▶ pending ...
                        └── (paid is terminal; refunds handled server-side → refunded)
```

- `pending` blocks a second `initiate` (no duplicate payment).
- `paid` blocks any further `initiate` and marks the booking paid.
- Managers/admins cannot set `paid` or change `totalAmount`.
- Transaction history keeps failed/pending attempts for audit and customer payment history.

---

## 7. Next.js-hosted endpoints (client repo)

These are **not** part of the Express API but exist on the client origin:

| Method | Path | Notes |
| --- | --- | --- |
| `ALL` | `/api/auth/*` | BetterAuth handler (`app/api/auth/[...all]/route.ts`) with MongoDB adapter, email/password, Google OAuth (enabled only when `GOOGLE_CLIENT_ID`/`GOOGLE_CLIENT_SECRET` are set), and JWT plugin. |
| `GET` | `/api/auth/token` | Issues the signed JWT used as Bearer token (provided by BetterAuth JWT plugin). |
| `GET` | `/api/auth/jwks` | Public JWKS for Express token verification. |
| `POST` | `/api/upload` | Multipart `file` (≤5 MB, JPEG/PNG/WebP/GIF/AVIF). Requires a signed-in BetterAuth session, checks the request origin, verifies magic bytes match the declared image MIME type, uploads to ImgBB with the server-only `IMGBB_API_KEY` and returns a trusted HTTPS `{ url }`. The `ImageUpload` component also offers a paste-URL mode as fallback. |

---

## 8. Server environment template

```dotenv
# Express API server
PORT=5000
CLIENT_URL=http://localhost:3000          # must match NEXT_PUBLIC_APP_URL for CORS + JWT iss/aud
MONGODB_URI=mongodb://127.0.0.1:27017/caterpro
JWT_JWKS_URL=http://localhost:3000/api/auth/jwks   # or derive from CLIENT_URL

# Payment gateway (e.g. SSLCommerz / sandbox)
PAYMENT_STORE_ID=
PAYMENT_STORE_PASSWORD=
PAYMENT_IS_SANDBOX=true
# URLs posted to the gateway should point back to the client result pages:
#   success: ${CLIENT_URL}/payment/success
#   fail:    ${CLIENT_URL}/payment/failed
#   cancel:  ${CLIENT_URL}/payment/cancel
# Callback/IPN URL should point at the Express server, e.g. /api/payments/callback

# Gemini AI
GEMINI_API_KEY=
```

---

## 9. Error & edge-case checklist for the server

- [ ] Return `401` (not `500`) for missing/invalid/expired JWT; client auto-refreshes once on `401`.
- [ ] Return `403` for wrong role and for deactivated managers; the client redirects them to `/unauthorized`.
- [ ] Never trust client-supplied `totalAmount`, `pricePerPerson`, `paymentStatus`, `role`, `isActive`, `isFeatured`
      (admin only) or `isVisible` (admin only).
- [ ] Compute totals on the server only.
- [ ] Ensure payment `verify`/callback is idempotent and cannot double-count revenue or double-mark paid.
- [ ] Keep booking snapshots stable when packages are edited/removed.
- [ ] Search/filter endpoints must paginate consistently (`totalPages = Math.ceil(total / limit)`).
- [ ] Keep response payloads shaped exactly as the client expects (`items`, `total`, `page`, `limit`, `totalPages`,
      `id` on every entity) to avoid runtime undefined errors.
