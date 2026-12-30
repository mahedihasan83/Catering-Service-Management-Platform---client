"use client";

import { useState } from "react";
import { AlertCircle, CheckCircle2, Clock, Loader2, Mail, MapPin, Phone, Send } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";

const TOPICS = [
  "General inquiry",
  "Booking support",
  "Catering partner application",
  "Payment issue",
  "Feedback",
] as const;

const inputBase = "input-base h-11";

export function ContactForm({ defaultTopic }: { defaultTopic?: string }) {
  const initialTopic = TOPICS.find((topic) => topic.toLowerCase().includes((defaultTopic ?? "").toLowerCase()))
    ? "Catering partner application"
    : "General inquiry";

  const [values, setValues] = useState({
    name: "",
    email: "",
    topic: initialTopic,
    message: "",
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);

  const update = (field: keyof typeof values, value: string) => {
    setValues((prev) => ({ ...prev, [field]: value }));
    setErrors((prev) => ({ ...prev, [field]: "" }));
  };

  const validate = () => {
    const next: Record<string, string> = {};
    if (values.name.trim().length < 2) next.name = "Please enter your full name";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email.trim())) next.email = "Enter a valid email address";
    if (values.message.trim().length < 15) next.message = "Please write at least 15 characters so we can help";
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!validate()) return;
    setSubmitting(true);
    try {
      // Front-end confirmation — partner applications are reviewed by the admin team
      await new Promise((resolve) => setTimeout(resolve, 700));
      setSent(true);
      toast.success("Message sent!", { description: "Our team usually replies within one business day." });
    } finally {
      setSubmitting(false);
    }
  };

  if (sent) {
    return (
      <div className="flex flex-col items-center rounded-[1.8rem] border border-border/80 bg-card px-6 py-14 text-center shadow-[0_24px_55px_-40px_rgba(24,45,35,0.55)]">
        <span className="flex size-14 items-center justify-center rounded-2xl bg-success/15 text-success">
          <CheckCircle2 className="size-7" />
        </span>
        <h2 className="mt-5 font-heading text-3xl font-medium text-foreground">Thank you, {values.name.split(" ")[0]}.</h2>
        <p className="mt-2 max-w-sm text-sm leading-relaxed text-muted-foreground">
          {values.topic === "Catering partner application"
            ? "Your partner application has been noted. Our admin team will review your business details and contact you by email."
            : "Your message has been received. We usually reply within one business day."}
        </p>
        <div className="mt-7 flex flex-wrap justify-center gap-3">
          <Button onClick={() => setSent(false)} variant="outline" className="h-11 rounded-full px-5">
            Send another message
          </Button>
        </div>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="rounded-[1.8rem] border border-border/80 bg-card p-6 shadow-[0_24px_55px_-40px_rgba(24,45,35,0.55)] sm:p-8"
    >
      <h2 className="font-heading text-2xl font-medium text-foreground">Send us a message</h2>
      <p className="mt-1.5 text-sm text-muted-foreground">
        Fill in the form and our team will get back to you by email.
      </p>

      <div className="mt-6 grid gap-5 sm:grid-cols-2">
        <div>
          <label htmlFor="contact-name" className="mb-1.5 block text-sm font-medium text-foreground">
            Full name <span className="text-destructive">*</span>
          </label>
          <input
            id="contact-name"
            type="text"
            value={values.name}
            onChange={(event) => update("name", event.target.value)}
            placeholder="Your name"
            aria-invalid={Boolean(errors.name)}
            className={`${inputBase} ${errors.name ? "border-destructive" : ""}`}
            autoComplete="name"
          />
          {errors.name && (
            <p role="alert" className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-destructive">
              <AlertCircle className="size-3.5" /> {errors.name}
            </p>
          )}
        </div>

        <div>
          <label htmlFor="contact-email" className="mb-1.5 block text-sm font-medium text-foreground">
            Email address <span className="text-destructive">*</span>
          </label>
          <input
            id="contact-email"
            type="email"
            value={values.email}
            onChange={(event) => update("email", event.target.value)}
            placeholder="you@example.com"
            aria-invalid={Boolean(errors.email)}
            className={`${inputBase} ${errors.email ? "border-destructive" : ""}`}
            autoComplete="email"
          />
          {errors.email && (
            <p role="alert" className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-destructive">
              <AlertCircle className="size-3.5" /> {errors.email}
            </p>
          )}
        </div>

        <div className="sm:col-span-2">
          <label htmlFor="contact-topic" className="mb-1.5 block text-sm font-medium text-foreground">
            What can we help with?
          </label>
          <select
            id="contact-topic"
            value={values.topic}
            onChange={(event) => update("topic", event.target.value)}
            className={`${inputBase} appearance-none`}
          >
            {TOPICS.map((topic) => (
              <option key={topic} value={topic}>
                {topic}
              </option>
            ))}
          </select>
        </div>

        <div className="sm:col-span-2">
          <label htmlFor="contact-message" className="mb-1.5 block text-sm font-medium text-foreground">
            Message <span className="text-destructive">*</span>
          </label>
          <textarea
            id="contact-message"
            rows={5}
            value={values.message}
            onChange={(event) => update("message", event.target.value)}
            placeholder={
              values.topic === "Catering partner application"
                ? "Tell us about your catering business, your specialties and the areas you serve…"
                : "How can we help with your event or booking?"
            }
            aria-invalid={Boolean(errors.message)}
            className={`input-base min-h-32 resize-y py-2.5 ${errors.message ? "border-destructive" : ""}`}
          />
          {errors.message && (
            <p role="alert" className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-destructive">
              <AlertCircle className="size-3.5" /> {errors.message}
            </p>
          )}
        </div>
      </div>

      <Button
        type="submit"
        disabled={submitting}
        className="mt-6 h-12 w-full rounded-full bg-primary text-sm font-semibold text-primary-foreground shadow-[0_18px_35px_-18px_rgba(31,77,58,0.85)] hover:bg-primary/95 sm:w-auto sm:px-7"
      >
        {submitting ? (
          <>
            <Loader2 className="size-4 animate-spin" /> Sending…
          </>
        ) : (
          <>
            Send message <Send className="size-4" />
          </>
        )}
      </Button>
    </form>
  );
}

export function ContactInfoCards() {
  return (
    <div className="space-y-4">
      {[
        {
          icon: Mail,
          label: "Email us",
          value: "hello@caterpro.com",
          sub: "For bookings, partnerships and support",
          href: "mailto:hello@caterpro.com",
        },
        {
          icon: Phone,
          label: "Call the team",
          value: "+880 1700-000000",
          sub: "Saturday–Thursday, 9:00 AM – 7:00 PM",
          href: "tel:+8801700000000",
        },
        {
          icon: MapPin,
          label: "Where we are",
          value: "Gulshan, Dhaka, Bangladesh",
          sub: "Serving events across Dhaka and beyond",
        },
        {
          icon: Clock,
          label: "Response time",
          value: "Within 1 business day",
          sub: "Partner applications may take 2–3 days to verify",
        },
      ].map((item) => (
        <div key={item.label} className="flex gap-4 rounded-[1.4rem] border border-border/80 bg-card p-5">
          <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-gold-soft text-gold-foreground">
            <item.icon className="size-5" />
          </span>
          <div className="min-w-0">
            <p className="text-[0.65rem] font-semibold tracking-[0.14em] text-muted-foreground uppercase">
              {item.label}
            </p>
            {item.href ? (
              <a href={item.href} className="mt-0.5 block font-heading text-lg font-medium text-foreground transition hover:text-primary">
                {item.value}
              </a>
            ) : (
              <p className="mt-0.5 font-heading text-lg font-medium text-foreground">{item.value}</p>
            )}
            <p className="mt-0.5 text-xs text-muted-foreground">{item.sub}</p>
          </div>
        </div>
      ))}
    </div>
  );
}
