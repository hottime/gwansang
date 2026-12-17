import { useCallback, useRef, useState } from 'react';
import type {
  FeedbackRecord,
  GwansangFeedbackResponse,
} from '../types/gwansangFeedback';

export interface FeedbackSubmitPayload {
  features: unknown;
  landmarks478?: unknown;
  scores?: {
    wealth: number;
    leadership: number;
    relationship: number;
  };
  accuracy: number;
  selectedKeywords: string[];
}

interface UseGwansangFeedbackSubmitOptions {
  apiBaseUrl?: string;
  onSuccess?: (record: FeedbackRecord) => void;
}

const ENV_GWANSANG_API_BASE_URL = (
  (import.meta.env.VITE_GWANSANG_API_BASE_URL as string | undefined) ?? ''
)
  .trim()
  .replace(/\/+$/, '');

export function useGwansangFeedbackSubmit(
  options: UseGwansangFeedbackSubmitOptions = {}
) {
  const { apiBaseUrl = ENV_GWANSANG_API_BASE_URL, onSuccess } = options;

  const [feedbackSubmitted, setFeedbackSubmitted] =
    useState<FeedbackRecord | null>(null);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const submittingRef = useRef<boolean>(false);

  const submitFeedback = useCallback(
    async (payload: FeedbackSubmitPayload): Promise<FeedbackRecord | null> => {
      if (submittingRef.current) return null;
      submittingRef.current = true;
      setSubmitting(true);
      setErrorMessage(null);

      const submittedAt = new Date().toISOString();

      try {
        const normalizedBase = apiBaseUrl.trim().replace(/\/+$/, '');
        const endpoint = `${normalizedBase}/api/gwansang/feedback`;
        const response = await fetch(endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            features: payload.features,
            landmarks478: payload.landmarks478,
            scores: payload.scores,
            accuracy: payload.accuracy,
            selectedKeywords: payload.selectedKeywords,
            submittedAt,
          }),
        });

        if (!response.ok) {
          throw new Error(`피드백 저장에 실패했습니다 (${response.status}).`);
        }

        const data = (await response.json()) as GwansangFeedbackResponse;
        const record: FeedbackRecord = {
          ...data,
          id: `fb-${Date.now()}`,
          submittedAt,
          accuracy: payload.accuracy,
          selectedKeywords: payload.selectedKeywords,
        };

        setFeedbackSubmitted(record);
        onSuccess?.(record);
        return record;
      } catch (err) {
        const msg =
          err instanceof Error
            ? err.message
            : '피드백을 전송하는 중 오류가 발생했습니다.';
        setErrorMessage(msg);
        return null;
      } finally {
        submittingRef.current = false;
        setSubmitting(false);
      }
    },
    [apiBaseUrl, onSuccess]
  );

  const resetFeedbackSubmitted = useCallback(() => {
    setFeedbackSubmitted(null);
    setErrorMessage(null);
  }, []);

  return {
    feedbackSubmitted,
    setFeedbackSubmitted,
    submitting,
    errorMessage,
    onSubmitFeedback: submitFeedback,
    resetFeedbackSubmitted,
  };
}