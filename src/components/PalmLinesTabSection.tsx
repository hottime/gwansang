import React, { useMemo } from 'react';
import type { DiverseReadingProfile } from '../engine/personalityVarietyEngine';
import type { PalmCardStyles } from '../types/palmReading';
import { sanitizePalmCopy } from '../utils/palmTextSanitizer';

export type PalmLineTabId = 'life' | 'head' | 'heart' | 'mount' | 'combo';

export interface PalmLinesTabSectionProps {
  profile: DiverseReadingProfile | null;
  styles?: PalmCardStyles;
  defaultTab?: PalmLineTabId;
  onSelectTab?: (tab: PalmLineTabId) => void;
}

export const PalmLinesTabSection: React.FC<PalmLinesTabSectionProps> = ({
  profile,
}) => {
  const sectionList = useMemo(() => {
    if (!profile) return [];
    return [
      { id: 'life' as const, data: profile.lineStories.life, tag: profile.vibeBadge },
      { id: 'head' as const, data: profile.lineStories.head, tag: '판단 결' },
      { id: 'heart' as const, data: profile.lineStories.heart, tag: '관계 온도' },
      { id: 'mount' as const, data: profile.lineStories.mount, tag: '기운 흐름' },
      { id: 'combo' as const, data: profile.lineStories.combo, tag: '성향 조합' },
    ];
  }, [profile]);

  if (!profile || sectionList.length === 0) return null;

  return (
    <section
      aria-label="손금 선 및 언덕 상세 풀이"
      style={{
        borderRadius: 14,
        padding: 16,
        backgroundColor: '#F8FAFC',
        border: '1px solid #E2E8F0',
        display: 'flex',
        flexDirection: 'column',
        gap: 12,
      }}
    >
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 8,
        }}
      >
        <strong style={{ fontSize: 13.5, fontWeight: 800, color: '#0F172A' }}>
          손금 선·언덕 상세 풀이
        </strong>
        <span style={{ fontSize: 11.5, color: '#64748B' }}>
          원본 영상은 저장하지 않고 즉시 파기합니다
        </span>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        {sectionList.map((item) => (
          <article
            key={item.id}
            style={{
              borderRadius: 12,
              padding: 14,
              backgroundColor: '#FFFFFF',
              border: '1px solid #E2E8F0',
              display: 'flex',
              flexDirection: 'column',
              gap: 8,
            }}
          >
            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 8,
              }}
            >
              <div>
                <strong style={{ fontSize: 14, fontWeight: 700, color: '#0F172A' }}>
                  {sanitizePalmCopy(item.data.title)}
                </strong>
                {item.data.focus && (
                  <span style={{ marginLeft: 8, fontSize: 11.5, color: '#64748B' }}>
                    {sanitizePalmCopy(item.data.focus)}
                  </span>
                )}
              </div>

              <span
                style={{
                  borderRadius: 999,
                  padding: '3px 9px',
                  fontSize: 11,
                  fontWeight: 700,
                  backgroundColor: '#F0FDFA',
                  color: '#0F766E',
                  border: '1px solid #99F6E4',
                }}
              >
                {sanitizePalmCopy(item.tag)}
              </span>
            </div>

            <p
              style={{
                margin: 0,
                fontSize: 13,
                lineHeight: 1.7,
                color: '#1E293B',
              }}
            >
              {sanitizePalmCopy(item.data.story)}
            </p>

            {item.data.cue && (
              <p
                style={{
                  margin: 0,
                  paddingTop: 8,
                  borderTop: '1px solid #F1F5F9',
                  fontSize: 12,
                  lineHeight: 1.6,
                  color: '#475569',
                }}
              >
                <strong style={{ color: '#0F172A' }}>어울리는 리듬 · </strong>
                {sanitizePalmCopy(item.data.cue)}
              </p>
            )}
          </article>
        ))}
      </div>
    </section>
  );
};