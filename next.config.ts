import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Keep SheetJS on the Node side for Server Actions / Route Handlers
  serverExternalPackages: ["xlsx"],
  // Allow Cloud Agent / loopback preview hosts to hydrate in `next dev`
  allowedDevOrigins: ["127.0.0.1", "localhost"],
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "images.unsplash.com",
      },
    ],
  },
};

export default nextConfig;
