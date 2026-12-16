import type { FC } from 'react';

import { BackLink } from '@/components/BackLink';
import { TopBar } from '@/components/TopBar';
import { Button } from '@/components/ui/Button';

import { FormInput } from './FormInput';
import { useLogin } from './logic/useLogin';

import styles from './Login.module.scss';

export const Login: FC = () => {
  const {
    headingRef,
    inputRef,
    email,
    errorId,
    errorText,
    isInvalid,
    isPending,
    onEmailChange,
    onSubmit,
  } = useLogin();

  return (
    <>
      <TopBar isLinksVisible={false} />

      <main className="container pageContent">
        <form className={styles.form} onSubmit={onSubmit}>
          <div>
            <BackLink />
            <h1 ref={headingRef} tabIndex={-1} className="pageTitle">
              Sign in
            </h1>

            <p className={styles.text}>
              Enter your email to save favorite shows. No password needed.
            </p>
          </div>

          <FormInput
            label="Email"
            value={email}
            onChange={onEmailChange}
            inputRef={inputRef}
            inputMode="email"
            autoComplete="email"
            autoCapitalize="none"
            aria-invalid={isInvalid}
            errorId={errorId}
            errorText={errorText}
          />

          <Button type="submit" disabled={isPending}>
            Sign in
          </Button>
        </form>
      </main>
    </>
  );
};
