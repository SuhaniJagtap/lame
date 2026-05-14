# ADR 0001 — No direct table queries from custom-auth code

Status: Accepted (2026-05-13)

## Context

This app runs **two** auth systems side-by-side:

1. Supabase Auth users (`auth.uid()` is set; RLS works as expected).
2. Custom credential users authenticated via `user_sessions` + `validate_session_token` /
   `validate_session_server_side`. For these users, **`auth.uid()` is `NULL`** in the
   database, so any RLS policy that depends on `auth.uid()` will silently return zero rows
   or block writes.

Several historical bugs ("modules don't load", "company data is missing") trace back to
client code calling `supabase.from('<table>').select(...)` for a custom-auth user and
hitting `auth.uid()`-based policies.

## Decision

All data access for custom-auth users **must** go through `SECURITY DEFINER` RPCs that
resolve the caller via `get_session_context(session_token)` (or equivalent) and enforce
`company_id` isolation server-side.

Direct `supabase.from('<table>').select|insert|update|delete(...)` calls are forbidden
in:

- `src/hooks/**`
- `src/pages/**`
- `src/components/**` (except the auth bootstrap files listed below)

Allowed exceptions (auth/session bootstrap only):

- `src/contexts/AuthContext.tsx` — initial profile fetch for Supabase Auth users.
- `src/hooks/useCustomAuth.ts` — session row cleanup on sign-out.
- `src/integrations/supabase/**` — generated client.

## Enforcement

- ESLint: `no-restricted-syntax` rule flags `supabase.from(...)` outside the allow-list
  (see `eslint.config.js`).
- Code review: PRs that add a new `.from('table')` call must include either an RPC
  alternative or an explicit ADR amendment.

## Migration plan

Existing direct calls are tracked in this audit (run `rg -nP "\.from\(['\"]" src` to
re-generate). They are being replaced incrementally; new code must follow this ADR.
