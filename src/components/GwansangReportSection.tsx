import React, { useMemo } from 'react';
import type { GwansangResult } from '../types/gwansang';
import { sanitizePalmCopy } from '../utils/palmTextSanitizer';

export interface GwansangReportSectionProps {
  report: GwansangResult | null;
  engineLabel?: string;
  onReconfigure?: () => void;
}

function stripLeadingLabel(text: string, labels: string[]): string {
  let result = text.trim();
  for (const label of labels) {
    const pattern = new RegExp(`^${label}\\s*[:·-]\\s*`, 'i');
    result = result.replace(pattern, '').trim();
  }
  return result;
}

export const GwansangReportSection: React.FC<GwansangReportSectionProps> = ({
  report,
  engineLabel = '관상 성향 풀이',
  onReconfigure,
}) => {
  const narrative = useMemo(() => {
    if (!report) return null;

    const cleanHeadline = sanitizePalmCopy(
      report.headline,
      '얼굴의 결이 차분히 균형을 이루는 인상입니다.'
    );

    const rawSections = Array.isArray(
      (report as GwansangResult & { sections?: Array<{ title?: string; body?: string }> })
        .sections
    )
      ? (
          report as GwansangResult & {
            sections?: Array<{ title?: string; body?: string }>;
          }
        ).sections ?? []
      : [];

    const pickByHint = (hints: string[], fallback: string, stripLabels: string[]): string => {
      const matched = rawSections.find((sec) => {
        const hay = `${sec.title ?? ''} ${sec.body ?? ''}`;
        return hints.some((h) => hay.includes(h));
      });
      const cleaned = sanitizePalmCopy(matched?.body, fallback);
      return stripLeadingLabel(cleaned, stripLabels);
    };

    const samjeong = pickByHint(
      ['삼정', '이마', '초년', '중년', '말년'],
      '생각의 출발점과 일상을 이어 가는 흐름이 조급하지 않고 차근차근 쌓이는 결입니다.',
      ['삼정 흐름', '삼정']
    );

    const ogwan = pickByHint(
      ['오관', '눈', '코', '입', '눈썹'],
      '눈빛과 말투에서 전해지는 인상이 과하지 않고 단정해, 상대가 마음을 놓고 대화를 이어가기 편한 결입니다.',
      ['오관 표현', '오관']
    );

    const ear = pickByHint(
      ['귀', '경청', '기질'],
      '남의 말을 끊기보다 끝까지 듣고 결을 살피는 힘이 있어, 주변 사람들이 속마음을 털어놓기 쉬운 편입니다.',
      ['귀·경청 결', '귀 결', '귀']
    );

    const harmony = pickByHint(
      ['조화', '어울림', '균형'],
      '겉으로 드러나는 표정과 속으로 이어지는 생각의 결이 크게 어긋나지 않아, 시간이 갈수록 믿음을 주는 인상으로 자리 잡습니다.',
      ['조화 결', '조화']
    );

    return {
      archetype: sanitizePalmCopy(report.archetype, '나만의 성향 결'),
      leadParagraph: `${cleanHeadline} ${samjeong}`,
      midParagraph: `${ogwan} 무엇보다 ${ear} 이 두 결이 함께 맞물리면서 ${harmony}`,
      closingParagraph:
        '다만 남의 결을 섬세하게 읽는 사람일수록 정작 내 마음의 피로는 뒤로 미루기 쉽습니다. 하루 중 잠시라도 생각을 내려놓고 나만의 호흡을 고르는 시간을 챙기실 때, 본래 지닌 차분한 힘과 판단력이 훨씬 더 선명하게 살아납니다.',
    };
  }, [report]);

  if (!report || !narrative) return null;

  return (
    <section aria-label="관상 풀이" className="gp-card">
      <div className="gp-card__header">
        <div>
          <span className="gp-eyebrow">
            {sanitizePalmCopy(engineLabel, '관상 성향 풀이')}
          </span>
          <h3 className="gp-card__title">{narrative.archetype}</h3>
        </div>

        {onReconfigure && (
          <button
            type="button"
            onClick={onReconfigure}
            className="gp-btn-primary gp-btn-primary--auto"
          >
            다시 포착하기
          </button>
        )}
      </div>

      <div className="gp-reading-panel">
        <p className="gp-reading-panel__lead">{narrative.leadParagraph}</p>
        <p className="gp-reading-panel__para">{narrative.midParagraph}</p>
        <p className="gp-reading-panel__closing">{narrative.closingParagraph}</p>
      </div>
    </section>
  );
};