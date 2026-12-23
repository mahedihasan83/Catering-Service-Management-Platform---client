import type { Metadata } from "next";
import { Suspense } from "react";
import { Loader2 } from "lucide-react";

import { PaymentResultClient } from "@/components/payment/payment-result-client";

export const metadata: Metadata = {
  title: "Payment Successful",
  description: "Your CaterPro payment has been verified by the payment gateway.",
};

function Fallback() {
  return (
    <div className="container-x py-24">
      <div className="mx-auto flex max-w-2xl flex-col items-center gap-4 rounded-[1.75rem] border border-border/80 bg-card px-6 py-16 text-center">
        <Loader2 className="size-8 animate-spin text-primary" />
        <p className="text-sm text-muted-foreground">Verifying your payment…</p>
      </div>
    </div>
  );
}

export default function PaymentSuccessPage() {
  return (
    <Suspense fallback={<Fallback />}>
      <PaymentResultClient kind="success" />
    </Suspense>
  );
}
