import type { FC } from 'react';

export interface StarIconProps {
  size?: number;
  variant?: 'filled' | 'outline';
}

const STAR_PATH =
  'M1.96291 10.816L3.35391 6.68197L-8.58903e-05 4.43297H4.10791L5.57691 -3.00407e-05L7.07191 4.43297H11.1539L7.79991 6.68197L9.21692 10.816L5.57691 8.17697L1.96291 10.816Z';

export const StarIcon: FC<StarIconProps> = ({ size = 12, variant = 'filled' }) => (
  <svg width={size} height={size} viewBox="0 -0.5 12 12" fill="none" aria-hidden="true">
    {variant === 'filled' ? (
      <path d={STAR_PATH} fill="currentColor" />
    ) : (
      <path
        d={STAR_PATH}
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinejoin="round"
        vectorEffect="non-scaling-stroke"
      />
    )}
  </svg>
);
