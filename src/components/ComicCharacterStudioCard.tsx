import React, { useMemo } from 'react';
import type { Landmark3D } from '../utils/mediaPipeLandmarker';
import type { PalmCapturePayload } from '../types/gwansang';
import { sanitizePalmCopy } from '../utils/palmTextSanitizer';

export interface ComicCharacterStudioCardProps {
  title?: string;
  subtitle?: string;
  landmarks478?: Landmark3D[] | null;
  palmCaptureData?: PalmCapturePayload | null;
  fallbackAvatar: React.ReactNode;
}

const FACE_OVAL_INDICES = [
  10, 338, 297, 332, 284, 251, 389, 356, 454, 323, 361, 288, 397, 365, 379, 378,
  400, 377, 152, 148, 176, 149, 150, 136, 172, 58, 132, 93, 234, 127, 162, 21,
  54, 103, 67, 109, 10,
];
const LEFT_EYE_INDICES = [33, 160, 158, 133, 153, 144, 33];
const RIGHT_EYE_INDICES = [362, 385, 387, 263, 373, 380, 362];
const LIPS_INDICES = [
  61, 185, 40, 39, 37, 0, 267, 269, 270, 409, 291, 375, 321, 405, 314, 17, 84,
  181, 91, 146, 61,
];
const NOSE_BRIDGE_INDICES = [168, 6, 197, 195, 5, 4, 1];

function toPolylineString(
  landmarks: Landmark3D[],
  indices: number[],
  width: number,
  height: number
): string {
  return indices
    .filter((idx) => idx >= 0 && idx < landmarks.length)
    .map((idx) => {
      const pt = landmarks[idx];
      const x = Math.max(0.04, Math.min(0.96, pt.x)) * width;
      const y = Math.max(0.04, Math.min(0.96, pt.y)) * height;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');
}

export const ComicCharacterStudioCard: React.FC<ComicCharacterStudioCardProps> = ({
  title = '특이점 좌표 기반 일러스트',
  subtitle = '카메라로 추출한 특이점 좌표를 바탕으로 그린 일러스트입니다.',
  landmarks478,
  palmCaptureData,
  fallbackAvatar,
}) => {
  const width = 260;
  const height = 260;

  const faceDrawing = useMemo(() => {
    if (!landmarks478 || landmarks478.length < 300) return null;
    return {
      totalCount: landmarks478.length,
      oval: toPolylineString(landmarks478, FACE_OVAL_INDICES, width, height),
      leftEye: toPolylineString(landmarks478, LEFT_EYE_INDICES, width, height),
      rightEye: toPolylineString(landmarks478, RIGHT_EYE_INDICES, width, height),
      lips: toPolylineString(landmarks478, LIPS_INDICES, width, height),
      nose: toPolylineString(landmarks478, NOSE_BRIDGE_INDICES, width, height),
      // 478개 특이점 좌표를 화면에 점으로 직접 찍어 보여줌
      dots: landmarks478.map((pt, idx) => ({
        key: idx,
        cx: Math.max(0.03, Math.min(0.97, pt.x)) * width,
        cy: Math.max(0.03, Math.min(0.97, pt.y)) * height,
      })),
    };
  }, [landmarks478]);

  const palmDots = useMemo(() => {
    if (!palmCaptureData?.landmarks21?.length) return null;
    return palmCaptureData.landmarks21.map((pt, idx) => ({
      key: idx,
      cx: Math.max(0.05, Math.min(0.95, pt.x)) * width,
      cy: Math.max(0.05, Math.min(0.95, pt.y)) * height,
    }));
  }, [palmCaptureData]);

  return (
    <section
      aria-label="특이점 좌표 일러스트"
      style={{
        backgroundColor: '#FFFFFF',
        border: '1px solid #E5E7EB',
        borderRadius: 16,
        padding: 24,
        display: 'flex',
        flexDirection: 'column',
        gap: 14,
      }}
    >
      <div>
        <span
          style={{
            fontSize: 11,
            fontWeight: 700,
            letterSpacing: '0.08em',
            color: '#1D4ED8',
          }}
        >
          LANDMARK ILLUSTRATION
        </span>
        <h3
          style={{
            margin: '6px 0 0',
            fontSize: 19,
            lineHeight: 1.35,
            fontWeight: 700,
            color: '#111827',
          }}
        >
          {sanitizePalmCopy(title)}
        </h3>
        <p style={{ margin: '4px 0 0', fontSize: 12.5, color: '#4B5563' }}>
          {sanitizePalmCopy(subtitle)}
        </p>
      </div>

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
        {faceDrawing ? (
          <svg
            width={width}
            height={height}
            viewBox={`0 0 ${width} ${height}`}
            role="img"
            aria-label="얼굴 특이점 좌표 일러스트"
            style={{
              width: '100%',
              maxWidth: 260,
              height: 'auto',
              borderRadius: 14,
              backgroundColor: '#FFFBEB',
              border: '2px solid #1E293B',
            }}
          >
            <polygon
              points={faceDrawing.oval}
              fill="#FDE6C4"
              stroke="#1E293B"
              strokeWidth="2.2"
              strokeLinejoin="round"
            />
            <polyline
              points={faceDrawing.leftEye}
              fill="rgba(30, 41, 59, 0.16)"
              stroke="#0F172A"
              strokeWidth="1.9"
              strokeLinejoin="round"
            />
            <polyline
              points={faceDrawing.rightEye}
              fill="rgba(30, 41, 59, 0.16)"
              stroke="#0F172A"
              strokeWidth="1.9"
              strokeLinejoin="round"
            />
            <polyline
              points={faceDrawing.nose}
              fill="none"
              stroke="#475569"
              strokeWidth="1.7"
              strokeLinecap="round"
            />
            <polygon
              points={faceDrawing.lips}
              fill="#FB7185"
              fillOpacity="0.65"
              stroke="#9F1239"
              strokeWidth="1.7"
              strokeLinejoin="round"
            />
            {faceDrawing.dots.map((dot) => (
              <circle
                key={dot.key}
                cx={dot.cx}
                cy={dot.cy}
                r="1.15"
                fill="#2563EB"
                opacity="0.68"
              />
            ))}
          </svg>
        ) : palmDots ? (
          <svg
            width={width}
            height={height}
            viewBox={`0 0 ${width} ${height}`}
            role="img"
            aria-label="손금 특이점 좌표 일러스트"
            style={{
              width: '100%',
              maxWidth: 260,
              height: 'auto',
              borderRadius: 14,
              backgroundColor: '#F8FAFC',
              border: '2px solid #1E293B',
            }}
          >
            {palmDots.map((pt) => (
              <circle
                key={pt.key}
                cx={pt.cx}
                cy={pt.cy}
                r="4"
                fill="#0F766E"
                stroke="#FFFFFF"
                strokeWidth="1.4"
              />
            ))}
          </svg>
        ) : (
          fallbackAvatar
        )}

        <span style={{ fontSize: 12, color: '#475569', fontWeight: 500 }}>
          {faceDrawing
            ? `얼굴 특이점 ${faceDrawing.totalCount}개 좌표 반영됨`
            : palmDots
              ? `손금 특이점 ${palmDots.length}개 좌표 반영됨`
              : '포착된 특이점 좌표 대기 중'}
        </span>
      </div>
    </section>
  );
};