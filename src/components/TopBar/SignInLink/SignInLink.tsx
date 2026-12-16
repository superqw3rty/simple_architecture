import { Link } from '@tanstack/react-router';
import type { FC, RefObject } from 'react';

import { useSignInLink } from './logic/useSignInLink';

import styles from './SignInLink.module.scss';

interface SignInLinkProps {
  linkRef: RefObject<HTMLAnchorElement | null>;
}

export const SignInLink: FC<SignInLinkProps> = ({ linkRef }) => {
  const { search } = useSignInLink();

  return (
    <Link ref={linkRef} to="/login" search={search} className={styles.link}>
      Sign in
    </Link>
  );
};
