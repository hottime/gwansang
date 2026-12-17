import React from 'react';
import type { PalmLinesData, PalmPoint } from '../App';

interface PalmGuideOverlayProps {
  landmarks21?: PalmPoint[];
  lines?: PalmLinesData;
  isReady?: boolean;
  stableCount?: number;
  requiredFrames?: number;
  showLabels?: boolean;
}

// 21개 핸드 랜드마크 연결 엣지(손목 ~ 5손가락 관절)
const HAND_CONNECTIONS: Array<[number, number]> = [
  [0, 1], [1, 2], [2, 3], [3, 4],       // 엄지
  [0, 5], [5, 6], [6, 7], [7, 8],       // 검지
  [5, 9], [9, 10], [10, 11], [11, 12],  // 중지
  [9, 13], [13, 14], [14, 15], [15, 16],// 약지
  [13, 17], [0, 17], [17, 18], [18, 19], [19, 20], // 새끼
];

// 좌표가 없을 때 보여줄 기본 손바닥 21개 관절 가이드 좌표(정규화 0..1)
// 화면 안에 여유 있게 들어오는 적정 가이드 손바닥 좌표(정규화 0..1)
const DEFAULT_GUIDE_HAND_21: PalmPoint[] = [
  { x: 0.50, y: 0.78 }, // 0: 손목
  { x: 0.42, y: 0.70 }, // 1: 엄지 CMC
  { x: 0.36, y: 0.62 }, // 2: 엄지 MCP
  { x: 0.31, y: 0.55 }, // 3: 엄지 IP
  { x: 0.27, y: 0.49 }, // 4: 엄지 끝
  { x: 0.41, y: 0.51 }, // 5: 검지 MCP
  { x: 0.39, y: 0.41 }, // 6: 검지 PIP
  { x: 0.38, y: 0.33 }, // 7: 검지 DIP
  { x: 0.37, y: 0.26 }, // 8: 검지 끝
  { x: 0.47, y: 0.50 }, // 9: 중지 MCP
  { x: 0.47, y: 0.39 }, // 10: 중지 PIP
  { x: 0.47, y: 0.30 }, // 11: 중지 DIP
  { x: 0.47, y: 0.23 }, // 12: 중지 끝
  { x: 0.53, y: 0.51 }, // 13: 약지 MCP
  { x: 0.54, y: 0.41 }, // 14: 약지 PIP
  { x: 0.55, y: 0.33 }, // 15: 약지 DIP
  { x: 0.56, y: 0.26 }, // 16: 약지 끝
  { x: 0.59, y: 0.54 }, // 17: 새끼 MCP
  { x: 0.62, y: 0.45 }, // 18: 새끼 PIP
  { x: 0.64, y: 0.38 }, // 19: 새끼 DIP
  { x: 0.66, y: 0.32 }, // 20: 새끼 끝
];

// 기본 3대선(생명선·두뇌선·감정선) 가이드 경로(정규화 0..1)
const DEFAULT_GUIDE_LINES: PalmLinesData = {
  // 생명선: 검지 아래~엄지 뿌리 감싸며 손목 방향으로 곡선
  lifeLine: [
    { x: 0.44, y: 0.54 },
    { x: 0.40, y: 0.62 },
    { x: 0.41, y: 0.70 },
    { x: 0.46, y: 0.76 },
  ],
  // 두뇌선: 생명선 시작점 부근에서 손바닥 중앙을 가로질러 외측으로
  headLine: [
    { x: 0.44, y: 0.56 },
    { x: 0.49, y: 0.59 },
    { x: 0.55, y: 0.62 },
    { x: 0.60, y: 0.65 },
  ],
  // 감정선: 새끼 MCP 아래에서 검지·중지 사이 방향으로 가로지름
  heartLine: [
    { x: 0.60, y: 0.53 },
    { x: 0.54, y: 0.53 },
    { x: 0.49, y: 0.52 },
    { x: 0.43, y: 0.52 },
  ],
};

function pointsToSvgPath(points: PalmPoint[], width: number, height: number): string {
  if (!points || points.length === 0) return '';
  return points
    .map((pt, idx) => {
      const px = (pt.x * width).toFixed(1);
      const py = (pt.y * height).toFixed(1);
      return `${idx === 0 ? 'M' : 'L'} ${px} ${py}`;
    })
    .join(' ');
}

export const PalmGuideOverlay: React.FC<PalmGuideOverlayProps> = ({
  landmarks21,
  lines,
  isReady = false,
  stableCount = 0,
  requiredFrames = 5,
  showLabels = true,
}) => {
  const hasLiveJoints = Array.isArray(landmarks21) && landmarks21.length >= 21;
  const activeJoints = hasLiveJoints ? landmarks21.slice(0, 21) : DEFAULT_GUIDE_HAND_21;

  const hasLiveLife = Boolean(lines?.lifeLine && lines.lifeLine.length >= 2);
  const hasLiveHead = Boolean(lines?.headLine && lines.headLine.length >= 2);
  const hasLiveHeart = Boolean(lines?.heartLine && lines.heartLine.length >= 2);

  const activeLines: PalmLinesData = {
    lifeLine: hasLiveLife ? lines!.lifeLine : DEFAULT_GUIDE_LINES.lifeLine,
    headLine: hasLiveHead ? lines!.headLine : DEFAULT_GUIDE_LINES.headLine,
    heartLine: hasLiveHeart ? lines!.heartLine : DEFAULT_GUIDE_LINES.heartLine,
  };

  const viewW = 400;
  const viewH = 300;

  const strokeColor = isReady ? '#4ADE80' : '#38BDF8';
  const jointFill = isReady ? '#22C55E' : '#F8FAFC';

  const lifePath = pointsToSvgPath(activeLines.lifeLine, viewW, viewH);
  const headPath = pointsToSvgPath(activeLines.headLine, viewW, viewH);
  const heartPath = pointsToSvgPath(activeLines.heartLine, viewW, viewH);

  const lifeLabelPt = activeLines.lifeLine[Math.floor(activeLines.lifeLine.length / 2)] ?? {
    x: 0.36,
    y: 0.66,
  };
  const headLabelPt = activeLines.headLine[Math.floor(activeLines.headLine.length / 2)] ?? {
    x: 0.54,
    y: 0.61,
  };
  const heartLabelPt = activeLines.heartLine[Math.floor(activeLines.heartLine.length / 2)] ?? {
    x: 0.53,
    y: 0.49,
  };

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
        {/* 손바닥 중앙 정렬 가이드 영역 */}
        <ellipse
          cx={viewW * 0.48}
          cy={viewH * 0.54}
          rx={viewW * 0.16}
          ry={viewH * 0.20}
          fill={isReady ? 'rgba(34, 197, 94, 0.08)' : 'rgba(56, 189, 248, 0.05)'}
          stroke={strokeColor}
          strokeWidth={1.6}
          strokeDasharray="5 4"
          opacity={hasLiveJoints ? 0.55 : 0.85}
        />

        {/* 21개 관절 연결선 */}
        {HAND_CONNECTIONS.map(([fromIdx, toIdx]) => {
          const a = activeJoints[fromIdx];
          const b = activeJoints[toIdx];
          if (!a || !b) return null;
          return (
            <line
              key={`${fromIdx}-${toIdx}`}
              x1={a.x * viewW}
              y1={a.y * viewH}
              x2={b.x * viewW}
              y2={b.y * viewH}
              stroke={strokeColor}
              strokeWidth={hasLiveJoints ? 1.8 : 1.3}
              strokeDasharray={hasLiveJoints ? undefined : '3 3'}
              opacity={hasLiveJoints ? 0.92 : 0.65}
            />
          );
        })}

        {/* 3대선(생명선·두뇌선·감정선) 가이드/검출 경로 */}
        {lifePath && (
          <path
            d={lifePath}
            fill="none"
            stroke={hasLiveLife ? '#34D399' : '#FBBF24'}
            strokeWidth={hasLiveLife ? 3 : 2.2}
            strokeDasharray={hasLiveLife ? undefined : '5 3'}
            strokeLinecap="round"
          />
        )}
        {headPath && (
          <path
            d={headPath}
            fill="none"
            stroke={hasLiveHead ? '#60A5FA' : '#38BDF8'}
            strokeWidth={hasLiveHead ? 3 : 2.2}
            strokeDasharray={hasLiveHead ? undefined : '5 3'}
            strokeLinecap="round"
          />
        )}
        {heartPath && (
          <path
            d={heartPath}
            fill="none"
            stroke={hasLiveHeart ? '#F472B6' : '#F9A8D4'}
            strokeWidth={hasLiveHeart ? 3 : 2.2}
            strokeDasharray={hasLiveHeart ? undefined : '5 3'}
            strokeLinecap="round"
          />
        )}

        {/* 21개 관절 포인트 */}
        {activeJoints.map((pt, idx) => {
          const isKeyJoint = [0, 4, 8, 12, 16, 20].includes(idx);
          return (
            <circle
              key={idx}
              cx={pt.x * viewW}
              cy={pt.y * viewH}
              r={isKeyJoint ? 4.2 : 2.8}
              fill={jointFill}
              stroke="#0F172A"
              strokeWidth={1.2}
              opacity={hasLiveJoints ? 0.96 : 0.78}
            />
          );
        })}

        {/* 생명선 · 두뇌선 · 감정선 라벨 */}
        {showLabels && (
          <>
            <text
              x={lifeLabelPt.x * viewW - 8}
              y={lifeLabelPt.y * viewH}
              fill="#FDE68A"
              fontSize="10"
              fontWeight="700"
              textAnchor="end"
            >
              생명선
            </text>
            <text
              x={headLabelPt.x * viewW + 6}
              y={headLabelPt.y * viewH + 11}
              fill="#BAE6FD"
              fontSize="10"
              fontWeight="700"
            >
              두뇌선
            </text>
            <text
              x={heartLabelPt.x * viewW}
              y={heartLabelPt.y * viewH - 6}
              fill="#FBCFE8"
              fontSize="10"
              fontWeight="700"
              textAnchor="middle"
            >
              감정선
            </text>
          </>
        )}
      </svg>

      {/* 하단 3대선 범례 & 안정화 배지 */}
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
        <span style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
          <span>● 21관절</span>
          <span style={{ color: '#FDE68A' }}>— 생명선</span>
          <span style={{ color: '#BAE6FD' }}>— 두뇌선</span>
          <span style={{ color: '#FBCFE8' }}>— 감정선</span>
        </span>
        <span style={{ color: isReady ? '#4ADE80' : '#E2E8F0', whiteSpace: 'nowrap' }}>
          {isReady ? `안정화 ${stableCount}/${requiredFrames}` : '정렬 대기'}
        </span>
      </div>
    </div>
  );
};