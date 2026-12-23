import { Link } from '@/i18n/navigation';
import { cn } from '@/ui/lib/utils';

export interface FilterTab {
  value: string;
  label: string;
}

/**
 * Filters as links (`?status=…`), so a filtered list has its own URL: it can
 * be shared, reloaded and reached with the back button. Changing the filter
 * goes back to page 1.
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
  return (
    <nav aria-label={label} className="-mx-1 overflow-x-auto px-1">
      <ul className="flex w-max gap-1 rounded-control bg-surface-muted p-1">
        {tabs.map((tab) => {
          const active = tab.value === current;
          return (
            <li key={tab.value}>
              <Link
                href={{ pathname, query: { [param]: tab.value } }}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'inline-flex min-h-10 items-center rounded-[6px] px-3.5 text-sm font-medium whitespace-nowrap transition-colors',
                  active
                    ? 'bg-surface text-text shadow-soft'
                    : 'text-text-muted hover:bg-surface/60 hover:text-text',
                )}
              >
                {tab.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
