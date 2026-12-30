'use client';

import { Button } from '@/ui/components/button';
import { Skeleton } from '@/ui/components/skeleton';
import { EmptyState, ErrorState, type StateDrawing } from '@/ui/components/states';
import { useTranslations } from 'next-intl';

/** Placeholder rows while a list loads. */
export function ListSkeleton({ rows = 4, height = 'h-16' }: { rows?: number; height?: string }) {
  const tc = useTranslations('common');
  return (
    <div role="status" aria-label={tc('loading')} className="flex flex-col gap-2">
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

/** An empty list: a small drawing and one sentence. */
export function EmptyList({
  title,
  text,
  drawing = 'topics',
}: {
  title: string;
  text?: string;
  drawing?: StateDrawing;
}) {
  return <EmptyState drawing={drawing} title={title} description={text} />;
}
