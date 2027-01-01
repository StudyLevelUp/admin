import { Star } from 'lucide-react';
import { cn } from '../lib/utils';

/**
 * Read-only star rating. `label` is the accessible text in the current
 * language (e.g. "4.5 out of 5"); the stars themselves are decorative.
 */
export function RatingStars({
  value,
  label,
  className,
  size = 'md',
}: {
  value: number;
  label: string;
  className?: string;
  size?: 'sm' | 'md';
}) {
  const iconSize = size === 'sm' ? 'size-4' : 'size-5';
  return (
    <span role="img" aria-label={label} className={cn('inline-flex items-center', className)}>
      {[1, 2, 3, 4, 5].map((position) => {
        // 0..1 of this star that is filled, rounded to the nearest half.
        const fill = Math.min(1, Math.max(0, Math.round((value - position + 1) * 2) / 2));
        return (
          <span key={position} className={cn('relative', iconSize)} aria-hidden="true">
            <Star
              className={cn('absolute inset-0 text-border-strong', iconSize)}
              fill="currentColor"
            />
            {fill > 0 ? (
              <span
                className="absolute inset-0 overflow-hidden"
                style={{ width: `${fill * 100}%` }}
              >
                <Star className={cn('text-accent', iconSize)} fill="currentColor" />
              </span>
            ) : null}
          </span>
        );
      })}
    </span>
  );
}
