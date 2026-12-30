import { cn } from '@/ui/lib/utils';
import type { ReactNode } from 'react';

/** The one card of the app: white, a thin line, small corners. */
export const CARD = 'rounded-card border border-border bg-surface';
/** Rows in one card, a thin line between them. */
export const ROWS = `${CARD} flex flex-col divide-y divide-border overflow-hidden`;
/** Head row of a data table. */
export const TABLE_HEAD =
  'border-b border-border bg-surface-muted text-[0.8125rem] text-text-muted [&_th]:px-3 [&_th]:py-3 [&_th]:font-normal [&_th:first-child]:pl-5 [&_th:last-child]:pr-5';
export const TABLE_BODY =
  'divide-y divide-border text-sm [&_td]:px-3 [&_td]:py-3 [&_td:first-child]:pl-5 [&_td:last-child]:pr-5';
export const TEXT_LINK = 'text-text underline underline-offset-4 hover:no-underline';

/** A titled part of a page: a thin line runs from the title to its note or link. */
export function Section({
  id,
  title,
  aside,
  className,
  children,
}: {
  id: string;
  title: ReactNode;
  aside?: ReactNode;
  className?: string;
  children: ReactNode;
}) {
  return (
    <section aria-labelledby={id} className={cn('flex min-w-0 flex-col gap-3', className)}>
      <div className="flex min-h-8 items-center gap-4">
        <h2 id={id} className="text-[1.0625rem] leading-snug font-semibold">
          {title}
        </h2>
        <span aria-hidden="true" className="h-px min-w-4 flex-1 bg-border" />
        {aside ? <div className="shrink-0 text-sm text-text-muted">{aside}</div> : null}
      </div>
      {children}
    </section>
  );
}

/** A card with its own title, for the narrow column of a detail page. */
export function SideCard({
  id,
  title,
  children,
}: {
  id: string;
  title: ReactNode;
  children: ReactNode;
}) {
  return (
    <section aria-labelledby={id} className={cn(CARD, 'flex min-w-0 flex-col gap-4 p-5 md:p-6')}>
      <h2 id={id} className="text-[1.0625rem] leading-snug font-semibold">
        {title}
      </h2>
      {children}
    </section>
  );
}

/** A part of a page that has nothing in it yet. */
export function EmptyCard({ title, text }: { title: string; text?: string }) {
  return (
    <div className={cn(CARD, 'flex flex-col gap-0.5 px-5 py-5')}>
      <p className="font-medium">{title}</p>
      {text ? <p className="text-sm text-text-muted">{text}</p> : null}
    </div>
  );
}

/** Label over value, for the facts on a detail page. */
export function Fact({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex min-w-0 flex-col gap-0.5">
      <dt className="text-[0.8125rem] text-text-muted">{label}</dt>
      <dd className="text-ui break-words">{children}</dd>
    </div>
  );
}

/** The one thing to do next, on highlighter yellow. At most one per page. */
export function ActionBanner({
  eyebrow,
  title,
  text,
  action,
}: {
  eyebrow?: ReactNode;
  title: ReactNode;
  text?: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-4 rounded-card bg-highlight px-5 py-5 sm:flex-row sm:items-center sm:justify-between md:px-7 md:py-6">
      <div className="flex min-w-0 flex-col gap-0.5">
        {eyebrow ? <p className="text-sm font-medium">{eyebrow}</p> : null}
        <p className="text-[1.1875rem] leading-snug font-semibold tracking-[-0.015em] break-words">
          {title}
        </p>
        {text ? <div className="text-ui">{text}</div> : null}
      </div>
      {action ? <div className="flex shrink-0 flex-wrap gap-2">{action}</div> : null}
    </div>
  );
}

const DOTS = {
  neutral: 'bg-[#a3a39a]',
  ink: 'bg-text',
  success: 'bg-success',
  waiting: 'bg-[#dba400]',
  danger: 'bg-danger',
} as const;
export type DotTone = keyof typeof DOTS;

/** A coloured dot and a plain word. The word always says the state too. */
export function StatusDot({
  tone,
  note,
  className,
  children,
}: {
  tone: DotTone;
  /** A second, quieter line under the word (a date). */
  note?: ReactNode;
  className?: string;
  children: ReactNode;
}) {
  return (
    <span className={cn('inline-flex flex-col text-sm', className)}>
      <span className="inline-flex items-center gap-2 whitespace-nowrap">
        <span aria-hidden="true" className={cn('size-2 shrink-0 rounded-full', DOTS[tone])} />
        {children}
      </span>
      {note ? <span className="pl-4 text-[0.8125rem] text-text-muted">{note}</span> : null}
    </span>
  );
}
