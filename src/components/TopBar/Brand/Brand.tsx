import { Link } from '@tanstack/react-router';
import type { FC } from 'react';

import styles from './Brand.module.scss';

// A link to the start of the search, not a heading: every page has its own h1.
// exact: on the start screen it is the current page, on /?q=… or /favorites it is not.
export const Brand: FC = () => (
  <Link to="/" activeOptions={{ exact: true }} className={styles.brand}>
    TV Shows Explorer
  </Link>
);
