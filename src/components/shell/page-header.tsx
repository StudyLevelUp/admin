import { Link } from '@/i18n/navigation';
import { cn } from '@/ui/lib/utils';
import type { ReactNode } from 'react';

/** Page title with an optional line under it, actions on the right, and the page it belongs to. */
export function PageHeader({
  title,
  description,
  actions,
  parent,
  media,
}: {
  title: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
  /** On a detail page: the list to go back to. */
  parent?: { href: string; label: string };
  /** A photo beside the title. */
  media?: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-1">
      {parent ? (
        <Link
          href={parent.href}
          className="-mt-2 inline-flex min-h-10 items-center self-start text-sm text-text-muted underline underline-offset-4 hover:text-text"
        >
          {parent.label}
        </Link>
      ) : null}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 items-center gap-4">
          {media}
          <div className="flex min-w-0 flex-col gap-1">
            <h1 className="text-[1.625rem] leading-tight tracking-[-0.025em] break-words md:text-[1.875rem]">
              {title}
            </h1>
            {description ? <div className="text-ui text-text-muted">{description}</div> : null}
          </div>
        </div>
        {actions ? <div className="flex shrink-0 flex-wrap gap-2">{actions}</div> : null}
      </div>
    </div>
  );
}

/** Standard page width and padding inside the shell. */
export function PageContainer({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        'mx-auto flex w-full max-w-[71rem] flex-col gap-7 px-4 py-6 md:px-8 md:pt-9 md:pb-14',
        className,
      )}
    >
      {children}
    </div>
  );
}
