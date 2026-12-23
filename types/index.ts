// ── Shared domain types for the CaterPro client ──────────────────────────────
// These mirror the Express API contract documented in docs/API_CONTRACT.md

export type Role = "customer" | "manager" | "admin";

export interface AppUser {
  id: string;
  name: string;
  email: string;
  emailVerified?: boolean;
  image?: string | null;
  role: Role;
  phone?: string | null;
  address?: string | null;
  // Catering business fields (used by managers)
  businessName?: string | null;
  businessDescription?: string | null;
  contactNumber?: string | null;
  businessAddress?: string | null;
  businessImage?: string | null;
  isActive?: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface Category {
  id: string;
  name: string;
  description?: string;
  image?: string;
  packageCount?: number;
  createdAt?: string;
}

export type FoodCategory =
  | "Main Course"
  | "Appetizer"
  | "Dessert"
  | "Beverage"
  | "Side Dish"
  | "Salad"
  | "Bread"
  | "Other";

export interface MenuItem {
  id: string;
  name: string;
  description?: string;
  category: string;
  image?: string;
}

export interface ManagerSummary {
  id: string;
  name: string;
  email?: string;
  image?: string;
  businessName?: string;
  businessDescription?: string;
  contactNumber?: string;
  businessAddress?: string;
  businessImage?: string;
  isActive?: boolean;
}

export interface Package {
  id: string;
  name: string;
  description: string;
  category: { id: string; name: string };
  image: string;
  gallery?: string[];
  pricePerPerson: number;
  minGuests: number;
  menuItems: MenuItem[];
  additionalInfo?: string;
  managerId: string;
  manager?: ManagerSummary;
  isFeatured?: boolean;
  isAvailable: boolean;
  isVisible?: boolean;
  avgRating?: number;
  reviewCount?: number;
  totalBookings?: number;
  createdAt: string;
  updatedAt?: string;
}

export interface PackageInput {
  name: string;
  description: string;
  categoryId: string;
  image: string;
  pricePerPerson: number;
  minGuests: number;
  menuItems: Array<Omit<MenuItem, "id"> & { id?: string }>;
  additionalInfo?: string;
  isFeatured?: boolean;
  isAvailable?: boolean;
}

export type BookingStatus =
  | "pending"
  | "confirmed"
  | "preparation"
  | "in_progress"
  | "completed"
  | "rejected"
  | "cancelled";

export type PaymentStatus = "unpaid" | "pending" | "paid" | "failed" | "refunded";

export type TransactionStatus = "pending" | "paid" | "failed" | "refunded";

export interface BookingPackageSnapshot {
  id: string;
  name: string;
  image?: string;
  category?: string;
  pricePerPerson: number;
  minGuests?: number;
  menuItems?: MenuItem[];
  additionalInfo?: string;
}

export interface BookingCustomer {
  id: string;
  name: string;
  email?: string;
  image?: string;
  phone?: string;
}

export interface Booking {
  id: string;
  bookingCode?: string;
  customerId: string;
  customer: BookingCustomer;
  managerId: string;
  manager?: ManagerSummary;
  packageId: string;
  package: BookingPackageSnapshot;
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
  payments?: Transaction[];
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

export interface BookingInput {
  packageId: string;
  eventType?: string;
  eventDate: string;
  location: string;
  guestCount: number;
  specialInstructions?: string;
  contactPhone?: string;
}

export interface Transaction {
  id: string;
  transactionId: string;
  bookingId: string;
  bookingCode?: string;
  customer?: { id: string; name: string; email?: string; image?: string };
  manager?: { id: string; name: string; businessName?: string };
  packageName?: string;
  amount: number;
  currency?: string;
  method?: string;
  status: TransactionStatus;
  gatewayUrl?: string;
  createdAt: string;
  paidAt?: string | null;
  updatedAt?: string;
  gatewayResponse?: Record<string, unknown>;
}

export interface Review {
  id: string;
  bookingId?: string;
  packageId?: string;
  packageName?: string;
  rating: number;
  comment: string;
  customer?: { name: string; image?: string };
  createdAt: string;
}

export interface Paginated<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface PackageQuery {
  search?: string;
  categoryId?: string;
  minPrice?: number;
  maxPrice?: number;
  sort?: "price_asc" | "price_desc" | "newest" | "popular";
  featured?: boolean;
  page?: number;
  limit?: number;
}

export interface CustomerOverview {
  stats: {
    totalBookings: number;
    pendingRequests: number;
    confirmedBookings: number;
    completedEvents: number;
    totalPaid: number;
  };
  statusBreakdown: Array<{ name: string; value: number }>;
  monthlySpend: Array<{ month: string; amount: number }>;
  recentBookings: Booking[];
}

export interface ManagerOverview {
  stats: {
    totalPackages: number;
    totalRequests: number;
    confirmedBookings: number;
    completedEvents: number;
    totalRevenue: number;
    awaitingPaymentCount: number;
    awaitingPaymentAmount: number;
    successfulTransactions: number;
  };
  monthlyRevenue: Array<{ month: string; revenue: number }>;
  statusBreakdown: Array<{ name: string; value: number }>;
  recentBookings: Booking[];
  awaitingPayment: Booking[];
  topPackages?: Array<{ name: string; bookings: number; revenue: number }>;
}

export interface AdminOverview {
  stats: {
    totalCustomers: number;
    totalManagers: number;
    totalPackages: number;
    totalBookings: number;
    completedEvents: number;
    totalRevenue: number;
  };
  monthlyRevenue: Array<{ month: string; revenue: number }>;
  statusBreakdown: Array<{ name: string; value: number }>;
  topPackages: Array<{ name: string; bookings: number; revenue: number }>;
  recentTransactions?: Transaction[];
}

export interface ManagerProfile {
  id: string;
  name: string;
  email: string;
  image?: string;
  phone?: string;
  businessName?: string;
  businessDescription?: string;
  contactNumber?: string;
  businessAddress?: string;
  businessImage?: string;
  isActive: boolean;
  role: Role;
  packageCount?: number;
  bookingCount?: number;
  revenue?: number;
  createdAt?: string;
}

export interface CustomerProfile {
  id: string;
  name: string;
  email: string;
  image?: string;
  phone?: string;
  address?: string;
  role: Role;
  isActive?: boolean;
  bookingCount?: number;
  totalSpent?: number;
  createdAt?: string;
}

export interface ManagerPaymentsResponse {
  items: Transaction[];
  summary: {
    totalReceived: number;
    successfulTransactions: number;
    pendingAmount: number;
    awaitingPaymentBookings: Booking[];
  };
}

export interface AdminTransactionsResponse extends Paginated<Transaction> {
  summary: {
    totalRevenue: number;
    successful: number;
    pending: number;
    failed: number;
    refunded: number;
  };
}

export interface AiChatMessage {
  role: "user" | "assistant";
  content: string;
}

export interface AiChatResponse {
  reply: string;
  recommendedPackages?: Package[];
}
