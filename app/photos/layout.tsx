import { PRIVATE_NOINDEX_METADATA } from "@/lib/private-metadata";

export const metadata = PRIVATE_NOINDEX_METADATA;

export default function PrivateSectionLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
