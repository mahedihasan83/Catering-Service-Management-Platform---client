import type { Metadata } from "next";

import { ManagerEventsClient } from "@/components/manager/events-client";

export const metadata: Metadata = {
  title: "Events",
};

export default function ManagerEventsPage() {
  return <ManagerEventsClient />;
}
