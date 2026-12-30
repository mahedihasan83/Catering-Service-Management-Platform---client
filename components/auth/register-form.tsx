"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { Check, Eye, EyeOff, Loader2, UserPlus } from "lucide-react";
import { toast } from "sonner";

import { AuthError, GoogleIcon } from "@/components/auth/auth-shell";
import { Button } from "@/components/ui/button";
import { clearTokenCache } from "@/lib/api";
import { authClient } from "@/lib/auth-client";
import { friendlyOAuthError, getErrorMessage } from "@/lib/format";
import { sanitizeCallbackUrl } from "@/lib/security";
import { registerSchema, type RegisterValues } from "@/lib/validations";

function friendlySignUpError(message?: string): string {
  const lower = (message ?? "").toLowerCase();
  if (lower.includes("already exists") || lower.includes("user already") || lower.includes("email")) {
    return "An account with this email already exists. Try signing in instead.";
  }
  if (lower.includes("password")) {
    return message || "Please choose a stronger password (at least 8 characters with a letter and a number).";
  }
  return message || "We couldn't create your account. Please try again.";
}

export function RegisterForm({
  callbackUrl,
  initialError,
}: {
  callbackUrl?: string;
  initialError?: string | null;
}) {
  const router = useRouter();
  const [formError, setFormError] = useState<string | null>(initialError ?? null);
  const [showPassword, setShowPassword] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<RegisterValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: { name: "", email: "", phone: "", password: "", confirmPassword: "" },
    mode: "onTouched",
  });

  const password = watch("password") || "";
  const passwordChecks = [
    { label: "8+ characters", ok: password.length >= 8 },
    { label: "Contains a letter", ok: /[A-Za-z]/.test(password) },
    { label: "Contains a number", ok: /\d/.test(password) },
  ];

  const safeCallback = sanitizeCallbackUrl(callbackUrl);

  const onSubmit = async (values: RegisterValues) => {
    setFormError(null);
    try {
      const result = await authClient.signUp.email({
        name: values.name.trim(),
        email: values.email.trim().toLowerCase(),
        password: values.password,
        phone: values.phone?.trim() || undefined,
      });

      if (result.error) {
        setFormError(friendlySignUpError(result.error.message));
        return;
      }

      clearTokenCache();
      toast.success("Welcome to CaterPro!", {
        description: "Your customer account is ready. Explore packages and request your first booking.",
      });
      router.replace(safeCallback ?? "/dashboard/customer");
      router.refresh();
    } catch (error) {
      setFormError(friendlySignUpError(getErrorMessage(error)));
    }
  };

  const handleGoogle = async () => {
    setFormError(null);
    setGoogleLoading(true);
    try {
      const result = await authClient.signIn.social({
        provider: "google",
        callbackURL: `${window.location.origin}/dashboard`,
        errorCallbackURL: `${window.location.origin}/register`,
      });
      if (result?.error) {
        setFormError(
          friendlyOAuthError(result.error.message) ?? result.error.message ?? "Google sign-up is not available right now.",
        );
        setGoogleLoading(false);
      }
    } catch (error) {
      setFormError(friendlyOAuthError(getErrorMessage(error)) ?? getErrorMessage(error));
      setGoogleLoading(false);
    }
  };

  const loginHref = safeCallback ? `/login?callbackUrl=${encodeURIComponent(safeCallback)}` : "/login";

  return (
    <div className="space-y-5">
      {formError && <AuthError message={formError} />}

      <Button
        type="button"
        variant="outline"
        onClick={handleGoogle}
        disabled={googleLoading || isSubmitting}
        className="h-12 w-full rounded-full border-border bg-background text-sm font-semibold text-foreground hover:bg-secondary/60"
      >
        {googleLoading ? <Loader2 className="size-4 animate-spin" /> : <GoogleIcon className="size-4" />}
        Sign up with Google
      </Button>

      <div className="flex items-center gap-3 text-[0.68rem] font-semibold tracking-[0.14em] text-muted-foreground uppercase">
        <span className="h-px flex-1 bg-border" /> or register with email <span className="h-px flex-1 bg-border" />
      </div>

      <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
        <div>
          <label htmlFor="register-name" className="mb-1.5 block text-sm font-medium text-foreground">
            Full name <span className="text-destructive">*</span>
          </label>
          <input
            id="register-name"
            type="text"
            autoComplete="name"
            placeholder="e.g. Nusrat Jahan"
            aria-invalid={Boolean(errors.name)}
            className={`input-base h-11 ${errors.name ? "border-destructive" : ""}`}
            {...register("name")}
          />
          {errors.name && (
            <p role="alert" className="mt-1.5 text-xs font-medium text-destructive">
              {errors.name.message}
            </p>
          )}
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="register-email" className="mb-1.5 block text-sm font-medium text-foreground">
              Email address <span className="text-destructive">*</span>
            </label>
            <input
              id="register-email"
              type="email"
              autoComplete="email"
              placeholder="you@example.com"
              aria-invalid={Boolean(errors.email)}
              className={`input-base h-11 ${errors.email ? "border-destructive" : ""}`}
              {...register("email")}
            />
            {errors.email && (
              <p role="alert" className="mt-1.5 text-xs font-medium text-destructive">
                {errors.email.message}
              </p>
            )}
          </div>
          <div>
            <label htmlFor="register-phone" className="mb-1.5 block text-sm font-medium text-foreground">
              Phone <span className="text-xs font-normal text-muted-foreground">(optional)</span>
            </label>
            <input
              id="register-phone"
              type="tel"
              autoComplete="tel"
              placeholder="017XXXXXXXX"
              aria-invalid={Boolean(errors.phone)}
              className={`input-base h-11 ${errors.phone ? "border-destructive" : ""}`}
              {...register("phone")}
            />
            {errors.phone && (
              <p role="alert" className="mt-1.5 text-xs font-medium text-destructive">
                {errors.phone.message}
              </p>
            )}
          </div>
        </div>

        <div>
          <label htmlFor="register-password" className="mb-1.5 block text-sm font-medium text-foreground">
            Password <span className="text-destructive">*</span>
          </label>
          <div className="relative">
            <input
              id="register-password"
              type={showPassword ? "text" : "password"}
              autoComplete="new-password"
              placeholder="Create a strong password"
              aria-invalid={Boolean(errors.password)}
              className={`input-base h-11 pr-11 ${errors.password ? "border-destructive" : ""}`}
              {...register("password")}
            />
            <button
              type="button"
              onClick={() => setShowPassword((value) => !value)}
              aria-label={showPassword ? "Hide password" : "Show password"}
              className="absolute top-1/2 right-3 inline-flex size-8 -translate-y-1/2 items-center justify-center rounded-full text-muted-foreground transition hover:bg-muted hover:text-foreground"
            >
              {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
            </button>
          </div>
          <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1.5">
            {passwordChecks.map((check) => (
              <span
                key={check.label}
                className={`inline-flex items-center gap-1 text-xs ${
                  check.ok ? "font-medium text-primary" : "text-muted-foreground"
                }`}
              >
                <span
                  className={`flex size-3.5 items-center justify-center rounded-full ${
                    check.ok ? "bg-primary text-primary-foreground" : "bg-muted"
                  }`}
                >
                  {check.ok && <Check className="size-2.5" />}
                </span>
                {check.label}
              </span>
            ))}
          </div>
          {errors.password && (
            <p role="alert" className="mt-1.5 text-xs font-medium text-destructive">
              {errors.password.message}
            </p>
          )}
        </div>

        <div>
          <label htmlFor="register-confirm" className="mb-1.5 block text-sm font-medium text-foreground">
            Confirm password <span className="text-destructive">*</span>
          </label>
          <input
            id="register-confirm"
            type={showPassword ? "text" : "password"}
            autoComplete="new-password"
            placeholder="Re-enter your password"
            aria-invalid={Boolean(errors.confirmPassword)}
            className={`input-base h-11 ${errors.confirmPassword ? "border-destructive" : ""}`}
            {...register("confirmPassword")}
          />
          {errors.confirmPassword && (
            <p role="alert" className="mt-1.5 text-xs font-medium text-destructive">
              {errors.confirmPassword.message}
            </p>
          )}
        </div>

        <Button
          type="submit"
          disabled={isSubmitting}
          className="mt-1 h-12 w-full rounded-full bg-primary text-sm font-semibold text-primary-foreground shadow-[0_18px_35px_-18px_rgba(31,77,58,0.85)] hover:bg-primary/95"
        >
          {isSubmitting ? (
            <>
              <Loader2 className="size-4 animate-spin" /> Creating your account…
            </>
          ) : (
            <>
              <UserPlus className="size-4" /> Create customer account
            </>
          )}
        </Button>
      </form>

      <p className="text-center text-sm text-muted-foreground">
        Already have an account?{" "}
        <Link href={loginHref} className="font-semibold text-primary underline-offset-4 hover:underline">
          Sign in
        </Link>
      </p>

      <div className="rounded-2xl bg-secondary/55 px-4 py-3 text-xs leading-relaxed text-muted-foreground">
        <span className="font-semibold text-foreground">Run a catering business?</span> New registrations are customer
        accounts. Catering manager accounts are approved and issued by our admin team —{" "}
        <Link href="/contact?topic=partner" className="font-semibold text-primary underline-offset-4 hover:underline">
          apply as a partner
        </Link>
        .
      </div>
    </div>
  );
}
