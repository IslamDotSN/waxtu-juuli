import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  // Site entièrement statique : le résultat est dans `out/`.
  output: 'export',
  trailingSlash: true,
  reactStrictMode: true,
  turbopack: { root: __dirname },
  experimental: { globalNotFound: true },
};

export default nextConfig;
