/** @type {import('next').NextConfig} */
// Production (Cloudflare Pages, https://aidnet.shafi.me) serves the export at
// the root, so basePath stays unset. The escape hatch remains for sub-path
// hosting; set NEXT_PUBLIC_BASE_PATH (e.g. /aidnet) for such a deployment.
const basePath = process.env.NEXT_PUBLIC_BASE_PATH

const nextConfig = {
  // Enable static export
  output: 'export',

  // Optional sub-path hosting (production is root-hosted)
  ...(basePath ? { basePath } : {}),

  // Disable server-side features
  images: {
    unoptimized: true,
  },

  // Configure trailing slashes for static export
  trailingSlash: true,

  // Disable server components (all client-side)
  experimental: {
    // No server components
  },

  // Webpack configuration
  webpack: config => {
    config.resolve.fallback = {
      ...config.resolve.fallback,
      fs: false,
      net: false,
      tls: false,
    }
    return config
  },
}

module.exports = nextConfig
