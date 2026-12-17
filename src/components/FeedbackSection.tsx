import type React from 'react';
import { useEffect, useRef, type Dispatch, type SetStateAction } from 'react';
import type {
  FeedbackRecord,
  GwansangFeedbackResponse,
} from '../types/gwansangFeedback';
import { FeedbackPalmIntegratedSummary } from './FeedbackPalmIntegratedSummary';

export interface FeedbackSectionStyles {
  card?: React.CSSProperties;
  cardStyle?: React.CSSProperties;
  section?: React.CSSProperties;
  title?: React.CSSProperties;
  sectionTitle?: React.CSSProperties;
  label?: React.CSSProperties;
  rangeInput?: React.CSSProperties;
  slider?: React.CSSProperties;
  chip?: React.CSSProperties;
  chipStyle?: React.CSSProperties;
  keywordChip?: React.CSSProperties;
  activeChip?: React.CSSProperties;
  activeChipStyle?: React.CSSProperties;
  keywordChipActive?: React.CSSProperties;
  primaryButton?: React.CSSProperties;
  primaryButtonStyle?: React.CSSProperties;
  submitButton?: React.CSSProperties;
  secondaryButton?: React.CSSProperties;
  secondaryButtonStyle?: React.CSSProperties;
  reconfigureButton?: React.CSSProperties;
  summaryCard?: React.CSSProperties;
  summaryCardStyle?: React.CSSProperties;
  feedbackSummaryCard?: React.CSSProperties;
  [key: string]: React.CSSProperties | undefined;
}

export interface FeedbackSectionProps {
  accuracy: number;
  onChangeAccuracy: Dispatch<SetStateAction<number>>;
  keywords: string[];
  selectedKeywords: string[];
  onToggleKeyword: (kw: string) => void;
  onReconfigure: () => void;
  feedbackSubmitted: FeedbackRecord | null;
  onSubmitFeedback: () => Promise<unknown> | void;
  styles?: FeedbackSectionStyles;
  submitting?: boolean;
  errorMessage?: string | null;
  autoScrollOnSubmit?: boolean;
}

function toFeedbackSummaryResponse(
  record: FeedbackRecord | null
): GwansangFeedbackResponse | null {
  if (!record) return null;
  if (
    record.ok &&
    record.learnedWeights &&
    typeof record.totalFeedbackLogs === 'number'
  ) {
    return record as GwansangFeedbackResponse;
  }

  return {
    ok: true,
    storage: record.storage ?? 'backend/data/gwansang-store.json',
    bucketKey: record.bucketKey ?? 'current-session',
    learnedWeights: record.learnedWeights ?? {
      wealthDelta: 0,
      leadershipDelta: 0,
      relationshipDelta: 0,
      sampleCount: 1,
      accuracySum: record.accuracy ?? 3,
      updatedAt: record.submittedAt ?? new Date().toISOString(),
    },
    totalFeedbackLogs: record.totalFeedbackLogs ?? 1,
    recentPalmSummary: record.recentPalmSummary,
    integratedSummary: record.integratedSummary ?? null,
  };
}

export const FeedbackSection: React.FC<FeedbackSectionProps> = ({
  accuracy,
  onChangeAccuracy,
  keywords,
  selectedKeywords,
  onToggleKeyword,
  onReconfigure,
  feedbackSubmitted,
  onSubmitFeedback,
  styles,
  submitting = false,
  errorMessage = null,
  autoScrollOnSubmit = true,
}) => {
  const sectionRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!autoScrollOnSubmit || !feedbackSubmitted) return;

    const rafId = window.requestAnimationFrame(() => {
      sectionRef.current?.scrollIntoView({
        behavior: 'smooth',
        block: 'nearest',
      });
    });

    return () => {
      window.cancelAnimationFrame(rafId);
    };
  }, [autoScrollOnSubmit, feedbackSubmitted]);

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await onSubmitFeedback();
  };

  const summaryResponse = toFeedbackSummaryResponse(feedbackSubmitted);
  const rootStyle = styles?.cardStyle ?? styles?.card ?? styles?.section;
  const titleStyle = styles?.title ?? styles?.sectionTitle;
  const sliderStyle = styles?.rangeInput ?? styles?.slider;
  const baseChipStyle = styles?.keywordChip ?? styles?.chipStyle ?? styles?.chip;
  const activeChipStyle =
    styles?.keywordChipActive ?? styles?.activeChipStyle ?? styles?.activeChip;
  const submitStyle =
    styles?.submitButton ?? styles?.primaryButtonStyle ?? styles?.primaryButton;
  const reconfigureStyle =
    styles?.reconfigureButton ??
    styles?.secondaryButtonStyle ??
    styles?.secondaryButton;

  return (
    <div
      ref={sectionRef}
      style={{
        borderRadius: 16,
        padding: 16,
        backgroundColor: '#ffffff',
        border: '1px solid #e2e8f0',
        display: 'flex',
        flexDirection: 'column',
        gap: 12,
        ...rootStyle,
      }}
    >
      <form
        onSubmit={handleFormSubmit}
        style={{ display: 'flex', flexDirection: 'column', gap: 12 }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 8,
          }}
        >
          <h3
            style={{
              margin: 0,
              fontSize: 15,
              fontWeight: 700,
              color: '#0f172a',
              ...titleStyle,
            }}
          >
            7. 일치도 피드백
          </h3>
          <span
            style={{
              fontSize: 12,
              fontWeight: 700,
              color: '#b45309',
              ...styles?.label,
            }}
          >
            일치도 {accuracy} / 5점
          </span>
        </div>

        <input
          type="range"
          min={1}
          max={5}
          step={1}
          value={accuracy}
          onChange={(e) => onChangeAccuracy(Number(e.target.value))}
          style={{
            width: '100%',
            cursor: 'pointer',
            ...sliderStyle,
          }}
        />

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
          {keywords.map((kw) => {
            const isSelected = selectedKeywords.includes(kw);
            return (
              <button
                key={kw}
                type="button"
                onClick={() => onToggleKeyword(kw)}
                style={{
                  borderRadius: 999,
                  padding: '5px 12px',
                  fontSize: 12,
                  fontWeight: 600,
                  cursor: 'pointer',
                  border: '1px solid #cbd5e1',
                  backgroundColor: isSelected ? '#0f172a' : '#f8fafc',
                  color: isSelected ? '#ffffff' : '#334155',
                  ...baseChipStyle,
                  ...(isSelected ? activeChipStyle : undefined),
                }}
              >
                {kw}
              </button>
            );
          })}
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          <button
            type="submit"
            disabled={submitting}
            style={{
              flex: 1,
              minWidth: 160,
              borderRadius: 12,
              padding: '10px 14px',
              fontSize: 13,
              fontWeight: 700,
              backgroundColor: '#d97706',
              color: '#ffffff',
              border: 'none',
              cursor: submitting ? 'not-allowed' : 'pointer',
              opacity: submitting ? 0.65 : 1,
              ...submitStyle,
            }}
          >
            {submitting ? '피드백 반영 중...' : '피드백 제출 및 통합 요약 보기'}
          </button>

          <button
            type="button"
            onClick={onReconfigure}
            style={{
              borderRadius: 12,
              padding: '10px 14px',
              fontSize: 12,
              fontWeight: 600,
              backgroundColor: '#f1f5f9',
              color: '#334155',
              border: '1px solid #cbd5e1',
              cursor: 'pointer',
              ...reconfigureStyle,
            }}
          >
            조건 다시 설정
          </button>
        </div>
      </form>

      {errorMessage && (
        <p
          style={{
            margin: 0,
            borderRadius: 10,
            padding: '8px 12px',
            fontSize: 12,
            fontWeight: 600,
            backgroundColor: '#fef2f2',
            color: '#b91c1c',
          }}
        >
          {errorMessage}
        </p>
      )}

      <FeedbackPalmIntegratedSummary
        feedbackResult={summaryResponse}
        styles={styles}
        autoFocusOnSubmit={autoScrollOnSubmit}
      />
    </div>
  );
};