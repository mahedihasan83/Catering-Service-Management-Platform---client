// ─────────────────────────────────────────────────────────────────────────────
// CaterPro API adapter
//
// The Express API (see docs/API_CONTRACT.md) speaks its own wire format:
//   • list endpoints answer `{ success, data: T[], meta: { pagination } }`
//   • booking / payment / transaction statuses are Title Case ("Completed")
//   • bookings are flat (`eventLocation`, `customerName`, `packageSnapshot`)
//
// The UI is written against the normalized shapes in `types/index.ts`
// (`Paginated<T>`, lowercase statuses, `booking.location`, `booking.customer`…).
// This module is the single place where the two meet, so components never have
// to know about the wire format.
// ─────────────────────────────────────────────────────────────────────────────

import type {
  AdminOverview,
  AdminTransactionsResponse,
  Booking,
  BookingStatus,
  Category,
  CustomerOverview,
  CustomerProfile,
  ManagerOverview,
  ManagerPaymentsResponse,
  ManagerProfile,
  ManagerSummary,
  Package,
  Paginated,
  PaymentStatus,
  Review,
  Transaction,
  TransactionStatus,
} from "@/types";

type AnyRecord = Record<string, any>;

// ── Status translation ───────────────────────────────────────────────────────

const BOOKING_STATUS_TO_SERVER: Record<BookingStatus, string> = {
  pending: "Pending",
  confirmed: "Confirmed",
  preparation: "Preparation",
  in_progress: "In Progress",
  completed: "Completed",
  rejected: "Rejected",
  cancelled: "Cancelled",
};

const PAYMENT_STATUS_TO_SERVER: Record<PaymentStatus, string> = {
  unpaid: "Unpaid",
  pending: "Pending",
  paid: "Paid",
  failed: "Failed",
  refunded: "Refunded",
};

const TRANSACTION_STATUS_TO_SERVER: Record<TransactionStatus, string> = {
  pending: "Pending",
  paid: "Paid",
  failed: "Failed",
  cancelled: "Cancelled",
  refunded: "Refunded",
};

function normalizeKey(value: unknown): string {
  return String(value ?? "")
    .trim()
    .toLowerCase()
    .replace(/[\s-]+/g, "_");
}

/** Client status  →  API status ("in_progress" → "In Progress"). */
export function serverBookingStatus(status: BookingStatus | string): string {
  return BOOKING_STATUS_TO_SERVER[status as BookingStatus] ?? String(status);
}

export function serverPaymentStatus(status: PaymentStatus | string): string {
  return PAYMENT_STATUS_TO_SERVER[status as PaymentStatus] ?? String(status);
}

export function serverTransactionStatus(status: TransactionStatus | string): string {
  return TRANSACTION_STATUS_TO_SERVER[status as TransactionStatus] ?? String(status);
}

/** API status  →  client status ("In Progress" | "in progress" → "in_progress"). */
export function tryClientBookingStatus(value: unknown): BookingStatus | null {
  const key = normalizeKey(value);
  const match = (Object.keys(BOOKING_STATUS_TO_SERVER) as BookingStatus[]).find(
    (status) => normalizeKey(BOOKING_STATUS_TO_SERVER[status]) === key,
  );
  return match ?? null;
}

export function clientBookingStatus(value: unknown): BookingStatus {
  return tryClientBookingStatus(value) ?? "pending";
}

export function clientPaymentStatus(value: unknown): PaymentStatus {
  const key = normalizeKey(value);
  const match = (Object.keys(PAYMENT_STATUS_TO_SERVER) as PaymentStatus[]).find(
    (status) => normalizeKey(PAYMENT_STATUS_TO_SERVER[status]) === key,
  );
  return match ?? "unpaid";
}

export function clientTransactionStatus(value: unknown): TransactionStatus {
  const key = normalizeKey(value);
  const match = (Object.keys(TRANSACTION_STATUS_TO_SERVER) as TransactionStatus[]).find(
    (status) => normalizeKey(TRANSACTION_STATUS_TO_SERVER[status]) === key,
  );
  return match ?? "pending";
}

// ── Pagination ───────────────────────────────────────────────────────────────

/**
 * Wraps a `data[]` payload plus the API `meta` block into the `Paginated<T>`
 * shape the UI consumes. The API uses both `meta.pagination` and a flat `meta`.
 */
export function paginate<T>(items: T[], meta?: unknown): Paginated<T> {
  const block = (meta ?? {}) as AnyRecord;
  const source = (block.pagination ?? block) as AnyRecord;
  const total = Number(source.total ?? items.length) || items.length;
  const page = Number(source.page ?? 1) || 1;
  const limit = Number(source.limit ?? Math.max(items.length, 1)) || Math.max(items.length, 1);
  return {
    items,
    total,
    page,
    limit,
    totalPages: Number(source.totalPages ?? Math.max(Math.ceil(total / limit), 1)) || 1,
    hasNextPage: Boolean(source.hasNextPage ?? page * limit < total),
    hasPrevPage: Boolean(source.hasPrevPage ?? page > 1),
    ...(block.counts ? { counts: block.counts } : {}),
    ...(block.byStatus ? { byStatus: block.byStatus } : {}),
  } as Paginated<T>;
}

// ── Entities ─────────────────────────────────────────────────────────────────

export function mapMenuItem(item: AnyRecord) {
  return {
    id: String(item.id ?? item._id ?? ""),
    name: String(item.name ?? ""),
    description: String(item.description ?? ""),
    category: String(item.category ?? "Others"),
    image: String(item.image ?? ""),
  };
}

function mapMenuItems(items: unknown) {
  return Array.isArray(items) ? items.map(mapMenuItem) : [];
}

export function mapManagerSummary(raw?: AnyRecord | null): ManagerSummary | undefined {
  if (!raw) return undefined;
  const isActive = raw.status ? raw.status !== "inactive" : raw.isActive;
  return {
    id: String(raw.id ?? raw.userId ?? ""),
    name: String(raw.name ?? raw.businessName ?? ""),
    email: raw.email ?? undefined,
    image: raw.image ?? raw.businessImage ?? undefined,
    businessName: String(raw.businessName ?? ""),
    businessDescription: String(raw.description ?? raw.businessDescription ?? ""),
    contactNumber: String(raw.contactNumber ?? ""),
    businessAddress: String(raw.address ?? raw.businessAddress ?? ""),
    businessImage: String(raw.businessImage ?? ""),
    ...(isActive === undefined ? {} : { isActive: Boolean(isActive) }),
  };
}

export function mapPackage(raw: AnyRecord): Package {
  const category = raw.category ?? null;
  const pkg: Package = {
    id: String(raw.id ?? raw._id ?? ""),
    name: String(raw.name ?? ""),
    description: String(raw.description ?? ""),
    category: {
      id: String(category?.id ?? raw.categoryId ?? ""),
      name: String(category?.name ?? "Catering"),
    },
    image: String(raw.image ?? ""),
    gallery: Array.isArray(raw.images) ? raw.images : [],
    pricePerPerson: Number(raw.pricePerPerson ?? 0),
    minGuests: Number(raw.minGuests ?? 1),
    menuItems: mapMenuItems(raw.menuItems),
    additionalInfo: String(raw.additionalInfo ?? ""),
    managerId: String(raw.managerId ?? ""),
    isFeatured: Boolean(raw.isFeatured),
    isAvailable: raw.isPublished !== false && raw.isDeleted !== true,
    isVisible: raw.isPublished !== false && raw.isDeleted !== true,
    avgRating: Number(raw.averageRating ?? raw.avgRating ?? 0),
    reviewCount: Number(raw.reviewCount ?? 0),
    createdAt: String(raw.createdAt ?? new Date().toISOString()),
  };
  const manager = mapManagerSummary(raw.manager);
  if (manager) pkg.manager = manager;
  if (raw.updatedAt) pkg.updatedAt = String(raw.updatedAt);
  if (raw.totalBookings !== undefined) pkg.totalBookings = Number(raw.totalBookings);
  if (raw.menuItemCount !== undefined) pkg.menuItemCount = Number(raw.menuItemCount);
  if (raw.isDeleted !== undefined) pkg.isDeleted = Boolean(raw.isDeleted);
  if (Array.isArray(raw.reviews)) pkg.reviews = mapReviews(raw.reviews);
  return pkg;
}

export function mapPackages(items: unknown): Package[] {
  return Array.isArray(items) ? items.map(mapPackage) : [];
}

export function mapCategory(raw: AnyRecord): Category {
  const category: Category = {
    id: String(raw.id ?? raw._id ?? ""),
    name: String(raw.name ?? ""),
    description: String(raw.description ?? ""),
    image: String(raw.image ?? ""),
  };
  if (raw.packageCount !== undefined) category.packageCount = Number(raw.packageCount);
  if (raw.slug) category.slug = String(raw.slug);
  if (raw.icon) category.icon = String(raw.icon);
  if (raw.isActive !== undefined) category.isActive = Boolean(raw.isActive);
  if (raw.order !== undefined) category.order = Number(raw.order);
  if (raw.createdAt) category.createdAt = String(raw.createdAt);
  if (raw.updatedAt) category.updatedAt = String(raw.updatedAt);
  return category;
}

export function mapCategories(items: unknown): Category[] {
  return Array.isArray(items) ? items.map(mapCategory) : [];
}

export function mapTransaction(raw: AnyRecord): Transaction {
  const transaction: Transaction = {
    id: String(raw.id ?? raw._id ?? ""),
    transactionId: String(raw.transactionId ?? ""),
    bookingId: String(raw.bookingId ?? ""),
    bookingCode: String(raw.bookingCode ?? ""),
    customer: {
      id: String(raw.customerId ?? ""),
      name: String(raw.customerName ?? ""),
      email: String(raw.customerEmail ?? ""),
    },
    manager: {
      id: String(raw.managerId ?? ""),
      name: String(raw.managerBusinessName ?? ""),
      businessName: String(raw.managerBusinessName ?? ""),
    },
    packageName: String(raw.packageName ?? ""),
    amount: Number(raw.amount ?? 0),
    currency: String(raw.currency ?? "BDT"),
    method: String(raw.paymentMethod ?? "SSLCommerz"),
    status: clientTransactionStatus(raw.status),
    createdAt: String(raw.createdAt ?? new Date().toISOString()),
  };
  if (raw.paidAt) transaction.paidAt = String(raw.paidAt);
  if (raw.updatedAt) transaction.updatedAt = String(raw.updatedAt);
  transaction.gatewayResponse = {
    valId: raw.valId ?? "",
    bankTranId: raw.bankTranId ?? "",
    cardType: raw.cardType ?? "",
    cardNo: raw.cardNo ?? "",
    gatewayStatus: raw.gatewayStatus ?? "",
    failureReason: raw.failureReason ?? "",
    refundReason: raw.refundReason ?? "",
    refundReference: raw.refundReference ?? "",
  };
  return transaction;
}

export function mapTransactions(items: unknown): Transaction[] {
  return Array.isArray(items) ? items.map(mapTransaction) : [];
}

function mapPackageSnapshot(snapshot: AnyRecord | null | undefined) {
  const snap = snapshot ?? {};
  return {
    id: String(snap.packageId ?? ""),
    name: String(snap.packageName ?? "Catering package"),
    image: String(snap.packageImage ?? ""),
    category: String(snap.categoryName ?? "Catering"),
    pricePerPerson: Number(snap.pricePerPerson ?? 0),
    minGuests: Number(snap.minGuests ?? 1),
    menuItems: mapMenuItems(snap.menuItems),
    additionalInfo: String(snap.additionalInfo ?? ""),
  };
}

export function mapBooking(raw: AnyRecord): Booking {
  const transactions = Array.isArray(raw.transactions)
    ? raw.transactions.map(mapTransaction)
    : Array.isArray(raw.payments)
      ? raw.payments.map(mapTransaction)
      : [];

  const booking: Booking = {
    id: String(raw.id ?? raw._id ?? ""),
    bookingCode: String(raw.bookingCode ?? ""),
    customerId: String(raw.customerId ?? ""),
    customer: {
      id: String(raw.customerId ?? ""),
      name: String(raw.customerName ?? raw.customer?.name ?? ""),
      email: String(raw.customerEmail ?? raw.customer?.email ?? ""),
      phone: String(raw.customerPhone ?? raw.customer?.phone ?? ""),
    },
    managerId: String(raw.managerId ?? ""),
    packageId: String(raw.packageId ?? ""),
    package: mapPackageSnapshot(raw.packageSnapshot ?? raw.package),
    eventType: String(raw.eventType ?? ""),
    eventDate: String(raw.eventDate ?? ""),
    location: String(raw.eventLocation ?? raw.location ?? ""),
    guestCount: Number(raw.guestCount ?? 0),
    specialInstructions: String(raw.specialInstructions ?? ""),
    contactPhone: String(raw.contactPhone ?? ""),
    pricePerPerson: Number(raw.pricePerPerson ?? 0),
    totalAmount: Number(raw.totalAmount ?? 0),
    currency: String(raw.currency ?? "BDT"),
    status: clientBookingStatus(raw.status),
    paymentStatus: clientPaymentStatus(raw.paymentStatus),
    rejectionReason: String(raw.rejectionReason ?? ""),
    cancelReason: String(raw.cancellationReason ?? raw.cancelReason ?? ""),
    managerNote: String(raw.managerNote ?? ""),
    flagged: Boolean(raw.flagged),
    flagReason: String(raw.flagReason ?? ""),
    adminNote: String(raw.adminNote ?? ""),
    timeline: Array.isArray(raw.statusHistory)
      ? raw.statusHistory.map((entry: AnyRecord) => ({
          status:
            tryClientBookingStatus(entry.status) ??
            String(entry.status ?? "").toLowerCase(),
          at: String(entry.changedAt ?? entry.at ?? entry.createdAt ?? ""),
          note: String(entry.note ?? ""),
        }))
      : Array.isArray(raw.timeline)
        ? raw.timeline
        : [],
    createdAt: String(raw.createdAt ?? new Date().toISOString()),
  };

  if (raw.managerBusinessName || raw.manager) {
    booking.manager = {
      id: String(raw.managerId ?? raw.manager?.id ?? ""),
      name: String(raw.managerBusinessName ?? raw.manager?.businessName ?? ""),
      businessName: String(raw.managerBusinessName ?? raw.manager?.businessName ?? ""),
      businessImage: String(raw.manager?.businessImage ?? ""),
      businessDescription: String(raw.manager?.description ?? ""),
      contactNumber: String(raw.manager?.contactNumber ?? ""),
    };
  }
  if (transactions.length) {
    booking.payments = transactions;
    booking.payment = transactions[0];
  }
  if (raw.updatedAt) booking.updatedAt = String(raw.updatedAt);
  if (raw.acceptedAt) booking.acceptedAt = String(raw.acceptedAt);
  if (raw.completedAt) booking.completedAt = String(raw.completedAt);
  if (raw.paidAt) booking.paidAt = String(raw.paidAt);
  if (raw.rejectedAt) booking.rejectedAt = String(raw.rejectedAt);
  if (raw.cancelledAt) booking.cancelledAt = String(raw.cancelledAt);
  if (raw.refundedAt) booking.refundedAt = String(raw.refundedAt);
  if (raw.flaggedAt) booking.flaggedAt = String(raw.flaggedAt);
  if (raw.flaggedBy) booking.flaggedBy = String(raw.flaggedBy);
  if (raw.cancelledBy) booking.cancelledBy = String(raw.cancelledBy);
  if (Array.isArray(raw.reports)) booking.reports = raw.reports;
  if (raw.allowedNextStatuses) booking.allowedNextStatuses = raw.allowedNextStatuses;
  if (raw.canCancel !== undefined) booking.canCancel = Boolean(raw.canCancel);
  if (raw.canPay !== undefined) booking.canPay = Boolean(raw.canPay);
  if (raw.canReview !== undefined) booking.canReview = Boolean(raw.canReview);
  if (raw.hasReview !== undefined) booking.hasReview = Boolean(raw.hasReview);
  if (raw.review !== undefined) booking.review = raw.review ? mapReview(raw.review) : null;
  if (raw.canAdminCancel !== undefined) booking.canAdminCancel = Boolean(raw.canAdminCancel);
  return booking;
}

export function mapBookings(items: unknown): Booking[] {
  return Array.isArray(items) ? items.map(mapBooking) : [];
}

export function mapReview(raw: AnyRecord): Review {
  const review: Review = {
    id: String(raw.id ?? raw._id ?? ""),
    rating: Number(raw.rating ?? 0),
    comment: String(raw.comment ?? ""),
    customer: {
      name: String(raw.customerName ?? raw.customer?.name ?? "CaterPro Customer"),
      image: String(raw.customerImage ?? raw.customer?.image ?? ""),
    },
    packageName: String(raw.packageName ?? ""),
    createdAt: String(raw.createdAt ?? new Date().toISOString()),
  };
  if (raw.bookingId) review.bookingId = String(raw.bookingId);
  if (raw.packageId) review.packageId = String(raw.packageId);
  return review;
}

export function mapReviews(items: unknown): Review[] {
  return Array.isArray(items) ? items.map(mapReview) : [];
}

// ── Directory records (admin console) ────────────────────────────────────────

export function mapManager(raw: AnyRecord): ManagerProfile {
  const user = raw.user ?? {};
  const stats = raw.stats ?? {};
  const manager: ManagerProfile = {
    id: String(raw.userId ?? raw.id ?? user.id ?? ""),
    name: String(user.name ?? raw.name ?? ""),
    email: String(user.email ?? raw.email ?? ""),
    businessName: String(raw.businessName ?? ""),
    businessDescription: String(raw.description ?? raw.businessDescription ?? ""),
    contactNumber: String(raw.contactNumber ?? ""),
    businessAddress: String(raw.address ?? raw.businessAddress ?? ""),
    businessImage: String(raw.businessImage ?? ""),
    isActive: raw.status ? raw.status !== "inactive" : raw.isActive !== false,
    role: "manager",
  };
  if (user.image) manager.image = String(user.image);
  if (user.phone) manager.phone = String(user.phone);
  if (stats.packageCount !== undefined || raw.packageCount !== undefined) {
    manager.packageCount = Number(stats.packageCount ?? raw.packageCount ?? 0);
  }
  if (stats.totalBookings !== undefined || raw.bookingCount !== undefined) {
    manager.bookingCount = Number(stats.totalBookings ?? raw.bookingCount ?? 0);
  }
  if (stats.totalRevenueReceived !== undefined || raw.revenue !== undefined) {
    manager.revenue = Number(stats.totalRevenueReceived ?? raw.revenue ?? 0);
  }
  if (raw.createdAt) manager.createdAt = String(raw.createdAt);
  return manager;
}

export function mapManagers(items: unknown): ManagerProfile[] {
  return Array.isArray(items) ? items.map(mapManager) : [];
}

export function mapCustomer(raw: AnyRecord): CustomerProfile {
  const stats = raw.stats ?? {};
  const customer: CustomerProfile = {
    id: String(raw.id ?? raw._id ?? ""),
    name: String(raw.name ?? ""),
    email: String(raw.email ?? ""),
    image: String(raw.image ?? ""),
    phone: String(raw.phone ?? ""),
    address: String(raw.address ?? ""),
    role: (raw.role ?? "customer") as CustomerProfile["role"],
  };
  if (raw.isActive !== undefined) customer.isActive = Boolean(raw.isActive);
  const bookingCount = stats.totalBookings ?? raw.bookingCount;
  if (bookingCount !== undefined) customer.bookingCount = Number(bookingCount);
  const totalSpent = stats.totalPaid ?? stats.totalAmountPaid ?? raw.totalSpent;
  if (totalSpent !== undefined) customer.totalSpent = Number(totalSpent);
  if (raw.createdAt) customer.createdAt = String(raw.createdAt);
  return customer;
}

export function mapCustomers(items: unknown): CustomerProfile[] {
  return Array.isArray(items) ? items.map(mapCustomer) : [];
}

// ── Dashboard overviews ──────────────────────────────────────────────────────

function distributionToBreakdown(rows: unknown, labelKey = "status") {
  if (!Array.isArray(rows)) return [];
  return rows.map((row: AnyRecord) => ({
    name: String(row[labelKey] ?? row._id ?? ""),
    value: Number(row.count ?? 0),
  }));
}

export function mapCustomerOverview(raw: AnyRecord): CustomerOverview {
  const stats = raw.stats ?? {};
  return {
    stats: {
      totalBookings: Number(stats.totalBookings ?? 0),
      pendingRequests: Number(stats.pendingRequests ?? 0),
      confirmedBookings: Number(stats.confirmedBookings ?? 0),
      completedEvents: Number(stats.completedEvents ?? 0),
      totalPaid: Number(stats.totalAmountPaid ?? stats.totalPaid ?? 0),
      awaitingPaymentCount: Number(stats.awaitingPaymentCount ?? 0),
      awaitingPaymentAmount: Number(stats.awaitingPaymentAmount ?? 0),
      successfulTransactions: Number(stats.successfulTransactions ?? 0),
    },
    statusBreakdown: distributionToBreakdown(raw.bookingStatusDistribution),
    monthlySpend: Array.isArray(raw.monthlySpending) ? raw.monthlySpending : [],
    recentBookings: mapBookings(raw.recentBookings),
    nextEvent: raw.nextEvent ? mapBooking(raw.nextEvent) : null,
    paymentStatusDistribution: Array.isArray(raw.paymentStatusDistribution)
      ? raw.paymentStatusDistribution.map((row: AnyRecord) => ({
          paymentStatus: clientPaymentStatus(row.paymentStatus),
          count: Number(row.count ?? 0),
        }))
      : [],
  } as CustomerOverview;
}

export function mapManagerOverview(raw: AnyRecord): ManagerOverview {
  const stats = raw.stats ?? {};
  return {
    stats: {
      totalPackages: Number(stats.totalPackages ?? 0),
      totalRequests: Number(stats.totalBookingRequests ?? stats.totalRequests ?? 0),
      confirmedBookings: Number(stats.confirmedBookings ?? 0),
      completedEvents: Number(stats.completedEvents ?? 0),
      totalRevenue: Number(stats.totalRevenueReceived ?? stats.totalRevenue ?? 0),
      awaitingPaymentCount: Number(stats.completedEventsAwaitingPayment ?? stats.awaitingPaymentCount ?? 0),
      awaitingPaymentAmount: Number(stats.awaitingPaymentAmount ?? 0),
      successfulTransactions: Number(stats.successfulTransactions ?? 0),
      pendingRequests: Number(stats.pendingRequests ?? 0),
      activeEvents: Number(stats.activeEvents ?? 0),
      averageRating: Number(stats.averageRating ?? 0),
      reviewCount: Number(stats.reviewCount ?? 0),
    },
    monthlyRevenue: Array.isArray(raw.monthlyRevenue) ? raw.monthlyRevenue : [],
    statusBreakdown: distributionToBreakdown(raw.bookingStatusDistribution),
    recentBookings: mapBookings(raw.recentBookings),
    awaitingPayment: mapBookings(raw.awaitingPaymentEvents ?? raw.awaitingPayment),
    topPackages: Array.isArray(raw.popularPackages)
      ? raw.popularPackages.map((row: AnyRecord) => ({
          name: String(row.packageName ?? "Catering Package"),
          bookings: Number(row.bookings ?? 0),
          revenue: Number(row.paidRevenue ?? row.revenue ?? 0),
        }))
      : [],
    paymentOverview: raw.paymentOverview,
    monthlyBookings: Array.isArray(raw.monthlyBookings) ? raw.monthlyBookings : [],
  } as ManagerOverview;
}

export function mapAdminOverview(raw: AnyRecord): AdminOverview {
  const stats = raw.stats ?? {};
  return {
    stats: {
      totalCustomers: Number(stats.totalCustomers ?? 0),
      totalManagers: Number(stats.totalManagers ?? 0),
      totalPackages: Number(stats.totalPackages ?? 0),
      totalBookings: Number(stats.totalBookings ?? 0),
      completedEvents: Number(stats.totalCompletedEvents ?? stats.completedEvents ?? 0),
      totalRevenue: Number(stats.totalRevenueReceived ?? stats.totalRevenue ?? 0),
      pendingRequests: Number(stats.pendingRequests ?? 0),
      confirmedBookings: Number(stats.confirmedBookings ?? 0),
      awaitingPaymentCount: Number(stats.completedEventsAwaitingPayment ?? 0),
      awaitingPaymentAmount: Number(stats.awaitingPaymentAmount ?? 0),
      successfulTransactions: Number(stats.successfulTransactions ?? 0),
      activeManagers: Number(stats.activeManagers ?? 0),
      publishedPackages: Number(stats.publishedPackages ?? 0),
    },
    monthlyRevenue: Array.isArray(raw.monthlyRevenue) ? raw.monthlyRevenue : [],
    statusBreakdown: distributionToBreakdown(raw.bookingStatusDistribution),
    topPackages: Array.isArray(raw.topPackages)
      ? raw.topPackages.map((row: AnyRecord) => ({
          name: String(row.packageName ?? "Catering Package"),
          bookings: Number(row.bookings ?? 0),
          revenue: Number(row.paidRevenue ?? 0),
        }))
      : [],
    recentTransactions: mapTransactions(raw.recentTransactions ?? []),
    recentBookings: mapBookings(raw.recentBookings ?? []),
    transactionSummary: raw.transactionSummary,
    categoryDistribution: Array.isArray(raw.categoryDistribution) ? raw.categoryDistribution : [],
  } as AdminOverview;
}

// ── Payment dashboards ───────────────────────────────────────────────────────

export function mapManagerPayments(data: unknown, meta: unknown): ManagerPaymentsResponse {
  const block = (meta ?? {}) as AnyRecord;
  const summary = block.summary ?? {};
  const items = mapTransactions(data);
  return {
    ...paginate(items, block),
    items,
    summary: {
      totalReceived: Number(summary.totalReceived ?? 0),
      successfulTransactions: Number(summary.successfulTransactions ?? 0),
      pendingAmount: Number(summary.pendingAmount ?? 0),
      awaitingPaymentBookings: mapBookings(block.awaitingPaymentBookings),
      awaitingPaymentBookingsCount: Number(summary.awaitingPaymentBookingsCount ?? 0),
      failedTransactions: Number(summary.failedTransactions ?? 0),
      refundedAmount: Number(summary.refundedAmount ?? 0),
    },
  };
}

export function mapCustomerPayments(data: unknown, meta: unknown) {
  const block = (meta ?? {}) as AnyRecord;
  const summary = block.summary ?? {};
  const items = mapTransactions(data);
  return {
    ...paginate(items, block),
    items,
    summary: {
      totalPaid: Number(summary.totalReceived ?? 0),
      paidCount: Number(summary.successfulTransactions ?? 0),
      pendingCount: Number(summary.pendingTransactions ?? 0),
      pendingAmount: Number(summary.pendingAmount ?? 0),
      failedCount: Number(summary.failedTransactions ?? 0),
      refundedAmount: Number(summary.refundedAmount ?? 0),
    },
  };
}

export function mapAdminTransactions(data: unknown, meta: unknown): AdminTransactionsResponse {
  const block = (meta ?? {}) as AnyRecord;
  const summary = block.summary ?? {};
  const platform = block.platformSummary ?? summary;
  const items = mapTransactions(data);
  return {
    ...paginate(items, block),
    items,
    summary: {
      totalRevenue: Number(platform.totalReceived ?? 0),
      successful: Number(platform.successfulTransactions ?? 0),
      pending: Number(platform.pendingTransactions ?? 0),
      failed: Number(platform.failedTransactions ?? 0),
      refunded: Number(platform.refundedTransactions ?? 0),
      pendingAmount: Number(platform.pendingAmount ?? 0),
      refundedAmount: Number(platform.refundedAmount ?? 0),
    },
  };
}

// ── Request shaping ──────────────────────────────────────────────────────────

const SERVER_MENU_CATEGORIES = ["Appetizer", "Main Course", "Dessert", "Beverage", "Snacks", "Others"] as const;

/** Map any legacy/free-form food category onto the server's strict enum. */
export function serverMenuCategory(value: unknown): (typeof SERVER_MENU_CATEGORIES)[number] {
  const key = String(value ?? "")
    .trim()
    .toLowerCase();
  const direct = SERVER_MENU_CATEGORIES.find((category) => category.toLowerCase() === key);
  if (direct) return direct;
  if (key === "side dish" || key === "salad" || key === "other") return "Others";
  if (key === "bread") return "Snacks";
  return "Others";
}

/** Menu item payloads must always satisfy the API schema (description ≥ 2 chars). */
export function toServerMenuItems(items: unknown) {
  if (!Array.isArray(items)) return [];
  return items.map((item: AnyRecord) => {
    const name = String(item.name ?? "").trim();
    const description = String(item.description ?? "").trim();
    return {
      name,
      description: description.length >= 2 ? description : `A freshly prepared ${name || "dish"} for your event.`,
      category: serverMenuCategory(item.category),
      image: String(item.image ?? "").trim() || undefined,
    };
  });
}

/** `PackageInput` (UI) → `packageCreateSchema` / `packageUpdateSchema` (API). */
export function toServerPackage(payload: AnyRecord) {
  const body: AnyRecord = {
    name: payload.name,
    description: payload.description,
    categoryId: payload.categoryId,
    image: payload.image,
    pricePerPerson: payload.pricePerPerson,
    minGuests: payload.minGuests,
    menuItems: toServerMenuItems(payload.menuItems),
    additionalInfo: String(payload.additionalInfo ?? ""),
    isPublished: payload.isAvailable ?? payload.isPublished ?? true,
  };
  if (payload.images !== undefined) body.images = payload.images;
  if (payload.isFeatured !== undefined) body.isFeatured = Boolean(payload.isFeatured);
  return body;
}

/** `BookingInput` (UI) → `bookingCreateSchema` (API). */
export function toServerBooking(payload: AnyRecord) {
  return {
    packageId: payload.packageId,
    eventType: String(payload.eventType ?? "").trim() || "Event",
    eventDate: payload.eventDate,
    eventLocation: payload.location ?? payload.eventLocation,
    guestCount: payload.guestCount,
    specialInstructions: payload.specialInstructions ?? "",
    contactPhone: payload.contactPhone ?? "",
  };
}

/** Category form (UI) → `categoryCreateSchema` / `categoryUpdateSchema` (API). */
export function toServerCategory(payload: AnyRecord) {
  const name = String(payload.name ?? "").trim();
  const description = String(payload.description ?? "").trim();
  const body: AnyRecord = {
    name,
    description: description.length >= 5 ? description : `Catering category: ${name || "menu"}`,
  };
  if (payload.image !== undefined) body.image = String(payload.image ?? "").trim() || undefined;
  if (payload.icon !== undefined) body.icon = String(payload.icon ?? "").trim();
  if (payload.isActive !== undefined) body.isActive = Boolean(payload.isActive);
  if (payload.order !== undefined) body.order = Number(payload.order);
  return body;
}

/** Ensure paged list limits stay within what each API endpoint accepts. */
export function clampLimit(limit: number | undefined, fallback: number, max: number): number {
  const value = Number(limit);
  if (!Number.isFinite(value) || value <= 0) return fallback;
  return Math.min(Math.floor(value), max);
}
