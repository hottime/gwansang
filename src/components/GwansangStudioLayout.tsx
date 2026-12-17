import React, { useMemo, useState } from 'react';
import type { UserMoodState } from '../engine/personalityVarietyEngine';

export type StudioStepId =
  | 'intro'
  | 'capture'
  | 'privacy'
  | 'character'
  | 'analyzing'
  | 'reading'
  | 'feedback';

export interface StudioStepItem {
  id: StudioStepId;
  label: string;
}

export interface GwansangStudioLayoutProps {
  activeStep: StudioStepId;
  onSelectStep: (step: StudioStepId) => void;
  mood: UserMoodState;
  onChangeMood: (mood: UserMoodState) => void;
  cameraActive?: boolean;
  onToggleCamera?: () => void;
  onResetAll?: () => void;
  children?: React.ReactNode;
}

const STUDIO_STEPS: StudioStepItem[] = [
  { id: 'intro', label: '스토리 소개' },
  { id: 'capture', label: '얼굴·손금 촬영' },
  { id: 'privacy', label: '즉시 파기 안심' },
  { id: 'character', label: '성향 캐릭터' },
  { id: 'analyzing', label: '결 읽어내는 중' },
  { id: 'reading', label: '상세 성향 풀이' },
  { id: 'feedback', label: '공감 피드백' },
];

const MOOD_OPTIONS: Array<{
  id: UserMoodState;
  title: string;
  desc: string;
}> = [
  {
    id: 'energized',
    title: '상쾌하고 활기찬 결',
    desc: '기운이 맑고 새 시도에 마음이 열리는 상태',
  },
  {
    id: 'normal',
    title: '차분하고 고른 결',
    desc: '일상의 호흡이 안정되고 균형을 잡기 좋은 상태',
  },
  {
    id: 'tired',
    title: '여유와 휴식이 필요한 결',
    desc: '마음과 몸의 속도를 늦추며 숨을 고를 상태',
  },
];

export const GwansangStudioLayout: React.FC<GwansangStudioLayoutProps> = ({
  activeStep,
  onSelectStep,
  mood,
  onChangeMood,
  cameraActive = false,
  onToggleCamera,
  onResetAll,
  children,
}) => {
  const [statusMessage, setStatusMessage] = useState<string>(
    '카메라를 켜면 얼굴 인상과 손금의 결을 자연스럽게 살펴봅니다.'
  );

  const activeMoodObj = useMemo(
    () => MOOD_OPTIONS.find((item) => item.id === mood) ?? MOOD_OPTIONS[1],
    [mood]
  );

  const handleCameraAction = () => {
    const nextState = !cameraActive;
    setStatusMessage(
      nextState
        ? '카메라가 준비되었습니다. 밝은 곳에서 얼굴과 손바닥을 보여주세요.'
        : '카메라를 멈췄습니다. 원하실 때 다시 시작할 수 있습니다.'
    );
    onToggleCamera?.();
  };

  const handleResetAction = () => {
    setStatusMessage('처음 상태로 깔끔하게 정리했습니다.');
    onResetAll?.();
  };

  return (
    <div
      style={{
        minHeight: '100vh',
        backgroundColor: '#FAF9F6',
        color: '#111827',
        padding: '20px 16px 40px',
      }}
    >
      <div
        style={{
          maxWidth: 960,
          margin: '0 auto',
          display: 'flex',
          flexDirection: 'column',
          gap: 18,
        }}
      >
        {/* 상단 개인정보 안심 바 */}
        <div
          role="note"
          aria-label="개인정보 보호 안내"
          style={{
            borderRadius: 12,
            padding: '10px 16px',
            backgroundColor: '#FFFFFF',
            border: '1px solid #E5E7EB',
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 8,
            fontSize: 12,
            color: '#374151',
          }}
        >
          <span>
            <strong style={{ color: '#111827' }}>원본 즉시 파기 · </strong>
            원본 사진과 영상은 서버에 저장하지 않고 즉시 파기하며, 성향의 결만 살펴봅니다.
          </span>
          <span
            style={{
              fontSize: 11,
              fontWeight: 600,
              color: '#4B5563',
              backgroundColor: '#F3F4F6',
              padding: '3px 9px',
              borderRadius: 999,
            }}
          >
            프라이버시 보호
          </span>
        </div>

        {/* 스튜디오 헤더 & 단계 내비게이션 */}
        <header
          style={{
            borderRadius: 16,
            padding: '22px 24px',
            backgroundColor: '#FFFFFF',
            border: '1px solid #E5E7EB',
            display: 'flex',
            flexDirection: 'column',
            gap: 16,
          }}
        >
          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'flex-end',
              justifyContent: 'space-between',
              gap: 12,
            }}
          >
            <div>
              <p
                style={{
                  margin: 0,
                  fontSize: 11,
                  fontWeight: 700,
                  letterSpacing: '0.08em',
                  color: '#6B7280',
                }}
              >
                4SKY ATELIER · 관상 &amp; 손금 성향 스튜디오
              </p>
              <h1
                style={{
                  margin: '6px 0 0',
                  fontSize: 22,
                  lineHeight: 1.3,
                  fontWeight: 700,
                  color: '#111827',
                }}
              >
                당신만의 인상과 손금 결을 깊고 다채롭게 읽습니다
              </h1>
            </div>

            {onResetAll && (
              <button
                type="button"
                onClick={handleResetAction}
                style={{
                  borderRadius: 8,
                  padding: '8px 12px',
                  fontSize: 12,
                  fontWeight: 600,
                  backgroundColor: '#FAF9F6',
                  color: '#374151',
                  border: '1px solid #D1D5DB',
                  cursor: 'pointer',
                }}
              >
                새로 시작
              </button>
            )}
          </div>

          <nav
            aria-label="탐색 단계"
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              gap: 6,
              paddingTop: 12,
              borderTop: '1px solid #F3F4F6',
            }}
          >
            {STUDIO_STEPS.map((step, idx) => {
              const isCurrent = step.id === activeStep;
              return (
                <button
                  key={step.id}
                  type="button"
                  onClick={() => onSelectStep(step.id)}
                  style={{
                    borderRadius: 999,
                    padding: '6px 13px',
                    fontSize: 12,
                    fontWeight: isCurrent ? 700 : 500,
                    cursor: 'pointer',
                    border: isCurrent
                      ? '1px solid #111827'
                      : '1px solid #E5E7EB',
                    backgroundColor: isCurrent ? '#111827' : '#FAF9F6',
                    color: isCurrent ? '#FFFFFF' : '#374151',
                    transition: 'all 140ms ease',
                  }}
                >
                  {idx + 1}. {step.label}
                </button>
              );
            })}
          </nav>
        </header>

        {/* 메인 워크스페이스: 촬영 스튜디오 + 오늘의 결 가이드 */}
        <section
          aria-label="촬영 및 컨디션 설정"
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
            gap: 16,
            alignItems: 'stretch',
          }}
        >
          {/* 좌측: 카메라 스테이지 */}
          <div
            style={{
              borderRadius: 16,
              padding: 20,
              backgroundColor: '#FFFFFF',
              border: '1px solid #E5E7EB',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              gap: 16,
            }}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 8,
              }}
            >
              <div>
                <span
                  style={{
                    fontSize: 11,
                    fontWeight: 700,
                    color: '#6B7280',
                  }}
                >
                  LIVE VIEW
                </span>
                <h2
                  style={{
                    margin: '2px 0 0',
                    fontSize: 16,
                    fontWeight: 700,
                    color: '#111827',
                  }}
                >
                  얼굴과 손바닥 결 포착
                </h2>
              </div>

              <span
                style={{
                  borderRadius: 999,
                  padding: '4px 10px',
                  fontSize: 11,
                  fontWeight: 600,
                  backgroundColor: cameraActive ? '#ECFDF5' : '#F3F4F6',
                  color: cameraActive ? '#065F46' : '#4B5563',
                }}
              >
                {cameraActive ? '촬영 준비됨' : '대기 중'}
              </span>
            </div>

            <div
              style={{
                minHeight: 190,
                borderRadius: 12,
                padding: 24,
                backgroundColor: '#14171F',
                color: '#F9FAFB',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                textAlign: 'center',
                gap: 12,
              }}
            >
              <p
                style={{
                  margin: 0,
                  maxWidth: 340,
                  fontSize: 13,
                  lineHeight: 1.65,
                  color: '#E5E7EB',
                }}
              >
                {statusMessage}
              </p>

              <button
                type="button"
                onClick={handleCameraAction}
                style={{
                  borderRadius: 10,
                  padding: '10px 18px',
                  fontSize: 13,
                  fontWeight: 600,
                  backgroundColor: '#FFFFFF',
                  color: '#111827',
                  border: 'none',
                  cursor: 'pointer',
                }}
              >
                {cameraActive ? '카메라 끄기' : '카메라 켜기'}
              </button>
            </div>

            <p
              style={{
                margin: 0,
                fontSize: 12,
                lineHeight: 1.6,
                color: '#4B5563',
              }}
            >
              먼 거리에서 손의 전체 결을 한눈에 살핀 뒤, 가까운 거리에서 주요 손금의 흐름을 이어서 봅니다.
            </p>
          </div>

          {/* 우측: 오늘의 컨디션 선택 카드 */}
          <div
            style={{
              borderRadius: 16,
              padding: 20,
              backgroundColor: '#FFFFFF',
              border: '1px solid #E5E7EB',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              gap: 14,
            }}
          >
            <div>
              <span
                style={{
                  fontSize: 11,
                  fontWeight: 700,
                  color: '#6B7280',
                }}
              >
                TODAY RHYTHM
              </span>
              <h2
                style={{
                  margin: '2px 0 0',
                  fontSize: 16,
                  fontWeight: 700,
                  color: '#111827',
                }}
              >
                오늘의 컨디션 선택
              </h2>
              <p
                style={{
                  margin: '6px 0 0',
                  fontSize: 12,
                  lineHeight: 1.6,
                  color: '#4B5563',
                }}
              >
                같은 성향이라도 오늘 마음과 몸의 리듬에 따라 어울리는 조언의 결이 달라집니다.
              </p>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {MOOD_OPTIONS.map((option) => {
                const selected = option.id === mood;
                return (
                  <button
                    key={option.id}
                    type="button"
                    onClick={() => onChangeMood(option.id)}
                    style={{
                      textAlign: 'left',
                      borderRadius: 12,
                      padding: '11px 14px',
                      cursor: 'pointer',
                      border: selected
                        ? '1.5px solid #111827'
                        : '1px solid #E5E7EB',
                      backgroundColor: selected ? '#FAF9F6' : '#FFFFFF',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 2,
                      transition: 'all 140ms ease',
                    }}
                  >
                    <span
                      style={{
                        fontSize: 12.5,
                        fontWeight: 700,
                        color: '#111827',
                      }}
                    >
                      {option.title}
                    </span>
                    <span
                      style={{
                        fontSize: 11.5,
                        color: '#4B5563',
                      }}
                    >
                      {option.desc}
                    </span>
                  </button>
                );
              })}
            </div>

            <div
              style={{
                borderRadius: 10,
                padding: '10px 12px',
                backgroundColor: '#FAF9F6',
                border: '1px solid #ECEAE4',
                fontSize: 11.5,
                color: '#374151',
              }}
            >
              현재 선택된 리듬: <strong style={{ color: '#111827' }}>{activeMoodObj.title}</strong>
            </div>
          </div>
        </section>

        {/* 하위 풀이·캐릭터·피드백 영역 */}
        {children && (
          <main
            aria-label="성향 및 손금 풀이 결과"
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: 16,
            }}
          >
            {children}
          </main>
        )}
      </div>
    </div>
  );
};