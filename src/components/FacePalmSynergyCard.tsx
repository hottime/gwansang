import React, { useState } from 'react';
import type { FacePalmSynergyStory } from '../engine/facePalmSynergyEngine';
import type { PalmCardStyles } from '../types/palmReading';

export interface FacePalmSynergyCardProps {
  story: FacePalmSynergyStory | null;
  styles?: PalmCardStyles;
}

export const FacePalmSynergyCard: React.FC<FacePalmSynergyCardProps> = ({
  story,
  styles,
}) => {
  const [selectedLens, setSelectedLens] = useState<'story' | 'charm' | 'balance'>(
    'story'
  );

  if (!story) return null;

  return (
    <section
      aria-label="인상과 손금 흐름 스토리"
      style={{
        borderRadius: 12,
        padding: 16,
        backgroundColor: '#FAF9F6',
        border: '1px solid #E5E7EB',
        display: 'flex',
        flexDirection: 'column',
        gap: 12,
        ...styles?.cardStyle,
      }}
    >
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'flex-start',
          justifyContent: 'space-between',
          gap: 8,
          paddingBottom: 10,
          borderBottom: '1px solid #E5E7EB',
        }}
      >
        <div>
          <span style={{ fontSize: 11, fontWeight: 600, color: '#4B5563' }}>
            얼굴 인상 × 손금 흐름 스토리
          </span>
          <h4
            style={{
              margin: '4px 0 0',
              fontSize: 15,
              fontWeight: 700,
              color: '#111827',
            }}
          >
            {story.title}
          </h4>
          <p style={{ margin: '3px 0 0', fontSize: 11.5, color: '#6B7280' }}>
            {story.subtitle}
          </p>
        </div>

        <span
          style={{
            borderRadius: 6,
            padding: '4px 9px',
            fontSize: 11,
            fontWeight: 600,
            backgroundColor: story.mode === 'twist' ? '#111827' : '#FFFFFF',
            color: story.mode === 'twist' ? '#FFFFFF' : '#111827',
            border: '1px solid #D1D5DB',
            ...styles?.badgeStyle,
          }}
        >
          {story.modeBadge}
        </span>
      </div>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
        {(
          [
            ['story', '어우러짐 이야기'],
            ['charm', '매력 포인트'],
            ['balance', '균형 팁'],
          ] as const
        ).map(([key, label]) => {
          const active = selectedLens === key;
          return (
            <button
              key={key}
              type="button"
              onClick={() => setSelectedLens(key)}
              style={{
                borderRadius: 8,
                padding: '5px 10px',
                fontSize: 11.5,
                fontWeight: 600,
                cursor: 'pointer',
                border: active ? '1px solid #111827' : '1px solid #D1D5DB',
                backgroundColor: active ? '#111827' : '#FFFFFF',
                color: active ? '#FFFFFF' : '#374151',
              }}
            >
              {label}
            </button>
          );
        })}
      </div>

      <div
        style={{
          borderRadius: 10,
          padding: 13,
          backgroundColor: '#FFFFFF',
          border: '1px solid #E5E7EB',
          display: 'flex',
          flexDirection: 'column',
          gap: 8,
        }}
      >
        {selectedLens === 'story' && (
          <p style={{ margin: 0, fontSize: 12.5, lineHeight: 1.7, color: '#1F2937' }}>
            {story.combinedNarrative}
          </p>
        )}
        {selectedLens === 'charm' && (
          <p style={{ margin: 0, fontSize: 12.5, lineHeight: 1.7, color: '#1F2937' }}>
            <strong style={{ color: '#111827' }}>돋보이는 결 · </strong>
            {story.charmPoint}
          </p>
        )}
        {selectedLens === 'balance' && (
          <p style={{ margin: 0, fontSize: 12.5, lineHeight: 1.7, color: '#1F2937' }}>
            <strong style={{ color: '#111827' }}>균형 잡는 법 · </strong>
            {story.watchoutPoint}
          </p>
        )}

        <div
          style={{
            paddingTop: 8,
            borderTop: '1px solid #F3F4F6',
            fontSize: 11.5,
            lineHeight: 1.6,
            color: '#4B5563',
            display: 'flex',
            flexDirection: 'column',
            gap: 4,
          }}
        >
          <p style={{ margin: 0 }}>
            <strong style={{ color: '#111827' }}>얼굴 결 · </strong>
            {story.facePerspective}
          </p>
          <p style={{ margin: 0 }}>
            <strong style={{ color: '#111827' }}>손금 결 · </strong>
            {story.palmPerspective}
          </p>
        </div>
      </div>

      <p style={{ margin: 0, fontSize: 11, color: '#6B7280' }}>
        원본 사진과 영상은 서버에 저장하지 않고 즉시 파기하며, 성향의 결만 살펴봅니다.
      </p>
    </section>
  );
};