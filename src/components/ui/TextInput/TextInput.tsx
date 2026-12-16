import type { FC, InputHTMLAttributes, ReactNode, RefObject } from 'react';

import styles from './TextInput.module.scss';

type NativeInputProps = Omit<InputHTMLAttributes<HTMLInputElement>, 'className' | 'size'>;

export interface TextInputProps extends NativeInputProps {
  label: string;
  isLabelVisible?: boolean;
  icon?: ReactNode;
  inputRef?: RefObject<HTMLInputElement | null>;
}

export const TextInput: FC<TextInputProps> = ({
  label,
  isLabelVisible = false,
  icon,
  type = 'text',
  inputRef,
  ...rest
}) => {
  return (
    <label className={styles.root}>
      <span className={isLabelVisible ? styles.labelVisible : styles.label}>{label}</span>
      <span className={styles.field}>
        {icon}
        <input {...rest} type={type} className={styles.input} ref={inputRef} />
      </span>
    </label>
  );
};
