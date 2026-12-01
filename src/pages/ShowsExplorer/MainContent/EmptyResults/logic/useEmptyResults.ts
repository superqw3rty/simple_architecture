import { useSearchUrl } from '@/pages/ShowsExplorer/MainContent/logic/hooks/useSearchUrl';
import { formatEmptyTitle } from '@/pages/ShowsExplorer/MainContent/logic/utils/formatEmptyTitle';

interface UseEmptyResultsResult {
  title: string;
}

export function useEmptyResults(): UseEmptyResultsResult {
  const { term } = useSearchUrl();

  return { title: formatEmptyTitle(term) };
}
