/** @type {import('next').NextConfig} */
const nextConfig = {
  // ESLint runs through `npm run lint`; Next 15's build-time ESLint worker
  // cannot serialize the project's ESLint 9 flat-config parser.
  eslint: { ignoreDuringBuilds: true },
  transpilePackages: ["geist"],
  trailingSlash: false,
  images: {
    unoptimized: true,
    remotePatterns: [
      {
        protocol: "https",
        hostname: "avatars.githubusercontent.com",
      },
      {
        protocol: "https",
        hostname: "images.openfoodfacts.org",
      },
      {
        protocol: "https",
        hostname: "world.openfoodfacts.org",
      },
    ],
  },
};

export default nextConfig;
