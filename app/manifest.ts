import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Yugi HQ",
    short_name: "Yugi HQ",
    start_url: "/app",
    display: "standalone",
    background_color: "#e11d2e",
    theme_color: "#e11d2e",
    icons: [{ src: "/icon.png", sizes: "512x512", type: "image/png" }],
  };
}
