import { Suspense } from "react";
import { ProtectedServerGate } from "@/components/auth/ProtectedServerGate";
import { PRIVATE_NOINDEX_METADATA } from "@/lib/private-metadata";

export const metadata = PRIVATE_NOINDEX_METADATA;

export default function PrivateSectionLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <Suspense fallback={null}>
      <ProtectedServerGate>{children}</ProtectedServerGate>
    </Suspense>
  );
}
