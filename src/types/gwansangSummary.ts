import type {
  IntegratedReadingResult,
  RecentPalmSummary,
} from './gwansangFeedback';

export interface LatestFaceSummary {
  id: string;
  createdAt: string;
  estimatedAgeGroup: string;
  overallHarmony: number;
  scores: {
    wealth: number;
    leadership: number;
    relationship: number;
  };
  derivedTags: string[];
  llmUsed: boolean;
}

export interface GwansangSummaryResponse {
  ok: boolean;
  storage: string;
  latestFace: LatestFaceSummary | null;
  recentPalmSummary: RecentPalmSummary;
  integratedSummary: IntegratedReadingResult | null;
  counts: {
    analysisLogs: number;
    palmAnalysisLogs: number;
    feedbackLogs: number;
  };
}