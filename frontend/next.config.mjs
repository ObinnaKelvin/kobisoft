/** @type {import('next').NextConfig} */
const nextConfig = {
  distDir: process.env.NODE_ENV === 'production' ? '.next-build' : '.next',
  allowedDevOrigins: ['**.run.app', '*.europe-west2.run.app', '*.run.app', 'localhost'],
  images: {
    unoptimized: process.env.NODE_ENV !== 'production',
  },
  eslint: {
    ignoreDuringBuilds: true,
  },
  experimental: {
    optimizePackageImports: ['framer-motion', 'react-countup', 'react-fast-marquee'],
  },
};

export default nextConfig;
