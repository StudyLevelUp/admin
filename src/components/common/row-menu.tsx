import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from '@/ui/components/dropdown-menu';
import { buttonVariants } from '@/ui/components/button';
import { cn } from '@/ui/lib/utils';
import { MoreHorizontal } from 'lucide-react';
import type { ReactNode } from 'react';

/** The three dots at the end of a row, with the row's actions. */
export function RowMenu({
  label,
  disabled,
  children,
}: {
  label: string;
  disabled?: boolean;
  children: ReactNode;
}) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label={label}
        disabled={disabled}
        className={cn(buttonVariants({ variant: 'outline', size: 'icon' }))}
      >
        <MoreHorizontal aria-hidden="true" className="size-4" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">{children}</DropdownMenuContent>
    </DropdownMenu>
  );
}

/** Red for the one action that can't be undone. */
export const MENU_DANGER = 'text-danger [&_svg]:text-danger';
