/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  swcMinify: true,
  
  // Output standalone for better deployment
  output: 'standalone',
  
  // Configure webpack to handle the client/src structure
  webpack: (config) => {
    config.resolve.alias = {
      ...config.resolve.alias,
      '@': require('path').resolve(__dirname, './client/src'),
    };
    return config;
  },
  
  // Environment variables
  env: {
    NEXT_PUBLIC_APP_TITLE: process.env.NEXT_PUBLIC_APP_TITLE || 'Equine Oracle',
    NEXT_PUBLIC_API_URL: process.env.NEXT_PUBLIC_API_URL || '/api',
  },
  
  // Disable image optimization for now (can enable later)
  images: {
    unoptimized: true,
  },
};

module.exports = nextConfig;
