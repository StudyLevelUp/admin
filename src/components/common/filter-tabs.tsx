'use client';

import { Link } from '@/i18n/navigation';
import { cn } from '@/ui/lib/utils';
import { useEffect, useRef } from 'react';

export interface FilterTab {
  value: string;
  label: string;
  /** How many are waiting there; shown only when there are some. */
  count?: number;
}

/**
 * Filters as links (`?status=…`), so a filtered list has its own URL: it can
 * be shared, reloaded and reached with the back button. Changing the filter
 * goes back to page 1. The open one has the yellow line, like every tab.
 */
export function FilterTabs({
  label,
  pathname,
  param,
  tabs,
  current,
}: {
  label: string;
  pathname: string;
  param: string;
  tabs: readonly FilterTab[];
  current: string;
}) {
  const nav = useRef<HTMLElement>(null);
  // On phones the row is wider than the screen: bring the open one into view.
  useEffect(() => {
    const row = nav.current;
    const open = row?.querySelector<HTMLElement>('[aria-current=page]');
    if (!row || !open) return;
    const past = open.getBoundingClientRect().right - row.getBoundingClientRect().right;
    if (past > 0) row.scrollLeft += past;
  }, [current]);
  return (
    <nav
      ref={nav}
      aria-label={label}
      className="overflow-x-auto overflow-y-hidden shadow-[inset_0_-1px_0_var(--color-border)]"
    >
      <ul className="flex w-max gap-1">
        {tabs.map((tab) => {
          const active = tab.value === current;
          return (
            <li key={tab.value}>
              <Link
                href={{ pathname, query: { [param]: tab.value } }}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'inline-flex min-h-11 items-center gap-2 border-b-[3px] px-3 whitespace-nowrap transition-colors focus-visible:-outline-offset-2 md:text-sm',
                  active
                    ? 'border-highlight font-semibold text-text'
                    : 'border-transparent text-text-muted hover:text-text',
                )}
              >
                {tab.label}
                {tab.count ? (
                  <span className="text-[0.8125rem] font-normal text-text-muted tabular-nums">
                    {tab.count}
                  </span>
                ) : null}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
