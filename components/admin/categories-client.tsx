"use client";

import { useEffect, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { FolderTree, ImageIcon, Loader2, Pencil, Plus, RefreshCw, Trash2, UtensilsCrossed } from "lucide-react";
import { toast } from "sonner";

import { ConfirmDialog } from "@/components/dashboard/confirm-dialog";
import { ImageUpload } from "@/components/dashboard/image-upload";
import { EmptyState, ErrorState } from "@/components/dashboard/states";
import { SafeImage } from "@/components/site/safe-image";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useAsyncData } from "@/hooks/use-async-data";
import { api } from "@/lib/api";
import { getErrorMessage } from "@/lib/format";
import { categorySchema, type CategoryFormValues } from "@/lib/validations";
import { cn } from "@/lib/utils";
import type { Category } from "@/types";

const EMPTY_VALUES: CategoryFormValues = { name: "", description: "", image: "" };

function CategoryFormDialog({
  open,
  category,
  onClose,
  onSaved,
}: {
  open: boolean;
  category: Category | null;
  onClose: () => void;
  onSaved: (category: Category, isEdit: boolean) => void;
}) {
  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<CategoryFormValues>({
    resolver: zodResolver(categorySchema),
    defaultValues: EMPTY_VALUES,
    mode: "onTouched",
  });

  useEffect(() => {
    if (!open) return;
    reset({
      name: category?.name ?? "",
      description: category?.description ?? "",
      image: category?.image ?? "",
    });
  }, [open, category, reset]);

  const isEdit = Boolean(category);
  const image = watch("image");

  const onSubmit = async (values: CategoryFormValues) => {
    const payload = {
      name: values.name.trim(),
      description: values.description?.trim() || "",
      image: values.image?.trim() || "",
    };
    try {
      const saved = isEdit && category
        ? await api.admin.categories.update(category.id, payload)
        : await api.admin.categories.create(payload);
      toast.success(isEdit ? "Category updated" : "Category created", { description: payload.name });
      onSaved({ ...(category ?? {}), ...payload, ...saved, id: saved?.id ?? category?.id ?? "" }, isEdit);
      onClose();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  return (
    <Dialog open={open} onOpenChange={(next) => !isSubmitting && !next && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto rounded-[1.5rem] p-5 sm:max-w-lg sm:p-6">
        <DialogHeader>
          <span className="flex size-11 items-center justify-center rounded-2xl bg-primary text-primary-foreground">
            <FolderTree className="size-5" />
          </span>
          <DialogTitle className="mt-2 font-heading text-2xl font-medium text-foreground">
            {isEdit ? "Edit category" : "New catering category"}
          </DialogTitle>
          <DialogDescription className="mt-1 text-sm leading-relaxed text-muted-foreground">
            {isEdit
              ? "Update how this category appears across the catalogue and homepage."
              : "Categories group packages by occasion or style, like Weddings or Corporate Events."}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} noValidate className="mt-4 space-y-4">
          <div>
            <label htmlFor="cat-name" className="mb-1.5 block text-sm font-medium text-foreground">
              Category name <span className="text-destructive">*</span>
            </label>
            <input
              id="cat-name"
              type="text"
              placeholder="e.g. Wedding Catering"
              aria-invalid={Boolean(errors.name)}
              className={cn("input-base h-11", errors.name && "border-destructive")}
              {...register("name")}
            />
            {errors.name && <p role="alert" className="mt-1.5 text-xs font-medium text-destructive">{errors.name.message}</p>}
          </div>

          <div>
            <label htmlFor="cat-description" className="mb-1.5 block text-sm font-medium text-foreground">
              Description <span className="text-xs font-normal text-muted-foreground">(optional)</span>
            </label>
            <textarea
              id="cat-description"
              rows={3}
              placeholder="Who is this category for and what kind of menus does it include?"
              className={cn("input-base min-h-20 resize-y py-2.5", errors.description && "border-destructive")}
              {...register("description")}
            />
            {errors.description && (
              <p role="alert" className="mt-1.5 text-xs font-medium text-destructive">{errors.description.message}</p>
            )}
          </div>

          <div>
            <p className="mb-2 flex items-center gap-1.5 text-xs font-semibold tracking-wide text-muted-foreground uppercase">
              <ImageIcon className="size-3.5 text-gold" /> Cover image
            </p>
            <ImageUpload
              value={image}
              onChange={(url) => setValue("image", url, { shouldDirty: true, shouldValidate: true })}
              label="Category cover"
              aspect="aspect-[16/9]"
              compact
            />
            <p className="mt-1.5 text-xs text-muted-foreground">Optional, but a warm food photo makes the homepage shine.</p>
          </div>

          <DialogFooter className="mt-2 rounded-none border-t border-border/70 bg-transparent p-0 pt-4">
            <Button type="button" variant="outline" disabled={isSubmitting} onClick={onClose} className="h-11 rounded-full px-5 text-sm">
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={isSubmitting}
              className="h-11 rounded-full bg-primary px-6 text-sm font-semibold text-primary-foreground hover:bg-primary/95"
            >
              {isSubmitting ? <Loader2 className="size-4 animate-spin" /> : isEdit ? <Pencil className="size-4" /> : <Plus className="size-4" />}
              {isSubmitting ? "Saving…" : isEdit ? "Save changes" : "Create category"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function AdminCategoriesClient() {
  const { data, loading, error, reload, setData } = useAsyncData(() => api.categories.list(), []);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Category | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Category | null>(null);

  const categories = data ?? [];

  const handleSaved = (category: Category, isEdit: boolean) => {
    setData((prev) => {
      const list = prev ?? [];
      if (isEdit) return list.map((item) => (item.id === category.id ? { ...item, ...category } : item));
      return [...list, { ...category, packageCount: category.packageCount ?? 0 }];
    });
    reload();
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await api.admin.categories.remove(deleteTarget.id);
      setData((prev) => (prev ?? []).filter((item) => item.id !== deleteTarget.id));
      toast.success("Category removed", { description: deleteTarget.name });
      setDeleteTarget(null);
    } catch (err) {
      toast.error(getErrorMessage(err));
      throw err;
    }
  };

  return (
    <div className="space-y-5">
      <div className="rounded-[1.5rem] border border-border/80 bg-card p-5 sm:p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-[0.66rem] font-semibold tracking-[0.14em] text-muted-foreground uppercase">
              Catalogue structure
            </p>
            <h2 className="mt-1 font-heading text-2xl font-medium text-foreground">
              Catering categories, <span className="text-primary italic">curated by you.</span>
            </h2>
            <p className="mt-1.5 max-w-2xl text-sm text-muted-foreground">
              Categories power the homepage showcase and package filters. Keep names clear and add inviting cover photos.
            </p>
          </div>
          <div className="flex flex-wrap gap-2.5">
            <Button onClick={reload} variant="outline" disabled={loading} className="h-11 rounded-full px-4 text-sm">
              <RefreshCw className={cn("size-4", loading && "animate-spin")} /> Refresh
            </Button>
            <Button
              onClick={() => {
                setEditing(null);
                setFormOpen(true);
              }}
              className="h-11 rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground shadow-[0_18px_35px_-18px_rgba(31,77,58,0.85)] hover:bg-primary/95"
            >
              <Plus className="size-4" /> New category
            </Button>
          </div>
        </div>
      </div>

      {loading && !data ? (
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 6 }).map((_, index) => (
            <div key={index} className="h-72 animate-pulse rounded-[1.5rem] bg-muted/70" />
          ))}
        </div>
      ) : error && !data ? (
        <ErrorState title="We couldn't load categories" message={error} onRetry={reload} />
      ) : categories.length === 0 ? (
        <EmptyState
          icon={FolderTree}
          title="No categories yet"
          description="Create your first category — for example Wedding Catering, Corporate Lunches or Birthday Celebrations — so managers can publish packages under it."
          action={
            <Button
              onClick={() => {
                setEditing(null);
                setFormOpen(true);
              }}
              className="h-10 rounded-full px-5"
            >
              <Plus className="size-4" /> New category
            </Button>
          }
        />
      ) : (
        <div className={cn("grid gap-5 transition-opacity sm:grid-cols-2 xl:grid-cols-3", loading && "opacity-60")}>
          {categories.map((category) => (
            <article
              key={category.id}
              className="flex flex-col overflow-hidden rounded-[1.5rem] border border-border/80 bg-card transition hover:border-primary/25 hover:shadow-[0_24px_48px_-34px_rgba(24,45,35,0.5)]"
            >
              <div className="relative h-40 w-full overflow-hidden bg-secondary">
                {category.image ? (
                  <SafeImage src={category.image} alt={category.name} />
                ) : (
                  <div className="flex size-full items-center justify-center bg-gradient-to-br from-secondary to-gold-soft/70 text-primary/60">
                    <UtensilsCrossed className="size-9" />
                  </div>
                )}
                <span className="absolute bottom-3 left-3 rounded-full bg-background/92 px-2.5 py-1 text-[0.66rem] font-semibold text-primary shadow-sm backdrop-blur">
                  {category.packageCount ?? 0} {category.packageCount === 1 ? "package" : "packages"}
                </span>
              </div>
              <div className="flex flex-1 flex-col p-5">
                <h3 className="font-heading text-xl leading-snug font-medium text-foreground">{category.name}</h3>
                <p className="mt-1.5 line-clamp-3 flex-1 text-xs leading-relaxed text-muted-foreground">
                  {category.description || "No description added yet."}
                </p>
                <div className="mt-4 grid grid-cols-2 gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setEditing(category);
                      setFormOpen(true);
                    }}
                    className="h-10 rounded-full text-xs font-semibold"
                  >
                    <Pencil className="size-3.5" /> Edit
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setDeleteTarget(category)}
                    className="h-10 rounded-full border-destructive/30 text-xs font-semibold text-destructive hover:bg-destructive/5"
                  >
                    <Trash2 className="size-3.5" /> Delete
                  </Button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      <CategoryFormDialog
        open={formOpen}
        category={editing}
        onClose={() => {
          setFormOpen(false);
          setEditing(null);
        }}
        onSaved={handleSaved}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
        title={deleteTarget ? `Delete “${deleteTarget.name}”?` : "Delete category?"}
        description={
          deleteTarget?.packageCount
            ? `This category is used by ${deleteTarget.packageCount} ${deleteTarget.packageCount === 1 ? "package" : "packages"}. Reassign those packages first, otherwise the server will reject the deletion.`
            : "This category will be removed from the catalogue and homepage. This cannot be undone."
        }
        confirmLabel="Delete category"
        destructive
        onConfirm={handleDelete}
      />
    </div>
  );
}
