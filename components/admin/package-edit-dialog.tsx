"use client";

import { useEffect } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useFieldArray, useForm } from "react-hook-form";
import { AlertCircle, ImageIcon, Loader2, Plus, Save, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { ImageUpload } from "@/components/dashboard/image-upload";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { api } from "@/lib/api";
import { FOOD_CATEGORIES, formatCurrency, getErrorMessage } from "@/lib/format";
import { packageSchema, type PackageFormValues } from "@/lib/validations";
import { cn } from "@/lib/utils";
import type { Category, Package, PackageInput } from "@/types";

const EMPTY_ITEM = { name: "", description: "", category: "Main Course", image: "" };

const DEFAULT_VALUES: PackageFormValues = {
  name: "",
  description: "",
  categoryId: "",
  image: "",
  pricePerPerson: 0,
  minGuests: 50,
  additionalInfo: "",
  isFeatured: false,
  isAvailable: true,
  menuItems: [{ ...EMPTY_ITEM }],
};

function FieldError({ message }: { message?: string }) {
  if (!message) return null;
  return (
    <p role="alert" className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-destructive">
      <AlertCircle className="size-3.5 shrink-0" /> {message}
    </p>
  );
}

export function AdminPackageEditDialog({
  pkg,
  categories,
  onClose,
  onUpdated,
}: {
  pkg: Package | null;
  categories: Category[];
  onClose: () => void;
  onUpdated: (updated: Package) => void;
}) {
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

  useEffect(() => {
    if (!pkg) return;
    reset({
      name: pkg.name ?? "",
      description: pkg.description ?? "",
      categoryId: pkg.category?.id ?? "",
      image: pkg.image ?? "",
      pricePerPerson: pkg.pricePerPerson ?? 0,
      minGuests: pkg.minGuests ?? 50,
      additionalInfo: pkg.additionalInfo ?? "",
      isFeatured: Boolean(pkg.isFeatured),
      isAvailable: pkg.isAvailable !== false,
      menuItems:
        pkg.menuItems && pkg.menuItems.length > 0
          ? pkg.menuItems.map((item) => ({
              id: item.id,
              name: item.name,
              description: item.description ?? "",
              category: item.category,
              image: item.image ?? "",
            }))
          : [{ ...EMPTY_ITEM }],
    });
  }, [pkg, reset]);

  const onSubmit = async (values: PackageFormValues) => {
    if (!pkg) return;
    const payload: PackageInput = {
      name: values.name.trim(),
      description: values.description.trim(),
      categoryId: values.categoryId,
      image: values.image.trim(),
      pricePerPerson: Number(values.pricePerPerson),
      minGuests: Number(values.minGuests),
      additionalInfo: values.additionalInfo?.trim() || "",
      isFeatured: Boolean(values.isFeatured),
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
      const updated = await api.admin.packages.update(pkg.id, payload);
      toast.success("Package updated", { description: `${payload.name} has been saved by admin.` });
      const merged: Package = {
        ...pkg,
        ...updated,
        name: payload.name,
        description: payload.description,
        category: updated?.category ?? pkg.category,
        image: payload.image,
        pricePerPerson: payload.pricePerPerson,
        minGuests: payload.minGuests,
        additionalInfo: payload.additionalInfo,
        isFeatured: payload.isFeatured,
        isAvailable: payload.isAvailable ?? pkg.isAvailable,
      };
      onUpdated(merged);
      onClose();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const coverImage = watch("image");
  const menuItems = watch("menuItems");
  const categoryOptions = categories.length
    ? categories
    : pkg?.category
      ? [pkg.category as Category]
      : [];

  return (
    <Dialog open={Boolean(pkg)} onOpenChange={(open) => !isSubmitting && !open && onClose()}>
      <DialogContent className="max-h-[92vh] overflow-y-auto rounded-[1.5rem] p-5 sm:max-w-3xl sm:p-6">
        <DialogHeader>
          <DialogTitle className="font-heading text-2xl font-medium text-foreground">Edit package</DialogTitle>
          <DialogDescription className="text-sm text-muted-foreground">
            Admin oversight edit for “{pkg?.name}”. Changes apply immediately to the public listing and future bookings.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} noValidate className="mt-4 space-y-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label htmlFor="ap-name" className="mb-1.5 block text-sm font-medium text-foreground">
                Package name <span className="text-destructive">*</span>
              </label>
              <input
                id="ap-name"
                type="text"
                aria-invalid={Boolean(errors.name)}
                className={cn("input-base h-11", errors.name && "border-destructive")}
                {...register("name")}
              />
              <FieldError message={errors.name?.message} />
            </div>

            <div>
              <label htmlFor="ap-category" className="mb-1.5 block text-sm font-medium text-foreground">
                Category <span className="text-destructive">*</span>
              </label>
              <select
                id="ap-category"
                aria-invalid={Boolean(errors.categoryId)}
                className={cn("input-base h-11", errors.categoryId && "border-destructive")}
                {...register("categoryId")}
              >
                <option value="">Select a category</option>
                {categoryOptions.map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.name}
                  </option>
                ))}
              </select>
              <FieldError message={errors.categoryId?.message} />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="ap-price" className="mb-1.5 block text-sm font-medium text-foreground">
                  Price / person <span className="text-destructive">*</span>
                </label>
                <input
                  id="ap-price"
                  type="number"
                  min={1}
                  step={10}
                  aria-invalid={Boolean(errors.pricePerPerson)}
                  className={cn("input-base h-11", errors.pricePerPerson && "border-destructive")}
                  {...register("pricePerPerson", { valueAsNumber: true })}
                />
                <FieldError message={errors.pricePerPerson?.message} />
              </div>
              <div>
                <label htmlFor="ap-min" className="mb-1.5 block text-sm font-medium text-foreground">
                  Min. guests <span className="text-destructive">*</span>
                </label>
                <input
                  id="ap-min"
                  type="number"
                  min={1}
                  step={1}
                  aria-invalid={Boolean(errors.minGuests)}
                  className={cn("input-base h-11", errors.minGuests && "border-destructive")}
                  {...register("minGuests", { valueAsNumber: true })}
                />
                <FieldError message={errors.minGuests?.message} />
              </div>
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="ap-description" className="mb-1.5 block text-sm font-medium text-foreground">
                Description <span className="text-destructive">*</span>
              </label>
              <textarea
                id="ap-description"
                rows={3}
                aria-invalid={Boolean(errors.description)}
                className={cn("input-base min-h-22 resize-y py-2.5", errors.description && "border-destructive")}
                {...register("description")}
              />
              <FieldError message={errors.description?.message} />
            </div>

            <div className="sm:col-span-2">
              <p className="mb-2 flex items-center gap-1.5 text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                <ImageIcon className="size-3.5 text-gold" /> Cover image
              </p>
              <ImageUpload
                value={coverImage}
                onChange={(url) => setValue("image", url, { shouldDirty: true, shouldValidate: true })}
                label="Package cover"
                aspect="aspect-[16/9]"
                compact
              />
              <FieldError message={errors.image?.message} />
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="ap-additional" className="mb-1.5 block text-sm font-medium text-foreground">
                Additional information
              </label>
              <textarea
                id="ap-additional"
                rows={2}
                className="input-base resize-y py-2.5"
                {...register("additionalInfo")}
              />
              <FieldError message={errors.additionalInfo?.message} />
            </div>
          </div>

          {/* Flags */}
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="flex cursor-pointer items-center justify-between gap-3 rounded-2xl bg-secondary/40 px-4 py-3">
              <span>
                <span className="block text-sm font-semibold text-foreground">Featured package</span>
                <span className="text-xs text-muted-foreground">Highlight on the homepage.</span>
              </span>
              <input type="checkbox" className="size-4 accent-[#1f4d3a]" {...register("isFeatured")} />
            </label>
            <label className="flex cursor-pointer items-center justify-between gap-3 rounded-2xl bg-secondary/40 px-4 py-3">
              <span>
                <span className="block text-sm font-semibold text-foreground">Accepting bookings</span>
                <span className="text-xs text-muted-foreground">Customers can request this package.</span>
              </span>
              <input type="checkbox" className="size-4 accent-[#1f4d3a]" {...register("isAvailable")} />
            </label>
          </div>

          {/* Menu items */}
          <div>
            <div className="flex items-center justify-between gap-3 border-t border-border/70 pt-4">
              <div>
                <p className="text-sm font-semibold text-foreground">Menu items</p>
                <p className="text-xs text-muted-foreground">
                  {fields.length} {fields.length === 1 ? "dish" : "dishes"} · minimum 1 item required
                </p>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => append({ ...EMPTY_ITEM })}
                className="h-9 rounded-full px-3.5 text-xs font-semibold"
              >
                <Plus className="size-3.5" /> Add dish
              </Button>
            </div>

            <div className="mt-3 space-y-3">
              {fields.map((field, index) => {
                const itemErrors = errors.menuItems?.[index];
                const itemImage = menuItems?.[index]?.image ?? "";
                return (
                  <div key={field.id} className="rounded-2xl border border-border/80 bg-background/50 p-4">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs font-semibold text-foreground">
                        Dish {index + 1}
                        {menuItems?.[index]?.name ? (
                          <span className="font-normal text-muted-foreground"> · {menuItems[index].name}</span>
                        ) : null}
                      </p>
                      <button
                        type="button"
                        onClick={() => remove(index)}
                        disabled={fields.length === 1}
                        className="inline-flex items-center gap-1 rounded-full px-2 py-1 text-xs font-medium text-destructive hover:bg-destructive/10 disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        <Trash2 className="size-3.5" /> Remove
                      </button>
                    </div>
                    <div className="mt-3 grid gap-3 sm:grid-cols-2">
                      <div>
                        <label htmlFor={`ap-item-name-${index}`} className="mb-1 block text-xs font-medium text-muted-foreground">
                          Name <span className="text-destructive">*</span>
                        </label>
                        <input
                          id={`ap-item-name-${index}`}
                          type="text"
                          aria-invalid={Boolean(itemErrors?.name)}
                          className={cn("input-base h-10", itemErrors?.name && "border-destructive")}
                          {...register(`menuItems.${index}.name`)}
                        />
                        <FieldError message={itemErrors?.name?.message} />
                      </div>
                      <div>
                        <label htmlFor={`ap-item-cat-${index}`} className="mb-1 block text-xs font-medium text-muted-foreground">
                          Food category <span className="text-destructive">*</span>
                        </label>
                        <select
                          id={`ap-item-cat-${index}`}
                          className="input-base h-10"
                          {...register(`menuItems.${index}.category`)}
                        >
                          {FOOD_CATEGORIES.map((category) => (
                            <option key={category} value={category}>
                              {category}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div className="sm:col-span-2">
                        <label htmlFor={`ap-item-desc-${index}`} className="mb-1 block text-xs font-medium text-muted-foreground">
                          Description
                        </label>
                        <input
                          id={`ap-item-desc-${index}`}
                          type="text"
                          className="input-base h-10"
                          {...register(`menuItems.${index}.description`)}
                        />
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
                      </div>
                    </div>
                  </div>
                );
              })}
              {errors.menuItems?.message && <FieldError message={errors.menuItems.message} />}
            </div>
          </div>

          <DialogFooter className="rounded-none border-t border-border/70 bg-transparent p-0 pt-4">
            <span className="mr-auto hidden text-xs text-muted-foreground sm:inline">
              Total for minimum guests: {formatCurrency((Number(watch("pricePerPerson")) || 0) * (Number(watch("minGuests")) || 0))}
            </span>
            <Button type="button" variant="outline" disabled={isSubmitting} onClick={onClose} className="h-11 rounded-full px-5 text-sm">
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={isSubmitting}
              className="h-11 rounded-full bg-primary px-6 text-sm font-semibold text-primary-foreground hover:bg-primary/95"
            >
              {isSubmitting ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />}
              {isSubmitting ? "Saving…" : "Save changes"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
