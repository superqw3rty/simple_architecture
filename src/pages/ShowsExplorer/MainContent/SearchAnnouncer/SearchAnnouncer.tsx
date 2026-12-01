import type { FC } from 'react';
import styles from './SearchAnnouncer.module.scss';
import { useSearchAnnouncer } from './logic/useSearchAnnouncer';

export const SearchAnnouncer: FC = () => {
  const { announcement } = useSearchAnnouncer();

  return (
    <p className={styles.announcer} aria-live="polite">
      {announcement}
    </p>
  );
};
