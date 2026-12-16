import type { FC } from 'react';

import { TextInput, type TextInputProps } from '@/components/ui/TextInput';

import styles from './FormInput.module.scss';

interface FormInputProps extends TextInputProps {
  errorId: string;
  errorText: string;
}

export const FormInput: FC<FormInputProps> = ({ errorId, errorText, ...inputProps }) => {
  return (
    <div>
      <TextInput {...inputProps} isLabelVisible aria-describedby={errorId} />
      <p id={errorId} className={styles.error} role="alert">
        {errorText}
      </p>
    </div>
  );
};
