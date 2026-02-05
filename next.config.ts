import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  images: {
    domains: ['firebasestorage.googleapis.com', 'kyozoverse.firebasestorage.app'],
  },
};

export default nextConfig;
