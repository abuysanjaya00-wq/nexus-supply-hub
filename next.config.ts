import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Keep SheetJS on the Node side for Server Actions / Route Handlers
  serverExternalPackages: ["xlsx"],
  // Allow Cloud Agent / Cursor Simple Browser / loopback hosts to hydrate in `next dev`
  allowedDevOrigins: [
    "127.0.0.1",
    "localhost",
    "*.localhost",
    "0.0.0.0",
    "vscode-webview",
    "*.vscode-cdn.net",
    "*.cursor.sh",
    "*.cursorapi.com",
  ],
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
