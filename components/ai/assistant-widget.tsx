"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowRight, Bot, MessageCircle, Send, Sparkles, X } from "lucide-react";

import { LogoMark } from "@/components/logo";
import { api } from "@/lib/api";
import { formatCurrency, getErrorMessage } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { AiChatMessage, Package } from "@/types";

interface ChatMessage extends AiChatMessage {
  recommendedPackages?: Package[];
}

const WELCOME: ChatMessage = {
  role: "assistant",
  content:
    "Assalamu alaikum! I'm the CaterPro Assistant. Tell me about your event — the occasion, guest count, budget and food preferences — and I'll suggest the best packages from our live menu.",
};

const SUGGESTIONS = [
  "Birthday for 80 guests, budget ৳40,000",
  "Suggest a wedding menu for 250 guests",
  "How does payment after service work?",
  "What's the difference between your packages?",
];

export function AssistantWidget() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([WELCOME]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (open) {
      const timer = setTimeout(() => inputRef.current?.focus(), 150);
      return () => clearTimeout(timer);
    }
  }, [open]);

  useEffect(() => {
    if (open) {
      scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
    }
  }, [messages, loading, open, error]);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const sendMessage = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || loading) return;

    const history = messages.filter((m) => m !== WELCOME).slice(-8).map(({ role, content }) => ({ role, content }));
    const nextMessages: ChatMessage[] = [...messages, { role: "user", content: trimmed }];
    setMessages(nextMessages);
    setInput("");
    setError(null);
    setLoading(true);

    try {
      const response = await api.ai.chat({ message: trimmed, history });
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: response.reply || "I could not generate a reply just now. Please try rephrasing your question.",
          recommendedPackages: response.recommendedPackages,
        },
      ]);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    void sendMessage(input);
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      void sendMessage(input);
    }
  };

  const resetChat = () => {
    setMessages([WELCOME]);
    setError(null);
  };

  return (
    <>
      {/* Launcher */}
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-label={open ? "Close CaterPro Assistant" : "Open CaterPro Assistant"}
        aria-expanded={open}
        className={cn(
          "group fixed right-4 bottom-4 z-50 inline-flex h-13 items-center gap-2.5 rounded-full bg-primary pr-4 pl-3 text-sm font-semibold text-primary-foreground shadow-[0_18px_40px_-14px_rgba(31,77,58,0.75)] ring-1 ring-white/10 transition hover:-translate-y-0.5 hover:bg-primary/95 sm:right-6 sm:bottom-6",
          open && "opacity-0 pointer-events-none",
        )}
      >
        <span className="relative flex size-8 items-center justify-center rounded-full bg-gold text-sidebar-primary-foreground">
          <Sparkles className="size-4" />
          <span className="absolute -top-0.5 -right-0.5 size-2.5 rounded-full bg-[#F26B4E] ring-2 ring-primary" />
        </span>
        <span className="hidden sm:inline">Ask CaterPro AI</span>
        <span className="sm:hidden">Ask AI</span>
      </button>

      {/* Panel */}
      {open && (
        <section
          role="dialog"
          aria-modal="false"
          aria-label="CaterPro AI Assistant"
          className="fixed right-3 bottom-3 z-50 flex h-[min(38rem,calc(100svh-1.5rem))] w-[min(25rem,calc(100vw-1.5rem))] flex-col overflow-hidden rounded-[1.75rem] border border-border bg-card shadow-[0_30px_80px_-25px_rgba(20,40,30,0.55)] sm:right-6 sm:bottom-6"
        >
          {/* Header */}
          <header className="relative flex items-center gap-3 bg-sidebar px-5 py-4 text-sidebar-foreground">
            <div className="paper-grain pointer-events-none absolute inset-0 opacity-30" aria-hidden="true" />
            <div className="relative flex size-10 items-center justify-center rounded-2xl bg-sidebar-accent">
              <LogoMark className="size-7 text-transparent [&>rect]:fill-sidebar-primary" />
            </div>
            <div className="relative min-w-0 flex-1">
              <p className="font-heading text-lg leading-tight font-medium">CaterPro Assistant</p>
              <p className="flex items-center gap-1.5 text-[0.7rem] text-sidebar-foreground/65">
                <span className="size-1.5 rounded-full bg-[#7ED9A6]" /> Online · knows our live packages
              </p>
            </div>
            <button
              type="button"
              onClick={resetChat}
              className="relative rounded-full px-2.5 py-1 text-[0.7rem] font-medium text-sidebar-foreground/70 transition hover:bg-sidebar-accent hover:text-sidebar-foreground"
            >
              New chat
            </button>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close chat"
              className="relative inline-flex size-8 items-center justify-center rounded-full text-sidebar-foreground/75 transition hover:bg-sidebar-accent hover:text-sidebar-foreground"
            >
              <X className="size-4" />
            </button>
          </header>

          {/* Messages */}
          <div ref={scrollRef} className="flex-1 space-y-4 overflow-y-auto bg-background/60 px-4 py-4">
            {messages.map((message, index) => (
              <div key={index} className={cn("flex", message.role === "user" ? "justify-end" : "justify-start")}>
                <div className={cn("max-w-[88%]", message.role === "user" ? "items-end" : "items-start")}>
                  <div
                    className={cn(
                      "rounded-2xl px-4 py-2.5 text-sm leading-relaxed whitespace-pre-wrap",
                      message.role === "user"
                        ? "rounded-br-md bg-primary text-primary-foreground"
                        : "rounded-bl-md border border-border/80 bg-card text-foreground shadow-xs",
                    )}
                  >
                    {message.content}
                  </div>

                  {message.recommendedPackages && message.recommendedPackages.length > 0 && (
                    <div className="mt-2.5 space-y-2">
                      {message.recommendedPackages.slice(0, 3).map((pkg) => (
                        <Link
                          key={pkg.id}
                          href={`/packages/${pkg.id}`}
                          className="flex items-center gap-3 rounded-2xl border border-border bg-card p-2.5 transition hover:border-primary/40 hover:shadow-sm"
                        >
                          <div className="relative size-14 shrink-0 overflow-hidden rounded-xl bg-secondary">
                            {pkg.image ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img src={pkg.image} alt={pkg.name} className="size-full object-cover" />
                            ) : (
                              <span className="flex size-full items-center justify-center text-[10px] text-muted-foreground">
                                No image
                              </span>
                            )}
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-semibold text-foreground">{pkg.name}</p>
                            <p className="text-xs text-muted-foreground">
                              {formatCurrency(pkg.pricePerPerson)}/person · min {pkg.minGuests} guests
                            </p>
                          </div>
                          <ArrowRight className="size-4 shrink-0 text-muted-foreground" />
                        </Link>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ))}

            {loading && (
              <div className="flex justify-start">
                <div className="flex items-center gap-1.5 rounded-2xl rounded-bl-md border border-border/80 bg-card px-4 py-3 text-muted-foreground shadow-xs">
                  <span className="size-1.5 animate-bounce rounded-full bg-gold [animation-delay:-0.2s]" />
                  <span className="size-1.5 animate-bounce rounded-full bg-gold [animation-delay:-0.1s]" />
                  <span className="size-1.5 animate-bounce rounded-full bg-gold" />
                  <span className="ml-1.5 text-xs">Checking the menu…</span>
                </div>
              </div>
            )}

            {error && (
              <div className="rounded-2xl border border-destructive/25 bg-destructive/5 px-4 py-3 text-xs text-destructive">
                <p className="font-medium">The assistant couldn&apos;t respond.</p>
                <p className="mt-0.5 opacity-90">{error}</p>
              </div>
            )}

            {messages.length === 1 && !loading && (
              <div className="pt-1">
                <p className="mb-2 flex items-center gap-1.5 text-[0.7rem] font-semibold tracking-wide text-muted-foreground uppercase">
                  <Bot className="size-3.5" /> Try asking
                </p>
                <div className="flex flex-wrap gap-2">
                  {SUGGESTIONS.map((suggestion) => (
                    <button
                      key={suggestion}
                      type="button"
                      onClick={() => void sendMessage(suggestion)}
                      className="rounded-full border border-border bg-card px-3 py-1.5 text-left text-xs text-foreground/80 transition hover:border-primary/40 hover:bg-secondary/60 hover:text-foreground"
                    >
                      {suggestion}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Composer */}
          <form onSubmit={handleSubmit} className="border-t border-border bg-card px-3 pt-3 pb-2.5">
            <div className="flex items-end gap-2 rounded-2xl border border-input bg-background/70 p-1.5 pl-3.5 focus-within:border-ring focus-within:ring-3 focus-within:ring-ring/15">
              <textarea
                ref={inputRef}
                value={input}
                onChange={(event) => setInput(event.target.value)}
                onKeyDown={handleKeyDown}
                rows={1}
                maxLength={1000}
                placeholder="Describe your event or ask a question…"
                aria-label="Message the CaterPro Assistant"
                className="max-h-28 min-h-9 flex-1 resize-none bg-transparent py-1.5 text-sm outline-none placeholder:text-muted-foreground/70"
              />
              <button
                type="submit"
                disabled={loading || !input.trim()}
                aria-label="Send message"
                className="inline-flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground transition hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <Send className="size-4" />
              </button>
            </div>
            <p className="mt-1.5 flex items-center justify-center gap-1 text-[0.65rem] text-muted-foreground">
              <MessageCircle className="size-3" /> Answers are based on live CaterPro packages — always confirm at booking.
            </p>
          </form>
        </section>
      )}
    </>
  );
}
