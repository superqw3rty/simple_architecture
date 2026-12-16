import { useShowsSearch } from '@/pages/ShowsExplorer/MainContent/logic/hooks/useShowsSearch';

import { getAnnouncement } from './utils/getAnnouncement';

interface UseSearchAnnouncerResult {
  announcement: string;
}

export function useSearchAnnouncer(): UseSearchAnnouncerResult {
  const { term, state, results } = useShowsSearch();

  return { announcement: getAnnouncement({ term, state, count: results?.totalAll ?? 0 }) };
}
