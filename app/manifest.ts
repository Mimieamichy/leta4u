import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "leta4u",
    short_name: "leta4u",
    description:
      "A private digital memory space for two best friends to preserve words, photographs, and voice notes.",
    start_url: "/",
    display: "standalone",
    background_color: "#F0E5DB",
    theme_color: "#474329",
    icons: [
      {
        src: "/icon.svg",
        sizes: "any",
        type: "image/svg+xml",
      },
    ],
  };
}
