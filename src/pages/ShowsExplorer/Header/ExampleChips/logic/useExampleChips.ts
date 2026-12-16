import { useNavigate } from '@tanstack/react-router';
import { useId } from 'react';

import type { ChipProps } from '@/components/ui/Chip';

import type { ExampleChipsProps } from '../ExampleChips';

const EXAMPLES = ['Murder', 'Batman', 'The Office'];

interface UseExampleChipsResult {
  labelId: string;
  chips: ChipProps[];
}

export function useExampleChips({ inputRef }: ExampleChipsProps): UseExampleChipsResult {
  const labelId = useId();
  const navigate = useNavigate({ from: '/' });

  return {
    labelId,
    chips: EXAMPLES.map((label): ChipProps => ({
      label,
      onClick: (): void => {
        inputRef.current?.focus();

        void navigate({ search: { q: label } });
      },
    })),
  };
}
