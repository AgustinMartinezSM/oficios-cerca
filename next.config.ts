import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Sin dominios de imágenes externos: el MVP usa solo assets locales (/public/images).
  // `next dev` no agrega archivos propios al repo.
  agentRules: false,
  experimental: { agentUpgrade: false },
};

export default nextConfig;
