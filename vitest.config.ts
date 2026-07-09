import { defineConfig } from "vitest/config";
import tsconfigPaths from "vite-tsconfig-paths";
import { fileURLToPath } from "node:url";

export default defineConfig({
  plugins: [tsconfigPaths()],
  test: {
    // Hasta que existan tests de integración (Hito 4+), el project integration no matchea archivos
    passWithNoTests: true,
    // Windows: fileURLToPath (no .pathname, que deja "/C:/..." y rompe la resolución)
    alias: {
      "server-only": fileURLToPath(new URL("./tests/mocks/empty.ts", import.meta.url)),
    },
    projects: [
      {
        extends: true,
        test: {
          name: "unit",
          environment: "node",
          include: ["tests/unit/**/*.test.ts"],
        },
      },
      {
        extends: true,
        test: {
          name: "integration",
          environment: "node",
          include: ["tests/integration/**/*.test.ts"],
          globalSetup: ["tests/integration/global-setup.ts"],
          setupFiles: ["tests/integration/setup-db.ts"],
          fileParallelism: false, // DB compartida: un solo worker
          testTimeout: 15_000,
          hookTimeout: 60_000, // margen para push/truncate en Windows
        },
      },
    ],
  },
});
