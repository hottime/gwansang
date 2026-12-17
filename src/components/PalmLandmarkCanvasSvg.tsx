import { useMemo } from 'react';
import type { PalmCapturePayload, PalmPoint } from '../types/gwansang';

const HAND_CHAINS: number[][] = [
  [0, 1, 2, 3, 4],
  [0, 5, 6, 7, 8],
  [0, 9, 10, 11, 12],
  [0, 13, 14, 15, 16],
  [0, 17, 18, 19, 20],
];

const PALM_KNUCKLE_BRIDGE = [5, 9, 13, 17];

function toPalmPointsString(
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

interface PalmLandmarkCanvasSvgProps {
  palmCaptureData: PalmCapturePayload;
  size?: number;
}

export function PalmLandmarkCanvasSvg({
  palmCaptureData,
  size = 260,
}: PalmLandmarkCanvasSvgProps) {
  const illustration = useMemo(() => {
    const joints = palmCaptureData.landmarks21 ?? [];

    const fingerPolylines = HAND_CHAINS.map((chain, idx) => {
      const pts = chain
        .filter((i) => i >= 0 && i < joints.length)
        .map((i) => joints[i]);
      return {
        key: `finger-${idx}`,
        isThumb: idx === 0,
        points: toPalmPointsString(pts, size),
      };
    }).filter((item) => Boolean(item.points));

    const knucklePoints = toPalmPointsString(
      PALM_KNUCKLE_BRIDGE.filter((i) => i < joints.length).map((i) => joints[i]),
      size
    );

    const palmPolygonPoints = toPalmPointsString(
      [0, 5, 9, 13, 17]
        .filter((i) => i < joints.length)
        .map((i) => joints[i]),
      size
    );

    const lifeLineStr = toPalmPointsString(palmCaptureData.lines?.lifeLine, size);
    const headLineStr = toPalmPointsString(palmCaptureData.lines?.headLine, size);
    const heartLineStr = toPalmPointsString(palmCaptureData.lines?.heartLine, size);

    const jointCircles = joints.map((pt, idx) => ({
      key: idx,
      cx: Math.max(0.06, Math.min(0.94, pt.x)) * size,
      cy: Math.max(0.06, Math.min(0.94, pt.y)) * size,
      isWrist: idx === 0,
      isTip: idx === 4 || idx === 8 || idx === 12 || idx === 16 || idx === 20,
    }));

    return {
      jointCount: joints.length,
      fingerPolylines,
      knucklePoints,
      palmPolygonPoints,
      lifeLineStr,
      headLineStr,
      heartLineStr,
      jointCircles,
    };
  }, [palmCaptureData, size]);

  return (
    <div
      style={{
        backgroundColor: '#FAF9F6',
        border: '1px solid #E5E7EB',
        borderRadius: 14,
        padding: 16,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: 10,
      }}
    >
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        role="img"
        aria-label="손금 21개 관절 및 손금 라인 연결 일러스트"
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
          <radialGradient id="palmGlowGrad" cx="52%" cy="56%" r="55%">
            <stop offset="0%" stopColor="#FDE68A" stopOpacity="0.65" />
            <stop offset="100%" stopColor="#F8FAFC" stopOpacity="0" />
          </radialGradient>
        </defs>

        <circle
          cx={size * 0.52}
          cy={size * 0.56}
          r={size * 0.36}
          fill="url(#palmGlowGrad)"
        />

        {illustration.palmPolygonPoints && (
          <polygon
            points={illustration.palmPolygonPoints}
            fill="#FEF3C7"
            fillOpacity="0.72"
            stroke="#CBD5E1"
            strokeWidth="1.4"
            strokeLinejoin="round"
          />
        )}

        {illustration.fingerPolylines.map((chain) => (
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

        {illustration.knucklePoints && (
          <polyline
            points={illustration.knucklePoints}
            fill="none"
            stroke="#64748B"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        )}

        {illustration.lifeLineStr && (
          <polyline
            points={illustration.lifeLineStr}
            fill="none"
            stroke="#EA580C"
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        )}

        {illustration.headLineStr && (
          <polyline
            points={illustration.headLineStr}
            fill="none"
            stroke="#0D9488"
            strokeWidth="2.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        )}

        {illustration.heartLineStr && (
          <polyline
            points={illustration.heartLineStr}
            fill="none"
            stroke="#E11D48"
            strokeWidth="2.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        )}

        {illustration.jointCircles.map((pt) => (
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

      <span style={{ fontSize: 12, color: '#475569', fontWeight: 600 }}>
        손금 {illustration.jointCount}점 ·{' '}
        <span style={{ color: '#EA580C' }}>생명선</span> ·{' '}
        <span style={{ color: '#0D9488' }}>두뇌선</span> ·{' '}
        <span style={{ color: '#E11D48' }}>감정선</span>
      </span>
    </div>
  );
}