import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: 'export',
  // Note: App Router features like server actions, API routes, or image optimization 
  // require a Node.js server. For a fully static app, these cannot be used.
};

export default nextConfig;
