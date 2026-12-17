import React, { useMemo } from 'react';
import type { PalmCapturePayload, PalmPoint } from '../types/gwansang';

export interface PalmLandmarkSvgProps {
  palmData: PalmCapturePayload;
  size?: number;
}

// MediaPipe Hands 21개 관절 연결 인덱스
const HAND_CHAINS: number[][] = [
  [0, 1, 2, 3, 4],       // 엄지
  [0, 5, 6, 7, 8],       // 검지
  [0, 9, 10, 11, 12],    // 중지
  [0, 13, 14, 15, 16],   // 약지
  [0, 17, 18, 19, 20],   // 소지
];

const PALM_KNUCKLE_BRIDGE = [5, 9, 13, 17];

function toPointsString(
  points: PalmPoint[] | undefined,
  size: number,
  pad = 0.06
): string {
  if (!points || points.length === 0) return '';
  return points
    .map((pt) => {
      const x = Math.max(pad, Math.min(1 - pad, pt.x)) * size;
      const y = Math.max(pad, Math.min(1 - pad, pt.y)) * size;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');
}

export const PalmLandmarkSvg: React.FC<PalmLandmarkSvgProps> = ({
  palmData,
  size = 260,
}) => {
  const drawing = useMemo(() => {
    const joints = palmData.landmarks21 ?? [];

    const fingerPolylines = HAND_CHAINS.map((chain, idx) => {
      const chainPoints = chain
        .filter((jointIdx) => jointIdx >= 0 && jointIdx < joints.length)
        .map((jointIdx) => joints[jointIdx]);
      return {
        key: `finger-${idx}`,
        isThumb: idx === 0,
        points: toPointsString(chainPoints, size),
      };
    }).filter((item) => Boolean(item.points));

    const knucklePoints = toPointsString(
      PALM_KNUCKLE_BRIDGE.filter((i) => i < joints.length).map((i) => joints[i]),
      size
    );

    // 손바닥 중앙 다각형 영역 (손목 0 -> 검지 뿌리 5 -> 중지 뿌리 9 -> 약지 뿌리 13 -> 소지 뿌리 17)
    const palmPolygonPoints = toPointsString(
      [0, 5, 9, 13, 17]
        .filter((i) => i < joints.length)
        .map((i) => joints[i]),
      size
    );

    const lifeLineStr = toPointsString(palmData.lines?.lifeLine, size);
    const headLineStr = toPointsString(palmData.lines?.headLine, size);
    const heartLineStr = toPointsString(palmData.lines?.heartLine, size);

    const jointCircles = joints.map((pt, idx) => ({
      key: idx,
      cx: Math.max(0.06, Math.min(0.94, pt.x)) * size,
      cy: Math.max(0.06, Math.min(0.94, pt.y)) * size,
      isTip: idx === 4 || idx === 8 || idx === 12 || idx === 16 || idx === 20,
      isWrist: idx === 0,
    }));

    return {
      fingerPolylines,
      knucklePoints,
      palmPolygonPoints,
      lifeLineStr,
      headLineStr,
      heartLineStr,
      jointCircles,
    };
  }, [palmData, size]);

  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${size} ${size}`}
      role="img"
      aria-label="손금 21개 특이점 및 주요 손금 라인 일러스트"
      style={{
        width: '100%',
        maxWidth: size,
        height: 'auto',
        borderRadius: 14,
        backgroundColor: '#F8FAFC',
        border: '2px solid #1E293B',
      }}
    >
      <defs>
        <radialGradient id="palmWarmGlow" cx="52%" cy="56%" r="55%">
          <stop offset="0%" stopColor="#FDE68A" stopOpacity="0.65" />
          <stop offset="100%" stopColor="#F8FAFC" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* 은은한 손바닥 중심 하이라이트 */}
      <circle cx={size * 0.52} cy={size * 0.56} r={size * 0.36} fill="url(#palmWarmGlow)" />

      {/* 손바닥 베이스 면 */}
      {drawing.palmPolygonPoints && (
        <polygon
          points={drawing.palmPolygonPoints}
          fill="#FEF3C7"
          fillOpacity="0.72"
          stroke="#CBD5E1"
          strokeWidth="1.4"
          strokeLinejoin="round"
        />
      )}

      {/* 손가락 5개 관절 체인 */}
      {drawing.fingerPolylines.map((chain) => (
        <polyline
          key={chain.key}
          points={chain.points}
          fill="none"
          stroke={chain.isThumb ? '#0284C7' : '#334155'}
          strokeWidth={chain.isThumb ? '3.4' : '2.8'}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      ))}

      {/* 손가락 뿌리 연결선 */}
      {drawing.knucklePoints && (
        <polyline
          points={drawing.knucklePoints}
          fill="none"
          stroke="#64748B"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}

      {/* 생명선 (주황) */}
      {drawing.lifeLineStr && (
        <polyline
          points={drawing.lifeLineStr}
          fill="none"
          stroke="#EA580C"
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}

      {/* 두뇌선 (청록) */}
      {drawing.headLineStr && (
        <polyline
          points={drawing.headLineStr}
          fill="none"
          stroke="#0D9488"
          strokeWidth="2.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}

      {/* 감정선 (장미/레드) */}
      {drawing.heartLineStr && (
        <polyline
          points={drawing.heartLineStr}
          fill="none"
          stroke="#E11D48"
          strokeWidth="2.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}

      {/* 21개 관절 특이점 포인트 */}
      {drawing.jointCircles.map((pt) => (
        <circle
          key={pt.key}
          cx={pt.cx}
          cy={pt.cy}
          r={pt.isWrist ? 5.2 : pt.isTip ? 4.4 : 3.3}
          fill={pt.isWrist ? '#0F172A' : pt.isTip ? '#2563EB' : '#FFFFFF'}
          stroke={pt.isTip ? '#FFFFFF' : '#0F172A'}
          strokeWidth="1.6"
        />
      ))}
    </svg>
  );
};