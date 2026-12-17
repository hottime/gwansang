import React, { useMemo } from 'react';
import type { Landmark3D } from '../utils/mediaPipeLandmarker';
import { buildFaceIllustrationData } from '../utils/landmarkIllustrationGeometry';

export interface FaceLandmarkSvgProps {
  landmarks: Landmark3D[];
  size?: number;
  showDots?: boolean;
  cuteStyle?: boolean;
  fillRatio?: number;
  ariaLabel?: string;
  style?: React.CSSProperties;
}

interface Pt {
  x: number;
  y: number;
}

function parsePoints(pointsStr: string): Pt[] {
  if (!pointsStr) return [];
  return pointsStr
    .split(' ')
    .map((pair) => pair.split(',').map(Number))
    .filter(([x, y]) => Number.isFinite(x) && Number.isFinite(y))
    .map(([x, y]) => ({ x, y }));
}

function getCenter(pointsStr: string): Pt | null {
  const pts = parsePoints(pointsStr);
  if (pts.length === 0) return null;
  const sum = pts.reduce((acc, p) => ({ x: acc.x + p.x, y: acc.y + p.y }), {
    x: 0,
    y: 0,
  });
  return { x: sum.x / pts.length, y: sum.y / pts.length };
}

function getBounds(pointsStr: string): {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
} | null {
  const pts = parsePoints(pointsStr);
  if (pts.length === 0) return null;
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  for (const p of pts) {
    if (p.x < minX) minX = p.x;
    if (p.x > maxX) maxX = p.x;
    if (p.y < minY) minY = p.y;
    if (p.y > maxY) maxY = p.y;
  }
  return { minX, maxX, minY, maxY };
}

export const FaceLandmarkSvg: React.FC<FaceLandmarkSvgProps> = ({
  landmarks,
  size = 260,
  showDots = true,
  cuteStyle = true,
  fillRatio = 0.68,
  ariaLabel = '얼굴 478점 특이점 일러스트',
  style,
}) => {
  const geometry = useMemo(
    () => buildFaceIllustrationData(landmarks, size, showDots, fillRatio),
    [landmarks, size, showDots, fillRatio]
  );

  if (!geometry) return null;

  const leftEyeCenter = getCenter(geometry.leftEye);
  const rightEyeCenter = getCenter(geometry.rightEye);
  const faceBounds = getBounds(geometry.oval);
  const browBounds =
    getBounds(geometry.leftEyebrow) ?? getBounds(geometry.rightEyebrow);

  const eyeMidY =
    leftEyeCenter && rightEyeCenter
      ? (leftEyeCenter.y + rightEyeCenter.y) * 0.5
      : size * 0.45;

  const minX = faceBounds ? faceBounds.minX : size * 0.25;
  const maxX = faceBounds ? faceBounds.maxX : size * 0.75;
  const minY = faceBounds ? faceBounds.minY : size * 0.24;
  const faceWidth = Math.max(44, maxX - minX);
  const midX = (minX + maxX) * 0.5;

  // 정수리 볼륨과 옆머리·앞머리 길이를 넉넉히 잡은 좌표
  const crownTopY = Math.max(size * 0.02, minY - faceWidth * 0.42);
  const leftSideX = Math.max(size * 0.04, minX - faceWidth * 0.13);
  const rightSideX = Math.min(size * 0.96, maxX + faceWidth * 0.13);
  const sideHairBottomY = Math.min(size * 0.88, eyeMidY + faceWidth * 0.24);
  const bangAnchorY = browBounds
    ? Math.max(minY + 4, browBounds.minY - faceWidth * 0.03)
    : minY + faceWidth * 0.13;

  // 좌·우 귀 위치 및 크기
  const leftEarCx = Math.max(size * 0.08, minX - faceWidth * 0.015);
  const rightEarCx = Math.min(size * 0.92, maxX + faceWidth * 0.015);
  const earCy = eyeMidY + faceWidth * 0.075;
  const earRx = Math.max(5.5, faceWidth * 0.082);
  const earRy = Math.max(10, faceWidth * 0.155);

  // 1) 뒤통수 및 옆머리: 끝이 살짝 뻗친 짧은 크롭 실루엣
  const centerHairBackPath = [
    `M ${leftSideX.toFixed(1)} ${sideHairBottomY.toFixed(1)}`,
    `L ${(leftSideX - faceWidth * 0.045).toFixed(1)} ${(eyeMidY + faceWidth * 0.03).toFixed(1)}`,
    `L ${(leftSideX + faceWidth * 0.01).toFixed(1)} ${(minY + faceWidth * 0.02).toFixed(1)}`,
    `C ${(minX + faceWidth * 0.06).toFixed(1)} ${crownTopY.toFixed(1)}, ${(midX - faceWidth * 0.22).toFixed(1)} ${(crownTopY - faceWidth * 0.03).toFixed(1)}, ${midX.toFixed(1)} ${crownTopY.toFixed(1)}`,
    `C ${(midX + faceWidth * 0.24).toFixed(1)} ${(crownTopY - faceWidth * 0.03).toFixed(1)}, ${(maxX - faceWidth * 0.06).toFixed(1)} ${crownTopY.toFixed(1)}, ${(rightSideX - faceWidth * 0.01).toFixed(1)} ${(minY + faceWidth * 0.02).toFixed(1)}`,
    `L ${(rightSideX + faceWidth * 0.045).toFixed(1)} ${(eyeMidY + faceWidth * 0.03).toFixed(1)}`,
    `L ${rightSideX.toFixed(1)} ${sideHairBottomY.toFixed(1)}`,
    `L ${(maxX + faceWidth * 0.02).toFixed(1)} ${(minY + faceWidth * 0.18).toFixed(1)}`,
    `L ${(minX - faceWidth * 0.02).toFixed(1)} ${(minY + faceWidth * 0.18).toFixed(1)}`,
    'Z',
  ].join(' ');

  // 2) 앞머리: 일자 뱅이 아닌 위·옆으로 뻗친 짧은 갈래들
  const centerBangsPath = [
    `M ${(leftSideX - faceWidth * 0.02).toFixed(1)} ${(minY + faceWidth * 0.09).toFixed(1)}`,
    `L ${(minX + faceWidth * 0.05).toFixed(1)} ${(bangAnchorY + faceWidth * 0.12).toFixed(1)}`,
    `L ${(minX + faceWidth * 0.14).toFixed(1)} ${(bangAnchorY - faceWidth * 0.02).toFixed(1)}`,
    `L ${(minX + faceWidth * 0.24).toFixed(1)} ${(bangAnchorY + faceWidth * 0.14).toFixed(1)}`,
    `L ${(minX + faceWidth * 0.34).toFixed(1)} ${(bangAnchorY - faceWidth * 0.04).toFixed(1)}`,
    `L ${(midX + faceWidth * 0.03).toFixed(1)} ${(bangAnchorY + faceWidth * 0.13).toFixed(1)}`,
    `L ${(midX + faceWidth * 0.14).toFixed(1)} ${(bangAnchorY - faceWidth * 0.04).toFixed(1)}`,
    `L ${(maxX - faceWidth * 0.22).toFixed(1)} ${(bangAnchorY + faceWidth * 0.13).toFixed(1)}`,
    `L ${(maxX - faceWidth * 0.13).toFixed(1)} ${(bangAnchorY - faceWidth * 0.02).toFixed(1)}`,
    `L ${(maxX - faceWidth * 0.04).toFixed(1)} ${(bangAnchorY + faceWidth * 0.11).toFixed(1)}`,
    `L ${(rightSideX + faceWidth * 0.02).toFixed(1)} ${(minY + faceWidth * 0.08).toFixed(1)}`,
    `C ${(rightSideX - faceWidth * 0.02).toFixed(1)} ${(crownTopY + faceWidth * 0.05).toFixed(1)}, ${(maxX - faceWidth * 0.16).toFixed(1)} ${(crownTopY + faceWidth * 0.02).toFixed(1)}, ${midX.toFixed(1)} ${(crownTopY + faceWidth * 0.03).toFixed(1)}`,
    `C ${(minX + faceWidth * 0.16).toFixed(1)} ${(crownTopY + faceWidth * 0.02).toFixed(1)}, ${(leftSideX + faceWidth * 0.02).toFixed(1)} ${(crownTopY + faceWidth * 0.05).toFixed(1)}, ${(leftSideX - faceWidth * 0.02).toFixed(1)} ${(minY + faceWidth * 0.09).toFixed(1)}`,
    'Z',
  ].join(' ');

  // 3) 뻗친 머리 결 디테일(가르마·결 흐름 강조)
  const centerHairStrands = [
    `M ${(midX - faceWidth * 0.36).toFixed(1)} ${(crownTopY + faceWidth * 0.11).toFixed(1)} L ${(midX - faceWidth * 0.42).toFixed(1)} ${(bangAnchorY + faceWidth * 0.03).toFixed(1)}`,
    `M ${(midX - faceWidth * 0.16).toFixed(1)} ${(crownTopY + faceWidth * 0.07).toFixed(1)} L ${(midX - faceWidth * 0.22).toFixed(1)} ${(bangAnchorY + faceWidth * 0.04).toFixed(1)}`,
    `M ${(midX + faceWidth * 0.06).toFixed(1)} ${(crownTopY + faceWidth * 0.07).toFixed(1)} L ${(midX + faceWidth * 0.12).toFixed(1)} ${(bangAnchorY + faceWidth * 0.03).toFixed(1)}`,
    `M ${(midX + faceWidth * 0.28).toFixed(1)} ${(crownTopY + faceWidth * 0.1).toFixed(1)} L ${(midX + faceWidth * 0.38).toFixed(1)} ${(bangAnchorY + faceWidth * 0.04).toFixed(1)}`,
  ];

  return (
    <svg
      width={geometry.size}
      height={geometry.size}
      viewBox={`0 0 ${geometry.size} ${geometry.size}`}
      role="img"
      aria-label={ariaLabel}
      style={{
        width: '100%',
        maxWidth: geometry.size,
        height: 'auto',
        borderRadius: 16,
        backgroundColor: cuteStyle ? '#FFFDF8' : '#FAF9F6',
        border: cuteStyle
          ? '2px solid rgba(255, 255, 255, 0.35)'
          : '1.5px solid #CBD5E1',
        ...style,
      }}
    >
      <defs>
        <radialGradient id="spikySkinGrad" cx="46%" cy="36%" r="68%">
          <stop offset="0%" stopColor="#FFF7ED" />
          <stop offset="72%" stopColor="#FDE5CA" />
          <stop offset="100%" stopColor="#F5C99E" />
        </radialGradient>
        <linearGradient id="spikyHairGrad" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#4B5563" />
          <stop offset="55%" stopColor="#27303F" />
          <stop offset="100%" stopColor="#141A24" />
        </linearGradient>
        <radialGradient id="spikyBlushGrad" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#FB7185" stopOpacity="0.42" />
          <stop offset="100%" stopColor="#FB7185" stopOpacity="0" />
        </radialGradient>
      </defs>

      {cuteStyle && (
        <path
          d={centerHairBackPath}
          fill="url(#spikyHairGrad)"
          stroke="#1E293B"
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
      )}

      {cuteStyle && (
        <>
          <ellipse
            cx={leftEarCx}
            cy={earCy}
            rx={earRx}
            ry={earRy}
            fill="url(#spikySkinGrad)"
            stroke="#334155"
            strokeWidth="2"
          />
          <path
            d={`M ${(leftEarCx + earRx * 0.25).toFixed(1)} ${(earCy - earRy * 0.42).toFixed(1)} Q ${(leftEarCx - earRx * 0.3).toFixed(1)} ${earCy.toFixed(1)}, ${(leftEarCx + earRx * 0.2).toFixed(1)} ${(earCy + earRy * 0.42).toFixed(1)}`}
            fill="none"
            stroke="#64748B"
            strokeWidth="1.5"
            strokeLinecap="round"
          />

          <ellipse
            cx={rightEarCx}
            cy={earCy}
            rx={earRx}
            ry={earRy}
            fill="url(#spikySkinGrad)"
            stroke="#334155"
            strokeWidth="2"
          />
          <path
            d={`M ${(rightEarCx - earRx * 0.25).toFixed(1)} ${(earCy - earRy * 0.42).toFixed(1)} Q ${(rightEarCx + earRx * 0.3).toFixed(1)} ${earCy.toFixed(1)}, ${(rightEarCx - earRx * 0.2).toFixed(1)} ${(earCy + earRy * 0.42).toFixed(1)}`}
            fill="none"
            stroke="#64748B"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
        </>
      )}

      <polygon
        points={geometry.oval}
        fill={cuteStyle ? 'url(#spikySkinGrad)' : '#FDE8D3'}
        stroke={cuteStyle ? '#334155' : '#475569'}
        strokeWidth="2"
        strokeLinejoin="round"
      />

      {!cuteStyle && geometry.jawline && (
        <polyline
          points={geometry.jawline}
          fill="none"
          stroke="#64748B"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          opacity="0.75"
        />
      )}

      {cuteStyle && (
        <>
          <path
            d={centerBangsPath}
            fill="url(#spikyHairGrad)"
            stroke="#1E293B"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          {centerHairStrands.map((d, idx) => (
            <path
              key={idx}
              d={d}
              fill="none"
              stroke="#94A3B8"
              strokeWidth="1.5"
              strokeLinecap="round"
              opacity="0.75"
            />
          ))}
        </>
      )}

      {cuteStyle && leftEyeCenter && (
        <circle
          cx={leftEyeCenter.x}
          cy={leftEyeCenter.y + size * 0.1}
          r={size * 0.052}
          fill="url(#spikyBlushGrad)"
        />
      )}
      {cuteStyle && rightEyeCenter && (
        <circle
          cx={rightEyeCenter.x}
          cy={rightEyeCenter.y + size * 0.1}
          r={size * 0.052}
          fill="url(#spikyBlushGrad)"
        />
      )}

      {geometry.leftEyebrow && (
        <polyline
          points={geometry.leftEyebrow}
          fill="none"
          stroke="#334155"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}
      {geometry.rightEyebrow && (
        <polyline
          points={geometry.rightEyebrow}
          fill="none"
          stroke="#334155"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}

      <polyline
        points={geometry.leftEye}
        fill={cuteStyle ? '#1E293B' : 'rgba(51, 65, 85, 0.25)'}
        stroke="#1E293B"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <polyline
        points={geometry.rightEye}
        fill={cuteStyle ? '#1E293B' : 'rgba(51, 65, 85, 0.25)'}
        stroke="#1E293B"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />

      {cuteStyle && leftEyeCenter && (
        <circle
          cx={leftEyeCenter.x - 1.4}
          cy={leftEyeCenter.y - 1.4}
          r={Math.max(1.5, size * 0.01)}
          fill="#FFFFFF"
        />
      )}
      {cuteStyle && rightEyeCenter && (
        <circle
          cx={rightEyeCenter.x - 1.4}
          cy={rightEyeCenter.y - 1.4}
          r={Math.max(1.5, size * 0.01)}
          fill="#FFFFFF"
        />
      )}

      {geometry.noseBridge && (
        <polyline
          points={geometry.noseBridge}
          fill="none"
          stroke="#A8A29E"
          strokeWidth="1.4"
          strokeLinecap="round"
          opacity="0.85"
        />
      )}
      {geometry.noseTip && (
        <polyline
          points={geometry.noseTip}
          fill="none"
          stroke="#8C7A6B"
          strokeWidth="1.7"
          strokeLinecap="round"
          strokeLinejoin="round"
          opacity="0.88"
        />
      )}

      <polygon
        points={geometry.lips}
        fill={cuteStyle ? '#F48FB1' : '#F29BB2'}
        fillOpacity={cuteStyle ? '0.72' : '0.58'}
        stroke={cuteStyle ? '#C26D8A' : '#B5657E'}
        strokeWidth="1.6"
        strokeLinejoin="round"
      />

      {geometry.dots.map((dot) => (
        <circle
          key={dot.key}
          cx={dot.cx}
          cy={dot.cy}
          r="1.1"
          fill="#3B82F6"
          opacity="0.55"
        />
      ))}
    </svg>
  );
};