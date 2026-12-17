import type {
  CharacterProfile,
  DailyCondition,
  FaceFeatureVector,
  FaceMark,
  FeedbackRecord,
  GwansangResult,
} from '../types/gwansang';
import {
  buildCharacterFromFeatures,
  DEFAULT_FEATURES,
  generateGwansangReport,
} from './gwansangEngine';
import type { Landmark3D } from './mediaPipeLandmarker';

export const REQUEST_TIMEOUT_MS = 10000;

export type AnalysisLoadingPhase = 'idle' | 'waiting_server' | 'retrying' | 'done';

export interface AnalysisMeta {
  llmUsed: boolean;
  cacheRefreshed: boolean;
  engineLabel: string;
  landmarkCountSent: number;
  derivedTags: string[];
  timedOut?: boolean;
}

export interface AnalyzeApiResponse {
  source: 'server' | 'fallback';
  character: CharacterProfile;
  report: GwansangResult;
  meta: AnalysisMeta;
}

const RAW_API_BASE_URL =
  (import.meta.env.VITE_GWANSANG_API_BASE_URL as string | undefined) ?? '';
const API_BASE_URL = RAW_API_BASE_URL.trim().replace(/\/+$/, '');

function gwansangEndpoint(subPath: string): string {
  const normalizedSub = subPath.startsWith('/') ? subPath : `/${subPath}`;
  const fullPath = normalizedSub.startsWith('/api/gwansang')
    ? normalizedSub
    : `/api/gwansang${normalizedSub}`;
  return `${API_BASE_URL}${fullPath}`;
}

function buildSafeFallbackFeatures(
  fallbackFeatures?: Partial<FaceFeatureVector>
): FaceFeatureVector {
  return {
    ...DEFAULT_FEATURES,
    ...(fallbackFeatures ?? {}),
    samjeongRatio: fallbackFeatures?.samjeongRatio ?? DEFAULT_FEATURES.samjeongRatio,
    marks: Array.isArray(fallbackFeatures?.marks)
      ? fallbackFeatures.marks
      : DEFAULT_FEATURES.marks,
    earFeatures: {
      ...(DEFAULT_FEATURES.earFeatures ?? {
        heightLevel: 'aligned',
        sizeRatio: 0.31,
        protrusionIndex: 0.45,
        lobeType: 'thick',
        symmetryScore: 0.9,
      }),
      ...(fallbackFeatures?.earFeatures ?? {}),
    },
    ageFeatures: {
      ...(DEFAULT_FEATURES.ageFeatures ?? {}),
      ...(fallbackFeatures?.ageFeatures ?? {}),
      wrinkleBreakdown: {
        ...(DEFAULT_FEATURES.ageFeatures?.wrinkleBreakdown ?? {
          forehead: 0.25,
          glabella: 0.2,
          crowFeet: 0.25,
          nasolabial: 0.25,
        }),
        ...(fallbackFeatures?.ageFeatures?.wrinkleBreakdown ?? {}),
      },
    },
  };
}

async function fetchJsonWithTimeout<T>(
  url: string,
  init: RequestInit,
  timeoutMs: number = REQUEST_TIMEOUT_MS
): Promise<T> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => {
    controller.abort();
  }, timeoutMs);

  try {
    const res = await fetch(url, {
      ...init,
      signal: controller.signal,
    });

    if (!res.ok) {
      throw new Error(`Request failed: ${res.status}`);
    }

    return (await res.json()) as T;
  } finally {
    window.clearTimeout(timer);
  }
}

export async function analyze478LandmarksOnServer(params: {
  landmarks478: Landmark3D[];
  condition: DailyCondition;
  marks: FaceMark[];
  fallbackFeatures?: Partial<FaceFeatureVector>;
  timeoutMs?: number;
  onLoadingStateChange?: (state: {
    isLoading: boolean;
    phase: AnalysisLoadingPhase;
    message: string;
  }) => void;
}): Promise<AnalyzeApiResponse> {
  const {
    landmarks478,
    condition,
    marks,
    fallbackFeatures,
    timeoutMs = REQUEST_TIMEOUT_MS,
    onLoadingStateChange,
  } = params;

  const safeFallback = buildSafeFallbackFeatures({
    ...fallbackFeatures,
    condition,
    marks,
  });

  onLoadingStateChange?.({
    isLoading: true,
    phase: 'waiting_server',
    message: `성향과 얼굴 결을 분석하는 중입니다 (최대 ${Math.round(timeoutMs / 1000)}초 대기)...`,
  });

  try {
    const data = await fetchJsonWithTimeout<{
      character?: CharacterProfile;
      report?: GwansangResult;
      derivedTags?: string[];
      landmarkCount?: number;
      privacyVerified?: {
        llmUsed?: boolean;
        cacheRefreshed?: boolean;
      };
    }>(
      gwansangEndpoint('/analyze'),
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          landmarks478,
          condition,
          marks,
        }),
      },
      timeoutMs
    );

    const llmUsed = Boolean(data.privacyVerified?.llmUsed);
    const cacheRefreshed = Boolean(data.privacyVerified?.cacheRefreshed);
    const engineLabel = llmUsed
      ? cacheRefreshed
        ? 'AI 분석(Gemini 신규 생성)'
        : 'AI 분석(Gemini 캐시 반영)'
      : '서버 3D 분석 엔진';

    onLoadingStateChange?.({
      isLoading: false,
      phase: 'done',
      message: '',
    });

    return {
      source: 'server',
      character: data.character ?? buildCharacterFromFeatures(safeFallback),
      report: data.report ?? generateGwansangReport(safeFallback),
      meta: {
        llmUsed,
        cacheRefreshed,
        engineLabel,
        landmarkCountSent: data.landmarkCount ?? landmarks478.length,
        derivedTags: Array.isArray(data.derivedTags) ? data.derivedTags : [],
        timedOut: false,
      },
    };
  } catch (error) {
    const timedOut =
      error instanceof DOMException && error.name === 'AbortError';

    onLoadingStateChange?.({
      isLoading: false,
      phase: 'done',
      message: '',
    });

    return {
      source: 'fallback',
      character: buildCharacterFromFeatures(safeFallback),
      report: generateGwansangReport(safeFallback),
      meta: {
        llmUsed: false,
        cacheRefreshed: false,
        engineLabel: timedOut
          ? '응답 지연(10초 초과) 폴백 엔진'
          : '오프라인 폴백 엔진',
        landmarkCountSent: landmarks478.length,
        derivedTags: [],
        timedOut,
      },
    };
  }
}

export async function submitGwansangFeedbackOnServer(
  features: FaceFeatureVector,
  feedback: FeedbackRecord,
  scores?: GwansangResult['scores'],
  landmarks478?: Landmark3D[] | null,
  timeoutMs: number = REQUEST_TIMEOUT_MS
): Promise<{ ok: boolean }> {
  const safeFeatures = buildSafeFallbackFeatures(features);

  try {
    await fetchJsonWithTimeout<unknown>(
      gwansangEndpoint('/feedback'),
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          features: safeFeatures,
          landmarks478,
          scores,
          accuracy: feedback.accuracy,
          selectedKeywords: feedback.selectedKeywords,
          submittedAt: feedback.submittedAt,
        }),
      },
      timeoutMs
    );
    return { ok: true };
  } catch {
    return { ok: false };
  }
}

export async function analyzePalmOnServer<T = unknown>(
  payload: unknown,
  timeoutMs: number = REQUEST_TIMEOUT_MS
): Promise<T> {
  return fetchJsonWithTimeout<T>(
    gwansangEndpoint('/palm/analyze'),
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload ?? {}),
    },
    timeoutMs
  );
}

export async function submitPalmFeedbackOnServer<T = unknown>(
  payload: unknown,
  timeoutMs: number = REQUEST_TIMEOUT_MS
): Promise<T> {
  return fetchJsonWithTimeout<T>(
    gwansangEndpoint('/palm/feedback'),
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload ?? {}),
    },
    timeoutMs
  );
}

export async function fetchGwansangSummaryOnServer<T = unknown>(
  timeoutMs: number = REQUEST_TIMEOUT_MS
): Promise<T> {
  return fetchJsonWithTimeout<T>(
    gwansangEndpoint('/summary'),
    {
      method: 'GET',
    },
    timeoutMs
  );
}

export async function generateCharacterIllustrationOnServer<T = unknown>(
  payload: unknown,
  timeoutMs: number = REQUEST_TIMEOUT_MS
): Promise<T> {
  return fetchJsonWithTimeout<T>(
    gwansangEndpoint('/character/illustration'),
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload ?? {}),
    },
    timeoutMs
  );
}