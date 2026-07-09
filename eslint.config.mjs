import { dirname } from "path";
import { fileURLToPath } from "url";
import { FlatCompat } from "@eslint/eslintrc";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const compat = new FlatCompat({ baseDirectory: __dirname });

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
  ...compat.extends("next/core-web-vitals", "next/typescript"),
  {
    rules: {
      // Datos de usuario jamás via dangerouslySetInnerHTML (regla dura de seguridad, ver SPEC §5.12)
      "react/no-danger": "error",
    },
  },
  {
    // Los componentes de UI/dominio y la lógica pura jamás importan código de servidor.
    // Excepción deliberada: src/components/layout/** (shells server-side como Navbar,
    // que leen la sesión); igual solo renderizan datos no sensibles.
    files: ["src/components/ui/**/*.{ts,tsx}", "src/components/feature/**/*.{ts,tsx}", "src/lib/**/*.ts", "src/hooks/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: ["@/server", "@/server/*"],
              message:
                "Los componentes/lib no importan @/server: pasá DTOs desde las páginas (regla de privacidad).",
            },
          ],
        },
      ],
    },
  },
];

export default eslintConfig;
