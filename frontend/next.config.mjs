/** @type {import('next').NextConfig} */
const nextConfig = {
  distDir: process.env.NODE_ENV === 'production' ? '.next-build' : '.next',
  allowedDevOrigins: ['*.run.app', 'localhost'],
  experimental: {
    optimizePackageImports: ['framer-motion'],
  },
};

export default nextConfig;
