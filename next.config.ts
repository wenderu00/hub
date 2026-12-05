import type { NextConfig } from "next";

// O hub fica na raiz de https://hub.marciowendell.com.br. NEXT_PUBLIC_BASE_PATH só serve se um dia
// ele morar num subcaminho.
const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

const nextConfig: NextConfig = {
  output: "export",
  basePath,
  trailingSlash: true,
  images: { unoptimized: true },
  // Tailwind v4 pelo loader do Turbopack, como o create-next-app 16 configura.
  turbopack: {
    rules: {
      "*.css": { loaders: ["@tailwindcss/turbopack"], as: "*.css" },
    },
  },
};

export default nextConfig;
