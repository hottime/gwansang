import React, { useMemo } from 'react';
import type { PalmCapturePayload } from '../types/gwansang';
import { buildPalmIllustrationData } from '../utils/landmarkIllustrationGeometry';

export interface PalmLandmarkSvgProps {
  palmData: PalmCapturePayload;
  size?: number;
}

export const PalmLandmarkSvg: React.FC<PalmLandmarkSvgProps> = ({
  palmData,
  size = 260,
}) => {
  const data = useMemo(
    () => buildPalmIllustrationData(palmData, size),
    [palmData, size]
  );

  if (!data) return null;

  return (
    <svg
      width={data.size}
      height={data.size}
      viewBox={`0 0 ${data.size} ${data.size}`}
      role="img"
      aria-label="손금 21개 관절 및 손금 라인 연결 일러스트"
      style={{
        width: '100%',
        maxWidth: data.size,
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
        cx={data.size * 0.52}
        cy={data.size * 0.56}
        r={data.size * 0.36}
        fill="url(#palmGlowGrad)"
      />

      {data.palmPolygonPoints && (
        <polygon
          points={data.palmPolygonPoints}
          fill="#FEF3C7"
          fillOpacity="0.72"
          stroke="#CBD5E1"
          strokeWidth="1.4"
          strokeLinejoin="round"
        />
      )}

      {data.fingerPolylines.map((chain) => (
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

      {data.knucklePoints && (
        <polyline
          points={data.knucklePoints}
          fill="none"
          stroke="#64748B"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}

      {data.lifeLineStr && (
        <polyline
          points={data.lifeLineStr}
          fill="none"
          stroke="#EA580C"
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}

      {data.headLineStr && (
        <polyline
          points={data.headLineStr}
          fill="none"
          stroke="#0D9488"
          strokeWidth="2.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}

      {data.heartLineStr && (
        <polyline
          points={data.heartLineStr}
          fill="none"
          stroke="#E11D48"
          strokeWidth="2.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}

      {data.jointCircles.map((pt) => (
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