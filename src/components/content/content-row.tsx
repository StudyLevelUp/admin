'use client';

import { Button } from '@/ui/components/button';
import { DropdownMenuItem } from '@/ui/components/dropdown-menu';
import { ArrowDown, ArrowUp, Eye, EyeOff, Pencil, Trash2 } from 'lucide-react';
import { useTranslations } from 'next-intl';
import type { ReactNode } from 'react';
import { MENU_DANGER, RowMenu } from '@/components/common/row-menu';
import { StatusDot } from '@/components/common/section';

/**
 * One managed item (a "Coming soon" card or a quote): its content, whether
 * students see it, and its menu. Order changes with the arrow buttons, which
 * work the same with a mouse, a keyboard and on a phone.
 */
export function ContentRow({
  label,
  index,
  count,
  isActive,
  busy,
  note,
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
  /** A short fact in its own column (the month, or where it shows). */
  note: ReactNode;
  onMove: (to: number) => void;
  onToggle: () => void;
  onEdit: () => void;
  onDelete: () => void;
  children: ReactNode;
}) {
  const t = useTranslations('admin.content');
  const arrow = (to: number, Icon: typeof ArrowUp, name: string) => (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      className="md:w-8"
      aria-label={name}
      disabled={busy || to < 0 || to >= count}
      onClick={() => {
        onMove(to);
      }}
    >
      <Icon aria-hidden="true" className="size-4" />
    </Button>
  );
  return (
    <li className="flex items-center gap-3 px-3 py-3 md:gap-4 md:px-5">
      <div className="flex shrink-0 flex-col md:flex-row">
        {arrow(index - 1, ArrowUp, t('moveUp', { name: label }))}
        {arrow(index + 1, ArrowDown, t('moveDown', { name: label }))}
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-x-4 gap-y-1 md:flex-row md:items-center">
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">{children}</div>
        <span className="text-sm md:w-48">{note}</span>
        <StatusDot tone={isActive ? 'success' : 'neutral'} className="md:w-36">
          {isActive ? t('visible') : t('hidden')}
        </StatusDot>
      </div>
      <RowMenu label={t('actionsFor', { name: label })} disabled={busy}>
        <DropdownMenuItem onSelect={onEdit}>
          <Pencil aria-hidden="true" />
          {t('edit')}
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={onToggle}>
          {isActive ? <EyeOff aria-hidden="true" /> : <Eye aria-hidden="true" />}
          {isActive ? t('hide') : t('show')}
        </DropdownMenuItem>
        <DropdownMenuItem className={MENU_DANGER} onSelect={onDelete}>
          <Trash2 aria-hidden="true" />
          {t('delete')}
        </DropdownMenuItem>
      </RowMenu>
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
