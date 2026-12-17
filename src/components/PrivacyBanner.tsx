import React from 'react';

interface PrivacyBannerProps {
  compact?: boolean;
}

export const PrivacyBanner: React.FC<PrivacyBannerProps> = ({ compact = false }) => {
  return (
    <div
      role="region"
      aria-label="개인정보 및 얼굴 이미지 보호 안내"
      style={{
        position: 'sticky',
        top: 0,
        zIndex: 50,
        backgroundColor: '#0f172a',
        color: '#f8fafc',
        padding: compact ? '8px 12px' : '12px 16px',
        borderBottom: '1px solid #334155',
        fontSize: compact ? '12px' : '13px',
        lineHeight: 1.45,
      }}
    >
      <strong>🔒 개인정보 및 원본 얼굴 사진 미저장 원칙:</strong>{' '}
      본 서비스는 개인정보 및 원본 얼굴 이미지를 서버로 전송·저장하지 않으며, 사용자 기기 내에서 처리 후 즉시 파기합니다.
    </div>
  );
};