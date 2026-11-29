import type { NextConfig } from "next";
import { SECURITY_HEADERS } from "./lib/security/csp";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  experimental: {
    // Keep visited pages in the client router cache for 30 s so going back and forth is instant.
    // Any save calls router.refresh(), which clears this cache, so your own changes always show at once.
    staleTimes: { dynamic: 30 },
  },
  async headers() {
    // The Content-Security-Policy is per-request (nonce) and is set in proxy.ts.
    return [{ source: "/:path*", headers: SECURITY_HEADERS }];
  },
};

export default nextConfig;
