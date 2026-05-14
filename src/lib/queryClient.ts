import { QueryCache, QueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';

/**
 * Shared React Query client.
 * - Retry once on transient errors.
 * - Cache stays fresh for 30s to avoid burst refetches when navigating.
 * - All uncaught query errors surface a single sonner toast (deduped by message).
 */
const recentErrors = new Map<string, number>();

function showErrorToast(message: string) {
  const now = Date.now();
  const last = recentErrors.get(message) ?? 0;
  if (now - last < 4000) return; // dedupe within 4s
  recentErrors.set(message, now);
  toast.error(message);
}

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      staleTime: 30_000,
      refetchOnWindowFocus: false,
    },
    mutations: {
      retry: 0,
    },
  },
  queryCache: new QueryCache({
    onError: (error) => {
      const message = error instanceof Error ? error.message : 'Something went wrong';
      showErrorToast(message);
    },
  }),
});
