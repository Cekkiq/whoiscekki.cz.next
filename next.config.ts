import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  allowedDevOrigins: [
    "localhost",
    "127.0.0.1",
    "192.168.0.150",
  ],

  experimental: {
    serverActions: {
      bodySizeLimit: "5120mb",
    },
  },
};

export default nextConfig;