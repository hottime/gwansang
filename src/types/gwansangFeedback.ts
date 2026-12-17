export type DailyCondition = 'energized' | 'normal' | 'tired';
export type PalmExtensionLevel = 'compact' | 'balanced' | 'open';
export type PalmHeadLifeRelation = 'joined' | 'separated';

export interface LearnedBucketWeights {
  wealthDelta: number;
  leadershipDelta: number;
  relationshipDelta: number;
  sampleCount: number;
  accuracySum: number;
  updatedAt: string;
}

export interface RecentPalmSummary {
  hasPalmHistory: boolean;
  latestPalm: {
    id: string;
    createdAt: string;
    condition: DailyCondition;
    jointCount: number;
    palmScaleRatio: number;
    sampledFrameCount: number;
    score: number;
    headline: string;
    summary: string;
    extensionLevel: PalmExtensionLevel;
    headLifeRelation: PalmHeadLifeRelation;
    llmUsed: boolean;
  } | null;
  totalPalmLogs: number;
}

export interface IntegratedReadingResult {
  hasBothModalities: boolean;
  synergyScore: number;
  summary: string;
  faceInsight: string;
  palmInsight: string;
  keywords: string[];
}

export interface FeedbackRecord extends Partial<GwansangFeedbackResponse> {
  id?: string;
  submittedAt?: string;
  accuracy?: number;
  selectedKeywords?: string[];
}

export interface GwansangFeedbackResponse {
  ok: boolean;
  storage: string;
  bucketKey: string;
  learnedWeights: LearnedBucketWeights;
  totalFeedbackLogs: number;
  recentPalmSummary?: RecentPalmSummary;
  integratedSummary?: IntegratedReadingResult | null;
}