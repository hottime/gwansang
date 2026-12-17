import { useCallback, useEffect, useRef, useState } from 'react';
import type { GwansangSummaryResponse } from '../types/gwansangSummary';

interface UseGwansangSummaryOptions {
  apiBaseUrl?: string;
  autoFetchOnMount?: boolean;
}

const ENV_GWANSANG_API_BASE_URL = (
  (import.meta.env.VITE_GWANSANG_API_BASE_URL as string | undefined) ?? ''
)
  .trim()
  .replace(/\/+$/, '');

export function useGwansangSummary(options: UseGwansangSummaryOptions = {}) {
  const { apiBaseUrl = ENV_GWANSANG_API_BASE_URL, autoFetchOnMount = true } =
    options;

  const [summary, setSummary] = useState<GwansangSummaryResponse | null>(null);
  const [loading, setLoading] = useState<boolean>(autoFetchOnMount);
  const [error, setError] = useState<string | null>(null);

  const abortRef = useRef<AbortController | null>(null);
  const requestSeqRef = useRef<number>(0);

  const fetchSummary = useCallback(async () => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    const seq = ++requestSeqRef.current;
    setLoading(true);
    setError(null);

    try {
      const normalizedBase = apiBaseUrl.trim().replace(/\/+$/, '');
      const endpoint = `${normalizedBase}/api/gwansang/summary`;
      const response = await fetch(endpoint, {
        method: 'GET',
        cache: 'no-store',
        signal: controller.signal,
      });

      if (!response.ok) {
        throw new Error(`요약 이력 조회 실패 (${response.status})`);
      }

      const data = (await response.json()) as GwansangSummaryResponse;
      if (seq === requestSeqRef.current) {
        setSummary(data);
      }
    } catch (err) {
      if ((err as { name?: string })?.name === 'AbortError') return;
      if (seq === requestSeqRef.current) {
        setError(
          err instanceof Error
            ? err.message
            : '저장된 분석 이력을 불러오지 못했습니다.'
        );
      }
    } finally {
      if (seq === requestSeqRef.current) {
        setLoading(false);
      }
    }
  }, [apiBaseUrl]);

  useEffect(() => {
    if (autoFetchOnMount) {
      void fetchSummary();
    }
    return () => {
      abortRef.current?.abort();
    };
  }, [autoFetchOnMount, fetchSummary]);

  return {
    summary,
    loading,
    error,
    refreshSummary: fetchSummary,
  };
}