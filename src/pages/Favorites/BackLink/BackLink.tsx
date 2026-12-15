import { Link } from '@tanstack/react-router';
import type { FC } from 'react';

import { ChevronLeftIcon } from '@/components/ui/ChevronLeftIcon';

import { useBackLink } from './logic/useBackLink';

import styles from './BackLink.module.scss';

// A real link to "/" (opens in a new tab, works without the router); a plain click goes back.
export const BackLink: FC = () => {
  const { onClick } = useBackLink();

  return (
    <Link to="/" className={styles.backLink} onClick={onClick}>
      <ChevronLeftIcon />
      Back to search
    </Link>
  );
};
