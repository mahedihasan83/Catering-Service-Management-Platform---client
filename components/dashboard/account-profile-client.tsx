"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { Camera, Loader2, Mail, Save, ShieldCheck, Trash2, UserRound } from "lucide-react";
import { toast } from "sonner";

import { UserAvatar } from "@/components/user-avatar";
import { Button } from "@/components/ui/button";
import { uploadImage } from "@/lib/api";
import { authClient, useSession } from "@/lib/auth-client";
import { getErrorMessage, ROLE_LABELS } from "@/lib/format";
import { profileSchema, type ProfileValues } from "@/lib/validations";
import type { Role } from "@/types";

const inputBase = "input-base h-11";

export function AccountProfileClient() {
  const { data: session, isPending } = useSession();
  const router = useRouter();
  const user = session?.user;
  const fileRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors, isDirty },
  } = useForm<ProfileValues>({
    resolver: zodResolver(profileSchema),
    defaultValues: { name: "", phone: "", address: "", image: "" },
    mode: "onTouched",
  });

  useEffect(() => {
    if (!user) return;
    reset({
      name: user.name ?? "",
      phone: (user as { phone?: string | null }).phone ?? "",
      address: (user as { address?: string | null }).address ?? "",
      image: user.image ?? "",
    });
  }, [user, reset]);

  const image = watch("image");

  const handleUpload = async (file: File) => {
    setUploading(true);
    try {
      const url = await uploadImage(file);
      setValue("image", url, { shouldDirty: true });
      toast.success("Photo uploaded — remember to save changes");
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  const onSubmit = async (values: ProfileValues) => {
    setSaving(true);
    try {
      const result = await authClient.updateUser({
        name: values.name.trim(),
        phone: values.phone.trim(),
        address: values.address?.trim() ?? "",
        image: values.image?.trim() || "",
      });
      if (result?.error) {
        toast.error(result.error.message || "We couldn't save your profile. Please try again.");
        return;
      }
      toast.success("Profile updated", { description: "Your details have been saved." });
      router.refresh();
      reset(values);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  if (isPending) {
    return (
      <div className="grid gap-5 lg:grid-cols-[0.8fr_1.2fr]">
        <div className="h-80 animate-pulse rounded-[1.5rem] bg-muted/70" />
        <div className="h-96 animate-pulse rounded-[1.5rem] bg-muted/70" />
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

  const role = ((user as { role?: Role }).role ?? "customer") as Role;

  return (
    <div className="grid items-start gap-5 lg:grid-cols-[0.82fr_1.18fr]">
      {/* Identity card */}
      <section className="rounded-[1.5rem] border border-border/80 bg-card p-6 text-center">
        <div className="relative mx-auto w-fit">
          <UserAvatar name={user.name} image={image || user.image} className="size-24 text-2xl ring-4 ring-secondary" />
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            disabled={uploading}
            aria-label="Upload profile photo"
            className="absolute -right-1 -bottom-1 inline-flex size-9 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-lg ring-2 ring-card transition hover:bg-primary/90 disabled:opacity-60"
          >
            {uploading ? <Loader2 className="size-4 animate-spin" /> : <Camera className="size-4" />}
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="image/jpeg,image/png,image/webp,image/gif,image/avif"
            className="sr-only"
            onChange={(event) => {
              const file = event.target.files?.[0];
              if (file) void handleUpload(file);
            }}
          />
        </div>

        <h2 className="mt-4 font-heading text-2xl leading-tight font-medium text-foreground">{user.name}</h2>
        <p className="mt-1 inline-flex items-center gap-1.5 text-xs text-muted-foreground">
          <Mail className="size-3.5" /> {user.email}
        </p>
        <span className="mt-3 inline-flex items-center gap-1 rounded-full bg-gold-soft px-3 py-1 text-[0.68rem] font-semibold tracking-wide text-gold-foreground uppercase">
          <ShieldCheck className="size-3" /> {ROLE_LABELS[role]}
        </span>

        {image && (
          <button
            type="button"
            onClick={() => setValue("image", "", { shouldDirty: true })}
            className="mx-auto mt-4 inline-flex items-center gap-1.5 text-xs font-medium text-destructive hover:underline"
          >
            <Trash2 className="size-3.5" /> Remove photo
          </button>
        )}

        <div className="mt-6 rounded-2xl bg-secondary/45 p-4 text-left text-xs leading-relaxed text-muted-foreground">
          <p className="flex items-center gap-1.5 font-semibold text-foreground">
            <UserRound className="size-3.5 text-primary" /> Quick tip
          </p>
          <p className="mt-1.5">
            Keep your phone number up to date so catering managers can reach you about event logistics. Your email
            address is used for sign-in and cannot be changed here.
          </p>
        </div>
      </section>

      {/* Form */}
      <section className="rounded-[1.5rem] border border-border/80 bg-card p-6 sm:p-7">
        <p className="text-[0.66rem] font-semibold tracking-[0.14em] text-muted-foreground uppercase">
          Personal information
        </p>
        <h2 className="mt-1 font-heading text-2xl font-medium text-foreground">Edit your profile</h2>
        <p className="mt-1.5 text-sm text-muted-foreground">
          Update how you appear to catering managers when you request a booking.
        </p>

        <form onSubmit={handleSubmit(onSubmit)} noValidate className="mt-6 space-y-5">
          <div>
            <label htmlFor="profile-name" className="mb-1.5 block text-sm font-medium text-foreground">
              Full name <span className="text-destructive">*</span>
            </label>
            <input
              id="profile-name"
              type="text"
              autoComplete="name"
              aria-invalid={Boolean(errors.name)}
              className={`${inputBase} ${errors.name ? "border-destructive" : ""}`}
              {...register("name")}
            />
            {errors.name && <p role="alert" className="mt-1.5 text-xs font-medium text-destructive">{errors.name.message}</p>}
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <label htmlFor="profile-phone" className="mb-1.5 block text-sm font-medium text-foreground">
                Phone number
              </label>
              <input
                id="profile-phone"
                type="tel"
                autoComplete="tel"
                placeholder="017XXXXXXXX"
                aria-invalid={Boolean(errors.phone)}
                className={`${inputBase} ${errors.phone ? "border-destructive" : ""}`}
                {...register("phone")}
              />
              {errors.phone && (
                <p role="alert" className="mt-1.5 text-xs font-medium text-destructive">{errors.phone.message}</p>
              )}
            </div>
            <div>
              <label htmlFor="profile-email" className="mb-1.5 block text-sm font-medium text-foreground">
                Email address
              </label>
              <input
                id="profile-email"
                type="email"
                value={user.email}
                readOnly
                disabled
                className={`${inputBase} cursor-not-allowed bg-muted/60 text-muted-foreground`}
              />
              <p className="mt-1.5 text-[0.7rem] text-muted-foreground">Email is tied to your sign-in method.</p>
            </div>
          </div>

          <div>
            <label htmlFor="profile-address" className="mb-1.5 block text-sm font-medium text-foreground">
              Default address <span className="text-xs font-normal text-muted-foreground">(optional)</span>
            </label>
            <input
              id="profile-address"
              type="text"
              autoComplete="street-address"
              placeholder="House, road, area, city — used to prefill event location"
              aria-invalid={Boolean(errors.address)}
              className={`${inputBase} ${errors.address ? "border-destructive" : ""}`}
              {...register("address")}
            />
            {errors.address && (
              <p role="alert" className="mt-1.5 text-xs font-medium text-destructive">{errors.address.message}</p>
            )}
          </div>

          <div className="flex flex-col-reverse gap-3 border-t border-border/70 pt-5 sm:flex-row sm:items-center sm:justify-end">
            <Button
              type="button"
              variant="ghost"
              disabled={!isDirty || saving}
              onClick={() =>
                reset({
                  name: user.name ?? "",
                  phone: (user as { phone?: string | null }).phone ?? "",
                  address: (user as { address?: string | null }).address ?? "",
                  image: user.image ?? "",
                })
              }
              className="h-11 rounded-full px-5 text-sm"
            >
              Discard changes
            </Button>
            <Button
              type="submit"
              disabled={saving || !isDirty}
              className="h-11 rounded-full bg-primary px-6 text-sm font-semibold text-primary-foreground hover:bg-primary/95"
            >
              {saving ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />}
              {saving ? "Saving…" : "Save changes"}
            </Button>
          </div>
        </form>
      </section>
    </div>
  );
}
