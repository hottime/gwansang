import React from 'react';
import type {
  IntegratedReadingResult,
  PalmCardStyles,
} from '../types/palmReading';

export interface IntegratedReadingCardProps {
  reading?: IntegratedReadingResult | null;
  integrated?: IntegratedReadingResult | null;
  styles?: PalmCardStyles;
  defaultExpanded?: boolean;
}

function cleanDistinctInsight(
  text: string | undefined,
  summary: string | undefined
): string {
  const clean = (text ?? '').trim();
  const base = (summary ?? '').trim();
  if (!clean) return '';
  if (base && clean === base) return '';
  const withoutDuplicate = base ? clean.replace(base, '').trim() : clean;
  return withoutDuplicate.replace(/\s{2,}/g, ' ').trim();
}

export const IntegratedReadingCard: React.FC<IntegratedReadingCardProps> = ({
  reading,
  integrated,
}) => {
  const data = reading ?? integrated ?? null;
  if (!data) return null;

  const keywords = data.keywords ?? [];
  const faceNote = cleanDistinctInsight(data.faceInsight, data.summary);
  const palmNote = cleanDistinctInsight(data.palmInsight, data.summary);

  return (
    <section aria-label="관상·손금 통합 풀이" className="gp-card">
      <div className="gp-card__header">
        <div>
          <span className="gp-eyebrow">통합 성향 결</span>
          <h3 className="gp-card__title">관상·손금 통합 풀이</h3>
        </div>

        {typeof data.synergyScore === 'number' && (
          <span className="gp-badge">
            {data.hasBothModalities
              ? `통합 시너지 ${data.synergyScore}점`
              : `손금 중심 지수 ${data.synergyScore}점`}
          </span>
        )}
      </div>

      <div className="gp-reading-panel">
        <p className="gp-reading-panel__lead">{data.summary}</p>

        {(faceNote || palmNote) && (
          <div className="gp-reading-panel__divider">
            {faceNote && (
              <p className="gp-reading-panel__para">얼굴에서 읽히는 결: {faceNote}</p>
            )}
            {palmNote && (
              <p className="gp-reading-panel__para">손바닥에서 이어지는 결: {palmNote}</p>
            )}
          </div>
        )}
      </div>

      {keywords.length > 0 && (
        <div className="gp-chip-list">
          {keywords.map((kw) => (
            <span key={kw} className="gp-chip">
              #{kw}
            </span>
          ))}
        </div>
      )}
    </section>
  );
};