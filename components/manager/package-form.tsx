"use client";

import { useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useFieldArray, useForm } from "react-hook-form";
import {
  AlertCircle,
  ArrowLeft,
  Check,
  ImageIcon,
  ListPlus,
  Loader2,
  Plus,
  Save,
  Trash2,
  UtensilsCrossed,
} from "lucide-react";
import { toast } from "sonner";

import { ImageUpload } from "@/components/dashboard/image-upload";
import { ErrorState } from "@/components/dashboard/states";
import { Button } from "@/components/ui/button";
import { useAsyncData } from "@/hooks/use-async-data";
import { api } from "@/lib/api";
import { FOOD_CATEGORIES, formatCurrency, getErrorMessage } from "@/lib/format";
import { packageSchema, type PackageFormValues } from "@/lib/validations";
import { cn } from "@/lib/utils";
import type { PackageInput } from "@/types";

function FieldError({ message }: { message?: string }) {
  if (!message) return null;
  return (
    <p role="alert" className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-destructive">
      <AlertCircle className="size-3.5" /> {message}
    </p>
  );
}

const EMPTY_MENU_ITEM = {
  name: "",
  description: "",
  category: "Main Course",
  image: "",
};

const DEFAULT_VALUES: PackageFormValues = {
  name: "",
  description: "",
  categoryId: "",
  image: "",
  pricePerPerson: 0,
  minGuests: 50,
  additionalInfo: "",
  isAvailable: true,
  menuItems: [{ ...EMPTY_MENU_ITEM }],
};

export function PackageForm({ packageId }: { packageId?: string }) {
  const router = useRouter();
  const isEdit = Boolean(packageId);

  const categoriesState = useAsyncData(() => api.categories.list(), []);
  const existingState = useAsyncData(
    () => (packageId ? api.manager.packages.get(packageId) : Promise.resolve(null)),
    [packageId],
  );

  const categories = categoriesState.data ?? [];
  const existing = existingState.data ?? null;

  const {
    register,
    handleSubmit,
    control,
    reset,
    watch,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<PackageFormValues>({
    resolver: zodResolver(packageSchema),
    defaultValues: DEFAULT_VALUES,
    mode: "onTouched",
  });

  const { fields, append, remove } = useFieldArray({ control, name: "menuItems" });

  // Hydrate the form when editing an existing package
  useEffect(() => {
    if (!existing) return;
    reset({
      name: existing.name ?? "",
      description: existing.description ?? "",
      categoryId: existing.category?.id ?? "",
      image: existing.image ?? "",
      pricePerPerson: existing.pricePerPerson ?? 0,
      minGuests: existing.minGuests ?? 50,
      additionalInfo: existing.additionalInfo ?? "",
      isAvailable: existing.isAvailable !== false,
      menuItems:
        existing.menuItems && existing.menuItems.length > 0
          ? existing.menuItems.map((item) => ({
              id: item.id,
              name: item.name,
              description: item.description ?? "",
              category: item.category,
              image: item.image ?? "",
            }))
          : [{ ...EMPTY_MENU_ITEM }],
    });
  }, [existing, reset]);

  const price = Number(watch("pricePerPerson")) || 0;
  const minGuests = Number(watch("minGuests")) || 0;
  const isAvailable = watch("isAvailable");
  const menuItems = watch("menuItems");

  const onSubmit = async (values: PackageFormValues) => {
    const payload: PackageInput = {
      name: values.name.trim(),
      description: values.description.trim(),
      categoryId: values.categoryId,
      image: values.image.trim(),
      pricePerPerson: Number(values.pricePerPerson),
      minGuests: Number(values.minGuests),
      additionalInfo: values.additionalInfo?.trim() || "",
      isAvailable: Boolean(values.isAvailable),
      menuItems: values.menuItems.map((item) => ({
        ...(item.id ? { id: item.id } : {}),
        name: item.name.trim(),
        description: item.description?.trim() || "",
        category: item.category,
        image: item.image?.trim() || "",
      })),
    };

    try {
      if (isEdit && packageId) {
        await api.manager.packages.update(packageId, payload);
        toast.success("Package updated", { description: `${payload.name} is live with your latest changes.` });
      } else {
        await api.manager.packages.create(payload);
        toast.success("Package published", { description: `${payload.name} is now visible to customers.` });
      }
      router.push("/dashboard/manager/packages");
      router.refresh();
    } catch (error) {
      toast.error(getErrorMessage(error));
    }
  };

  const loadingExisting = isEdit && existingState.loading && !existing;

  if (isEdit && existingState.error && !existing) {
    return (
      <ErrorState
        title="We couldn't load this package"
        message={existingState.error}
        onRetry={existingState.reload}
      />
    );
  }

  if (loadingExisting) {
    return (
      <div className="space-y-5">
        <div className="h-12 w-44 animate-pulse rounded-full bg-muted/70" />
        <div className="h-[34rem] animate-pulse rounded-[1.6rem] bg-muted/70" />
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <Link
            href="/dashboard/manager/packages"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground transition hover:text-primary"
          >
            <ArrowLeft className="size-4" /> Back to my packages
          </Link>
          <h2 className="mt-3 font-heading text-3xl leading-tight font-medium text-foreground">
            {isEdit ? (
              <>
                Edit your <span className="text-primary italic">package.</span>
              </>
            ) : (
              <>
                Create a new <span className="text-primary italic">package.</span>
              </>
            )}
          </h2>
          <p className="mt-1.5 max-w-2xl text-sm text-muted-foreground">
            Fixed per-person pricing, a complete menu with food categories and an appetising cover photo. Customers see
            everything exactly as you set it here.
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} noValidate className="grid items-start gap-5 xl:grid-cols-[1.25fr_0.75fr]">
        <div className="space-y-5">
          {/* Basics */}
          <section className="rounded-[1.6rem] border border-border/80 bg-card p-5 sm:p-6">
            <div className="flex items-center gap-3 border-b border-border/70 pb-4">
              <span className="flex size-10 items-center justify-center rounded-2xl bg-primary text-primary-foreground">
                <UtensilsCrossed className="size-4" />
              </span>
              <div>
                <h3 className="font-heading text-xl font-medium text-foreground">Package basics</h3>
                <p className="text-xs text-muted-foreground">Name, category, price and guest minimum.</p>
              </div>
            </div>

            <div className="mt-5 grid gap-5 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label htmlFor="pkg-name" className="mb-1.5 block text-sm font-medium text-foreground">
                  Package name <span className="text-destructive">*</span>
                </label>
                <input
                  id="pkg-name"
                  type="text"
                  placeholder="e.g. Royal Wedding Feast"
                  aria-invalid={Boolean(errors.name)}
                  className={cn("input-base h-11", errors.name && "border-destructive")}
                  {...register("name")}
                />
                <FieldError message={errors.name?.message} />
              </div>

              <div>
                <label htmlFor="pkg-category" className="mb-1.5 block text-sm font-medium text-foreground">
                  Catering category <span className="text-destructive">*</span>
                </label>
                <select
                  id="pkg-category"
                  aria-invalid={Boolean(errors.categoryId)}
                  className={cn("input-base h-11", errors.categoryId && "border-destructive")}
                  disabled={categoriesState.loading && categories.length === 0}
                  {...register("categoryId")}
                >
                  <option value="">{categoriesState.loading ? "Loading categories…" : "Select a category"}</option>
                  {categories.map((category) => (
                    <option key={category.id} value={category.id}>
                      {category.name}
                    </option>
                  ))}
                </select>
                {categoriesState.error && (
                  <p className="mt-1.5 text-xs text-muted-foreground">
                    Couldn&apos;t load categories. Try refreshing the page.
                  </p>
                )}
                <FieldError message={errors.categoryId?.message} />
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="pkg-description" className="mb-1.5 block text-sm font-medium text-foreground">
                  Description <span className="text-destructive">*</span>
                </label>
                <textarea
                  id="pkg-description"
                  rows={4}
                  placeholder="Describe the experience, what's included and who it's perfect for…"
                  aria-invalid={Boolean(errors.description)}
                  className={cn("input-base min-h-28 resize-y py-2.5", errors.description && "border-destructive")}
                  {...register("description")}
                />
                <FieldError message={errors.description?.message} />
              </div>

              <div>
                <label htmlFor="pkg-price" className="mb-1.5 block text-sm font-medium text-foreground">
                  Price per person (BDT) <span className="text-destructive">*</span>
                </label>
                <div className="relative">
                  <span className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-sm font-medium text-muted-foreground">
                    ৳
                  </span>
                  <input
                    id="pkg-price"
                    type="number"
                    min={1}
                    step={10}
                    inputMode="decimal"
                    aria-invalid={Boolean(errors.pricePerPerson)}
                    className={cn("input-base h-11 pl-8", errors.pricePerPerson && "border-destructive")}
                    {...register("pricePerPerson", { valueAsNumber: true })}
                  />
                </div>
                <p className="mt-1.5 text-xs text-muted-foreground">
                  Fixed price. Example total for {minGuests || 0} guests:{" "}
                  <span className="font-semibold text-foreground">{formatCurrency(price * (minGuests || 0))}</span>
                </p>
                <FieldError message={errors.pricePerPerson?.message} />
              </div>

              <div>
                <label htmlFor="pkg-min-guests" className="mb-1.5 block text-sm font-medium text-foreground">
                  Minimum guests <span className="text-destructive">*</span>
                </label>
                <input
                  id="pkg-min-guests"
                  type="number"
                  min={1}
                  step={1}
                  inputMode="numeric"
                  aria-invalid={Boolean(errors.minGuests)}
                  className={cn("input-base h-11", errors.minGuests && "border-destructive")}
                  {...register("minGuests", { valueAsNumber: true })}
                />
                <p className="mt-1.5 text-xs text-muted-foreground">
                  Customers cannot request fewer guests than this.
                </p>
                <FieldError message={errors.minGuests?.message} />
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="pkg-additional" className="mb-1.5 block text-sm font-medium text-foreground">
                  Additional information{" "}
                  <span className="text-xs font-normal text-muted-foreground">(optional)</span>
                </label>
                <textarea
                  id="pkg-additional"
                  rows={3}
                  placeholder="Serving style, setup notes, customisation options, availability…"
                  className="input-base min-h-22 resize-y py-2.5"
                  {...register("additionalInfo")}
                />
                <FieldError message={errors.additionalInfo?.message} />
              </div>
            </div>
          </section>

          {/* Menu items */}
          <section className="rounded-[1.6rem] border border-border/80 bg-card p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/70 pb-4">
              <div className="flex items-center gap-3">
                <span className="flex size-10 items-center justify-center rounded-2xl bg-gold text-sidebar-primary-foreground">
                  <ListPlus className="size-4" />
                </span>
                <div>
                  <h3 className="font-heading text-xl font-medium text-foreground">Menu items</h3>
                  <p className="text-xs text-muted-foreground">
                    {fields.length} {fields.length === 1 ? "dish" : "dishes"} in this package — saved inside the package.
                  </p>
                </div>
              </div>
              <Button
                type="button"
                variant="outline"
                onClick={() => append({ ...EMPTY_MENU_ITEM })}
                className="h-10 rounded-full px-4 text-sm font-semibold"
              >
                <Plus className="size-4" /> Add menu item
              </Button>
            </div>

            <div className="mt-5 space-y-4">
              {fields.length === 0 && (
                <div className="rounded-2xl border border-dashed border-border bg-secondary/25 px-5 py-8 text-center text-sm text-muted-foreground">
                  No menu items yet. Add at least one dish so customers know what&apos;s included.
                </div>
              )}

              {fields.map((field, index) => {
                const itemErrors = errors.menuItems?.[index];
                const itemImage = menuItems?.[index]?.image ?? "";
                return (
                  <div
                    key={field.id}
                    className="rounded-[1.3rem] border border-border/80 bg-background/50 p-4 sm:p-5"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <p className="flex items-center gap-2 text-sm font-semibold text-foreground">
                        <span className="flex size-7 items-center justify-center rounded-full bg-primary text-xs font-bold text-primary-foreground">
                          {index + 1}
                        </span>
                        Menu item

                        {menuItems?.[index]?.name && (
                          <span className="hidden truncate text-xs font-normal text-muted-foreground sm:inline">
                            · {menuItems[index].name}
                          </span>
                        )}
                      </p>
                      <button
                        type="button"
                        onClick={() => remove(index)}
                        disabled={fields.length === 1}
                        aria-label={`Remove menu item ${index + 1}`}
                        className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1.5 text-xs font-medium text-destructive transition hover:bg-destructive/10 disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        <Trash2 className="size-3.5" /> Remove
                      </button>
                    </div>

                    <div className="mt-4 grid gap-4 sm:grid-cols-2">
                      <div>
                        <label htmlFor={`menu-name-${index}`} className="mb-1.5 block text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                          Item name <span className="text-destructive">*</span>
                        </label>
                        <input
                          id={`menu-name-${index}`}
                          type="text"
                          placeholder="e.g. Chicken Biryani"
                          aria-invalid={Boolean(itemErrors?.name)}
                          className={cn("input-base h-11", itemErrors?.name && "border-destructive")}
                          {...register(`menuItems.${index}.name`)}
                        />
                        <FieldError message={itemErrors?.name?.message} />
                      </div>

                      <div>
                        <label htmlFor={`menu-category-${index}`} className="mb-1.5 block text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                          Food category <span className="text-destructive">*</span>
                        </label>
                        <select
                          id={`menu-category-${index}`}
                          aria-invalid={Boolean(itemErrors?.category)}
                          className={cn("input-base h-11", itemErrors?.category && "border-destructive")}
                          {...register(`menuItems.${index}.category`)}
                        >
                          {FOOD_CATEGORIES.map((category) => (
                            <option key={category} value={category}>
                              {category}
                            </option>
                          ))}
                        </select>
                        <FieldError message={itemErrors?.category?.message} />
                      </div>

                      <div className="sm:col-span-2">
                        <label htmlFor={`menu-desc-${index}`} className="mb-1.5 block text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                          Description <span className="font-normal normal-case">(optional)</span>
                        </label>
                        <textarea
                          id={`menu-desc-${index}`}
                          rows={2}
                          placeholder="Short description of the dish, preparation style or portion…"
                          className="input-base min-h-18 resize-y py-2.5"
                          {...register(`menuItems.${index}.description`)}
                        />
                        <FieldError message={itemErrors?.description?.message} />
                      </div>

                      <div className="sm:col-span-2">
                        <Controller
                          control={control}
                          name={`menuItems.${index}.image`}
                          render={() => (
                            <ImageUpload
                              value={itemImage}
                              onChange={(url) =>
                                setValue(`menuItems.${index}.image`, url, { shouldDirty: true, shouldValidate: true })
                              }
                              label="Dish photo (optional)"
                              aspect="aspect-[16/9]"
                              compact
                            />
                          )}
                        />
                        <FieldError message={itemErrors?.image?.message} />
                      </div>
                    </div>
                  </div>
                );
              })}

              {errors.menuItems?.message && (
                <p role="alert" className="flex items-center gap-1.5 text-xs font-medium text-destructive">
                  <AlertCircle className="size-3.5" /> {errors.menuItems.message}
                </p>
              )}
            </div>
          </section>
        </div>

        {/* Sidebar */}
        <aside className="space-y-5 xl:sticky xl:top-24">
          <section className="rounded-[1.6rem] border border-border/80 bg-card p-5">
            <p className="flex items-center gap-2 text-[0.66rem] font-semibold tracking-[0.14em] text-muted-foreground uppercase">
              <ImageIcon className="size-3.5 text-gold" /> Package cover
            </p>
            <div className="mt-3">
              <ImageUpload
                value={watch("image")}
                onChange={(url) => setValue("image", url, { shouldDirty: true, shouldValidate: true })}
                label="Cover photo"
                aspect="aspect-[16/10]"
              />
              <FieldError message={errors.image?.message} />
            </div>
            <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
              Upload a high-quality landscape photo of the spread, or paste a direct image URL.
            </p>
          </section>

          <section className="rounded-[1.6rem] border border-border/80 bg-card p-5">
            <p className="text-[0.66rem] font-semibold tracking-[0.14em] text-muted-foreground uppercase">
              Availability
            </p>
            <label className="mt-3.5 flex cursor-pointer items-start justify-between gap-4 rounded-2xl bg-secondary/40 p-4">
              <div>
                <p className="text-sm font-semibold text-foreground">Accept new bookings</p>
                <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
                  When off, customers see the package as unavailable and can&apos;t request it.
                </p>
              </div>
              <span className="relative mt-0.5 inline-flex shrink-0">
                <input type="checkbox" className="peer sr-only" {...register("isAvailable")} />
                <span
                  className={cn(
                    "flex h-6 w-11 items-center rounded-full px-0.5 transition",
                    isAvailable ? "bg-primary" : "bg-border",
                  )}
                >
                  <span
                    className={cn(
                      "flex size-5 items-center justify-center rounded-full bg-white shadow transition",
                      isAvailable && "translate-x-5",
                    )}
                  >
                    {isAvailable && <Check className="size-3 text-primary" />}
                  </span>
                </span>
              </span>
            </label>
          </section>

          <section className="rounded-[1.6rem] border border-border/80 bg-card p-5">
            <p className="text-[0.66rem] font-semibold tracking-[0.14em] text-muted-foreground uppercase">
              Price preview
            </p>
            <div className="mt-3 space-y-2 text-sm">
              <div className="flex justify-between text-muted-foreground">
                <span>Per person</span>
                <span className="font-medium text-foreground">{formatCurrency(price)}</span>
              </div>
              <div className="flex justify-between text-muted-foreground">
                <span>Minimum guests</span>
                <span className="font-medium text-foreground">{minGuests}</span>
              </div>
              <div className="flex items-end justify-between border-t border-border/70 pt-3">
                <span className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                  Minimum total
                </span>
                <span className="font-heading text-2xl leading-none font-semibold text-foreground">
                  {formatCurrency(price * minGuests)}
                </span>
              </div>
            </div>
            <p className="mt-2 text-[0.7rem] leading-relaxed text-muted-foreground">
              Final booking totals are always computed by the server from this fixed price and the customer&apos;s guest
              count.
            </p>
          </section>

          <div className="flex flex-col gap-2.5">
            <Button
              type="submit"
              disabled={isSubmitting || categoriesState.loading}
              className="h-12 w-full rounded-full bg-primary text-sm font-semibold text-primary-foreground shadow-[0_18px_35px_-18px_rgba(31,77,58,0.85)] hover:bg-primary/95"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="size-4 animate-spin" /> {isEdit ? "Saving changes…" : "Publishing package…"}
                </>
              ) : (
                <>
                  <Save className="size-4" /> {isEdit ? "Save changes" : "Publish package"}
                </>
              )}
            </Button>
            <Button
              render={<Link href="/dashboard/manager/packages" />}
              variant="outline"
              className="h-11 w-full rounded-full text-sm"
            >
              Cancel
            </Button>
          </div>
        </aside>
      </form>
    </div>
  );
}
