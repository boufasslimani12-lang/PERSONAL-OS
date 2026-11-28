import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "BFS Organisation",
    short_name: "BFS",
    description: "Your private space to organise goals, tasks, habits, health, learning and finances.",
    start_url: "/dashboard",
    display: "standalone",
    background_color: "#f6f7f6",
    theme_color: "#0d7363",
    icons: [
      { src: "/brand/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/brand/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/brand/icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
      { src: "/brand/bfs-icon.svg", sizes: "any", type: "image/svg+xml" },
    ],
  };
}
