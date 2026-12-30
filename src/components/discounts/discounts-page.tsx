'use client';

import type { PromoCodeDto } from '@/api/core';
import { Button } from '@/ui/components/button';
import { Plus } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { FilterTabs } from '@/components/common/filter-tabs';
import { PageContainer, PageHeader } from '@/components/shell/page-header';
import { DISCOUNT_TABS, type DiscountTab } from '@/lib/filters';
import { routes } from '@/lib/routes';
import { CourseSales } from './course-sales';
import { PromoCodeDialog } from './promo-code-dialog';
import { PromoCodes } from './promo-codes';

/** Promo codes students type when they buy, and sales on one course. */
export function DiscountsPage({
  tab,
  page,
  search,
}: {
  tab: DiscountTab;
  page: number;
  search: string;
}) {
  const t = useTranslations('admin.discounts');
  const [editing, setEditing] = useState<PromoCodeDto | 'new' | null>(null);
  return (
    <PageContainer>
      <PageHeader
        title={t('title')}
        description={t('intro')}
        actions={
          tab === 'codes' ? (
            <Button
              variant="highlight"
              onClick={() => {
                setEditing('new');
              }}
            >
              <Plus aria-hidden="true" className="size-4" />
              {t('newCode')}
            </Button>
          ) : null
        }
      />
      <FilterTabs
        label={t('tabsLabel')}
        pathname={routes.discounts}
        param="tab"
        current={tab}
        tabs={DISCOUNT_TABS.map((value) => ({ value, label: t(`tabs.${value}`) }))}
      />
      {tab === 'codes' ? (
        <PromoCodes search={search} page={page} onEdit={setEditing} />
      ) : (
        <CourseSales />
      )}
      <PromoCodeDialog
        editing={editing}
        onClose={() => {
          setEditing(null);
        }}
      />
    </PageContainer>
  );
}
