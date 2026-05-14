import js from "@eslint/js";
import globals from "globals";
import reactHooks from "eslint-plugin-react-hooks";
import reactRefresh from "eslint-plugin-react-refresh";
import tseslint from "typescript-eslint";

export default tseslint.config(
  { ignores: ["dist"] },
  {
    extends: [js.configs.recommended, ...tseslint.configs.recommended],
    files: ["**/*.{ts,tsx}"],
    languageOptions: {
      ecmaVersion: 2020,
      globals: globals.browser,
    },
    plugins: {
      "react-hooks": reactHooks,
      "react-refresh": reactRefresh,
    },
    rules: {
      ...reactHooks.configs.recommended.rules,
      "react-refresh/only-export-components": [
        "warn",
        { allowConstantExport: true },
      ],
      "@typescript-eslint/no-unused-vars": "off",
      // ADR 0001: forbid direct supabase.from('table') usage outside the auth bootstrap.
      // Custom-auth users have auth.uid() = NULL, so RLS policies depending on it
      // silently fail. Always go through SECURITY DEFINER RPCs instead.
      "no-restricted-syntax": [
        "warn",
        {
          selector: "CallExpression[callee.property.name='from'][callee.object.name='supabase']",
          message:
            "Direct supabase.from('<table>') is forbidden by ADR 0001. Use a SECURITY DEFINER RPC (supabase.rpc(...)) that resolves the caller via get_session_context(session_token). Allowed only in src/contexts/AuthContext.tsx and src/hooks/useCustomAuth.ts.",
        },
      ],
    },
  },
  {
    // Auth bootstrap files are allowed to use supabase.from(...) directly.
    files: [
      "src/contexts/AuthContext.tsx",
      "src/hooks/useCustomAuth.ts",
    ],
    rules: {
      "no-restricted-syntax": "off",
    },
  }
);
