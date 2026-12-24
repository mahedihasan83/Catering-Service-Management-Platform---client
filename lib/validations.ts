import { z } from "zod";

export const loginSchema = z.object({
  email: z.string().trim().min(1, "Email is required").email("Enter a valid email address"),
  password: z.string().min(8, "Password must be at least 8 characters"),
});
export type LoginValues = z.infer<typeof loginSchema>;

export const registerSchema = z
  .object({
    name: z.string().trim().min(2, "Name must be at least 2 characters").max(60, "Name is too long"),
    email: z.string().trim().min(1, "Email is required").email("Enter a valid email address"),
    phone: z
      .string()
      .trim()
      .regex(/^(\+?880|0)1[3-9]\d{8}$|^$/, "Enter a valid Bangladeshi phone number (e.g. 017XXXXXXXX)")
      .optional()
      .or(z.literal("")),
    password: z
      .string()
      .min(8, "Password must be at least 8 characters")
      .max(64, "Password is too long")
      .regex(/[A-Za-z]/, "Password must contain at least one letter")
      .regex(/\d/, "Password must contain at least one number"),
    confirmPassword: z.string().min(1, "Please confirm your password"),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });
export type RegisterValues = z.infer<typeof registerSchema>;

export function createBookingSchema(minGuests = 1) {
  const minimum = Math.max(1, Math.floor(minGuests) || 1);
  return z.object({
    eventType: z.string().trim().min(1, "Please select an event type"),
    eventDate: z
      .string()
      .min(1, "Event date is required")
      .refine((value) => {
        const chosen = new Date(`${value}T00:00:00`);
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        return !Number.isNaN(chosen.getTime()) && chosen >= today;
      }, "Event date must be today or in the future"),
    location: z.string().trim().min(5, "Please enter the full event location").max(200, "Location is too long"),
    guestCount: z
      .number({ error: "Enter a valid guest count" })
      .int("Guest count must be a whole number")
      .min(minimum, `This package requires at least ${minimum} ${minimum === 1 ? "guest" : "guests"}`)
      .max(10000, "For events above 10,000 guests, please contact the manager"),
    contactPhone: z
      .string()
      .trim()
      .min(6, "Contact phone is required")
      .max(20, "Phone number is too long"),
    specialInstructions: z.string().trim().max(1000, "Please keep instructions under 1000 characters").optional(),
  });
}

export const bookingSchema = createBookingSchema();
export type BookingFormValues = z.infer<typeof bookingSchema>;

export const menuItemSchema = z.object({
  id: z.string().optional(),
  name: z.string().trim().min(2, "Item name is required").max(80, "Item name is too long"),
  description: z.string().trim().max(300, "Description is too long").optional(),
  category: z.string().trim().min(1, "Select a food category"),
  image: z.string().trim().optional(),
});

export const packageSchema = z.object({
  name: z.string().trim().min(3, "Package name must be at least 3 characters").max(100, "Name is too long"),
  description: z
    .string()
    .trim()
    .min(20, "Describe the package in at least 20 characters")
    .max(1200, "Description is too long"),
  categoryId: z.string().trim().min(1, "Please select a catering category"),
  image: z.string().trim().min(1, "Package image is required — upload one or paste a URL"),
  pricePerPerson: z
    .number({ error: "Enter a valid price" })
    .positive("Price per person must be greater than 0")
    .max(1_000_000, "Price seems too high"),
  minGuests: z
    .number({ error: "Enter a valid minimum guest count" })
    .int("Minimum guests must be a whole number")
    .min(1, "Minimum guests must be at least 1")
    .max(10000, "Minimum guests is too high"),
  additionalInfo: z.string().trim().max(1000, "Additional information is too long").optional(),
  isFeatured: z.boolean().optional(),
  isAvailable: z.boolean().optional(),
  menuItems: z.array(menuItemSchema).min(1, "Add at least one menu item to the package"),
});
export type PackageFormValues = z.infer<typeof packageSchema>;

export const categorySchema = z.object({
  name: z.string().trim().min(2, "Category name is required").max(60, "Name is too long"),
  description: z.string().trim().max(300, "Description is too long").optional(),
  image: z.string().trim().optional(),
});
export type CategoryFormValues = z.infer<typeof categorySchema>;

export const addManagerSchema = z.object({
  name: z.string().trim().min(2, "Name is required").max(80, "Name is too long"),
  email: z.string().trim().email("Enter a valid email address"),
  password: z
    .string()
    .min(8, "Temporary password must be at least 8 characters")
    .regex(/[A-Za-z]/, "Include at least one letter")
    .regex(/\d/, "Include at least one number"),
  businessName: z.string().trim().min(2, "Business name is required").max(100, "Business name is too long"),
  contactNumber: z.string().trim().max(20, "Contact number is too long").optional(),
  businessAddress: z.string().trim().max(200, "Address is too long").optional(),
  businessDescription: z.string().trim().max(500, "Description is too long").optional(),
});
export type AddManagerValues = z.infer<typeof addManagerSchema>;

export const rejectSchema = z.object({
  reason: z.string().trim().min(5, "Please provide a short reason (min 5 characters)").max(300, "Reason is too long"),
});
export type RejectValues = z.infer<typeof rejectSchema>;

export const reviewSchema = z.object({
  rating: z.number({ error: "Select a rating" }).int().min(1, "Select a rating").max(5, "Rating must be between 1 and 5"),
  comment: z.string().trim().min(5, "Share a few words about the service").max(600, "Review is too long"),
});
export type ReviewValues = z.infer<typeof reviewSchema>;

export const profileSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters").max(60, "Name is too long"),
  phone: z
    .string()
    .trim()
    .regex(/^(\+?880|0)1[3-9]\d{8}$|^$/, "Enter a valid phone number (e.g. 017XXXXXXXX)"),
  address: z.string().trim().max(200, "Address is too long").optional(),
  image: z.string().trim().optional(),
});
export type ProfileValues = z.infer<typeof profileSchema>;

export const businessProfileSchema = z.object({
  businessName: z.string().trim().min(2, "Business name is required").max(100, "Name is too long"),
  businessDescription: z
    .string()
    .trim()
    .min(10, "Describe your business in at least 10 characters")
    .max(800, "Description is too long"),
  contactNumber: z.string().trim().min(6, "Contact number is required").max(20, "Contact number is too long"),
  businessAddress: z.string().trim().min(5, "Business address is required").max(200, "Address is too long"),
  businessImage: z.string().trim().optional(),
});
export type BusinessProfileValues = z.infer<typeof businessProfileSchema>;
