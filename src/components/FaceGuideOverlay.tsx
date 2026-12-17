import React from 'react';
import type { CameraGuideStatus, Landmark3D } from '../utils/mediaPipeLandmarker';

interface FaceGuideOverlayProps {
  landmarks478?: Landmark3D[] | null;
  guide: CameraGuideStatus;
  stableCount?: number;
  requiredFrames?: number;
}

// 주요 관상 포인트(이마 10, 미간 168, 코끝 1·2, 턱끝 152, 양 눈외각 33·263, 양 입꼬리 61·291)
const KEY_FACE_INDICES = [10, 168, 1, 2, 152, 33, 263, 61, 291];

export const FaceGuideOverlay: React.FC<FaceGuideOverlayProps> = ({
  landmarks478,
  guide,
  stableCount = 0,
  requiredFrames = 5,
}) => {
  const isReady = guide.detected && guide.statusLevel === 'ready';
  const strokeColor = isReady
    ? '#4ADE80'
    : guide.statusLevel === 'warning'
      ? '#FBBF24'
      : '#38BDF8';

  const viewW = 400;
  const viewH = 300;
  const hasLiveLandmarks = Array.isArray(landmarks478) && landmarks478.length >= 468;

  // 비디오가 좌우 반전(scaleX(-1))되므로 오버레이 좌표도 1 - x로 맞춰줌
  const mapX = (x: number) => (1 - x) * viewW;
  const mapY = (y: number) => y * viewH;

  return (
    <div
      aria-hidden="true"
      style={{
        position: 'absolute',
        inset: 0,
        pointerEvents: 'none',
        zIndex: 4,
      }}
    >
      <svg
        viewBox={`0 0 ${viewW} ${viewH}`}
        preserveAspectRatio="none"
        style={{ width: '100%', height: '100%', display: 'block' }}
      >
        {/* 정면 얼굴 타원 가이드 */}
        <ellipse
          cx={viewW * 0.5}
          cy={viewH * 0.49}
          rx={viewW * 0.22}
          ry={viewH * 0.34}
          fill={isReady ? 'rgba(34, 197, 94, 0.06)' : 'rgba(56, 189, 248, 0.04)'}
          stroke={strokeColor}
          strokeWidth={1.8}
          strokeDasharray="6 4"
        />

        {/* 수직 정면 기준선 */}
        <line
          x1={viewW * 0.5}
          y1={viewH * 0.12}
          x2={viewW * 0.5}
          y2={viewH * 0.86}
          stroke={strokeColor}
          strokeWidth={1}
          strokeDasharray="3 4"
          opacity={0.65}
        />

        {/* 실시간 478 좌표 점선(샘플링 표시) */}
        {hasLiveLandmarks &&
          landmarks478!
            .filter((_, idx) => idx % 8 === 0)
            .map((pt, i) => (
              <circle
                key={i}
                cx={mapX(pt.x)}
                cy={mapY(pt.y)}
                r={1.3}
                fill={strokeColor}
                opacity={0.55}
              />
            ))}

        {/* 주요 관상 특이점 포인트 */}
        {hasLiveLandmarks &&
          KEY_FACE_INDICES.map((idx) => {
            const pt = landmarks478![idx];
            if (!pt) return null;
            return (
              <circle
                key={idx}
                cx={mapX(pt.x)}
                cy={mapY(pt.y)}
                r={3.4}
                fill="#FFFFFF"
                stroke="#0F172A"
                strokeWidth={1.2}
              />
            );
          })}
      </svg>

      {/* 하단 관상 정렬 HUD */}
      <div
        style={{
          position: 'absolute',
          left: 8,
          right: 8,
          bottom: 8,
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 6,
          padding: '5px 8px',
          borderRadius: 8,
          backgroundColor: 'rgba(15, 23, 42, 0.82)',
          color: '#F8FAFC',
          fontSize: 10.5,
          fontWeight: 600,
        }}
      >
        <span>
          ● 478-3D · 기울기 {guide.rollDeg >= 0 ? `+${guide.rollDeg}°` : `${guide.rollDeg}°`}
        </span>
        <span style={{ color: isReady ? '#4ADE80' : '#E2E8F0', whiteSpace: 'nowrap' }}>
          {isReady ? `안정화 ${stableCount}/${requiredFrames}` : '정면 정렬 대기'}
        </span>
      </div>
    </div>
  );
};