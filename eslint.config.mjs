import nextVitals from "eslint-config-next/core-web-vitals";
import nextTypescript from "eslint-config-next/typescript";

const eslintConfig = [
  {
    ignores: [
      "node_modules/**",
      ".next/**",
      "out/**",
      ".pgdata/**",
      ".data/**",
      "coverage/**",
      "playwright-report/**",
      "test-results/**",
      ".playwright/**",
      "next-env.d.ts",
    ],
  },
  ...nextVitals,
  ...nextTypescript,
  {
    rules: {
      // Datos de usuario jamás via dangerouslySetInnerHTML (regla dura de seguridad, ver SPEC §5.12)
      "react/no-danger": "error",
      "@typescript-eslint/no-unused-vars": [
        "warn",
        { argsIgnorePattern: "^_", varsIgnorePattern: "^_" },
      ],
    },
  },
  {
    // Los componentes de UI/dominio y la lógica pura jamás importan INTERNOS de servidor
    // (queries, prisma, auth): los datos llegan como DTOs desde las páginas.
    // Permitido: @/server/actions/* (los client components reciben una referencia RPC,
    // no código de servidor — patrón canónico de server actions).
    // Excepción deliberada: src/components/layout/** (shells server-side como Navbar).
    files: ["src/components/ui/**/*.{ts,tsx}", "src/components/feature/**/*.{ts,tsx}", "src/lib/**/*.ts", "src/hooks/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: [
                "@/server/data",
                "@/server/data/*",
                "@/server/db",
                "@/server/auth",
                "@/server/auth/*",
                "@/server/rate-limit",
              ],
              message:
                "Los componentes/lib no importan internos de @/server: pasá DTOs desde las páginas (regla de privacidad).",
            },
          ],
        },
      ],
    },
  },
];

export default eslintConfig;
