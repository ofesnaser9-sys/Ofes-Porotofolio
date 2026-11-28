/** @type {import('next').NextConfig} */
const nextConfig = {
  compress: true,
  poweredByHeader: false,
  // ship only the parts of these libraries that are actually used
  experimental: { optimizePackageImports: ["framer-motion", "lucide-react"] },
  async headers() {
    const immutable = [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }];
    return [
      { source: "/:file(.*)\\.(webp|png|jpg|jpeg|svg|ico|woff2)", headers: immutable },
    ];
  },
};
export default nextConfig;
