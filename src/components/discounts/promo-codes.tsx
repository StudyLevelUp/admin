'use client';

import { unwrap, type PromoCodeDto } from '@/api/core';
import { useApi } from '@/api/core/react';
import { useErrorMessage } from '@/shared/lib/use-error-message';
import { useRouter } from '@/i18n/navigation';
import { ConfirmDialog } from '@/ui/components/confirm-dialog';
import { DropdownMenuItem } from '@/ui/components/dropdown-menu';
import { Input } from '@/ui/components/form-controls';
import { toast } from '@/ui/components/toaster';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Pencil, Power, Search, Trash2 } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';
import { usePromoCodes, useTutorList } from '@/components/admin-queries';
import { Pager } from '@/components/common/pager';
import { EmptyList, ListSkeleton, LoadError } from '@/components/common/query-states';
import { MENU_DANGER, RowMenu } from '@/components/common/row-menu';
import {
  CARD,
  ROWS,
  StatusDot,
  TABLE_BODY,
  TABLE_HEAD,
  type DotTone,
} from '@/components/common/section';
import { promoState, type PromoState } from '@/lib/discounts';
import { queryKeys } from '@/lib/query-keys';
import { routes } from '@/lib/routes';
import { useDates } from '@/lib/use-dates';
import { useMoney } from '@/lib/use-money';

const TONE: Record<PromoState, DotTone> = {
  on: 'success',
  later: 'waiting',
  ended: 'neutral',
  used: 'neutral',
  off: 'neutral',
};

/** Types into the URL (`?q=`) a moment after the last key, back on page 1. */
function SearchCodes({ search }: { search: string }) {
  const t = useTranslations('admin.discounts');
  const router = useRouter();
  const [value, setValue] = useState(search);
  useEffect(() => {
    const next = value.trim();
    if (next === search) return;
    const timer = setTimeout(() => {
      router.replace({
        pathname: routes.discounts,
        query: { tab: 'codes', ...(next ? { q: next } : {}) },
      });
    }, 300);
    return () => {
      clearTimeout(timer);
    };
  }, [value, search, router]);
  return (
    <div className="relative w-full sm:max-w-75">
      <Search
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-text-muted"
      />
      <Input
        type="search"
        aria-label={t('search')}
        placeholder={t('search')}
        maxLength={40}
        className="pl-10"
        value={value}
        onChange={(event) => {
          setValue(event.target.value);
        }}
      />
    </div>
  );
}

/** The promo codes, newest first. */
export function PromoCodes({
  search,
  page,
  onEdit,
}: {
  search: string;
  page: number;
  onEdit: (promo: PromoCodeDto) => void;
}) {
  const t = useTranslations('admin.discounts');
  const tl = useTranslations('admin.list');
  const tv = useTranslations('admin.content');
  const tc = useTranslations('common');
  const api = useApi();
  const queryClient = useQueryClient();
  const errorMessage = useErrorMessage();
  const money = useMoney();
  const { now, day } = useDates();
  const promos = usePromoCodes(search, page);
  const tutors = useTutorList('ALL', 1, 100);
  const [deleting, setDeleting] = useState<PromoCodeDto | null>(null);
  const refresh = () => queryClient.invalidateQueries({ queryKey: queryKeys.promoCodes });
  const onError = (error: unknown) => {
    toast.error(errorMessage(error));
  };

  const toggle = useMutation({
    mutationFn: async (promo: PromoCodeDto) =>
      unwrap(
        await api.PATCH('/api/v1/backoffice/promo-codes/{promoCodeId}', {
          params: { path: { promoCodeId: Number(promo.id) } },
          body: { isActive: !promo.isActive },
        }),
      ),
    onSuccess: (promo) => {
      toast.success(t(promo.isActive ? 'turnedOn' : 'turnedOff', { code: promo.code }));
      void refresh();
    },
    onError,
  });
  const remove = useMutation({
    mutationFn: async (promo: PromoCodeDto) => {
      unwrap(
        await api.DELETE('/api/v1/backoffice/promo-codes/{promoCodeId}', {
          params: { path: { promoCodeId: Number(promo.id) } },
        }),
      );
    },
    onSuccess: () => {
      toast.success(tv('deletedToast'));
      setDeleting(null);
      void refresh();
    },
    onError,
  });

  const off = (promo: PromoCodeDto) =>
    t('off', {
      amount: promo.discountType === 'PERCENT' ? `${String(promo.value)}%` : money(promo.value),
    });
  const reach = (promo: PromoCodeDto) => {
    if (promo.scope === 'SELECTED_COURSES') {
      return t('forCourses', { count: promo.courseIds.length });
    }
    if (!promo.tutorId) return t('forAll');
    const tutor = tutors.data?.items.find((item) => item.id === promo.tutorId);
    return tutor ? t('forTutor', { name: tutor.displayName }) : t('forOneTutor');
  };
  const dates = (promo: PromoCodeDto) =>
    promo.endsAt
      ? new Date(promo.endsAt) <= now
        ? t('endedOn', { date: day(promo.endsAt) })
        : t('fromTo', { from: day(promo.startsAt), to: day(promo.endsAt) })
      : new Date(promo.startsAt) > now
        ? t('from', { date: day(promo.startsAt) })
        : t('noEndDate');
  const used = (promo: PromoCodeDto) =>
    promo.maxRedemptions === null
      ? t('usedNoLimit', { used: promo.redemptionCount })
      : t('usedOf', { used: promo.redemptionCount, max: promo.maxRedemptions });
  const status = (promo: PromoCodeDto) => {
    const state = promoState(promo, now);
    return <StatusDot tone={TONE[state]}>{t(`state.${state}`)}</StatusDot>;
  };
  const menu = (promo: PromoCodeDto) => (
    <RowMenu
      label={t('actionsFor', { name: promo.code })}
      disabled={toggle.isPending && toggle.variables.id === promo.id}
    >
      <DropdownMenuItem
        onSelect={() => {
          onEdit(promo);
        }}
      >
        <Pencil aria-hidden="true" />
        {tv('edit')}
      </DropdownMenuItem>
      <DropdownMenuItem
        onSelect={() => {
          toggle.mutate(promo);
        }}
      >
        <Power aria-hidden="true" />
        {promo.isActive ? t('turnOff') : t('turnOn')}
      </DropdownMenuItem>
      {/* A code that orders used stays in the books; it can only be turned off. */}
      {promo.redemptionCount === 0 ? (
        <DropdownMenuItem
          className={MENU_DANGER}
          onSelect={() => {
            setDeleting(promo);
          }}
        >
          <Trash2 aria-hidden="true" />
          {tv('delete')}
        </DropdownMenuItem>
      ) : null}
    </RowMenu>
  );

  return (
    <>
      <SearchCodes search={search} />
      {promos.isPending ? (
        <ListSkeleton />
      ) : promos.isError ? (
        <LoadError title={tl('loadError')} onRetry={() => void promos.refetch()} />
      ) : promos.data.items.length === 0 ? (
        search ? (
          <EmptyList drawing="lost" title={t('noMatch', { search })} />
        ) : (
          <EmptyList title={t('noCodes')} text={t('noCodesText')} />
        )
      ) : (
        <>
          <div className={`${CARD} hidden overflow-x-auto md:block`}>
            <table className="w-full text-left" aria-busy={promos.isFetching}>
              <thead className={TABLE_HEAD}>
                <tr>
                  <th scope="col">{t('columns.code')}</th>
                  <th scope="col">{t('columns.discount')}</th>
                  <th scope="col">{t('columns.for')}</th>
                  <th scope="col">{t('columns.dates')}</th>
                  <th scope="col">{t('columns.used')}</th>
                  <th scope="col">{t('columns.status')}</th>
                  <th scope="col">
                    <span className="sr-only">{tl('actions')}</span>
                  </th>
                </tr>
              </thead>
              <tbody className={TABLE_BODY}>
                {promos.data.items.map((promo) => (
                  <tr key={promo.id}>
                    <td>
                      <span className="block font-mono font-semibold">{promo.code}</span>
                      <span className="text-[0.8125rem] text-text-muted">{promo.description}</span>
                    </td>
                    <td className="whitespace-nowrap">{off(promo)}</td>
                    <td>{reach(promo)}</td>
                    <td>{dates(promo)}</td>
                    <td className="whitespace-nowrap">{used(promo)}</td>
                    <td>{status(promo)}</td>
                    <td className="text-right">{menu(promo)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <ul className={`${ROWS} md:hidden`}>
            {promos.data.items.map((promo) => (
              <li key={promo.id} className="flex items-start justify-between gap-3 p-4">
                <div className="flex min-w-0 flex-col gap-1">
                  <span className="font-mono font-semibold break-all">{promo.code}</span>
                  {promo.description ? (
                    <span className="text-sm text-text-muted">{promo.description}</span>
                  ) : null}
                  <span className="text-ui">
                    {off(promo)}, {reach(promo)}
                  </span>
                  <span className="text-sm text-text-muted">{dates(promo)}</span>
                  <span className="text-sm text-text-muted">
                    {t('columns.used')}: {used(promo)}
                  </span>
                  {status(promo)}
                </div>
                {menu(promo)}
              </li>
            ))}
          </ul>
          <Pager
            pathname={routes.discounts}
            query={{ tab: 'codes', ...(search ? { q: search } : {}) }}
            meta={promos.data.meta}
          />
        </>
      )}
      <ConfirmDialog
        open={deleting !== null}
        onOpenChange={(open) => {
          if (!open) setDeleting(null);
        }}
        title={t('deleteCodeTitle', { code: deleting?.code ?? '' })}
        description={t('deleteCodeText')}
        confirmLabel={tv('delete')}
        cancelLabel={tc('cancel')}
        loading={remove.isPending}
        onConfirm={() => {
          if (deleting) remove.mutate(deleting);
        }}
      />
    </>
  );
}
