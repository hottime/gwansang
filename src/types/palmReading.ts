import type React from 'react';

export type PalmExtensionLevel = 'compact' | 'balanced' | 'open';
export type PalmHeadLifeRelation = 'joined' | 'separated';

export interface PalmGeometryMetrics {
  fingerExtensionRatio: number;
  lifeLengthRatio: number;
  headLengthRatio: number;
  heartLengthRatio: number;
  headLifeStartGap: number;
  headToLifeRatio: number;
  heartToHeadRatio: number;
  extensionLevel: PalmExtensionLevel;
  headLifeRelation: PalmHeadLifeRelation;
}

export interface IntegratedReadingResult {
  hasBothModalities?: boolean;
  synergyScore?: number;
  summary: string;
  faceInsight?: string;
  palmInsight?: string;
  keywords?: string[];
}

export interface PalmCardStyles {
  cardStyle?: React.CSSProperties;
  badgeStyle?: React.CSSProperties;
  subBadgeStyle?: React.CSSProperties;
  chipStyle?: React.CSSProperties;
}

export interface PalmReadingLike {
  geometry?: PalmGeometryMetrics;
  headline: string;
  archetypeBadge?: string;
  summary: string;
  lifeLineNote?: string;
  headLineNote?: string;
  heartLineNote?: string;
  mountNote?: string;
  handComparisonNote?: string;
  keywords?: string[];
  score?: number;
  integrated?: IntegratedReadingResult | null;
}

export type PalmReadingResult = PalmReadingLike;
export type PalmAnalyzeResponse = PalmReadingLike;