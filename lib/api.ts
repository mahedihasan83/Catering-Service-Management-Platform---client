import type {
  AdminOverview,
  AdminTransactionsResponse,
  AiChatMessage,
  AiChatResponse,
  Booking,
  BookingInput,
  Category,
  CustomerOverview,
  CustomerProfile,
  ManagerOverview,
  ManagerPaymentsResponse,
  ManagerProfile,
  Package,
  PackageInput,
  PackageQuery,
  Paginated,
  Review,
  Role,
  Transaction,
} from "@/types";

const API_URL = (process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000").replace(/\/+$/, "");

export class ApiError extends Error {
  status: number;
  details?: unknown;

  constructor(message: string, status: number, details?: unknown) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.details = details;
  }
}

// ── JWT handling ─────────────────────────────────────────────────────────────
// BetterAuth's JWT plugin exposes a signed token at GET /api/auth/token.
// We attach it as `Authorization: Bearer <jwt>` on every protected API request.
// The Express server verifies it against BetterAuth's JWKS endpoint.

let tokenCache: { token: string; expiresAt: number } | null = null;
let tokenPromise: Promise<string | null> | null = null;
let tokenGeneration = 0;
// Avoid hitting the JWT endpoint for signed-out guests (which would log a 401
// in the browser console). We probe the session endpoint first and cache only
// the "no session" answer briefly.
let guestProbeUntil = 0;
let sessionProbePromise: Promise<boolean> | null = null;

function decodeJwtExpiry(token: string): number {
  try {
    const payload = token.split(".")[1];
    if (!payload) return Date.now() + 10 * 60 * 1000;
    const normalized = payload.replace(/-/g, "+").replace(/_/g, "/");
    const padded = normalized.padEnd(Math.ceil(normalized.length / 4) * 4, "=");
    const decoded = JSON.parse(atob(padded)) as { exp?: number };
    return decoded.exp ? decoded.exp * 1000 : Date.now() + 10 * 60 * 1000;
  } catch {
    return Date.now() + 10 * 60 * 1000;
  }
}

export function clearTokenCache() {
  tokenGeneration += 1;
  tokenCache = null;
  tokenPromise = null;
  guestProbeUntil = 0;
  sessionProbePromise = null;
}

async function hasSession(): Promise<boolean> {
  if (Date.now() < guestProbeUntil) return false;
  if (sessionProbePromise) return sessionProbePromise;

  const probe = (async () => {
    try {
      // This endpoint returns 200 with `null` for signed-out visitors.
      const res = await fetch("/api/auth/get-session", {
        method: "GET",
        credentials: "include",
        cache: "no-store",
      });
      if (!res.ok) return false;
      const json = (await res.json().catch(() => null)) as
        | { user?: unknown; data?: { user?: unknown } }
        | null;
      const signedIn = Boolean(json?.user ?? json?.data?.user);
      if (!signedIn) guestProbeUntil = Date.now() + 5_000;
      return signedIn;
    } catch {
      return false;
    }
  })();

  sessionProbePromise = probe;
  probe.finally(() => {
    if (sessionProbePromise === probe) sessionProbePromise = null;
  });
  return probe;
}

export async function getJwtToken(forceRefresh = false): Promise<string | null> {
  if (!forceRefresh && tokenCache && tokenCache.expiresAt - 30_000 > Date.now()) {
    return tokenCache.token;
  }
  if (!forceRefresh && tokenPromise) {
    return tokenPromise;
  }

  const generation = tokenGeneration;
  const request = (async () => {
    try {
      if (!(await hasSession())) return null;
      if (generation !== tokenGeneration) return null;
      // Always call the Next.js host that owns BetterAuth using a same-origin path.
      const res = await fetch("/api/auth/token", {
        method: "GET",
        credentials: "include",
        cache: "no-store",
      });
      if (!res.ok) return null;
      const json = (await res.json()) as { token?: string; data?: { token?: string } };
      const token = json.token ?? json.data?.token ?? null;
      if (!token) return null;
      // A logout/login may have happened while this request was in flight.
      if (generation !== tokenGeneration) return null;
      tokenCache = { token, expiresAt: decodeJwtExpiry(token) };
      return token;
    } catch {
      return null;
    }
  })();

  if (forceRefresh) return request;

  tokenPromise = request.finally(() => {
    if (generation === tokenGeneration) tokenPromise = null;
  });
  return tokenPromise;
}

// ── Core request helper ──────────────────────────────────────────────────────

type QueryValue = string | number | boolean | undefined | null;
type AuthMode = "required" | "optional" | "none";

interface RequestOptions {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  body?: unknown;
  query?: Record<string, QueryValue>;
  auth?: AuthMode;
  signal?: AbortSignal;
}

function buildUrl(path: string, query?: Record<string, QueryValue>): string {
  const url = new URL(`${API_URL}/api${path.startsWith("/") ? path : `/${path}`}`);
  if (query) {
    for (const [key, value] of Object.entries(query)) {
      if (value !== undefined && value !== null && value !== "") {
        url.searchParams.set(key, String(value));
      }
    }
  }
  return url.toString();
}

async function parseBody(res: Response): Promise<unknown> {
  const text = await res.text();
  if (!text) return null;
  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
}

function unwrap<T>(payload: unknown): T {
  if (payload && typeof payload === "object" && "success" in payload) {
    const envelope = payload as { success: boolean; data?: T; message?: string };
    if (envelope.success === false) {
      throw new ApiError(envelope.message ?? "Request failed", 400, payload);
    }
    if (envelope.success === true) return envelope.data as T;
  }
  return payload as T;
}

function errorMessage(payload: unknown, status: number): string {
  if (payload && typeof payload === "object") {
    const p = payload as { message?: string; error?: string; errors?: Record<string, string> };
    if (typeof p.message === "string" && p.message) return p.message;
    if (typeof p.error === "string" && p.error) return p.error;
    if (p.errors && typeof p.errors === "object") {
      const first = Object.values(p.errors)[0];
      if (first) return first;
    }
  }
  if (typeof payload === "string" && payload.length < 200) return payload;
  if (status === 401) return "Please sign in to continue.";
  if (status === 403) return "You do not have permission to perform this action.";
  if (status === 404) return "The requested resource was not found.";
  if (status === 502 || status === 503 || status === 504) {
    return "The CaterPro server is temporarily unavailable. Please try again shortly.";
  }
  return `Request failed with status ${status}.`;
}

export async function apiRequest<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { method = "GET", body, query, auth = "required", signal } = options;
  const url = buildUrl(path, query);

  const execute = async (forceToken: boolean): Promise<Response> => {
    const headers: Record<string, string> = { Accept: "application/json" };
    if (body !== undefined && !(body instanceof FormData)) {
      headers["Content-Type"] = "application/json";
    }
    if (auth !== "none") {
      const token = await getJwtToken(forceToken);
      if (token) headers.Authorization = `Bearer ${token}`;
    }
    return fetch(url, {
      method,
      headers,
      body: body === undefined ? undefined : body instanceof FormData ? body : JSON.stringify(body),
      cache: "no-store",
      signal,
      credentials: "omit",
    });
  };

  let res = await execute(false);

  // Token may have been minted before a session refresh — retry once with a fresh token
  if (res.status === 401 && auth !== "none") {
    clearTokenCache();
    const freshToken = await getJwtToken(true);
    if (freshToken) res = await execute(false);
  }

  const raw = await parseBody(res);

  if (!res.ok) {
    const message = errorMessage(raw, res.status);
    const details = raw && typeof raw === "object" && "errors" in raw ? (raw as { errors?: unknown }).errors : undefined;
    throw new ApiError(message, res.status, details);
  }

  return unwrap<T>(raw);
}

// ── Typed API surface (matches docs/API_CONTRACT.md) ─────────────────────────

export const api = {
  // Public
  packages: {
    list: (query: PackageQuery = {}) =>
      apiRequest<Paginated<Package>>("/packages", {
        query: query as Record<string, QueryValue>,
        auth: "optional",
      }),
    get: (id: string) => apiRequest<Package>(`/packages/${encodeURIComponent(id)}`, { auth: "optional" }),
  },
  categories: {
    list: () => apiRequest<Category[]>("/categories", { auth: "none" }),
  },
  testimonials: {
    list: (limit = 6) => apiRequest<Review[]>("/testimonials", { query: { limit }, auth: "none" }),
  },

  // AI assistant (works for guests; JWT attached when signed in)
  ai: {
    chat: (payload: { message: string; history: AiChatMessage[] }) =>
      apiRequest<AiChatResponse>("/ai/chat", { method: "POST", body: payload, auth: "optional" }),
  },

  // Bookings (customer creates; server computes the total amount)
  bookings: {
    create: (payload: BookingInput) => apiRequest<Booking>("/bookings", { method: "POST", body: payload }),
  },

  // Payments
  payments: {
    initiate: (bookingId: string) =>
      apiRequest<{ gatewayUrl?: string; url?: string; transactionId?: string }>("/payments/initiate", {
        method: "POST",
        body: { bookingId },
      }),
    verify: (payload: { bookingId?: string; transactionId?: string; params: Record<string, string> }) =>
      apiRequest<{ status?: string; booking?: Booking; message?: string }>("/payments/verify", {
        method: "POST",
        body: payload,
      }),
  },

  // Customer dashboard
  customer: {
    overview: () => apiRequest<CustomerOverview>("/customer/overview"),
    bookings: (query: { status?: string; page?: number; limit?: number } = {}) =>
      apiRequest<Paginated<Booking>>("/customer/bookings", { query }),
    booking: (id: string) => apiRequest<Booking>(`/customer/bookings/${encodeURIComponent(id)}`),
    cancelBooking: (id: string) =>
      apiRequest<Booking>(`/customer/bookings/${encodeURIComponent(id)}/cancel`, { method: "PATCH" }),
    payments: () => apiRequest<Transaction[]>("/customer/payments"),
    wishlist: () => apiRequest<Package[]>("/customer/wishlist"),
    toggleWishlist: (packageId: string) =>
      apiRequest<{ wishlisted: boolean }>(`/customer/wishlist/${encodeURIComponent(packageId)}`, {
        method: "POST",
      }),
    review: (payload: { bookingId: string; rating: number; comment: string }) =>
      apiRequest<Review>("/reviews", { method: "POST", body: payload }),
  },

  // Manager dashboard
  manager: {
    overview: () => apiRequest<ManagerOverview>("/manager/overview"),
    packages: {
      list: () => apiRequest<Package[]>("/manager/packages"),
      get: (id: string) => apiRequest<Package>(`/manager/packages/${encodeURIComponent(id)}`),
      create: (payload: PackageInput) =>
        apiRequest<Package>("/manager/packages", { method: "POST", body: payload }),
      update: (id: string, payload: PackageInput) =>
        apiRequest<Package>(`/manager/packages/${encodeURIComponent(id)}`, { method: "PUT", body: payload }),
      remove: (id: string) =>
        apiRequest<{ deleted?: boolean; archived?: boolean; message?: string }>(
          `/manager/packages/${encodeURIComponent(id)}`,
          { method: "DELETE" },
        ),
    },
    bookings: {
      list: (query: { status?: string; search?: string; page?: number; limit?: number } = {}) =>
        apiRequest<Paginated<Booking>>("/manager/bookings", { query }),
      get: (id: string) => apiRequest<Booking>(`/manager/bookings/${encodeURIComponent(id)}`),
      accept: (id: string, note?: string) =>
        apiRequest<Booking>(`/manager/bookings/${encodeURIComponent(id)}/accept`, {
          method: "PATCH",
          body: { note },
        }),
      reject: (id: string, reason: string) =>
        apiRequest<Booking>(`/manager/bookings/${encodeURIComponent(id)}/reject`, {
          method: "PATCH",
          body: { reason },
        }),
      updateProgress: (id: string, status: "preparation" | "in_progress" | "completed") =>
        apiRequest<Booking>(`/manager/bookings/${encodeURIComponent(id)}/progress`, {
          method: "PATCH",
          body: { status },
        }),
    },
    events: {
      list: (scope: "all" | "upcoming" | "ongoing" | "completed" = "all") =>
        apiRequest<Paginated<Booking>>("/manager/events", { query: { scope } }),
    },
    payments: () => apiRequest<ManagerPaymentsResponse>("/manager/payments"),
  },

  // Admin dashboard
  admin: {
    overview: () => apiRequest<AdminOverview>("/admin/overview"),
    managers: {
      list: (query: { search?: string } = {}) => apiRequest<ManagerProfile[]>("/admin/managers", { query }),
      get: (id: string) =>
        apiRequest<{ manager: ManagerProfile; packages: Package[]; bookings: Booking[] }>(
          `/admin/managers/${encodeURIComponent(id)}`,
        ),
      create: (payload: {
        name: string;
        email: string;
        password: string;
        businessName: string;
        phone?: string;
        contactNumber?: string;
        businessAddress?: string;
        businessDescription?: string;
      }) => apiRequest<ManagerProfile>("/admin/managers", { method: "POST", body: payload }),
      setActive: (id: string, isActive: boolean) =>
        apiRequest<ManagerProfile>(`/admin/managers/${encodeURIComponent(id)}/status`, {
          method: "PATCH",
          body: { isActive },
        }),
    },
    customers: {
      list: (query: { search?: string; role?: string } = {}) =>
        apiRequest<CustomerProfile[]>("/admin/customers", { query }),
      get: (id: string) =>
        apiRequest<{ user: CustomerProfile; bookings: Booking[]; totalSpent?: number }>(
          `/admin/customers/${encodeURIComponent(id)}`,
        ),
      updateRole: (id: string, role: Role) =>
        apiRequest<CustomerProfile>(`/admin/customers/${encodeURIComponent(id)}/role`, {
          method: "PATCH",
          body: { role },
        }),
    },
    packages: {
      list: (query: {
        search?: string;
        categoryId?: string;
        availability?: string;
        page?: number;
        limit?: number;
      } = {}) => apiRequest<Paginated<Package>>("/admin/packages", { query }),
      update: (id: string, payload: PackageInput) =>
        apiRequest<Package>(`/admin/packages/${encodeURIComponent(id)}`, { method: "PUT", body: payload }),
      setVisibility: (id: string, isVisible: boolean) =>
        apiRequest<Package>(`/admin/packages/${encodeURIComponent(id)}/visibility`, {
          method: "PATCH",
          body: { isVisible },
        }),
      remove: (id: string) =>
        apiRequest<{ deleted?: boolean; archived?: boolean; message?: string }>(
          `/admin/packages/${encodeURIComponent(id)}`,
          { method: "DELETE" },
        ),
    },
    categories: {
      create: (payload: { name: string; description?: string; image?: string }) =>
        apiRequest<Category>("/admin/categories", { method: "POST", body: payload }),
      update: (id: string, payload: { name: string; description?: string; image?: string }) =>
        apiRequest<Category>(`/admin/categories/${encodeURIComponent(id)}`, { method: "PUT", body: payload }),
      remove: (id: string) =>
        apiRequest<{ deleted: boolean }>(`/admin/categories/${encodeURIComponent(id)}`, { method: "DELETE" }),
    },
    bookings: {
      list: (query: {
        search?: string;
        managerId?: string;
        paymentStatus?: string;
        status?: string;
        from?: string;
        to?: string;
        flagged?: string;
        page?: number;
        limit?: number;
      } = {}) => apiRequest<Paginated<Booking>>("/admin/bookings", { query }),
      get: (id: string) => apiRequest<Booking>(`/admin/bookings/${encodeURIComponent(id)}`),
      flag: (id: string, payload: { flagged: boolean; reason?: string; note?: string }) =>
        apiRequest<Booking>(`/admin/bookings/${encodeURIComponent(id)}/flag`, {
          method: "PATCH",
          body: payload,
        }),
    },
    transactions: {
      list: (query: {
        status?: string;
        search?: string;
        managerId?: string;
        page?: number;
        limit?: number;
      } = {}) => apiRequest<AdminTransactionsResponse>("/admin/transactions", { query }),
      get: (id: string) => apiRequest<Transaction>(`/admin/transactions/${encodeURIComponent(id)}`),
    },
  },
};

// ── Image upload via Next.js route (keeps ImgBB key server-side) ─────────────

export async function uploadImage(file: File): Promise<string> {
  const formData = new FormData();
  formData.append("file", file);
  // Uploads go through the Next.js route handler so the ImgBB key never reaches the browser
  const res = await fetch("/api/upload", {
    method: "POST",
    body: formData,
    credentials: "include",
  });
  const json = (await res.json().catch(() => null)) as
    | { url?: string; message?: string; error?: string }
    | null;
  if (!res.ok || !json?.url) {
    throw new ApiError(json?.message ?? json?.error ?? "Image upload failed. Paste an image URL instead.", res.status);
  }
  return json.url;
}
