import { useRouter, useSearch } from '@tanstack/react-router';
import type { ChangeEvent, RefObject, SubmitEvent } from 'react';
import { useCallback, useEffect, useId, useRef, useState } from 'react';

import { usePageHeading } from '@/logic/hooks/usePageHeading';
import { useSession } from '@/logic/hooks/useSession';
import { login, LOGIN_ERROR, type LoginResult } from '@/logic/tasks/login';

import { ERROR_TEXT } from '../constants';
import { isValidEmail } from './utils/isValidEmail';

interface UseLoginResult {
  headingRef: RefObject<HTMLHeadingElement | null>;
  inputRef: RefObject<HTMLInputElement | null>;
  email: string;
  errorId: string;
  errorText: string;
  isInvalid: boolean;
  isPending: boolean;
  onEmailChange: (event: ChangeEvent<HTMLInputElement>) => void;
  onSubmit: (event: SubmitEvent<HTMLFormElement>) => void;
}

export function useLogin(): UseLoginResult {
  const headingRef = usePageHeading();
  const inputRef = useRef<HTMLInputElement>(null);
  const errorId = useId();
  const [email, setEmail] = useState('');
  const [error, setError] = useState<LoginResult['error']>(null);
  const [isPending, setIsPending] = useState(false);
  const router = useRouter();
  const { redirect } = useSearch({ from: '/login' });
  const { isSignedIn } = useSession();

  // Covers both a fresh sign-in (the task writes the session) and a user who is already in.
  useEffect(() => {
    if (isSignedIn) {
      router.history.replace(redirect ?? '/');
    }
  }, [isSignedIn, redirect, router]);

  const onEmailChange = useCallback((event: ChangeEvent<HTMLInputElement>): void => {
    setEmail(event.target.value);
    setError(null);
  }, []);

  const onSubmit = useCallback(
    (event: SubmitEvent<HTMLFormElement>): void => {
      event.preventDefault();

      if (isPending) {
        return;
      }

      if (!isValidEmail(email)) {
        setError(LOGIN_ERROR.invalidEmail);
        return;
      }

      // The button gets disabled: keep the focus on something that stays.
      inputRef.current?.focus();
      setIsPending(true);
      setError(null);
      // The task never rejects (D-86): a failure comes back in the result.
      login(email)
        .then((result) => setError(result.error))
        .finally(() => setIsPending(false));
    },
    [email, isPending],
  );

  return {
    headingRef,
    inputRef,
    email,
    errorId,
    errorText: error ? ERROR_TEXT[error] : '',
    isInvalid: error === LOGIN_ERROR.invalidEmail,
    isPending,
    onEmailChange,
    onSubmit,
  };
}
