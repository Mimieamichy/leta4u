import React from "react";
import { requireServerSession } from "@/lib/server/auth-guard";

export async function ProtectedServerGate({
  children,
}: {
  children: React.ReactNode;
}) {
  await requireServerSession();
  return <>{children}</>;
}
