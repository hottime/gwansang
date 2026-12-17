import React from 'react';

export interface EditorialStudioHeaderProps {
  onStartCapture: () => void;
  onOpenReport: () => void;
}

export const EditorialStudioHeader: React.FC<EditorialStudioHeaderProps> = ({
  onStartCapture,
  onOpenReport,
}) => {
  return (
    <header
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: 12,
        marginBottom: 16,
      }}
    >
      <div
        style={{
          borderRadius: 10,
          padding: '9px 14px',
          backgroundColor: '#f3f4f6',
          border: '1px solid #e5e7eb',
          fontSize: 11.5,
          color: '#374151',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 8,
        }}
      >
        <span>
          <strong style={{ color: '#111827' }}>개인정보 안심 안내 · </strong>
          원본 사진과 영상은 서버에 저장하지 않고 즉시 파기하며, 성향 분석을 위한 흐름만 살펴봅니다.
        </span>
      </div>

      <section
        style={{
          borderRadius: 14,
          padding: 20,
          backgroundColor: '#ffffff',
          border: '1px solid #e5e7eb',
          display: 'flex',
          flexDirection: 'column',
          gap: 12,
        }}
      >
        <span
          style={{
            fontSize: 11,
            fontWeight: 600,
            letterSpacing: '0.04em',
            color: '#6b7280',
          }}
        >
          4SKY · 성향 &amp; 손금 스토리 스튜디오
        </span>

        <h1
          style={{
            margin: 0,
            fontSize: 20,
            lineHeight: 1.35,
            fontWeight: 700,
            color: '#111827',
          }}
        >
          사람마다 다른 성향과 손금의 결을
          <br />
          차분하고 입체적으로 풀어냅니다
        </h1>

        <p
          style={{
            margin: 0,
            fontSize: 12.5,
            lineHeight: 1.65,
            color: '#4b5563',
          }}
        >
          뻔한 한 줄 요약 대신 살아가는 템포와 마음의 결, 손바닥의 여러 흐름이
          어우러지는 다채로운 이야기를 전해드립니다.
        </p>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 4 }}>
          <button
            type="button"
            onClick={onStartCapture}
            style={{
              borderRadius: 8,
              padding: '9px 15px',
              fontSize: 12.5,
              fontWeight: 600,
              backgroundColor: '#111827',
              color: '#ffffff',
              border: '1px solid #111827',
              cursor: 'pointer',
            }}
          >
            카메라로 시작하기
          </button>

          <button
            type="button"
            onClick={onOpenReport}
            style={{
              borderRadius: 8,
              padding: '9px 15px',
              fontSize: 12.5,
              fontWeight: 600,
              backgroundColor: '#faf9f6',
              color: '#111827',
              border: '1px solid #d1d5db',
              cursor: 'pointer',
            }}
          >
            통합 리포트 보기
          </button>
        </div>
      </section>
    </header>
  );
};