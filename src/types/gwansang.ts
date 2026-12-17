export type FaceZone = 'forehead' | 'nose' | 'cheek' | 'chin' | 'ear';
export type FaceMarkKind = 'mole' | 'scar';
export type DailyCondition = 'energized' | 'normal' | 'tired';
export type EarHeightLevel = 'high' | 'aligned' | 'low';
export type EarlobeType = 'thick' | 'medium' | 'thin';

export type AgeGroupEstimate =
  | '10대 후반~20대 초'
  | '20대 중반~30대 초'
  | '30대 중반~40대 초'
  | '40대 중반~50대'
  | '60대 이상';

export interface EarFeatures {
  /** 눈·눈썹 기준 귀의 상대 높이 ('high': 높음, 'aligned': 균형, 'low': 낮음) */
  heightLevel: EarHeightLevel;
  /** 얼굴 세로 길이 대비 귀 길이 비율 (보통 0.25~0.38) */
  sizeRatio: number;
  /** 머리 옆선에서 귀가 바깥으로 벌어진 정도 (0~1) */
  protrusionIndex: number;
  /** 귓불 두께·형태 */
  lobeType: EarlobeType;
  /** 좌우 귀 위치·크기 균형도 (0~1, 1에 가까울수록 대칭) */
  symmetryScore: number;
}

export interface WrinkleBreakdown {
  /** 이마 가로주름 지수 (0~1) */
  forehead: number;
  /** 미간 세로주름 지수 (0~1) */
  glabella: number;
  /** 눈가 잔주름 지수 (0~1) */
  crowFeet: number;
  /** 팔자주름 지수 (0~1) */
  nasolabial: number;
}

export interface AgeEstimationFeatures {
  /** 부위별 주름 집계 지수 (0~1) */
  wrinkleIndex?: number;
  /** 부위별 세부 주름 지수 */
  wrinkleBreakdown?: WrinkleBreakdown;
  /** 중안부 대비 하안부 세로 비율 */
  lowerFaceRatio?: number;
  /** 입술 볼륨·구각 변화 지수 (0~1) */
  lipVolumeIndex?: number;
}

export interface FaceMark {
  id: string;
  zone: FaceZone;
  kind: FaceMarkKind;
  label: string;
  /** 정규화 X 좌표 (0~1, 얼굴 좌측 0 ~ 우측 1) */
  x?: number;
  /** 정규화 Y 좌표 (0~1, 얼굴 상단 0 ~ 하단 1) */
  y?: number;
  /** 마커 상대 크기 비율 (0.01~0.10, 기본값 0.03) */
  sizeRatio?: number;
}

export interface HarmonyMetrics {
  /** 삼정(상·중·하정) 균형 점수 (0~100) */
  samjeongBalance: number;
  /** 좌우 특징점 대칭 점수 (0~100) */
  leftRightSymmetry: number;
  /** 이목구비·귀 전체 조화 점수 (0~100) */
  overallHarmony: number;
}

export interface FaceFeatureVector {
  samjeongRatio: [number, number, number];
  eyeSlantAngle: number;
  glabellaRatio: number;
  noseWidthRatio: number;
  mouthCornerAngle: number;
  jawWidthRatio: number;
  marks: FaceMark[];
  condition: DailyCondition;
  earFeatures?: EarFeatures;
  ageFeatures?: AgeEstimationFeatures;
}

export interface CharacterProfile {
  title: string;
  faceShape: 'round' | 'oval' | 'square';
  eyeStyle: 'upward' | 'soft' | 'sharp';
  browStyle: 'arch' | 'straight';
  noseStyle: 'prominent' | 'balanced';
  mouthStyle: 'smile' | 'calm';
  skinColor: string;
  hairColor: string;
  marks: FaceMark[];
  tags: string[];
  cacheKey?: string;
  imageUrl?: string;
}

export interface ScoreBreakdown {
  wealth: string[];
  leadership: string[];
  relationship: string[];
}

export interface GwansangResult {
  archetype: string;
  headline: string;
  estimatedAgeGroup: AgeGroupEstimate;
  ageEstimationNote: string;
  harmonyMetrics: HarmonyMetrics;
  dailyFocus: {
    dateLabel: string;
    themeTitle: string;
    message: string;
    caution: string;
  };
  scores: {
    wealth: number;
    leadership: number;
    relationship: number;
  };
  scoreBreakdown: ScoreBreakdown;
  samjeongText: string;
  ogwanText: string;
  earText: string;
  harmonyText: string;
  marksText: string;
  remedyText: string;
  keywords: string[];
}

export interface FeedbackRecord {
  accuracy: number;
  selectedKeywords: string[];
  submittedAt: string;
}

export interface PalmPoint {
  x: number;
  y: number;
  z?: number;
  conf?: number;
}

export interface PalmLinesData {
  lifeLine: PalmPoint[];
  headLine: PalmPoint[];
  heartLine: PalmPoint[];
}

export interface PalmCapturePayload {
  landmarks21: PalmPoint[];
  lines: PalmLinesData;
  palmScaleRatio: number;
  sampledFrameCount: number;
}

export interface PalmReadingResult {
  headline: string;
  archetypeBadge?: string;
  summary: string;
  lifeLineNote?: string;
  headLineNote?: string;
  heartLineNote?: string;
  mountNote?: string;
  handComparisonNote?: string;
  keywords: string[];
  score: number;
  source: 'server' | 'fallback';
}

export interface IntegratedReadingResult {
  hasBothModalities: boolean;
  synergyScore: number;
  summary: string;
  faceInsight: string;
  palmInsight: string;
  keywords: string[];
}