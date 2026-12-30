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
  ManagerProfileResponse,
  ManagerProfileUpdateInput,
  Package,
  PackageInput,
  PackageQuery,
  Paginated,
  Review,
  Role,
  Transaction,
} from "@/types";
import {
  clampLimit,
  mapAdminOverview,
  mapAdminTransactions,
  mapBooking,
  mapBookings,
  mapCategories,
  mapCategory,
  mapCustomer,
  mapCustomerOverview,
  mapCustomers,
  mapManager,
  mapManagerOverview,
  mapManagerPayments,
  mapManagers,
  mapPackage,
  mapPackages,
  mapReview,
  mapReviews,
  mapTransaction,
  mapTransactions,
  paginate,
  serverBookingStatus,
  serverPaymentStatus,
  serverTransactionStatus,
  toServerBooking,
  toServerCategory,
  toServerPackage,
} from "@/lib/api-adapter";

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

async function sendRequest(path: string, options: RequestOptions = {}): Promise<unknown> {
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

  return raw;
}

interface RequestResult<T> {
  data: T;
  meta: Record<string, unknown> | undefined;
}

async function requestWithMeta<T>(path: string, options: RequestOptions = {}): Promise<RequestResult<T>> {
  const raw = await sendRequest(path, options);
  if (raw && typeof raw === "object" && "success" in raw) {
    const envelope = raw as {
      success: boolean;
      data?: T;
      meta?: Record<string, unknown>;
      message?: string;
    };
    if (envelope.success === false) {
      throw new ApiError(envelope.message ?? "Request failed", 400, raw);
    }
    if (envelope.success === true) {
      return { data: envelope.data as T, meta: envelope.meta };
    }
  }
  return { data: raw as T, meta: undefined };
}

export async function apiRequest<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { data } = await requestWithMeta<T>(path, options);
  return data;
}

async function fetchWishlist(): Promise<Package[]> {
  const { data } = await requestWithMeta<unknown>("/wishlist");
  return mapPackages(data);
}

// ── Typed API surface ────────────────────────────────────────────────────────

export const api = {
  // Public
  packages: {
    list: async (query: PackageQuery = {}): Promise<Paginated<Package>> => {
      if (query.featured) {
        const limit = clampLimit(query.limit, 6, 12);
        const { data, meta } = await requestWithMeta<unknown>("/packages/featured", {
          query: { limit },
          auth: "optional",
        });
        const items = mapPackages(data);
        const total = Number(meta?.total ?? items.length) || items.length;
        return {
          items,
          total,
          page: 1,
          limit,
          totalPages: 1,
          hasNextPage: false,
          hasPrevPage: false,
        };
      }

      const sort = query.sort === "popular" ? "newest" : query.sort;
      const { data, meta } = await requestWithMeta<unknown>("/packages", {
        query: {
          search: query.search,
          category: query.categoryId,
          minPrice: query.minPrice,
          maxPrice: query.maxPrice,
          guests: query.guests,
          sort,
          page: query.page,
          limit: query.limit,
        },
        auth: "optional",
      });
      return paginate(mapPackages(data), meta);
    },
    get: async (id: string): Promise<Package> => {
      const { data } = await requestWithMeta<Record<string, unknown>>(
        `/packages/${encodeURIComponent(id)}`,
        { auth: "optional" },
      );
      return mapPackage(data);
    },
  },
  categories: {
    list: async (): Promise<Category[]> => {
      const { data } = await requestWithMeta<unknown>("/categories", { auth: "none" });
      return mapCategories(data);
    },
  },
  testimonials: {
    list: async (limit = 6): Promise<Review[]> => {
      const safeLimit = clampLimit(limit, 6, 12);
      const { data } = await requestWithMeta<unknown>("/testimonials", {
        query: { limit: safeLimit },
        auth: "none",
      });
      return mapReviews(data);
    },
  },

  // AI assistant (works for guests; JWT attached when signed in)
  ai: {
    chat: async (payload: { message: string; history: AiChatMessage[] }): Promise<AiChatResponse> => {
      const { data } = await requestWithMeta<Record<string, unknown>>("/ai/chat", {
        method: "POST",
        body: { message: payload.message, history: payload.history.slice(-12) },
        auth: "optional",
      });
      const recommendations = Array.isArray(data?.recommendations)
        ? data.recommendations
        : Array.isArray(data?.recommendedPackages)
          ? data.recommendedPackages
          : [];
      return {
        reply: String(data?.reply ?? ""),
        recommendedPackages: mapPackages(recommendations),
        availablePackageCount:
          data?.availablePackageCount !== undefined ? Number(data.availablePackageCount) : undefined,
        source: data?.source ? String(data.source) : undefined,
        model: data?.model ? String(data.model) : undefined,
      };
    },
  },

  // Bookings (customer creates; server computes the total amount)
  bookings: {
    create: async (payload: BookingInput): Promise<Booking> => {
      const { data } = await requestWithMeta<Record<string, unknown>>("/bookings", {
        method: "POST",
        body: toServerBooking(payload as unknown as Record<string, unknown>),
      });
      return mapBooking(data);
    },
  },

  // Payments
  payments: {
    initiate: async (bookingId: string) => {
      const { data } = await requestWithMeta<Record<string, unknown>>("/payments/initiate", {
        method: "POST",
        body: { bookingId },
      });
      const gatewayUrl = data?.paymentUrl ?? data?.gatewayUrl ?? data?.url;
      return {
        gatewayUrl: gatewayUrl ? String(gatewayUrl) : undefined,
        url: gatewayUrl ? String(gatewayUrl) : undefined,
        transactionId: data?.transactionId ? String(data.transactionId) : undefined,
        bookingId: data?.bookingId ? String(data.bookingId) : bookingId,
        amount: data?.amount !== undefined ? Number(data.amount) : undefined,
        currency: data?.currency ? String(data.currency) : undefined,
        reused: Boolean(data?.reused),
      };
    },
    verify: async (payload: {
      bookingId?: string;
      transactionId?: string;
      params?: Record<string, string>;
    }): Promise<{ status?: string; booking?: Booking; message?: string }> => {
      const body: Record<string, string> = {};
      if (payload.bookingId) body.bookingId = payload.bookingId;
      if (payload.transactionId) body.transactionId = payload.transactionId;
      if (!body.bookingId && !body.transactionId) {
        throw new ApiError("This payment link is missing a booking or transaction reference.", 400);
      }
      const { data } = await requestWithMeta<Record<string, unknown>>("/payments/verify", {
        method: "POST",
        body,
      });
      return {
        status: data?.status ? String(data.status) : undefined,
        booking: data?.booking ? mapBooking(data.booking as Record<string, unknown>) : undefined,
        message: data?.message ? String(data.message) : undefined,
      };
    },
  },

  // Customer dashboard
  customer: {
    overview: async (): Promise<CustomerOverview> => {
      const { data } = await requestWithMeta<Record<string, unknown>>("/customer/overview");
      return mapCustomerOverview(data);
    },
    bookings: async (query: { status?: string; page?: number; limit?: number } = {}) => {
      const { data, meta } = await requestWithMeta<unknown>("/customer/bookings", {
        query: {
          status: query.status ? serverBookingStatus(query.status) : undefined,
          page: query.page,
          limit: clampLimit(query.limit, 8, 50),
        },
      });
      return paginate(mapBookings(data), meta);
    },
    booking: async (id: string): Promise<Booking> => {
      const { data } = await requestWithMeta<Record<string, unknown>>(
        `/customer/bookings/${encodeURIComponent(id)}`,
      );
      return mapBooking(data);
    },
    cancelBooking: async (id: string): Promise<Booking> => {
      const { data } = await requestWithMeta<Record<string, unknown>>(
        `/customer/bookings/${encodeURIComponent(id)}/cancel`,
        { method: "PATCH" },
      );
      return mapBooking(data);
    },
    payments: async (): Promise<Transaction[]> => {
      const { data } = await requestWithMeta<unknown>("/customer/payments", {
        query: { page: 1, limit: 50 },
      });
      return mapTransactions(data);
    },
    wishlist: async (): Promise<Package[]> => fetchWishlist(),
    toggleWishlist: async (packageId: string): Promise<{ wishlisted: boolean }> => {
      const saved = (await fetchWishlist()).some((pkg) => pkg.id === packageId);
      if (saved) {
        try {
          await requestWithMeta<unknown>(`/wishlist/${encodeURIComponent(packageId)}`, {
            method: "DELETE",
          });
        } catch (error) {
          // Already removed by another tab/request — treat as success.
          if (!(error instanceof ApiError && error.status === 404)) throw error;
        }
        return { wishlisted: false };
      }
      await requestWithMeta<unknown>(`/wishlist/${encodeURIComponent(packageId)}`, {
        method: "POST",
      });
      return { wishlisted: true };
    },
    review: async (payload: { bookingId: string; rating: number; comment: string }): Promise<Review> => {
      const { data } = await requestWithMeta<Record<string, unknown>>(
        `/bookings/${encodeURIComponent(payload.bookingId)}/review`,
        {
          method: "POST",
          body: { rating: payload.rating, comment: payload.comment },
        },
      );
      return mapReview(data);
    },
  },

  // Manager dashboard
  manager: {
    profile: async (): Promise<ManagerProfileResponse> => {
      const { data } = await requestWithMeta<Record<string, unknown>>("/manager/profile");
      const business = (data?.business ?? null) as ManagerProfileResponse["business"];
      return {
        user: (data?.user ?? {}) as Record<string, unknown>,
        business: business
          ? {
              id: String(business.id ?? ""),
              userId: String(business.userId ?? ""),
              businessName: String(business.businessName ?? ""),
              description: String(business.description ?? ""),
              contactNumber: String(business.contactNumber ?? ""),
              address: String(business.address ?? ""),
              businessImage: String(business.businessImage ?? ""),
              status: String(business.status ?? "active"),
              createdAt: business.createdAt ?? null,
              updatedAt: business.updatedAt ?? null,
            }
          : null,
      };
    },
    updateProfile: async (payload: ManagerProfileUpdateInput): Promise<ManagerProfileResponse> => {
      const body: Record<string, unknown> = {};
      for (const [key, value] of Object.entries(payload)) {
        if (value !== undefined) body[key] = value;
      }
      const { data } = await requestWithMeta<Record<string, unknown>>("/manager/profile", {
        method: "PATCH",
        body,
      });
      return {
        user: (data?.user ?? {}) as Record<string, unknown>,
        business: (data?.business ?? null) as ManagerProfileResponse["business"],
      };
    },
    overview: async (): Promise<ManagerOverview> => {
      const { data } = await requestWithMeta<Record<string, unknown>>("/manager/overview");
      return mapManagerOverview(data);
    },
    packages: {
      list: async (): Promise<Package[]> => {
        const { data } = await requestWithMeta<unknown>("/manager/packages", {
          query: { page: 1, limit: 50, sort: "newest" },
        });
        return mapPackages(data);
      },
      get: async (id: string): Promise<Package> => {
        const { data } = await requestWithMeta<Record<string, unknown>>(
          `/manager/packages/${encodeURIComponent(id)}`,
        );
        return mapPackage(data);
      },
      create: async (payload: PackageInput): Promise<Package> => {
        const { data } = await requestWithMeta<Record<string, unknown>>("/manager/packages", {
          method: "POST",
          body: toServerPackage(payload as unknown as Record<string, unknown>),
        });
        return mapPackage(data);
      },
      update: async (id: string, payload: PackageInput): Promise<Package> => {
        const { data } = await requestWithMeta<Record<string, unknown>>(
          `/manager/packages/${encodeURIComponent(id)}`,
          { method: "PATCH", body: toServerPackage(payload as unknown as Record<string, unknown>) },
        );
        return mapPackage(data);
      },
      remove: async (id: string) => {
        const { data } = await requestWithMeta<{ deleted?: boolean; archived?: boolean; message?: string }>(
          `/manager/packages/${encodeURIComponent(id)}`,
          { method: "DELETE" },
        );
        return data;
      },
    },
    bookings: {
      list: async (query: { status?: string; search?: string; page?: number; limit?: number } = {}) => {
        const { data, meta } = await requestWithMeta<unknown>("/manager/bookings", {
          query: {
            status: query.status ? serverBookingStatus(query.status) : undefined,
            search: query.search,
            page: query.page,
            limit: clampLimit(query.limit, 8, 50),
          },
        });
        return paginate(mapBookings(data), meta);
      },
      get: async (id: string): Promise<Booking> => {
        const { data } = await requestWithMeta<Record<string, unknown>>(
          `/manager/bookings/${encodeURIComponent(id)}`,
        );
        return mapBooking(data);
      },
      accept: async (id: string, _note?: string): Promise<Booking> => {
        const { data } = await requestWithMeta<Record<string, unknown>>(
          `/manager/bookings/${encodeURIComponent(id)}/accept`,
          { method: "PATCH" },
        );
        return mapBooking(data);
      },
      reject: async (id: string, reason: string): Promise<Booking> => {
        const { data } = await requestWithMeta<Record<string, unknown>>(
          `/manager/bookings/${encodeURIComponent(id)}/reject`,
          { method: "PATCH", body: { reason } },
        );
        return mapBooking(data);
      },
      updateProgress: async (
        id: string,
        status: "preparation" | "in_progress" | "completed",
      ): Promise<Booking> => {
        const { data } = await requestWithMeta<Record<string, unknown>>(
          `/manager/bookings/${encodeURIComponent(id)}/status`,
          { method: "PATCH", body: { status: serverBookingStatus(status) } },
        );
        return mapBooking(data);
      },
    },
    events: {
      list: async (scope: "all" | "upcoming" | "ongoing" | "completed" = "all") => {
        const { data, meta } = await requestWithMeta<unknown>("/manager/events", {
          query: { phase: scope, page: 1, limit: 50 },
        });
        return paginate(mapBookings(data), meta);
      },
    },
    payments: async (): Promise<ManagerPaymentsResponse> => {
      const { data, meta } = await requestWithMeta<unknown>("/manager/payments", {
        query: { page: 1, limit: 50 },
      });
      return mapManagerPayments(data, meta);
    },
  },

  // Admin dashboard
  admin: {
    overview: async (): Promise<AdminOverview> => {
      const { data } = await requestWithMeta<Record<string, unknown>>("/admin/overview");
      return mapAdminOverview(data);
    },
    managers: {
      list: async (query: { search?: string } = {}): Promise<ManagerProfile[]> => {
        const { data } = await requestWithMeta<unknown>("/admin/managers", {
          query: { search: query.search, page: 1, limit: 50 },
        });
        return mapManagers(data);
      },
      get: async (
        id: string,
      ): Promise<{ manager: ManagerProfile; packages: Package[]; bookings: Booking[] }> => {
        const { data } = await requestWithMeta<Record<string, unknown>>(
          `/admin/managers/${encodeURIComponent(id)}`,
        );
        const managerRaw = (data?.manager ?? {}) as Record<string, unknown>;
        const user = (managerRaw.user ?? data?.user) as Record<string, unknown> | undefined;
        const manager = mapManager({
          ...managerRaw,
          ...(user ? { user } : {}),
          ...(data?.stats ? { stats: data.stats } : {}),
        });
        return {
          manager,
          packages: mapPackages(data?.packages ?? []),
          bookings: mapBookings(data?.recentBookings ?? data?.bookings ?? []),
        };
      },
      create: async (payload: {
        name: string;
        email: string;
        password: string;
        businessName: string;
        phone?: string;
        contactNumber?: string;
        businessAddress?: string;
        businessDescription?: string;
      }): Promise<ManagerProfile> => {
        const { data } = await requestWithMeta<Record<string, unknown>>("/admin/managers", {
          method: "POST",
          body: {
            name: payload.name,
            email: payload.email,
            password: payload.password,
            businessName: payload.businessName,
            contactNumber: payload.contactNumber ?? payload.phone ?? "",
            description: payload.businessDescription ?? "",
            address: payload.businessAddress ?? "",
          },
        });
        const managerRaw = (data?.manager ?? data ?? {}) as Record<string, unknown>;
        const user =
          (managerRaw.user as Record<string, unknown> | undefined) ??
          { name: payload.name, email: payload.email };
        const manager = mapManager({ ...managerRaw, user });
        if (!manager.name) manager.name = payload.name;
        if (!manager.email) manager.email = payload.email;
        return manager;
      },
      setActive: async (id: string, isActive: boolean): Promise<ManagerProfile> => {
        const { data } = await requestWithMeta<Record<string, unknown>>(
          `/admin/managers/${encodeURIComponent(id)}/status`,
          { method: "PATCH", body: { status: isActive ? "active" : "inactive" } },
        );
        const raw = (data?.manager ?? data ?? {}) as Record<string, unknown>;
        return mapManager(raw);
      },
    },
    customers: {
      list: async (query: { search?: string; role?: string } = {}): Promise<CustomerProfile[]> => {
        const role = query.role && query.role !== "all" ? query.role : undefined;
        const { data } = await requestWithMeta<unknown>("/admin/customers", {
          query: { search: query.search, role, page: 1, limit: 50 },
        });
        return mapCustomers(data);
      },
      get: async (
        id: string,
      ): Promise<{ user: CustomerProfile; bookings: Booking[]; totalSpent?: number }> => {
        const { data } = await requestWithMeta<Record<string, unknown>>(
          `/admin/customers/${encodeURIComponent(id)}`,
        );
        const userRaw = (data?.user ?? {}) as Record<string, unknown>;
        const user = mapCustomer({
          ...userRaw,
          ...(data?.stats ? { stats: data.stats } : {}),
        });
        return {
          user,
          bookings: mapBookings(data?.recentBookings ?? data?.bookings ?? []),
          totalSpent: Number((data?.stats as Record<string, unknown> | undefined)?.totalAmountPaid ?? user.totalSpent ?? 0),
        };
      },
      updateRole: async (id: string, role: Role): Promise<CustomerProfile> => {
        const { data } = await requestWithMeta<Record<string, unknown>>(
          `/admin/customers/${encodeURIComponent(id)}/role`,
          { method: "PATCH", body: { role } },
        );
        return mapCustomer((data?.user ?? data) as Record<string, unknown>);
      },
    },
    packages: {
      list: async (
        query: {
          search?: string;
          categoryId?: string;
          availability?: string;
          page?: number;
          limit?: number;
        } = {},
      ): Promise<Paginated<Package>> => {
        const isPublished =
          query.availability === "available"
            ? "true"
            : query.availability === "unavailable"
              ? "false"
              : undefined;
        const { data, meta } = await requestWithMeta<unknown>("/admin/packages", {
          query: {
            search: query.search,
            category: query.categoryId,
            isPublished,
            sort: "newest",
            page: query.page,
            limit: clampLimit(query.limit, 9, 50),
          },
        });
        return paginate(mapPackages(data), meta);
      },
      update: async (id: string, payload: PackageInput): Promise<Package> => {
        const { data } = await requestWithMeta<Record<string, unknown>>(
          `/admin/packages/${encodeURIComponent(id)}`,
          { method: "PATCH", body: toServerPackage(payload as unknown as Record<string, unknown>) },
        );
        return mapPackage(data);
      },
      setVisibility: async (id: string, isVisible: boolean): Promise<Package> => {
        const { data } = await requestWithMeta<Record<string, unknown>>(
          `/admin/packages/${encodeURIComponent(id)}/visibility`,
          { method: "PATCH", body: { isPublished: isVisible } },
        );
        return mapPackage(data);
      },
      remove: async (id: string) => {
        const { data } = await requestWithMeta<{ deleted?: boolean; archived?: boolean; message?: string }>(
          `/admin/packages/${encodeURIComponent(id)}`,
          { method: "DELETE" },
        );
        return data;
      },
    },
    categories: {
      create: async (payload: { name: string; description?: string; image?: string }): Promise<Category> => {
        const { data } = await requestWithMeta<Record<string, unknown>>("/admin/categories", {
          method: "POST",
          body: toServerCategory(payload as unknown as Record<string, unknown>),
        });
        return mapCategory(data);
      },
      update: async (
        id: string,
        payload: { name: string; description?: string; image?: string },
      ): Promise<Category> => {
        const { data } = await requestWithMeta<Record<string, unknown>>(
          `/admin/categories/${encodeURIComponent(id)}`,
          { method: "PATCH", body: toServerCategory(payload as unknown as Record<string, unknown>) },
        );
        return mapCategory(data);
      },
      remove: async (id: string) => {
        const { data } = await requestWithMeta<{ deleted: boolean }>(
          `/admin/categories/${encodeURIComponent(id)}`,
          { method: "DELETE" },
        );
        return data;
      },
    },
    bookings: {
      list: async (
        query: {
          search?: string;
          managerId?: string;
          paymentStatus?: string;
          status?: string;
          from?: string;
          to?: string;
          flagged?: string;
          page?: number;
          limit?: number;
        } = {},
      ) => {
        const { data, meta } = await requestWithMeta<unknown>("/admin/bookings", {
          query: {
            search: query.search,
            managerId: query.managerId,
            status: query.status ? serverBookingStatus(query.status) : undefined,
            paymentStatus: query.paymentStatus ? serverPaymentStatus(query.paymentStatus) : undefined,
            flagged: query.flagged,
            eventDateFrom: query.from,
            eventDateTo: query.to,
            page: query.page,
            limit: clampLimit(query.limit, 10, 50),
          },
        });
        return paginate(mapBookings(data), meta);
      },
      get: async (id: string): Promise<Booking> => {
        const { data } = await requestWithMeta<Record<string, unknown>>(
          `/admin/bookings/${encodeURIComponent(id)}`,
        );
        return mapBooking(data);
      },
      flag: async (
        id: string,
        payload: { flagged: boolean; reason?: string; note?: string },
      ): Promise<Booking> => {
        const { data } = await requestWithMeta<Record<string, unknown>>(
          `/admin/bookings/${encodeURIComponent(id)}/flag`,
          {
            method: "PATCH",
            body: {
              flagged: payload.flagged,
              reason: payload.reason ?? "",
              note: payload.note ?? "",
            },
          },
        );
        return mapBooking(data);
      },
      cancel: async (id: string, reason: string): Promise<Booking> => {
        const { data } = await requestWithMeta<Record<string, unknown>>(
          `/admin/bookings/${encodeURIComponent(id)}/cancel`,
          { method: "PATCH", body: { reason } },
        );
        return mapBooking(data);
      },
    },
    transactions: {
      list: async (
        query: {
          status?: string;
          search?: string;
          managerId?: string;
          customerId?: string;
          from?: string;
          to?: string;
          page?: number;
          limit?: number;
        } = {},
      ): Promise<AdminTransactionsResponse> => {
        const { data, meta } = await requestWithMeta<unknown>("/admin/transactions", {
          query: {
            status: query.status ? serverTransactionStatus(query.status) : undefined,
            search: query.search,
            managerId: query.managerId,
            customerId: query.customerId,
            from: query.from,
            to: query.to,
            page: query.page,
            limit: clampLimit(query.limit, 10, 50),
          },
        });
        return mapAdminTransactions(data, meta);
      },
      get: async (id: string): Promise<Transaction> => {
        const { data } = await requestWithMeta<Record<string, unknown>>(
          `/admin/transactions/${encodeURIComponent(id)}`,
        );
        const raw = ((data?.transaction ?? data ?? {}) as Record<string, unknown>);
        const tx = mapTransaction(raw);
        const booking = data?.booking as Record<string, unknown> | undefined;
        if (booking) {
          if (booking.packageName) tx.packageName = String(booking.packageName);
          if (booking.bookingCode) tx.bookingCode = String(booking.bookingCode);
          if (booking.id) tx.bookingId = String(booking.id);
        }
        const customer = data?.customer as Record<string, unknown> | undefined;
        if (customer) {
          tx.customer = {
            id: String(customer.id ?? tx.customer?.id ?? ""),
            name: String(customer.name ?? tx.customer?.name ?? ""),
            email: customer.email ? String(customer.email) : tx.customer?.email,
            image: customer.image ? String(customer.image) : tx.customer?.image,
          };
        }
        const manager = data?.manager as Record<string, unknown> | undefined;
        if (manager) {
          tx.manager = {
            id: String(manager.id ?? tx.manager?.id ?? ""),
            name: String(manager.name ?? tx.manager?.name ?? ""),
            businessName: String(tx.manager?.businessName || manager.businessName || manager.name || ""),
          };
        }
        return tx;
      },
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
