'use client';

import { Badge } from '@/ui/components/badge';
import { Button } from '@/ui/components/button';
import { cn } from '@/ui/lib/utils';
import { ArrowDown, ArrowUp, Eye, EyeOff, Pencil, Trash2 } from 'lucide-react';
import { useTranslations } from 'next-intl';
import type { ReactNode } from 'react';

/**
 * One managed item (a "Coming soon" card or a quote): its content, whether
 * students see it, and the actions. Order changes with the arrow buttons,
 * which work the same with a mouse, a keyboard and on a phone.
 */
export function ContentRow({
  label,
  index,
  count,
  isActive,
  busy,
  onMove,
  onToggle,
  onEdit,
  onDelete,
  children,
}: {
  /** Names the item in button labels for screen readers. */
  label: string;
  index: number;
  count: number;
  isActive: boolean;
  busy: boolean;
  onMove: (to: number) => void;
  onToggle: () => void;
  onEdit: () => void;
  onDelete: () => void;
  children: ReactNode;
}) {
  const t = useTranslations('admin.content');
  return (
    <li
      className={cn(
        'flex gap-3 rounded-card border border-border bg-surface p-4 shadow-soft md:gap-4 md:p-5',
        !isActive && 'bg-surface-muted/60',
      )}
    >
      <div className="flex shrink-0 flex-col gap-1">
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label={t('moveUp', { name: label })}
          disabled={busy || index === 0}
          onClick={() => {
            onMove(index - 1);
          }}
        >
          <ArrowUp aria-hidden="true" className="size-4" />
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label={t('moveDown', { name: label })}
          disabled={busy || index === count - 1}
          onClick={() => {
            onMove(index + 1);
          }}
        >
          <ArrowDown aria-hidden="true" className="size-4" />
        </Button>
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-3">
        <div className={cn('flex min-w-0 flex-col gap-2', !isActive && 'opacity-70')}>
          {isActive ? null : (
            <Badge tone="neutral" className="self-start">
              <EyeOff aria-hidden="true" className="size-3.5" />
              {t('hiddenBadge')}
            </Badge>
          )}
          {children}
        </div>
        <div className="flex flex-wrap gap-2">
          <Button type="button" variant="outline" disabled={busy} onClick={onEdit}>
            <Pencil aria-hidden="true" className="size-4" />
            {t('edit')}
          </Button>
          <Button type="button" variant="outline" disabled={busy} onClick={onToggle}>
            {isActive ? (
              <EyeOff aria-hidden="true" className="size-4" />
            ) : (
              <Eye aria-hidden="true" className="size-4" />
            )}
            {isActive ? t('hide') : t('show')}
          </Button>
          <Button
            type="button"
            variant="ghost"

            disabled={busy}
            onClick={onDelete}
            className="text-danger hover:bg-danger-soft hover:text-danger"
          >
            <Trash2 aria-hidden="true" className="size-4" />
            {t('delete')}
          </Button>
        </div>
      </div>
    </li>
  );
}

/** The new order of ids after moving the item at `from` to `to`. */
export function movedIds(ids: readonly number[], from: number, to: number): number[] {
  const next = [...ids];
  const [item] = next.splice(from, 1);
  if (item !== undefined) next.splice(to, 0, item);
  return next;
}
