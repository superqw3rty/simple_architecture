import type { FC } from 'react';

import { useSearchAnnouncer } from './logic/useSearchAnnouncer';

import styles from './SearchAnnouncer.module.scss';

export const SearchAnnouncer: FC = () => {
  const { announcement } = useSearchAnnouncer();

  return (
    <p className={styles.announcer} aria-live="polite">
      {announcement}
    </p>
  );
};
