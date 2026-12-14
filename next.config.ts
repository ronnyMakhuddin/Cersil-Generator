import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // pdfkit reads its own data files from disk, and the PDF route reads the bundled book fonts
  serverExternalPackages: ["pdfkit"],
  outputFileTracingIncludes: { "/api/novels/[id]/pdf": ["./src/fonts/**"] },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
