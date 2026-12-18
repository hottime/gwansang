import type React from 'react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { CaptureModality, ModalityCaptureState } from '../components/CameraCaptureStep';
import type { ReadingOriginBadge } from '../pages/ReadingPage';
import type {
  CharacterProfile,
  DailyCondition,
  FaceFeatureVector,
  GwansangResult,
  IntegratedReadingResult,
  PalmCapturePayload,
  PalmLinesData,
  PalmPoint,
  PalmReadingResult,
} from '../types/gwansang';
import {
  average478Landmarks,
  buildFallback478Landmarks,
  buildFallbackPalmPayload,
  isFaceReadyForAutoCapture,
} from '../utils/captureOrchestrator';
import {
  type AnalysisMeta,
  analyze478LandmarksOnServer,
} from '../utils/gwansangApi';
import {
  buildCharacterFromFeatures,
  DEFAULT_FEATURES,
  generateGwansangReport,
} from '../utils/gwansangEngine';
import {
  type CameraGuideStatus,
  detect478LandmarksFromVideo,
  evaluateRealtimeCameraGuide,
  getFaceLandmarker,
  type Landmark3D,
} from '../utils/mediaPipeLandmarker';
import { registerMediaPipePalmDetector } from '../utils/mediapipeHandDetector';
import {
  averagePalmFrames,
  detectPalmFrameFromVideo,
  INITIAL_PALM_GUIDE_MESSAGE,
  NEAR_STAGE_PALM_GUIDE_MESSAGE,
  type PalmCaptureStage,
  type PalmFrameSample,
} from '../utils/palmDetector';
import { sanitizePalmCopy } from '../utils/palmTextSanitizer';

export type CapturePhase =
  | 'idle'
  | 'detecting_target'
  | 'target_confirmed'
  | 'extracting_features'
  | 'ready';

export const CONDITION_OPTIONS: Array<{ value: DailyCondition; label: string }> = [
  { value: 'energized', label: '상쾌·활기찬 결' },
  { value: 'normal', label: '차분·고른 결' },
  { value: 'tired', label: '여유·휴식 필요한 결' },
];

export const REQUIRED_STABLE_FRAMES = 5;
export const AUTO_CAPTURE_TIMEOUT_MS = 15000;
const API_REQUEST_TIMEOUT_MS = 25000;

const RAW_GWANSANG_API_BASE_URL =
  (import.meta.env.VITE_GWANSANG_API_BASE_URL as string | undefined) ?? '';
const GWANSANG_API_BASE_URL = RAW_GWANSANG_API_BASE_URL.trim().replace(/\/+$/, '');

function buildGwansangEndpoint(subPath: string): string {
  const cleanSub = subPath.startsWith('/') ? subPath : `/${subPath}`;
  const fullPath = cleanSub.startsWith('/api/gwansang')
    ? cleanSub
    : `/api/gwansang${cleanSub}`;
  return `${GWANSANG_API_BASE_URL}${fullPath}`;
}

export const INITIAL_FACE_GUIDE: CameraGuideStatus = {
  detected: false,
  landmarkCount: 0,
  statusLevel: 'idle',
  guideMessage: '카메라를 켜면 얼굴 위치와 기울기를 자연스럽게 안내해 드립니다.',
  rollDeg: 0,
  yawRatio: 0,
  faceWidthRatio: 0,
};

interface PalmAnalyzeApiResponse {
  headline?: string;
  archetypeBadge?: string;
  summary?: string;
  palmInsight?: string;
  lifeLineNote?: string;
  headLineNote?: string;
  heartLineNote?: string;
  mountNote?: string;
  handComparisonNote?: string;
  keywords?: string[];
  score?: number;
  source?: string;
  model?: string;
  moduleName?: string;
  llmUsed?: boolean;
  cacheHit?: boolean;
  cacheRefreshed?: boolean;
  integrated?: {
    hasBothModalities?: boolean;
    synergyScore?: number;
    summary?: string;
    faceInsight?: string;
    palmInsight?: string;
    keywords?: string[];
  };
}

interface UseCaptureProcessorParams {
  menuStep: 'intro' | 'capture' | 'reading' | 'feedback';
  onNavigateStep: (step: 'intro' | 'capture' | 'reading' | 'feedback') => void;
  onResetFeedback: () => void;
  selectedKeywords: string[];
  videoRef: React.RefObject<HTMLVideoElement | null>;
  isCameraActive: boolean;
  startCamera: () => void | Promise<void>;
  destroyRawFrame: () => void;
}

function buildPersonalizedFallbackPalm(
  payload: PalmCapturePayload,
  condition: DailyCondition,
  selectedKeywords: string[]
): PalmReadingResult {
  const joints = payload.landmarks21 ?? [];
  const tipSpan =
    joints.length >= 21
      ? Math.abs((joints[8]?.x ?? 0.5) - (joints[20]?.x ?? 0.5)) +
        Math.abs((joints[12]?.y ?? 0.3) - (joints[0]?.y ?? 0.8))
      : 0.42;
  const lineRichness =
    (payload.lines?.lifeLine?.length ?? 0) +
    (payload.lines?.headLine?.length ?? 0) +
    (payload.lines?.heartLine?.length ?? 0);

  const seed = Math.round((tipSpan * 1000 + lineRichness * 17) % 100);
  const kwText = selectedKeywords.slice(0, 2).join('·') || '고유 리듬';

  const openers = [
    `손바닥 비율(${tipSpan.toFixed(2)})과 ${kwText} 결이 맞물리며 스스로 속도를 조절하는 힘이 두드러집니다.`,
    `주요 손선 흐름(${lineRichness}개 포인트)과 ${condition} 상태가 겹치며 현실적인 판단 감각이 살아납니다.`,
    `손바닥 개방감과 ${kwText} 성향이 어우러져 주변 흐름을 읽으면서도 자기 기준을 세우는 편입니다.`,
  ];

  const dynamicScore = 76 + (seed % 18);

  return {
    headline: `${kwText} 중심 손금 흐름 풀이`,
    archetypeBadge: `개별 리듬 #${seed}`,
    summary: openers[seed % openers.length],
    lifeLineNote: `생명선 흐름(지표 ${tipSpan.toFixed(2)})상 생활 체력과 호흡의 완급을 스스로 조절할 때 힘이 납니다.`,
    headLineNote: `두뇌선 결에서는 상황을 다각도로 짚어 내며 ${kwText} 관점으로 방향을 잡는 경향이 보입니다.`,
    heartLineNote: `감정선 흐름은 관계의 거리와 신뢰를 신중하게 쌓아 가는 쪽으로 이어집니다.`,
    mountNote: `손바닥 언덕의 균형은 새로운 시도와 내실 정비를 오가는 탄력적인 흐름을 보여줍니다.`,
    handComparisonNote: `포착된 손선 좌표(${joints.length}점)와 현재 컨디션(${condition})을 반영한 안전망 조합입니다.`,
    keywords: Array.from(
      new Set([...selectedKeywords.slice(0, 2), '개별 리듬', '판단 결'])
    ).slice(0, 4),
    score: dynamicScore,
    source: 'fallback',
  };
}

function buildDynamicSynergySummary(
  both: boolean,
  faceReport: GwansangResult | null,
  palmReading: PalmReadingResult | null,
  landmarks478: Landmark3D[] | null,
  palmData: PalmCapturePayload | null,
  selectedKeywords: string[]
): string {
  const w = faceReport?.scores.wealth ?? 75;
  const l = faceReport?.scores.leadership ?? 75;
  const r = faceReport?.scores.relationship ?? 75;
  const topAxis =
    w >= l && w >= r
      ? '실속·재물 감각'
      : l >= w && l >= r
        ? '주도·추진력'
        : '공감·대인 조율력';

  const landmarkFactor = landmarks478 ? landmarks478.length : 0;
  const palmFactor = palmData
    ? palmData.sampledFrameCount || palmData.landmarks21.length
    : 0;
  const tagNote =
    selectedKeywords.length > 0 ? selectedKeywords.slice(0, 2).join(', ') : '개인 성향';

  if (both) {
    const patterns = [
      `${topAxis}이 앞서는 얼굴 인상에 손바닥 실행 결(${palmFactor}샘플)이 더해지며, ${tagNote} 축에서 현실적인 실행력이 살아납니다.`,
      `관상에서 잡힌 ${topAxis}과 손금의 호흡이 겹쳐, 말과 행동의 템포를 ${tagNote} 방향으로 맞추는 구조가 나타납니다.`,
      `얼굴 특징점(${landmarkFactor}점) 기반의 ${topAxis}과 손바닥 결이 만나, 상황 변화에 대응하는 고유한 균형점을 만듭니다.`,
    ];
    return patterns[(w + l + r + palmFactor) % patterns.length];
  }

  if (faceReport) {
    return `얼굴 특징점(${landmarkFactor}점) 분석 기준 ${topAxis}이 두드러지며, ${tagNote} 성향이 중심을 이룹니다.`;
  }

  return `${palmReading?.headline ?? '손금 특징점'} 기준으로 ${tagNote} 흐름이 먼저 포착되었습니다.`;
}

export function useCaptureProcessor({
  menuStep,
  onNavigateStep,
  onResetFeedback,
  selectedKeywords,
  videoRef,
  isCameraActive,
  startCamera,
  destroyRawFrame,
}: UseCaptureProcessorParams) {
  const [activeModality, setActiveModality] = useState<CaptureModality>('face');
  const [lastCapturedModality, setLastCapturedModality] =
    useState<CaptureModality | null>(null);
  const [capturePhase, setCapturePhase] = useState<CapturePhase>('idle');
  const [phaseMessage, setPhaseMessage] = useState<string>(
    '기분을 선택하면 바로 특이점 추출 단계로 넘어갑니다.'
  );

  const [features, setFeatures] = useState<FaceFeatureVector>(() => ({
    ...DEFAULT_FEATURES,
    marks: [],
  }));

  const [faceStatus, setFaceStatus] = useState<ModalityCaptureState>('IDLE');
  const [faceStableCount, setFaceStableCount] = useState<number>(0);
  const [faceLandmarks478, setFaceLandmarks478] = useState<Landmark3D[] | null>(null);
  const [faceRawDisposed, setFaceRawDisposed] = useState<boolean>(false);
  const [guideStatus, setGuideStatus] = useState<CameraGuideStatus>(INITIAL_FACE_GUIDE);
  const [modelReady, setModelReady] = useState<boolean>(false);

  const [palmStage, setPalmStage] = useState<PalmCaptureStage>('far');
  const [palmStatus, setPalmStatus] = useState<ModalityCaptureState>('IDLE');
  const [palmStableCount, setPalmStableCount] = useState<number>(0);
  const [palmCaptureData, setPalmCaptureData] = useState<PalmCapturePayload | null>(null);
  const [palmReading, setPalmReading] = useState<PalmReadingResult | null>(null);
  const [palmRawDisposed, setPalmRawDisposed] = useState<boolean>(false);
  const [palmGuideText, setPalmGuideText] = useState<string>(INITIAL_PALM_GUIDE_MESSAGE);
  const [palmReadyFrame, setPalmReadyFrame] = useState<boolean>(false);

  const [, setServerCharacter] = useState<CharacterProfile | null>(null);
  const [serverReport, setServerReport] = useState<GwansangResult | null>(null);
  const [analysisMeta, setAnalysisMeta] = useState<AnalysisMeta>({
    llmUsed: false,
    cacheRefreshed: false,
    engineLabel: '관상 성향 풀이',
    landmarkCountSent: 0,
    derivedTags: [],
  });
  const [palmResponseMeta, setPalmResponseMeta] = useState<{
    isFallback: boolean;
    isCached: boolean;
    moduleName: string;
  }>({
    isFallback: false,
    isCached: false,
    moduleName: 'palm-api',
  });
  const [isAnalyzing, setIsAnalyzing] = useState<boolean>(false);
  const [autoCaptureTimedOut, setAutoCaptureTimedOut] = useState<boolean>(false);
  const [integratedReading, setIntegratedReading] =
    useState<IntegratedReadingResult | null>(null);

  const rafIdRef = useRef<number | null>(null);
  const latestFaceLandmarksRef = useRef<Landmark3D[] | null>(null);
  const faceStableBufferRef = useRef<Landmark3D[][]>([]);
  const faceAutoLockedRef = useRef<boolean>(false);

  const palmStageRef = useRef<PalmCaptureStage>('far');
  const farPalmJointsBufferRef = useRef<PalmPoint[][]>([]);
  const nearPalmLineBufferRef = useRef<
    Array<{
      landmarks21: PalmPoint[];
      lines: PalmLinesData;
      palmScaleRatio: number;
    }>
  >([]);
  const latestPalmFrameRef = useRef<PalmFrameSample | null>(null);
  const palmStableBufferRef = useRef<
    Array<{
      landmarks21: PalmPoint[];
      lines: PalmLinesData;
      palmScaleRatio: number;
    }>
  >([]);
  const palmAutoLockedRef = useRef<boolean>(false);
  const scanStartedAtRef = useRef<number>(0);

  const hasFaceResult = Boolean(faceLandmarks478 || serverReport);
  const hasPalmResult = Boolean(palmReading || palmCaptureData);
  const hasAnyCapturedResult = hasFaceResult || hasPalmResult;

  const activeFaceReport = useMemo(() => {
    if (!hasFaceResult) return null;
    return serverReport ?? generateGwansangReport(features);
  }, [hasFaceResult, serverReport, features]);

  const characterProfile = useMemo<CharacterProfile>(() => {
    const base = buildCharacterFromFeatures(features);
    return {
      ...base,
      title:
        activeFaceReport?.archetype ??
        palmReading?.archetypeBadge ??
        base.title,
      tags:
        activeFaceReport?.keywords?.slice(0, 3) ??
        palmReading?.keywords?.slice(0, 3) ??
        base.tags,
    };
  }, [features, activeFaceReport, palmReading]);

  const foundationOriginBadge = useMemo<ReadingOriginBadge | null>(() => {
    if (!hasAnyCapturedResult) return null;

    const faceIsServer = hasFaceResult && Boolean(serverReport);
    const palmIsServer = hasPalmResult && !palmResponseMeta.isFallback;

    if (!faceIsServer && !palmIsServer) {
      return {
        label: '안전망 · 임의 응답',
        kind: 'fallback',
      };
    }

    const usePalmPrimary =
      (lastCapturedModality === 'palm' && palmIsServer) ||
      (!faceIsServer && palmIsServer);

    if (usePalmPrimary) {
      if (palmResponseMeta.isCached) {
        return {
          label: `캐시 · ${palmResponseMeta.moduleName || '손금 캐시'}`,
          kind: 'cache',
        };
      }
      return {
        label: `응답 · ${palmResponseMeta.moduleName || '손금 분석'}`,
        kind: 'live',
      };
    }

    if (analysisMeta.cacheRefreshed) {
      return {
        label: `캐시 · ${analysisMeta.engineLabel || '관상 캐시'}`,
        kind: 'cache',
      };
    }

    return {
      label: analysisMeta.llmUsed
        ? `LLM · ${analysisMeta.engineLabel || 'Gemini 분석'}`
        : `응답 · ${analysisMeta.engineLabel || '관상 분석'}`,
      kind: 'live',
    };
  }, [
    hasAnyCapturedResult,
    hasFaceResult,
    hasPalmResult,
    lastCapturedModality,
    serverReport,
    palmResponseMeta,
    analysisMeta,
  ]);

  const resetPalmStageBuffers = useCallback((nextMessage = INITIAL_PALM_GUIDE_MESSAGE) => {
    palmStageRef.current = 'far';
    farPalmJointsBufferRef.current = [];
    nearPalmLineBufferRef.current = [];
    palmStableBufferRef.current = [];
    latestPalmFrameRef.current = null;
    setPalmStage('far');
    setPalmStableCount(0);
    setPalmReadyFrame(false);
    setPalmGuideText(sanitizePalmCopy(nextMessage, '손바닥 전체 흐름을 자연스럽게 보여주세요.'));
  }, []);

  const disposeActiveModalityRaw = useCallback(
    (modality: CaptureModality) => {
      destroyRawFrame();
      if (modality === 'face') {
        setFaceRawDisposed(true);
      } else {
        setPalmRawDisposed(true);
      }
    },
    [destroyRawFrame]
  );

  const updateIntegratedReading = useCallback(
    (
      nextFace: Landmark3D[] | null,
      nextPalm: PalmCapturePayload | null,
      nextFaceReport: GwansangResult | null,
      nextPalmReading: PalmReadingResult | null,
      serverIntegrated?: PalmAnalyzeApiResponse['integrated']
    ) => {
      if (!nextFace && !nextPalm) {
        setIntegratedReading(null);
        return;
      }

      const both = Boolean(nextFace && nextPalm);

      const resolvedPalmInsight = sanitizePalmCopy(
        serverIntegrated?.palmInsight ?? nextPalmReading?.summary,
        nextPalm
          ? '손바닥의 선 흐름과 생활 호흡이 읽힙니다.'
          : '아직 손금 포착 전입니다.'
      );

      const resolvedFaceInsight = sanitizePalmCopy(
        serverIntegrated?.faceInsight ??
          (nextFace && nextFaceReport ? `${nextFaceReport.headline}` : '아직 얼굴 관상 포착 전입니다.'),
        '얼굴 특징점과 표정 결이 읽힙니다.'
      );

      const resolvedSummary = sanitizePalmCopy(
        serverIntegrated?.summary ??
          buildDynamicSynergySummary(
            both,
            nextFaceReport,
            nextPalmReading,
            nextFace,
            nextPalm,
            selectedKeywords
          ),
        '포착된 특징점 조합을 바탕으로 성향 결을 정리했습니다.'
      );

      const mergedKeywords = Array.from(
        new Set(
          (serverIntegrated?.keywords && serverIntegrated.keywords.length > 0
            ? serverIntegrated.keywords
            : [
                ...(both ? ['인상·손금 조화'] : []),
                ...(nextPalmReading?.keywords ?? []),
                ...(nextFaceReport?.keywords ?? []),
              ])
            .map((kw) => sanitizePalmCopy(kw))
            .filter((kw): kw is string => Boolean(kw))
        )
      ).slice(0, 4);

      setIntegratedReading({
        hasBothModalities: both,
        synergyScore:
          typeof serverIntegrated?.synergyScore === 'number'
            ? serverIntegrated.synergyScore
            : both
              ? 89
              : 78,
        summary: resolvedSummary,
        faceInsight: resolvedFaceInsight,
        palmInsight: resolvedPalmInsight,
        keywords: mergedKeywords,
      });
    },
    [selectedKeywords]
  );

  const finalizeFaceAutoCapture = useCallback(
    async (landmarks478: Landmark3D[]) => {
      setCapturePhase('extracting_features');
      setPhaseMessage('얼굴이 확인되었습니다. 관상 특징점을 추출하고 풀이를 준비합니다.');
      setFaceStatus('DISPOSING_RAW');
      disposeActiveModalityRaw('face');
      faceStableBufferRef.current = [];
      setFaceStableCount(0);
      setGuideStatus(INITIAL_FACE_GUIDE);
      setFaceLandmarks478(landmarks478);
      setLastCapturedModality('face');
      setIsAnalyzing(true);

      try {
        const apiResult = await analyze478LandmarksOnServer({
          landmarks478,
          condition: features.condition,
          marks: [],
          fallbackFeatures: { ...features, marks: [] },
          timeoutMs: API_REQUEST_TIMEOUT_MS,
        });

        const resolvedReport = apiResult.report ?? generateGwansangReport(features);
        setAnalysisMeta({
          ...apiResult.meta,
          engineLabel: apiResult.meta.engineLabel || '관상 성향 풀이',
        });
        setServerCharacter(apiResult.character);
        setServerReport(apiResult.report ?? null);
        setFaceStatus('UPLOADED');

        updateIntegratedReading(
          landmarks478,
          palmCaptureData,
          resolvedReport,
          palmReading
        );
      } finally {
        setIsAnalyzing(false);
        setCapturePhase('ready');
        setPhaseMessage('얼굴 특징점 추출이 완료되어 관상 풀이를 준비했습니다.');
        onNavigateStep('reading');
      }
    },
    [
      disposeActiveModalityRaw,
      features,
      onNavigateStep,
      palmCaptureData,
      palmReading,
      updateIntegratedReading,
    ]
  );

  const finalizePalmAutoCapture = useCallback(
    async (payload: PalmCapturePayload) => {
      setCapturePhase('extracting_features');
      setPhaseMessage('손금이 확인되었습니다. 손금 특징점을 추출하고 풀이를 준비합니다.');
      setPalmStatus('DISPOSING_RAW');
      disposeActiveModalityRaw('palm');
      resetPalmStageBuffers(INITIAL_PALM_GUIDE_MESSAGE);
      setPalmCaptureData(payload);
      setLastCapturedModality('palm');
      setPalmResponseMeta((prev) => ({
        ...prev,
        isFallback: false,
      }));
      setIsAnalyzing(true);

      const personalizedFallback = buildPersonalizedFallbackPalm(
        payload,
        features.condition,
        selectedKeywords
      );

      let nextPalmReading: PalmReadingResult = personalizedFallback;
      let serverIntegrated: PalmAnalyzeApiResponse['integrated'] | undefined;
      let usedFallback = true;
      let usedCache = false;
      let moduleLabel = 'palm-api';

      const controller = new AbortController();
      const timer = window.setTimeout(() => {
        controller.abort();
      }, API_REQUEST_TIMEOUT_MS);

      try {
        const res = await fetch(buildGwansangEndpoint('/palm/analyze'), {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: controller.signal,
          body: JSON.stringify({
            rawMediaStored: false,
            condition: features.condition,
            selectedKeywords,
            landmarks21: payload.landmarks21,
            lines: payload.lines,
            palmScaleRatio: payload.palmScaleRatio,
            sampledFrameCount: payload.sampledFrameCount,
          }),
        });

        if (res.ok) {
          const data = (await res.json()) as PalmAnalyzeApiResponse;
          usedFallback = data.source === 'fallback';
          usedCache = Boolean(data.cacheHit || data.cacheRefreshed);
          moduleLabel =
            data.moduleName ||
            data.model ||
            (data.llmUsed ? 'llm-palm' : 'palm-engine');

          nextPalmReading = {
            headline: sanitizePalmCopy(data.headline, personalizedFallback.headline),
            archetypeBadge: sanitizePalmCopy(
              data.archetypeBadge,
              personalizedFallback.archetypeBadge
            ),
            summary: sanitizePalmCopy(
              data.summary ?? data.palmInsight,
              personalizedFallback.summary
            ),
            lifeLineNote: sanitizePalmCopy(
              data.lifeLineNote,
              personalizedFallback.lifeLineNote
            ),
            headLineNote: sanitizePalmCopy(
              data.headLineNote,
              personalizedFallback.headLineNote
            ),
            heartLineNote: sanitizePalmCopy(
              data.heartLineNote,
              personalizedFallback.heartLineNote
            ),
            mountNote: sanitizePalmCopy(
              data.mountNote,
              personalizedFallback.mountNote
            ),
            handComparisonNote: sanitizePalmCopy(
              data.handComparisonNote,
              personalizedFallback.handComparisonNote
            ),
            keywords:
              Array.isArray(data.keywords) && data.keywords.length > 0
                ? data.keywords
                    .map((k) => sanitizePalmCopy(k))
                    .filter((k): k is string => Boolean(k))
                : personalizedFallback.keywords,
            score:
              typeof data.score === 'number'
                ? data.score
                : personalizedFallback.score,
            source: usedFallback ? 'fallback' : 'server',
          };
          serverIntegrated = data.integrated;
        }
      } catch {
        usedFallback = true;
      } finally {
        window.clearTimeout(timer);
        setPalmResponseMeta({
          isFallback: usedFallback,
          isCached: usedCache,
          moduleName: moduleLabel,
        });
        setPalmReading(nextPalmReading);
        setPalmStatus('UPLOADED');
        updateIntegratedReading(
          faceLandmarks478,
          payload,
          activeFaceReport,
          nextPalmReading,
          serverIntegrated
        );
        setIsAnalyzing(false);
        setCapturePhase('ready');
        setPhaseMessage('손금 특징점 추출이 완료되어 손금 풀이를 준비했습니다.');
        onNavigateStep('reading');
      }
    },
    [
      activeFaceReport,
      disposeActiveModalityRaw,
      faceLandmarks478,
      features.condition,
      onNavigateStep,
      resetPalmStageBuffers,
      selectedKeywords,
      updateIntegratedReading,
    ]
  );

  useEffect(() => {
    if (menuStep !== 'capture' || activeModality !== 'palm' || !isCameraActive) {
      return;
    }

    let disposed = false;
    let cleanupDetector: (() => void) | undefined;

    void registerMediaPipePalmDetector()
      .then((cleanup) => {
        if (disposed) {
          cleanup();
          return;
        }
        cleanupDetector = cleanup;
      })
      .catch((err) => {
        console.error('손 인식 초기화 실패:', err);
      });

    return () => {
      disposed = true;
      cleanupDetector?.();
    };
  }, [menuStep, activeModality, isCameraActive]);

  useEffect(() => {
    if (menuStep !== 'capture' || !isCameraActive) {
      if (rafIdRef.current !== null) {
        cancelAnimationFrame(rafIdRef.current);
        rafIdRef.current = null;
      }
      faceStableBufferRef.current = [];
      palmStableBufferRef.current = [];
      nearPalmLineBufferRef.current = [];
      setFaceStableCount(0);
      setPalmStableCount(0);
      if (!isCameraActive && !isAnalyzing) {
        setGuideStatus(INITIAL_FACE_GUIDE);
        setPalmReadyFrame(false);
        latestPalmFrameRef.current = null;
      }
      return;
    }

    let cancelled = false;
    faceAutoLockedRef.current = false;
    palmAutoLockedRef.current = false;
    faceStableBufferRef.current = [];
    palmStableBufferRef.current = [];
    nearPalmLineBufferRef.current = [];
    scanStartedAtRef.current = performance.now();
    setFaceStableCount(0);
    setPalmStableCount(0);
    setAutoCaptureTimedOut(false);
    setCapturePhase('detecting_target');
    setPhaseMessage(
      activeModality === 'face'
        ? '화면에서 얼굴이 자리 잡는지 확인하고 있습니다.'
        : '화면에서 손바닥과 손금 흐름이 자리 잡는지 확인하고 있습니다.'
    );

    if (activeModality === 'face') {
      setFaceStatus('SCANNING');
    } else {
      setPalmStatus('SCANNING');
      setPalmGuideText(
        sanitizePalmCopy(
          palmStageRef.current === 'near'
            ? NEAR_STAGE_PALM_GUIDE_MESSAGE
            : INITIAL_PALM_GUIDE_MESSAGE,
          '손바닥의 결이 잘 보이도록 자연스럽게 펼쳐 주세요.'
        )
      );
    }

    (async () => {
      if (activeModality === 'face') {
        try {
          await getFaceLandmarker();
          if (cancelled || faceAutoLockedRef.current) return;
          setModelReady(true);
        } catch {
          if (!cancelled) {
            setGuideStatus({
              detected: false,
              landmarkCount: 0,
              statusLevel: 'warning',
              guideMessage:
                '얼굴 인식 준비에 시간이 걸리고 있습니다. 잠시 뒤 다시 시도하거나 현재 상태로 바로 살펴볼 수 있습니다.',
              rollDeg: 0,
              yawRatio: 0,
              faceWidthRatio: 0,
            });
          }
        }
      }

      const tick = (now: number) => {
        if (cancelled) return;

        if (now - scanStartedAtRef.current >= AUTO_CAPTURE_TIMEOUT_MS) {
          setAutoCaptureTimedOut(true);
          if (activeModality === 'face') {
            faceStableBufferRef.current = [];
            setFaceStableCount(0);
            setFaceStatus('TIMEOUT');
            setPhaseMessage(
              '얼굴 포착 시간이 길어졌습니다. 다시 시도하거나 현재 상태로 진행할 수 있습니다.'
            );
            setGuideStatus((prev) => ({
              ...prev,
              statusLevel: 'warning',
              guideMessage:
                '정면 안내가 아직 맞춰지지 않았습니다. 아래 버튼으로 현재 흐름으로 분석하거나 다시 시도해 주세요.',
            }));
          } else {
            palmStableBufferRef.current = [];
            nearPalmLineBufferRef.current = [];
            setPalmStableCount(0);
            setPalmStatus('TIMEOUT');
            setPhaseMessage(
              '손금 포착 시간이 길어졌습니다. 다시 시도하거나 현재 상태로 진행할 수 있습니다.'
            );
            setPalmGuideText(
              '손금 흐름 포착이 아직 이어지지 않았습니다. 아래 버튼으로 현재 흐름으로 분석하거나 다시 시도해 주세요.'
            );
          }
          return;
        }

        const videoEl = videoRef.current;
        if (videoEl && videoEl.readyState >= 2) {
          if (activeModality === 'face' && !faceAutoLockedRef.current) {
            const detected = detect478LandmarksFromVideo(videoEl, now);
            if (detected && detected.length > 0) {
              latestFaceLandmarksRef.current = detected;
            }

            const nextGuide = evaluateRealtimeCameraGuide(
              detected ?? latestFaceLandmarksRef.current
            );
            setGuideStatus({
              ...nextGuide,
              guideMessage: sanitizePalmCopy(
                nextGuide.guideMessage,
                '정면을 향해 편안하게 바라봐 주세요.'
              ),
            });

            if (nextGuide.detected) {
              setCapturePhase('target_confirmed');
              setPhaseMessage('얼굴이 확인되었습니다. 관상 특징점을 추출 중입니다.');
            }

            if (isFaceReadyForAutoCapture(detected, nextGuide)) {
              setCapturePhase('extracting_features');
              faceStableBufferRef.current.push(detected);
              const nextCount = faceStableBufferRef.current.length;
              setFaceStableCount(nextCount);
              setPhaseMessage(
                `얼굴 특징점 추출 중 (${nextCount}/${REQUIRED_STABLE_FRAMES} 프레임 안정화)`
              );

              if (
                nextCount >= REQUIRED_STABLE_FRAMES &&
                isFaceReadyForAutoCapture(detected, nextGuide)
              ) {
                faceAutoLockedRef.current = true;
                if (rafIdRef.current !== null) {
                  cancelAnimationFrame(rafIdRef.current);
                  rafIdRef.current = null;
                }
                const aggregated = average478Landmarks(faceStableBufferRef.current);
                faceStableBufferRef.current = [];
                void finalizeFaceAutoCapture(aggregated);
                return;
              }
            } else {
              faceStableBufferRef.current = [];
              setFaceStableCount(0);
            }
          }

          if (activeModality === 'palm' && !palmAutoLockedRef.current) {
            const currentStage = palmStageRef.current;
            const palmFrame = detectPalmFrameFromVideo(videoEl, currentStage);
            latestPalmFrameRef.current = palmFrame;
            setPalmReadyFrame(palmFrame.ready);
            setPalmGuideText(
              sanitizePalmCopy(
                palmFrame.message,
                '손바닥을 카메라 앞에 자연스럽게 펼쳐 주세요.'
              )
            );

            if (palmFrame.landmarks21 && palmFrame.landmarks21.length > 0) {
              setCapturePhase('target_confirmed');
              setPhaseMessage(
                currentStage === 'far'
                  ? '손바닥이 확인되었습니다. 전체 손금 흐름을 추출 중입니다.'
                  : '손금이 확인되었습니다. 세부 손금 특징점을 추출 중입니다.'
              );
            }

            if (palmFrame.ready) {
              setCapturePhase('extracting_features');
              if (currentStage === 'far') {
                palmStableBufferRef.current.push({
                  landmarks21: palmFrame.landmarks21,
                  lines: palmFrame.lines,
                  palmScaleRatio: palmFrame.palmScaleRatio,
                });
                const nextCount = palmStableBufferRef.current.length;
                setPalmStableCount(nextCount);
                setPhaseMessage(
                  `손바닥 전체 흐름 추출 중 (${nextCount}/${REQUIRED_STABLE_FRAMES})`
                );

                if (nextCount >= REQUIRED_STABLE_FRAMES) {
                  const averagedFarJoints = averagePalmFrames(
                    palmStableBufferRef.current
                  ).landmarks21;
                  farPalmJointsBufferRef.current = [averagedFarJoints];
                  palmStableBufferRef.current = [];
                  setPalmStableCount(0);

                  palmStageRef.current = 'near';
                  setPalmStage('near');
                  setPalmReadyFrame(false);
                  setPhaseMessage(
                    '손바닥 전체 흐름이 확인되었습니다. 가까이 대서 주요 손금을 추출해 주세요.'
                  );
                  setPalmGuideText(
                    sanitizePalmCopy(
                      NEAR_STAGE_PALM_GUIDE_MESSAGE,
                      '손바닥 안쪽 선이 잘 보이도록 조금 더 가까이 보여주세요.'
                    )
                  );
                }
              } else {
                nearPalmLineBufferRef.current.push({
                  landmarks21: palmFrame.landmarks21,
                  lines: palmFrame.lines,
                  palmScaleRatio: palmFrame.palmScaleRatio,
                });
                const nextCount = nearPalmLineBufferRef.current.length;
                setPalmStableCount(nextCount);
                setPhaseMessage(
                  `주요 손금 특징점 추출 중 (${nextCount}/${REQUIRED_STABLE_FRAMES})`
                );

                if (nextCount >= REQUIRED_STABLE_FRAMES) {
                  palmAutoLockedRef.current = true;
                  if (rafIdRef.current !== null) {
                    cancelAnimationFrame(rafIdRef.current);
                    rafIdRef.current = null;
                  }

                  const nearAggregated = averagePalmFrames(
                    nearPalmLineBufferRef.current
                  );
                  const savedFarJoints = farPalmJointsBufferRef.current[0];

                  const mergedPayload: PalmCapturePayload = {
                    landmarks21:
                      savedFarJoints && savedFarJoints.length === 21
                        ? savedFarJoints
                        : nearAggregated.landmarks21,
                    lines: nearAggregated.lines,
                    palmScaleRatio: nearAggregated.palmScaleRatio,
                    sampledFrameCount:
                      REQUIRED_STABLE_FRAMES + nearPalmLineBufferRef.current.length,
                  };

                  palmStableBufferRef.current = [];
                  nearPalmLineBufferRef.current = [];
                  farPalmJointsBufferRef.current = [];
                  void finalizePalmAutoCapture(mergedPayload);
                  return;
                }
              }
            } else {
              if (currentStage === 'far') {
                palmStableBufferRef.current = [];
              } else {
                nearPalmLineBufferRef.current = [];
              }
              setPalmStableCount(0);
            }
          }
        }

        rafIdRef.current = requestAnimationFrame(tick);
      };

      rafIdRef.current = requestAnimationFrame(tick);
    })();

    return () => {
      cancelled = true;
      if (rafIdRef.current !== null) {
        cancelAnimationFrame(rafIdRef.current);
        rafIdRef.current = null;
      }
    };
  }, [
    menuStep,
    activeModality,
    isCameraActive,
    isAnalyzing,
    videoRef,
    finalizeFaceAutoCapture,
    finalizePalmAutoCapture,
  ]);

  const handleChangeCondition = useCallback((condition: DailyCondition) => {
    setFeatures((prev) => ({ ...prev, condition }));
  }, []);

  const handleSelectModality = useCallback(
    (nextModality: CaptureModality) => {
      destroyRawFrame();
      faceStableBufferRef.current = [];
      setFaceStableCount(0);
      setAutoCaptureTimedOut(false);
      resetPalmStageBuffers(INITIAL_PALM_GUIDE_MESSAGE);
      setActiveModality(nextModality);
      setCapturePhase('idle');
      setPhaseMessage(
        nextModality === 'face'
          ? '얼굴 관상 포착이 선택되었습니다. 카메라를 켜서 얼굴을 맞춰 주세요.'
          : '손금 보기 포착이 선택되었습니다. 카메라를 켜서 손바닥을 보여주세요.'
      );
    },
    [destroyRawFrame, resetPalmStageBuffers]
  );

  const handleStartNextModality = useCallback(
    (nextModality: CaptureModality) => {
      handleSelectModality(nextModality);
      onNavigateStep('capture');
      void startCamera();
    },
    [handleSelectModality, onNavigateStep, startCamera]
  );

  const handleManualFallbackAnalyze = useCallback(async () => {
    if (activeModality === 'face') {
      const videoEl = videoRef.current;
      let captured =
        faceStableBufferRef.current.length > 0
          ? average478Landmarks(faceStableBufferRef.current)
          : latestFaceLandmarksRef.current;

      if (!captured && videoEl && modelReady) {
        captured = detect478LandmarksFromVideo(videoEl, performance.now());
      }
      if (!captured || captured.length === 0) {
        captured = buildFallback478Landmarks(features);
      }

      faceAutoLockedRef.current = true;
      await finalizeFaceAutoCapture(captured);
      return;
    }

    const partialFrames =
      nearPalmLineBufferRef.current.length > 0
        ? nearPalmLineBufferRef.current
        : palmStableBufferRef.current;
    const fallbackPalm = buildFallbackPalmPayload(
      farPalmJointsBufferRef.current[0],
      partialFrames
    );

    palmAutoLockedRef.current = true;
    await finalizePalmAutoCapture(fallbackPalm);
  }, [
    activeModality,
    features,
    finalizeFaceAutoCapture,
    finalizePalmAutoCapture,
    modelReady,
    videoRef,
  ]);

  const handleRetryAutoScan = useCallback(() => {
    setAutoCaptureTimedOut(false);
    faceStableBufferRef.current = [];
    setFaceStableCount(0);
    resetPalmStageBuffers(INITIAL_PALM_GUIDE_MESSAGE);
    faceAutoLockedRef.current = false;
    palmAutoLockedRef.current = false;
    setCapturePhase('detecting_target');
    void startCamera();
  }, [resetPalmStageBuffers, startCamera]);

  const clearCapturedSession = useCallback(
      (nextCondition: DailyCondition, nextPhaseMessage: string) => {
        destroyRawFrame();
        setActiveModality('face');
        setFeatures({ ...DEFAULT_FEATURES, marks: [], condition: nextCondition });
        setFaceLandmarks478(null);
        latestFaceLandmarksRef.current = null;
        faceStableBufferRef.current = [];
        faceAutoLockedRef.current = false;
        palmAutoLockedRef.current = false;
        setFaceStableCount(0);
        setFaceStatus('IDLE');
        setPalmStatus('IDLE');
        setPalmCaptureData(null);
        setPalmReading(null);
        setFaceRawDisposed(false);
        setPalmRawDisposed(false);
        setAutoCaptureTimedOut(false);
        setLastCapturedModality(null);
        onResetFeedback();
        setPhaseMessage(nextPhaseMessage);
        setGuideStatus(INITIAL_FACE_GUIDE);
        resetPalmStageBuffers(INITIAL_PALM_GUIDE_MESSAGE);
        setIntegratedReading(null);
        setServerCharacter(null);
        setServerReport(null);
        setAnalysisMeta({
          llmUsed: false,
          cacheRefreshed: false,
          engineLabel: '관상 성향 풀이',
          landmarkCountSent: 0,
          derivedTags: [],
        });
        setPalmResponseMeta({
          isFallback: false,
          isCached: false,
          moduleName: 'palm-api',
        });
      },
      [destroyRawFrame, onResetFeedback, resetPalmStageBuffers]
    );

    const handleResetDefaults = useCallback(() => {
      clearCapturedSession(
        DEFAULT_FEATURES.condition,
        '기분을 선택하면 바로 특이점 추출 단계로 넘어갑니다.'
      );
      setCapturePhase('idle');
    }, [clearCapturedSession]);

    const handleSelectConditionAndStart = useCallback(
      (nextCondition: DailyCondition) => {
        clearCapturedSession(
          nextCondition,
          '선택하신 기분 결을 반영해 얼굴 특이점을 추출합니다.'
        );
        setActiveModality('face');
        setCapturePhase('detecting_target');
        onNavigateStep('capture');
        void startCamera();
      },
      [clearCapturedSession, onNavigateStep, startCamera]
    );

  const showTimeoutActions =
    autoCaptureTimedOut ||
    (activeModality === 'face' ? faceStatus === 'TIMEOUT' : palmStatus === 'TIMEOUT');

  return {
    activeModality,
    lastCapturedModality,
    capturePhase,
    phaseMessage,
    features,
    handleChangeCondition,
    faceStatus,
    faceLandmarks478,
    faceRawDisposed,
    isAnalyzing,
    integratedReading,
    palmStage,
    palmStatus,
    palmCaptureData,
    palmReading,
    palmRawDisposed,
    palmGuideText,
    palmReadyFrame,
    activeFaceReport,
    characterProfile,
    foundationOriginBadge,
    engineLabel: analysisMeta.engineLabel,
    hasFaceResult,
    hasPalmResult,
    hasAnyCapturedResult,
    activeFaceGuide: isCameraActive ? guideStatus : INITIAL_FACE_GUIDE,
    activeFaceCount: isCameraActive ? faceStableCount : 0,
    activePalmCount: isCameraActive ? palmStableCount : 0,
    latestFaceLandmarks: latestFaceLandmarksRef.current,
    latestPalmFrame: latestPalmFrameRef.current,
    showTimeoutActions,
    handleSelectModality,
    handleStartNextModality,
    handleManualFallbackAnalyze,
    handleRetryAutoScan,
    handleResetDefaults,
    handleSelectConditionAndStart,
  };
}