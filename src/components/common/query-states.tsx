'use client';

import { Button } from '@/ui/components/button';
import { Skeleton } from '@/ui/components/skeleton';
import { ErrorState } from '@/ui/components/states';
import { useTranslations } from 'next-intl';

/** Placeholder rows while a list loads. */
export function ListSkeleton({ rows = 4, height = 'h-20' }: { rows?: number; height?: string }) {
  const tc = useTranslations('common');
  return (
    <div role="status" aria-label={tc('loading')} className="flex flex-col gap-3">
      {Array.from({ length: rows }, (_, index) => (
        <Skeleton key={index} className={`${height} w-full rounded-card`} />
      ))}
    </div>
  );
}

/** A load that failed, with a retry. */
export function LoadError({ title, onRetry }: { title: string; onRetry: () => void }) {
  const tc = useTranslations('common');
  return <ErrorState title={title} action={<Button onClick={onRetry}>{tc('retry')}</Button>} />;
}

/** A quiet line for an empty list or section. */
export function EmptyLine({ children }: { children: string }) {
  return (
    <p className="rounded-card border border-dashed border-border-strong bg-surface px-5 py-8 text-center text-text-muted">
      {children}
    </p>
  );
}
