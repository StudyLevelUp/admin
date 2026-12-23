'use client';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from 'react';
import { SessionManager, type AppKind, type SessionSnapshot } from '../auth/session';
import { createApiClient, type ApiClient } from '../client';
import { ApiError, NetworkError } from '../errors';
import type { AuthResponseDto, MeResponseDto } from '../generated/schema';

export type AuthStatus = 'restoring' | 'authenticated' | 'anonymous';

interface ApiContextValue {
  api: ApiClient;
  session: SessionManager;
  status: AuthStatus;
  user: MeResponseDto | null;
  signIn: (auth: AuthResponseDto) => void;
  signOut: () => Promise<void>;
  /** Replace the signed-in user's cached details (after a profile edit). */
  updateUser: (user: MeResponseDto) => void;
  /** End the session locally, without calling logout (account deleted, logged out everywhere). */
  endSession: () => void;
}

const ApiContext = createContext<ApiContextValue | null>(null);

/** Signed out on the server. One constant object: React requires a cached snapshot. */
const SERVER_SNAPSHOT: SessionSnapshot = { accessToken: null, user: null };
const getServerSnapshot = (): SessionSnapshot => SERVER_SNAPSHOT;

function createQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 30_000,
        gcTime: 5 * 60_000,
        refetchOnWindowFocus: false,
        // Retry network trouble (slow mobile data); never retry 4xx answers.
        retry: (failureCount, error) => {
          if (error instanceof ApiError && error.status < 500) return false;
          return failureCount < 2 && (error instanceof NetworkError || error instanceof ApiError);
        },
      },
      mutations: { retry: false },
    },
  });
}

/**
 * Provides the typed API client, the session and TanStack Query to one app.
 * On mount it restores the session from the refresh cookie (S-AUTH-05);
 * until that finishes `status` is 'restoring'.
 */
export function ApiProvider({
  apiUrl,
  app,
  onSessionLost,
  children,
}: {
  apiUrl: string;
  app: AppKind;
  /** Called when a signed-in user's session can no longer be refreshed. */
  onSessionLost?: () => void;
  children: ReactNode;
}) {
  const [queryClient] = useState(createQueryClient);
  const [session] = useState(() => new SessionManager({ apiUrl, app }));
  const [restored, setRestored] = useState(false);

  const api = useMemo(
    () =>
      createApiClient({
        apiUrl,
        session,
        onSessionLost: () => {
          queryClient.clear();
          onSessionLost?.();
        },
      }),
    [apiUrl, session, queryClient, onSessionLost],
  );

  const snapshot = useSyncExternalStore(session.subscribe, session.getSnapshot, getServerSnapshot);

  useEffect(() => {
    let cancelled = false;
    void session.restore().finally(() => {
      if (!cancelled) setRestored(true);
    });
    return () => {
      cancelled = true;
    };
  }, [session]);

  const signIn = useCallback(
    (auth: AuthResponseDto) => {
      queryClient.clear();
      session.setFromAuthResponse(auth);
    },
    [queryClient, session],
  );

  const signOut = useCallback(async () => {
    try {
      await api.POST('/api/v1/auth/logout', { headers: { 'X-App': app }, body: {} });
    } catch {
      // Offline: the local session still ends; the cookie expires on its own.
    }
    session.clear();
    queryClient.clear();
  }, [api, app, queryClient, session]);

  const updateUser = useCallback(
    (user: MeResponseDto) => {
      session.setUser(user);
    },
    [session],
  );

  const endSession = useCallback(() => {
    session.clear();
    queryClient.clear();
  }, [queryClient, session]);

  const status: AuthStatus = !restored
    ? 'restoring'
    : snapshot.accessToken
      ? 'authenticated'
      : 'anonymous';

  const value = useMemo<ApiContextValue>(
    () => ({
      api,
      session,
      status,
      user: snapshot.user,
      signIn,
      signOut,
      updateUser,
      endSession,
    }),
    [api, session, status, snapshot.user, signIn, signOut, updateUser, endSession],
  );

  return (
    <ApiContext value={value}>
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    </ApiContext>
  );
}

function useApiContext(): ApiContextValue {
  const context = useContext(ApiContext);
  if (!context) throw new Error('useApi/useAuth must be used inside <ApiProvider>');
  return context;
}

/** The typed API client (openapi-fetch). Wrap calls with `unwrap()`. */
export function useApi(): ApiClient {
  return useApiContext().api;
}

/** Session state and actions: status, user, signIn, signOut, updateUser, endSession. */
export function useAuth(): Omit<ApiContextValue, 'api' | 'session'> {
  const { status, user, signIn, signOut, updateUser, endSession } = useApiContext();
  return { status, user, signIn, signOut, updateUser, endSession };
}
