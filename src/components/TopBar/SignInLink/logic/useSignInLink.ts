import { useRouterState } from '@tanstack/react-router';

interface UseSignInLinkResult {
  // Brings the user back to the address they are on now.
  search: { redirect: string };
}

export function useSignInLink(): UseSignInLinkResult {
  const redirect = useRouterState({ select: (state) => state.location.href });

  return { search: { redirect } };
}
