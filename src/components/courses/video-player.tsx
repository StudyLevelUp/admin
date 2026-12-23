'use client';

import { unwrap } from '@/api/core';
import { useApi } from '@/api/core/react';
import { Button } from '@/ui/components/button';
import { HlsVideo } from '@/ui/components/hls-video';
import { Spinner } from '@/ui/components/spinner';
import { useQuery } from '@tanstack/react-query';
import { CircleAlert } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { queryKeys } from '@/lib/query-keys';

/** Signed playback URLs expire; get a new one a little early. */
const EARLY_MS = 60_000;

/** Any processed video, played for the review (GET /backoffice/videos/:id/playback). */
export function VideoPlayer({ videoId, label }: { videoId: string; label: string }) {
  const t = useTranslations('admin.review.player');
  const tc = useTranslations('common');
  const api = useApi();
  const playback = useQuery({
    queryKey: queryKeys.playback(videoId),
    queryFn: async () =>
      unwrap(
        await api.GET('/api/v1/backoffice/videos/{videoId}/playback', {
          params: { path: { videoId: Number(videoId) } },
        }),
      ),
    staleTime: (query) =>
      query.state.data
        ? Math.max(0, new Date(query.state.data.expiresAt).getTime() - Date.now() - EARLY_MS)
        : 0,
    refetchOnWindowFocus: false,
    retry: false,
  });

  if (playback.isPending) {
    return (
      <div
        role="status"
        aria-label={tc('loading')}
        className="flex aspect-video w-full items-center justify-center rounded-control bg-stage"
      >
        <Spinner className="size-8 text-on-primary" />
      </div>
    );
  }
  if (playback.isError) {
    return (
      <div className="flex aspect-video w-full flex-col items-center justify-center gap-3 rounded-control bg-surface-muted p-4 text-center">
        <CircleAlert aria-hidden="true" className="size-8 text-danger" />
        <p>{t('loadError')}</p>
        <Button type="button" variant="outline" onClick={() => void playback.refetch()}>
          {tc('retry')}
        </Button>
      </div>
    );
  }
  return (
    <HlsVideo
      key={playback.data.manifestUrl}
      src={playback.data.manifestUrl}
      poster={playback.data.thumbnailUrl ?? undefined}
      aria-label={label}
      className="rounded-control"
      preload="metadata"
      onFatalError={({ network }) => {
        // Usually an expired signed URL: fetch a new manifest.
        if (network) void playback.refetch();
      }}
    />
  );
}
