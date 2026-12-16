import type { FC } from 'react';

import { Button } from '@/components/ui/Button';

import { useAccount } from './logic/useAccount';

import styles from './Account.module.scss';

export const Account: FC = () => {
  const { email, isPending, onLogout } = useAccount();

  return (
    <div className={styles.account}>
      <span className={styles.email} title={email}>
        {email}
      </span>
      <Button variant="ghost" aria-busy={isPending} onClick={onLogout}>
        Log out
      </Button>
    </div>
  );
};
