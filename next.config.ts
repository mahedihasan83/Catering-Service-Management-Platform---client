import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    // Package, menu and profile images can be hosted on ImgBB or any external URL
    remotePatterns: [
      { protocol: "https", hostname: "**" },
      { protocol: "http", hostname: "localhost" },
    ],
    unoptimized: true,
  },
};

export default nextConfig;
