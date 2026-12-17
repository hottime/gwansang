import type { FaceFeatureVector } from '../types/gwansang';

export interface NormalizedPoint {
  x: number;
  y: number;
  z?: number;
}

function clamp(val: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, val));
}

function dist2D(a: NormalizedPoint, b: NormalizedPoint): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

/**
 * MediaPipe FaceLandmarker 478 포인트 기준 주요 랜드마크 인덱스:
 * - 10: 이마 상단
 * - 168: 미간/콧대 상단
 * - 2: 코끝 하단
 * - 152: 턱끝
 * - 33, 133: 좌측 눈 외측/내측
 * - 362, 263: 우측 눈 내측/외측
 * - 48, 280: 코 좌/우 콧망울 외측
 * - 61, 291: 입 좌/우 입꼬리
 * - 234, 454: 좌/우 광대/하관 외곽
 */
export function extractFeaturesFromLandmarks(
  landmarks: NormalizedPoint[],
  base: FaceFeatureVector
): Partial<FaceFeatureVector> {
  if (!landmarks || landmarks.length < 455) {
    return {};
  }

  const foreheadTop = landmarks[10];
  const browBridge = landmarks[168];
  const noseTip = landmarks[2];
  const chinTip = landmarks[152];

  const leftEyeOuter = landmarks[33];
  const leftEyeInner = landmarks[133];
  const rightEyeInner = landmarks[362];
  const rightEyeOuter = landmarks[263];

  const leftNostril = landmarks[48];
  const rightNostril = landmarks[280];

  const leftMouth = landmarks[61];
  const rightMouth = landmarks[291];

  const leftCheek = landmarks[234];
  const rightCheek = landmarks[454];

  // 1. 삼정 비율 (초년: 이마~미간, 중년: 미간~코끝, 말년: 코끝~턱끝)
  const upperLen = Math.max(0.001, dist2D(foreheadTop, browBridge));
  const middleLen = Math.max(0.001, dist2D(browBridge, noseTip));
  const lowerLen = Math.max(0.001, dist2D(noseTip, chinTip));
  const totalLen = upperLen + middleLen + lowerLen;

  const r1 = clamp(upperLen / totalLen, 0.2, 0.5);
  const r2 = clamp(middleLen / totalLen, 0.2, 0.5);
  const r3 = clamp(1 - r1 - r2, 0.15, 0.55);
  const sumR = r1 + r2 + r3;
  const samjeongRatio: [number, number, number] = [
    Number((r1 / sumR).toFixed(3)),
    Number((r2 / sumR).toFixed(3)),
    Number((r3 / sumR).toFixed(3)),
  ];

  // 기준 얼굴 너비
  const faceWidth = Math.max(0.001, dist2D(leftCheek, rightCheek));

  // 2. 눈꼬리 각도 (양수: 올라감, 음수: 처짐)
  const leftSlantDeg =
    (Math.atan2(leftEyeInner.y - leftEyeOuter.y, Math.max(0.001, leftEyeInner.x - leftEyeOuter.x)) *
      180) /
    Math.PI;
  const rightSlantDeg =
    (Math.atan2(rightEyeInner.y - rightEyeOuter.y, Math.max(0.001, rightEyeOuter.x - rightEyeInner.x)) *
      180) /
    Math.PI;
  const eyeSlantAngle = Number(
    clamp(((leftSlantDeg + rightSlantDeg) / 2) * 1.4, -8, 10).toFixed(1)
  );

  // 3. 미간 비율
  const glabellaDist = dist2D(leftEyeInner, rightEyeInner);
  const glabellaRatio = Number(clamp(glabellaDist / faceWidth, 0.15, 0.4).toFixed(2));

  // 4. 코 너비 비율
  const noseWidth = dist2D(leftNostril, rightNostril);
  const noseWidthRatio = Number(clamp(noseWidth / faceWidth, 0.2, 0.4).toFixed(2));

  // 5. 입꼬리 각도 (입 중앙 y 대비 입꼬리 y 차이 기반)
  const mouthCenterY = (leftMouth.y + rightMouth.y) / 2;
  const noseToMouthY = Math.max(0.01, mouthCenterY - noseTip.y);
  const cornerLiftRatio = (mouthCenterY - (leftMouth.y + rightMouth.y) / 2) / noseToMouthY;
  // 정면 정지 프레임에서 좌우 입꼬리 평균 기울기 보정
  const mouthSlopeLeft =
    (Math.atan2(mouthCenterY - leftMouth.y, Math.max(0.001, noseTip.x - leftMouth.x)) * 180) /
    Math.PI;
  const mouthSlopeRight =
    (Math.atan2(mouthCenterY - rightMouth.y, Math.max(0.001, rightMouth.x - noseTip.x)) * 180) /
    Math.PI;
  const mouthCornerAngle = Number(
    clamp(((mouthSlopeLeft + mouthSlopeRight) / 2 + cornerLiftRatio * 10) * 0.6, -4, 8).toFixed(1)
  );

  // 6. 하관 너비 비율
  const jawWidthRatio = Number(clamp(faceWidth / Math.max(0.01, totalLen), 0.62, 0.92).toFixed(2));

  return {
    ...base,
    samjeongRatio,
    eyeSlantAngle,
    glabellaRatio,
    noseWidthRatio,
    mouthCornerAngle,
    jawWidthRatio,
  };
}