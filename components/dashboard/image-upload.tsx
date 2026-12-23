"use client";

import { useRef, useState } from "react";
import { ImagePlus, Link2, Loader2, RefreshCw, Trash2, UploadCloud } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { uploadImage } from "@/lib/api";
import { getErrorMessage } from "@/lib/format";
import { cn } from "@/lib/utils";

const ACCEPTED = ["image/jpeg", "image/png", "image/webp", "image/gif", "image/avif"];
const MAX_BYTES = 5 * 1024 * 1024;

/**
 * Image picker with two ways to set a value:
 * 1. Upload a file → goes to /api/upload (ImgBB key stays on the server)
 * 2. Paste a direct image URL
 */
export function ImageUpload({
  value,
  onChange,
  label = "Image",
  aspect = "aspect-[16/10]",
  compact = false,
}: {
  value?: string;
  onChange: (url: string) => void;
  label?: string;
  aspect?: string;
  compact?: boolean;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [urlMode, setUrlMode] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [previewFailed, setPreviewFailed] = useState(false);

  const handleFile = async (file: File) => {
    setError(null);
    if (!ACCEPTED.includes(file.type)) {
      setError("Please choose a JPG, PNG, WebP, GIF or AVIF image.");
      return;
    }
    if (file.size > MAX_BYTES) {
      setError("That image is larger than 5 MB. Please upload a smaller file.");
      return;
    }
    setUploading(true);
    setPreviewFailed(false);
    try {
      const url = await uploadImage(file);
      onChange(url);
      toast.success("Image uploaded");
    } catch (err) {
      const message = getErrorMessage(err);
      setError(message);
      toast.error(message);
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  };

  const hasValue = Boolean(value);

  return (
    <div className={cn("space-y-2", compact && "space-y-1.5")}>
      <div className="flex items-center justify-between gap-2">
        <span className="text-sm font-medium text-foreground">{label}</span>
        <button
          type="button"
          onClick={() => setUrlMode((mode) => !mode)}
          className="inline-flex items-center gap-1 text-xs font-medium text-primary underline-offset-4 hover:underline"
        >
          {urlMode ? <UploadCloud className="size-3.5" /> : <Link2 className="size-3.5" />}
          {urlMode ? "Upload a file instead" : "Paste a URL instead"}
        </button>
      </div>

      {urlMode ? (
        <div className="flex gap-2">
          <input
            type="url"
            value={value ?? ""}
            onChange={(event) => {
              setPreviewFailed(false);
              onChange(event.target.value);
            }}
            placeholder="https://example.com/image.jpg"
            className="input-base h-11 flex-1"
            aria-label={`${label} URL`}
          />
          {hasValue && (
            <Button
              type="button"
              variant="outline"
              size="icon"
              onClick={() => onChange("")}
              aria-label={`Clear ${label}`}
              className="size-11 rounded-full"
            >
              <Trash2 className="size-4" />
            </Button>
          )}
        </div>
      ) : (
        <div
          onDragOver={(event) => {
            event.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(event) => {
            event.preventDefault();
            setDragging(false);
            const file = event.dataTransfer.files?.[0];
            if (file) void handleFile(file);
          }}
          className={cn(
            "relative overflow-hidden rounded-2xl border-2 border-dashed transition",
            dragging ? "border-primary bg-secondary/60" : "border-border bg-secondary/25",
          )}
        >
          {hasValue && !previewFailed ? (
            <>
              <div className={cn("w-full overflow-hidden bg-secondary", aspect)}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={value}
                  alt={`${label} preview`}
                  className="size-full object-cover"
                  onError={() => setPreviewFailed(true)}
                />
              </div>
              <div className="absolute top-2.5 right-2.5 flex gap-1.5">
                <button
                  type="button"
                  onClick={() => inputRef.current?.click()}
                  disabled={uploading}
                  className="inline-flex h-8 items-center gap-1.5 rounded-full bg-background/95 px-3 text-xs font-semibold text-foreground shadow-md backdrop-blur transition hover:bg-background"
                >
                  {uploading ? <Loader2 className="size-3.5 animate-spin" /> : <RefreshCw className="size-3.5" />}
                  Replace
                </button>
                <button
                  type="button"
                  onClick={() => onChange("")}
                  disabled={uploading}
                  aria-label={`Remove ${label}`}
                  className="inline-flex size-8 items-center justify-center rounded-full bg-background/95 text-destructive shadow-md backdrop-blur transition hover:bg-background"
                >
                  <Trash2 className="size-3.5" />
                </button>
              </div>
            </>
          ) : (
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              disabled={uploading}
              className={cn(
                "flex w-full flex-col items-center justify-center gap-2 px-4 text-center transition hover:bg-secondary/50 disabled:cursor-wait",
                compact ? "min-h-32 py-5" : "min-h-44 py-8",
              )}
            >
              <span className="flex size-11 items-center justify-center rounded-2xl bg-primary text-primary-foreground">
                {uploading ? <Loader2 className="size-5 animate-spin" /> : <ImagePlus className="size-5" />}
              </span>
              <span className="text-sm font-medium text-foreground">
                {uploading ? "Uploading image…" : previewFailed ? "Image could not load — replace it" : "Click or drag an image here"}
              </span>
              <span className="text-xs text-muted-foreground">JPG, PNG, WebP, GIF or AVIF · up to 5 MB</span>
            </button>
          )}
          <input
            ref={inputRef}
            type="file"
            accept={ACCEPTED.join(",")}
            className="sr-only"
            onChange={(event) => {
              const file = event.target.files?.[0];
              if (file) void handleFile(file);
            }}
            aria-label={`Upload ${label}`}
          />
        </div>
      )}

      {error && (
        <p role="alert" className="text-xs font-medium text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}
