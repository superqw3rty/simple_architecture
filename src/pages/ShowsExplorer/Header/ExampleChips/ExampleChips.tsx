import type { FC, RefObject } from 'react';

import { Chip } from '@/components/ui/Chip';

import { useExampleChips } from './logic/useExampleChips';

import styles from './ExampleChips.module.scss';

export interface ExampleChipsProps {
  inputRef: RefObject<HTMLInputElement | null>;
}

export const ExampleChips: FC<ExampleChipsProps> = ({ inputRef }) => {
  const { labelId, chips } = useExampleChips({ inputRef });

  return (
    <div className={styles.container} role="group" aria-labelledby={labelId}>
      <p id={labelId} className={styles.label}>
        Try
      </p>
      {chips.map((chip) => (
        <Chip key={chip.label} label={chip.label} onClick={chip.onClick} />
      ))}
    </div>
  );
};
