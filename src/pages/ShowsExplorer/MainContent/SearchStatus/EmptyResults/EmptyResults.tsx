import type { FC } from 'react';

import { StatusMessage } from '@/components/StatusMessage';

import { useEmptyResults } from './logic/useEmptyResults';

export const EmptyResults: FC = () => {
  const { title } = useEmptyResults();

  return (
    <StatusMessage
      symbol="∅"
      title={title}
      description="Check the spelling or try a shorter title."
    />
  );
};
