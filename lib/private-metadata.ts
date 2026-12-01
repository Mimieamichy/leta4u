import type { Metadata } from "next";

export const PRIVATE_NOINDEX_METADATA: Metadata = {
  robots: {
    index: false,
    follow: false,
    nocache: true,
  },
};
