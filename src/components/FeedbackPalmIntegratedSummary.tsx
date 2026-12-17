import React, { useEffect, useRef } from 'react';
import type {
  GwansangFeedbackResponse,
  PalmExtensionLevel,
  PalmHeadLifeRelation,
} from '../types/gwansangFeedback';

export interface FeedbackSummaryStyles {
  cardStyle?: React.CSSProperties;
  summaryCardStyle?: React.CSSProperties;
  summaryCard?: React.CSSProperties;
  badgeStyle?: React.CSSProperties;
  chipStyle?: React.CSSProperties;
  [key: string]: React.CSSProperties | undefined;
}

interface FeedbackPalmIntegratedSummaryProps {
  feedbackResult: GwansangFeedbackResponse | null;
  styles?: FeedbackSummaryStyles;
  autoFocusOnSubmit?: boolean;
}

function formatExtensionBadge(level: PalmExtensionLevel): string {
  if (level === 'open') return '활발한 개방감';
  if (level === 'compact') return '신중한 응축력';
  return '균형 잡힌 펴짐';
}

function formatRelationBadge(relation: PalmHeadLifeRelation): string {
  return relation === 'separated' ? '독립적 판단 결' : '연결된 3대선 결';
}

function formatSignedNumber(value: number): string {
  return value >= 0 ? `+${value}` : `${value}`;
}

function formatDateTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleString('ko-KR', {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export const FeedbackPalmIntegratedSummary: React.FC<
  FeedbackPalmIntegratedSummaryProps
> = ({ feedbackResult, styles, autoFocusOnSubmit = true }) => {
  const summarySectionRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!autoFocusOnSubmit || !feedbackResult?.ok) return;

    const rafId = window.requestAnimationFrame(() => {
      const el = summarySectionRef.current;
      if (!el) return;
      el.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      el.focus({ preventScroll: true });
    });

    return () => {
      window.cancelAnimationFrame(rafId);
    };
  }, [autoFocusOnSubmit, feedbackResult]);

  if (!feedbackResult?.ok) return null;

  const {
    bucketKey,
    totalFeedbackLogs,
    learnedWeights,
    recentPalmSummary,
    integratedSummary,
  } = feedbackResult;

  const latestPalm = recentPalmSummary?.latestPalm ?? null;
  const customContainerStyle =
    styles?.summaryCardStyle ?? styles?.summaryCard ?? styles?.cardStyle;

  return (
    <section
      ref={summarySectionRef}
      tabIndex={-1}
      aria-label="7번 일치도 피드백 요약 카드"
      style={{
        marginTop: 8,
        padding: 14,
        borderRadius: 14,
        backgroundColor: '#fffbeb',
        border: '1px solid #fde68a',
        color: '#1e293b',
        display: 'flex',
        flexDirection: 'column',
        gap: 10,
        outline: 'none',
        ...customContainerStyle,
      }}
    >
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 8,
          paddingBottom: 10,
          borderBottom: '1px solid #fde68a',
        }}
      >
        <div>
          <p style={{ margin: 0, fontSize: 12, fontWeight: 700, color: '#92400e' }}>
            피드백 학습 반영 완료
          </p>
          <p style={{ margin: '2px 0 0', fontSize: 11, color: '#475569' }}>
            누적 피드백 {totalFeedbackLogs}건 · 그룹 반영 {learnedWeights.sampleCount}회
          </p>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, fontSize: 11, fontWeight: 600 }}>
          <span
            style={{
              borderRadius: 999,
              padding: '2px 10px',
              backgroundColor: '#ffffff',
              border: '1px solid #fcd34d',
              color: '#1e293b',
              ...styles?.badgeStyle,
            }}
          >
            재물 {formatSignedNumber(learnedWeights.wealthDelta)}
          </span>
          <span
            style={{
              borderRadius: 999,
              padding: '2px 10px',
              backgroundColor: '#ffffff',
              border: '1px solid #fcd34d',
              color: '#1e293b',
              ...styles?.badgeStyle,
            }}
          >
            리더십 {formatSignedNumber(learnedWeights.leadershipDelta)}
          </span>
          <span
            style={{
              borderRadius: 999,
              padding: '2px 10px',
              backgroundColor: '#ffffff',
              border: '1px solid #fcd34d',
              color: '#1e293b',
              ...styles?.badgeStyle,
            }}
          >
            대인 {formatSignedNumber(learnedWeights.relationshipDelta)}
          </span>
        </div>
      </div>

      {latestPalm ? (
        <div
          style={{
            borderRadius: 12,
            padding: 12,
            backgroundColor: '#ffffff',
            border: '1px solid #c7d2fe',
          }}
        >
          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 6,
            }}
          >
            <span style={{ fontSize: 12, fontWeight: 700, color: '#1e1b4b' }}>
              최근 손금 분석 요약 ({latestPalm.score}점)
            </span>
            <span style={{ fontSize: 11, color: '#64748b' }}>
              {formatDateTime(latestPalm.createdAt)} · 총 {recentPalmSummary?.totalPalmLogs ?? 1}회 기록
            </span>
          </div>

          <p style={{ margin: '6px 0 0', fontSize: 13, fontWeight: 700, color: '#0f172a' }}>
            {latestPalm.headline}
          </p>
          <p style={{ margin: '4px 0 0', fontSize: 12, lineHeight: 1.55, color: '#334155' }}>
            {latestPalm.summary}
          </p>

          <div style={{ marginTop: 8, display: 'flex', flexWrap: 'wrap', gap: 6, fontSize: 11 }}>
            <span
              style={{
                borderRadius: 6,
                padding: '2px 8px',
                backgroundColor: '#eef2ff',
                color: '#3730a3',
                fontWeight: 600,
              }}
            >
              {formatExtensionBadge(latestPalm.extensionLevel)}
            </span>
            <span
              style={{
                borderRadius: 6,
                padding: '2px 8px',
                backgroundColor: '#eef2ff',
                color: '#3730a3',
                fontWeight: 600,
              }}
            >
              {formatRelationBadge(latestPalm.headLifeRelation)}
            </span>
            <span
              style={{
                borderRadius: 6,
                padding: '2px 8px',
                backgroundColor: '#f1f5f9',
                color: '#475569',
              }}
            >
              {latestPalm.sampledFrameCount}프레임 기준
            </span>
          </div>
        </div>
      ) : (
        <div
          style={{
            borderRadius: 12,
            padding: 10,
            backgroundColor: '#ffffff',
            border: '1px dashed #cbd5e1',
            fontSize: 12,
            color: '#475569',
          }}
        >
          아직 저장된 손금 분석 이력이 없습니다. 손금 분석을 진행하면 피드백 후 최근 손금 요약도 함께 확인됩니다.
        </div>
      )}

      {integratedSummary && (
        <div
          style={{
            borderRadius: 12,
            padding: 12,
            backgroundColor: '#ffffff',
            border: '1px solid #a7f3d0',
          }}
        >
          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 6,
            }}
          >
            <span style={{ fontSize: 12, fontWeight: 700, color: '#064e3b' }}>
              관상·손금 통합 풀이
            </span>
            <span
              style={{
                borderRadius: 999,
                padding: '2px 10px',
                fontSize: 11,
                fontWeight: 600,
                backgroundColor: '#d1fae5',
                color: '#065f46',
              }}
            >
              {integratedSummary.hasBothModalities
                ? `통합 시너지 ${integratedSummary.synergyScore}점`
                : `손금 중심 지수 ${integratedSummary.synergyScore}점`}
            </span>
          </div>

          <p
            style={{
              margin: '6px 0 0',
              fontSize: 12,
              lineHeight: 1.55,
              fontWeight: 500,
              color: '#1e293b',
            }}
          >
            {integratedSummary.summary}
          </p>

          <div
            style={{
              marginTop: 8,
              paddingTop: 8,
              borderTop: '1px solid #f1f5f9',
              fontSize: 11,
              lineHeight: 1.55,
              color: '#475569',
              display: 'flex',
              flexDirection: 'column',
              gap: 4,
            }}
          >
            <p style={{ margin: 0 }}>
              <strong style={{ color: '#0f172a' }}>얼굴 흐름: </strong>
              {integratedSummary.faceInsight}
            </p>
            <p style={{ margin: 0 }}>
              <strong style={{ color: '#0f172a' }}>손금 흐름: </strong>
              {integratedSummary.palmInsight}
            </p>
          </div>

          {integratedSummary.keywords.length > 0 && (
            <div style={{ marginTop: 8, display: 'flex', flexWrap: 'wrap', gap: 6 }}>
              {integratedSummary.keywords.map((kw) => (
                <span
                  key={kw}
                  style={{
                    borderRadius: 999,
                    padding: '2px 8px',
                    fontSize: 11,
                    fontWeight: 500,
                    backgroundColor: '#ecfdf5',
                    color: '#065f46',
                    ...styles?.chipStyle,
                  }}
                >
                  #{kw}
                </span>
              ))}
            </div>
          )}
        </div>
      )}

      <p
        style={{
          margin: 0,
          fontSize: 10,
          color: '#94a3b8',
          overflow: 'hidden',
          textOverflow: 'ellipsis',
          whiteSpace: 'nowrap',
        }}
        title={bucketKey}
      >
        반영 그룹: {bucketKey}
      </p>
    </section>
  );
};