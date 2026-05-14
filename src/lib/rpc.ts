import { supabase } from '@/integrations/supabase/client';
import type { Database } from '@/integrations/supabase/types';

type Functions = Database['public']['Functions'];
export type RpcName = keyof Functions;
export type RpcArgs<N extends RpcName> = Functions[N] extends { Args: infer A } ? A : never;
export type RpcReturn<N extends RpcName> = Functions[N] extends { Returns: infer R } ? R : never;

export interface RpcResult<T> {
  data: T | null;
  error: { message: string; code?: string; details?: string; hint?: string } | null;
}

/**
 * Typed wrapper around `supabase.rpc(...)`.
 *
 * - Args and return types come from the generated `Database` types.
 * - Replaces the `rpc(...)` pattern across the codebase
 *   so we have one chokepoint to evolve (caching, retries, error mapping).
 *
 * Usage:
 *   const { data, error } = await rpc('get_vehicles', { session_token });
 *   //         ^ typed as RpcReturn<'get_vehicles'>
 */
export async function rpc<N extends RpcName>(
  name: N,
  args?: RpcArgs<N>,
): Promise<RpcResult<RpcReturn<N>>> {
  // The generated overloads on supabase.rpc are too strict for our union of
  // calls; we cast at this single boundary and re-impose strong types on the
  // public API instead.
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { data, error } = await (supabase.rpc as any)(name, args);
  return {
    data: (data as RpcReturn<N>) ?? null,
    error: error
      ? {
          message: error.message ?? 'RPC failed',
          code: error.code,
          details: error.details,
          hint: error.hint,
        }
      : null,
  };
}
