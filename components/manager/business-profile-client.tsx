"use client";

import { useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import {
  Building2,
  ImageIcon,
  Loader2,
  Mail,
  MapPin,
  Phone,
  Save,
  ShieldCheck,
  Store,
  UserRound,
} from "lucide-react";
import { toast } from "sonner";

import { ImageUpload } from "@/components/dashboard/image-upload";
import { UserAvatar } from "@/components/user-avatar";
import { Button } from "@/components/ui/button";
import { useAsyncData } from "@/hooks/use-async-data";
import { api } from "@/lib/api";
import { useSession } from "@/lib/auth-client";
import { getErrorMessage } from "@/lib/format";
import {
  businessProfileSchema,
  profileSchema,
  type BusinessProfileValues,
  type ProfileValues,
} from "@/lib/validations";

function FieldError({ message }: { message?: string }) {
  if (!message) return null;
  return (
    <p role="alert" className="mt-1.5 text-xs font-medium text-destructive">
      {message}
    </p>
  );
}

export function BusinessProfileClient() {
  const { data: session, isPending, refetch } = useSession();
  const router = useRouter();
  const user = session?.user as
    | {
        id: string;
        name: string;
        email: string;
        image?: string | null;
        phone?: string | null;
        address?: string | null;
      }
    | undefined;
  const { data: profileData, loading: profileLoading } = useAsyncData(() => api.manager.profile(), []);

  const personalForm = useForm<ProfileValues>({
    resolver: zodResolver(profileSchema),
    defaultValues: { name: "", phone: "", address: "", image: "" },
    mode: "onTouched",
  });

  const businessForm = useForm<BusinessProfileValues>({
    resolver: zodResolver(businessProfileSchema),
    defaultValues: {
      businessName: "",
      businessDescription: "",
      contactNumber: "",
      businessAddress: "",
      businessImage: "",
    },
    mode: "onTouched",
  });

  useEffect(() => {
    if (!user && !profileData) return;
    const serverUser = (profileData?.user ?? {}) as Record<string, unknown>;
    const personalName = String(serverUser.name ?? user?.name ?? "");
    const personalPhone = String(serverUser.phone ?? user?.phone ?? "");
    const personalAddress = String(serverUser.address ?? user?.address ?? "");
    const personalImage = String(serverUser.image ?? user?.image ?? "");
    personalForm.reset({
      name: personalName,
      phone: personalPhone,
      address: personalAddress,
      image: personalImage,
    });

    if (profileData?.business) {
      const business = profileData.business;
      businessForm.reset({
        businessName: business.businessName ?? "",
        businessDescription: business.description ?? "",
        contactNumber: business.contactNumber ?? "",
        businessAddress: business.address ?? "",
        businessImage: business.businessImage ?? "",
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profileData, user?.id]);

  const savePersonal = async (values: ProfileValues) => {
    try {
      await api.manager.updateProfile({
        name: values.name.trim(),
        phone: values.phone.trim(),
        image: values.image?.trim() || "",
      });
      toast.success("Personal details updated");
      personalForm.reset(values);
      await refetch?.();
      router.refresh();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const saveBusiness = async (values: BusinessProfileValues) => {
    try {
      const result = await api.manager.updateProfile({
        businessName: values.businessName.trim(),
        description: values.businessDescription.trim(),
        contactNumber: values.contactNumber.trim(),
        address: values.businessAddress.trim(),
        businessImage: values.businessImage?.trim() || "",
      });
      toast.success("Business profile updated", {
        description: "Customers will see these details on your packages and bookings.",
      });
      businessForm.reset(
        result.business
          ? {
              businessName: result.business.businessName ?? "",
              businessDescription: result.business.description ?? "",
              contactNumber: result.business.contactNumber ?? "",
              businessAddress: result.business.address ?? "",
              businessImage: result.business.businessImage ?? "",
            }
          : values,
      );
      router.refresh();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  if (isPending || (profileLoading && !profileData)) {
    return (
      <div className="space-y-5">
        <div className="h-48 animate-pulse rounded-[1.5rem] bg-muted/70" />
        <div className="grid gap-5 lg:grid-cols-2">
          <div className="h-96 animate-pulse rounded-[1.5rem] bg-muted/70" />
          <div className="h-96 animate-pulse rounded-[1.5rem] bg-muted/70" />
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="rounded-[1.5rem] border border-dashed border-border bg-card p-10 text-center text-sm text-muted-foreground">
        We couldn&apos;t load your profile. Please refresh the page.
      </div>
    );
  }

  const businessImage = businessForm.watch("businessImage");
  const personalImage = personalForm.watch("image");
  const businessName = businessForm.watch("businessName");
  const contactNumber = businessForm.watch("contactNumber");
  const businessAddress = businessForm.watch("businessAddress");
  const businessDescription = businessForm.watch("businessDescription");

  return (
    <div className="space-y-5">
      {/* Business preview banner */}
      <section className="relative overflow-hidden rounded-[1.6rem] bg-sidebar px-6 py-7 text-sidebar-foreground sm:px-8">
        <div className="paper-grain pointer-events-none absolute inset-0 opacity-35" aria-hidden="true" />
        <div className="pointer-events-none absolute -top-24 -right-10 size-72 rounded-full bg-gold/25 blur-3xl" aria-hidden="true" />
        <div className="relative flex flex-col gap-5 sm:flex-row sm:items-center">
          <div className="flex size-20 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-sidebar-border bg-sidebar-accent">
            {businessImage ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={businessImage} alt={businessName || "Business logo"} className="size-full object-cover" />
            ) : (
              <Building2 className="size-8 text-gold" />
            )}
          </div>
          <div className="min-w-0 flex-1">
            <p className="eyebrow text-gold">
              <span className="inline-block h-px w-6 bg-gold" aria-hidden="true" /> Public partner profile
            </p>
            <h2 className="mt-2 font-heading text-3xl leading-tight font-medium">
              {businessName || "Your catering business"}
            </h2>
            <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-sidebar-foreground/70">
              {businessDescription || "Your business description will appear on your packages and customer bookings."}
            </p>
            <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1.5 text-xs text-sidebar-foreground/70">
              {contactNumber && (
                <span className="inline-flex items-center gap-1.5">
                  <Phone className="size-3.5 text-gold" /> {contactNumber}
                </span>
              )}
              {businessAddress && (
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="size-3.5 text-gold" /> {businessAddress}
                </span>
              )}
            </div>
          </div>
          <Link
            href="/dashboard/manager/packages"
            className="inline-flex h-10 shrink-0 items-center justify-center gap-1.5 rounded-full bg-gold px-4 text-xs font-semibold text-sidebar-primary-foreground transition hover:bg-gold/90"
          >
            <Store className="size-3.5" /> Manage packages
          </Link>
        </div>
      </section>

      <div className="grid items-start gap-5 xl:grid-cols-[1.15fr_0.85fr]">
        {/* Business profile */}
        <section className="rounded-[1.5rem] border border-border/80 bg-card p-5 sm:p-6">
          <div className="flex items-center gap-3 border-b border-border/70 pb-4">
            <span className="flex size-10 items-center justify-center rounded-2xl bg-primary text-primary-foreground">
              <Building2 className="size-4" />
            </span>
            <div>
              <h3 className="font-heading text-xl font-medium text-foreground">Business profile</h3>
              <p className="text-xs text-muted-foreground">Shown to customers on your packages and bookings.</p>
            </div>
          </div>

          <form onSubmit={businessForm.handleSubmit(saveBusiness)} noValidate className="mt-5 space-y-5">
            <div className="grid gap-5 sm:grid-cols-2">
              <div>
                <label htmlFor="business-name" className="mb-1.5 block text-sm font-medium text-foreground">
                  Business name <span className="text-destructive">*</span>
                </label>
                <input
                  id="business-name"
                  type="text"
                  placeholder="e.g. Dhaka Feast Caterers"
                  aria-invalid={Boolean(businessForm.formState.errors.businessName)}
                  className={`input-base h-11 ${
                    businessForm.formState.errors.businessName ? "border-destructive" : ""
                  }`}
                  {...businessForm.register("businessName")}
                />
                <FieldError message={businessForm.formState.errors.businessName?.message} />
              </div>

              <div>
                <label htmlFor="business-contact" className="mb-1.5 block text-sm font-medium text-foreground">
                  Contact number <span className="text-destructive">*</span>
                </label>
                <input
                  id="business-contact"
                  type="tel"
                  placeholder="+880 17XX-XXXXXX"
                  aria-invalid={Boolean(businessForm.formState.errors.contactNumber)}
                  className={`input-base h-11 ${
                    businessForm.formState.errors.contactNumber ? "border-destructive" : ""
                  }`}
                  {...businessForm.register("contactNumber")}
                />
                <FieldError message={businessForm.formState.errors.contactNumber?.message} />
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="business-address" className="mb-1.5 block text-sm font-medium text-foreground">
                  Business address <span className="text-destructive">*</span>
                </label>
                <input
                  id="business-address"
                  type="text"
                  placeholder="Kitchen address / service area"
                  aria-invalid={Boolean(businessForm.formState.errors.businessAddress)}
                  className={`input-base h-11 ${
                    businessForm.formState.errors.businessAddress ? "border-destructive" : ""
                  }`}
                  {...businessForm.register("businessAddress")}
                />
                <FieldError message={businessForm.formState.errors.businessAddress?.message} />
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="business-description" className="mb-1.5 block text-sm font-medium text-foreground">
                  About your business <span className="text-destructive">*</span>
                </label>
                <textarea
                  id="business-description"
                  rows={4}
                  placeholder="Tell customers about your kitchen, specialties and the events you love catering…"
                  aria-invalid={Boolean(businessForm.formState.errors.businessDescription)}
                  className={`input-base min-h-28 resize-y py-2.5 ${
                    businessForm.formState.errors.businessDescription ? "border-destructive" : ""
                  }`}
                  {...businessForm.register("businessDescription")}
                />
                <FieldError message={businessForm.formState.errors.businessDescription?.message} />
              </div>

              <div className="sm:col-span-2">
                <ImageUpload
                  value={businessImage}
                  onChange={(url) =>
                    businessForm.setValue("businessImage", url, { shouldDirty: true, shouldValidate: true })
                  }
                  label="Business logo / cover photo"
                  aspect="aspect-[16/9]"
                  compact
                />
                <p className="mt-1.5 text-xs text-muted-foreground">
                  Optional. Shown on your public package pages and booking cards.
                </p>
              </div>
            </div>

            <div className="flex justify-end border-t border-border/70 pt-5">
              <Button
                type="submit"
                disabled={businessForm.formState.isSubmitting || !businessForm.formState.isDirty}
                className="h-11 rounded-full bg-primary px-6 text-sm font-semibold text-primary-foreground hover:bg-primary/95"
              >
                {businessForm.formState.isSubmitting ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : (
                  <Save className="size-4" />
                )}
                Save business profile
              </Button>
            </div>
          </form>
        </section>

        {/* Personal profile */}
        <div className="space-y-5">
          <section className="rounded-[1.5rem] border border-border/80 bg-card p-5 sm:p-6">
            <div className="flex items-center gap-3 border-b border-border/70 pb-4">
              <span className="flex size-10 items-center justify-center rounded-2xl bg-gold-soft text-gold-foreground">
                <UserRound className="size-4" />
              </span>
              <div>
                <h3 className="font-heading text-xl font-medium text-foreground">Personal details</h3>
                <p className="text-xs text-muted-foreground">Your account name, phone and photo.</p>
              </div>
            </div>

            <div className="mt-5 flex items-center gap-4">
              <UserAvatar name={user.name} image={personalImage || user.image} className="size-16 text-lg" />
              <div className="min-w-0">
                <p className="truncate font-semibold text-foreground">{user.name}</p>
                <p className="mt-0.5 flex items-center gap-1.5 truncate text-xs text-muted-foreground">
                  <Mail className="size-3.5" /> {user.email}
                </p>
                <span className="mt-2 inline-flex items-center gap-1 rounded-full bg-secondary px-2.5 py-0.5 text-[0.65rem] font-semibold tracking-wide text-primary uppercase">
                  <ShieldCheck className="size-3" /> Catering Manager
                </span>
              </div>
            </div>

            <form onSubmit={personalForm.handleSubmit(savePersonal)} noValidate className="mt-5 space-y-4">
              <div>
                <label htmlFor="personal-name" className="mb-1.5 block text-sm font-medium text-foreground">
                  Full name <span className="text-destructive">*</span>
                </label>
                <input
                  id="personal-name"
                  type="text"
                  aria-invalid={Boolean(personalForm.formState.errors.name)}
                  className={`input-base h-11 ${personalForm.formState.errors.name ? "border-destructive" : ""}`}
                  {...personalForm.register("name")}
                />
                <FieldError message={personalForm.formState.errors.name?.message} />
              </div>
              <div>
                <label htmlFor="personal-phone" className="mb-1.5 block text-sm font-medium text-foreground">
                  Phone number
                </label>
                <input
                  id="personal-phone"
                  type="tel"
                  placeholder="017XXXXXXXX"
                  aria-invalid={Boolean(personalForm.formState.errors.phone)}
                  className={`input-base h-11 ${personalForm.formState.errors.phone ? "border-destructive" : ""}`}
                  {...personalForm.register("phone")}
                />
                <FieldError message={personalForm.formState.errors.phone?.message} />
              </div>
              <div>
                <ImageUpload
                  value={personalImage}
                  onChange={(url) => personalForm.setValue("image", url, { shouldDirty: true })}
                  label="Profile photo"
                  aspect="aspect-square"
                  compact
                />
              </div>
              <div className="flex justify-end border-t border-border/70 pt-4">
                <Button
                  type="submit"
                  disabled={personalForm.formState.isSubmitting || !personalForm.formState.isDirty}
                  className="h-11 rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground hover:bg-primary/95"
                >
                  {personalForm.formState.isSubmitting ? (
                    <Loader2 className="size-4 animate-spin" />
                  ) : (
                    <Save className="size-4" />
                  )}
                  Save personal details
                </Button>
              </div>
            </form>
          </section>

          <div className="flex items-start gap-3 rounded-2xl bg-secondary/50 p-4 text-xs leading-relaxed text-muted-foreground">
            <ImageIcon className="mt-0.5 size-4 shrink-0 text-primary" />
            <p>
              <span className="font-semibold text-foreground">Photo tips:</span> use a bright, real photo of your food or
              team. Images are uploaded securely through CaterPro&apos;s server and stored via ImgBB.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
