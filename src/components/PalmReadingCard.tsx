import React, { useMemo } from 'react';
import {
  buildDiverseReadingProfile,
  type UserMoodState,
} from '../engine/personalityVarietyEngine';
import type { PalmCardStyles, PalmReadingLike } from '../types/palmReading';
import { sanitizePalmCopy } from '../utils/palmTextSanitizer';
import type { PalmLineTabId } from './PalmLinesTabSection';

export interface PalmReadingCardProps {
  reading: PalmReadingLike | null;
  styles?: PalmCardStyles;
  loading?: boolean;
  mood?: UserMoodState;
  selectedFeedbackKeywords?: string[];
  feedbackAccuracy?: number;
  onSelectLineTab?: (tab: PalmLineTabId) => void;
}

function cleanNarrativeFragment(
  raw: string | null | undefined,
  fallback: string
): string {
  const safeInput = typeof raw === 'string' ? raw : undefined;
  const text = sanitizePalmCopy(safeInput, fallback).trim();
  return text
    .replace(/^(생명선|두뇌선|감정선|손바닥 언덕|조합 결)\s*[:·-]\s*/i, '')
    .replace(/\s*\(([^)]+)\)\s*/g, ' $1 ')
    .replace(/\s+/g, ' ')
    .trim();
}

function dedupeSentences(text: string): string {
  const parts = text
    .split(/(?<=[.!?。])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);
  const seen = new Set<string>();
  const unique: string[] = [];
  for (const part of parts) {
    const normalized = part.replace(/\s+/g, '');
    if (!seen.has(normalized)) {
      seen.add(normalized);
      unique.push(part);
    }
  }
  return unique.join(' ');
}

export const PalmReadingCard: React.FC<PalmReadingCardProps> = ({
  reading,
  loading = false,
  mood = 'normal',
  selectedFeedbackKeywords = [],
  feedbackAccuracy,
}) => {
  const profile = useMemo(() => {
    if (!reading) return null;
    return buildDiverseReadingProfile({
      reading,
      mood,
      selectedFeedbackKeywords,
      feedbackAccuracy,
    });
  }, [reading, mood, selectedFeedbackKeywords, feedbackAccuracy]);

  if (loading) {
    return (
      <section aria-label="손금 풀이 준비 중" className="gp-card">
        <p className="gp-reading-panel__para">
          손금의 흐름을 차분히 살피고 있습니다...
        </p>
      </section>
    );
  }

  if (!reading || !profile) return null;

  const opening = dedupeSentences(
    cleanNarrativeFragment(
      profile.openingStory || reading.headline,
      '손바닥의 결을 따라가 보면 스스로 속도를 조율하며 중심을 세우는 힘이 읽힙니다.'
    )
  );
  const lifeStory = cleanNarrativeFragment(
    profile.lineStories.life?.story,
    '기초 체력과 생활 호흡을 스스로 조율하는 결이 살아 있습니다.'
  );
  const headStory = cleanNarrativeFragment(
    profile.lineStories.head?.story,
    '복잡한 상황에서도 핵심을 가려 내는 판단 결이 이어집니다.'
  );
  const heartStory = cleanNarrativeFragment(
    profile.lineStories.heart?.story,
    '상대의 감정 온도를 섬세하게 짚어 내며 신뢰를 쌓아 갑니다.'
  );
  const mountStory = cleanNarrativeFragment(
    profile.lineStories.mount?.story,
    '새 기회와 내실 다지기를 오가는 유연한 기운이 함께 흐릅니다.'
  );
  const comboStory = cleanNarrativeFragment(
    profile.lineStories.combo?.story,
    '타고난 기질과 일상의 습관이 만나 나만의 실행 리듬을 만듭니다.'
  );
  const rhythmNote = dedupeSentences(
    cleanNarrativeFragment(
      profile.todayRhythmGuide,
      '무리한 속도보다 나에게 맞는 템포를 지킬 때 하루의 호흡이 가장 편안해집니다.'
    )
  );

  const linesParagraph = dedupeSentences(
    `생활 호흡에서는 ${lifeStory} 판단 흐름에서는 ${headStory} 관계 결에서는 ${heartStory}`
  );
  const mountParagraph = dedupeSentences(
    `손바닥 전체의 기운에서는 ${mountStory} 여기에 ${comboStory}`
  );

  return (
    <section aria-label="손금 풀이" className="gp-card">
      <div className="gp-card__header">
        <div>
          <span className="gp-eyebrow gp-eyebrow--palm">손금 풀이</span>
          <h3 className="gp-card__title">
            {sanitizePalmCopy(profile.archetypeTitle, '손금 성향 결')}
          </h3>
        </div>

        <span className="gp-badge gp-badge--palm">
          {sanitizePalmCopy(profile.vibeBadge, '결 분석 완료')}
        </span>
      </div>

      <div className="gp-reading-panel">
        <p className="gp-reading-panel__lead">{opening}</p>
        <p className="gp-reading-panel__para">{linesParagraph}</p>
        <p className="gp-reading-panel__para">{mountParagraph}</p>
        <p className="gp-reading-panel__closing">{rhythmNote}</p>
      </div>

      {profile.signatureKeywords.length > 0 && (
        <div className="gp-chip-list">
          {profile.signatureKeywords.map((kw) => (
            <span key={kw} className="gp-chip">
              #{sanitizePalmCopy(kw)}
            </span>
          ))}
        </div>
      )}
    </section>
  );
};