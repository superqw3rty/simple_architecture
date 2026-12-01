import { useShowsSearch } from '@/pages/ShowsExplorer/MainContent/logic/hooks/useShowsSearch';
import { getAnnouncement } from './utils/getAnnouncement';

interface UseSearchAnnouncerResult {
  announcement: string;
}

export function useSearchAnnouncer(): UseSearchAnnouncerResult {
  const { term, results, isLoading, isError, isSuccess } = useShowsSearch();
  const count = results?.totalAll ?? 0;

  return { announcement: getAnnouncement({ term, count, isLoading, isError, isSuccess }) };
}
