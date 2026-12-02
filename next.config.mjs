/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "remcard.ru", pathname: "/api/catalog-media/**" },
      { protocol: "https", hostname: "www.remcard.ru", pathname: "/api/catalog-media/**" },
    ],
  },
  // Chat previews require metadata in <head>, including crawlers whose user-agent is not known to Next.js.
  htmlLimitedBots: /.*/,
  experimental: { cpus: 1 },
  ...(process.env.LOGIN_ENTRY_NEXT_DIST_DIR || process.env.R06_NEXT_DIST_DIR
    ? { distDir: process.env.LOGIN_ENTRY_NEXT_DIST_DIR || process.env.R06_NEXT_DIST_DIR }
    : {}),
};

export default nextConfig;
