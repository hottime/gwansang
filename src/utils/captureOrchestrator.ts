// src/utils/captureOrchestrator.ts 상단 import 부분
import type {
  FaceFeatureVector,
  PalmCapturePayload,
  PalmLinesData,
  PalmPoint,
} from '../types/gwansang';
import type { CameraGuideStatus, Landmark3D } from './mediaPipeLandmarker';
import { averagePalmFrames } from './palmDetector';

export const MAX_ROLL_DEG = 10;
export const MIN_FACE_WIDTH_RATIO = 0.24;
export const MAX_FACE_WIDTH_RATIO = 0.68;

export function buildFallback478Landmarks(features: FaceFeatureVector): Landmark3D[] {
  const [upper, mid, lower] = features.samjeongRatio;
  const yawOffset = Math.max(-0.04, Math.min(0.04, features.eyeSlantAngle * 0.002));
  const mouthLift = Math.max(-0.015, Math.min(0.015, features.mouthCornerAngle * 0.0012));
  const noseHalf = Math.max(0.025, Math.min(0.065, features.noseWidthRatio * 0.14));
  const jawHalf = Math.max(0.08, Math.min(0.16, features.jawWidthRatio * 0.15));

  const points: Landmark3D[] = [];
  for (let i = 0; i < 478; i += 1) {
    const angle = (i / 478) * Math.PI * 2;
    const ring = (i % 19) / 19;
    points.push({
      x: Number((0.5 + Math.cos(angle) * (0.04 + ring * 0.14) + yawOffset).toFixed(5)),
      y: Number((0.48 + Math.sin(angle) * (0.04 + ring * 0.18)).toFixed(5)),
      z: Number((Math.sin(angle * 2) * 0.025 - ring * 0.02).toFixed(5)),
    });
  }

  points[10] = { x: 0.5 + yawOffset, y: Number((0.46 - upper * 0.45).toFixed(5)), z: -0.02 };
  points[168] = { x: 0.5 + yawOffset, y: 0.43, z: -0.035 };
  points[2] = { x: 0.5 + yawOffset * 1.2, y: Number((0.43 + mid * 0.42).toFixed(5)), z: -0.05 };
  points[152] = {
    x: 0.5 + yawOffset,
    y: Number((0.43 + mid * 0.42 + lower * 0.48).toFixed(5)),
    z: -0.02,
  };

  points[33] = { x: 0.42 + yawOffset, y: 0.41, z: -0.02 };
  points[133] = { x: 0.465 + yawOffset, y: 0.415, z: -0.025 };
  points[263] = { x: 0.58 + yawOffset, y: 0.41, z: -0.02 };
  points[362] = { x: 0.535 + yawOffset, y: 0.415, z: -0.025 };

  points[48] = { x: Number((0.5 - noseHalf + yawOffset).toFixed(5)), y: 0.52, z: -0.035 };
  points[278] = { x: Number((0.5 + noseHalf + yawOffset).toFixed(5)), y: 0.52, z: -0.035 };

  points[61] = {
    x: 0.45 + yawOffset,
    y: Number((0.61 - mouthLift).toFixed(5)),
    z: -0.025,
  };
  points[291] = {
    x: 0.55 + yawOffset,
    y: Number((0.61 - mouthLift).toFixed(5)),
    z: -0.025,
  };
  points[0] = { x: 0.5 + yawOffset, y: 0.595, z: -0.03 };
  points[17] = { x: 0.5 + yawOffset, y: 0.625, z: -0.03 };

  points[234] = { x: 0.34 + yawOffset, y: 0.49, z: 0.01 };
  points[454] = { x: 0.66 + yawOffset, y: 0.49, z: 0.01 };
  points[136] = { x: Number((0.5 - jawHalf + yawOffset).toFixed(5)), y: 0.62, z: 0.005 };
  points[365] = { x: Number((0.5 + jawHalf + yawOffset).toFixed(5)), y: 0.62, z: 0.005 };

  return points;
}

export function isFaceReadyForAutoCapture(
  landmarks: Landmark3D[] | null,
  guide: CameraGuideStatus
): landmarks is Landmark3D[] {
  if (!landmarks || landmarks.length < 468) return false;
  if (!guide.detected || guide.statusLevel !== 'ready') return false;

  if (
    typeof guide.rollDeg !== 'number' ||
    !Number.isFinite(guide.rollDeg) ||
    Math.abs(guide.rollDeg) > MAX_ROLL_DEG
  ) {
    return false;
  }

  if (
    typeof guide.faceWidthRatio === 'number' &&
    Number.isFinite(guide.faceWidthRatio) &&
    (guide.faceWidthRatio < MIN_FACE_WIDTH_RATIO ||
      guide.faceWidthRatio > MAX_FACE_WIDTH_RATIO)
  ) {
    return false;
  }

  const essentialIndices = [10, 168, 1, 2, 152, 33, 133, 263, 362, 61, 291, 234, 454];
  for (const idx of essentialIndices) {
    const pt = landmarks[idx];
    if (
      !pt ||
      typeof pt.x !== 'number' ||
      typeof pt.y !== 'number' ||
      !Number.isFinite(pt.x) ||
      !Number.isFinite(pt.y)
    ) {
      return false;
    }
    if (pt.x < 0.05 || pt.x > 0.95 || pt.y < 0.05 || pt.y > 0.95) {
      return false;
    }
  }
  return true;
}

export function average478Landmarks(frames: Landmark3D[][]): Landmark3D[] {
  if (frames.length === 0) return [];
  const count = frames[0].length;
  const result: Landmark3D[] = [];

  for (let i = 0; i < count; i += 1) {
    let sumX = 0;
    let sumY = 0;
    let sumZ = 0;
    let valid = 0;

    for (const frame of frames) {
      const pt = frame[i];
      if (pt) {
        sumX += pt.x;
        sumY += pt.y;
        sumZ += pt.z;
        valid += 1;
      }
    }

    result.push({
      x: Number((sumX / Math.max(1, valid)).toFixed(5)),
      y: Number((sumY / Math.max(1, valid)).toFixed(5)),
      z: Number((sumZ / Math.max(1, valid)).toFixed(5)),
    });
  }
  return result;
}

export function buildFallbackPalmPayload(
  savedFarJoints: PalmPoint[] | undefined,
  partialFrames: Array<{
    landmarks21: PalmPoint[];
    lines: PalmLinesData;
    palmScaleRatio: number;
  }>
): PalmCapturePayload {
  if (partialFrames.length > 0) {
    const aggregated = averagePalmFrames(partialFrames);
    return {
      ...aggregated,
      landmarks21:
        savedFarJoints && savedFarJoints.length === 21
          ? savedFarJoints
          : aggregated.landmarks21,
    };
  }

  return {
    landmarks21:
      savedFarJoints && savedFarJoints.length === 21
        ? savedFarJoints
        : Array.from({ length: 21 }, (_, idx) => ({
            x: Number((0.36 + (idx % 5) * 0.065).toFixed(4)),
            y: Number((0.36 + Math.floor(idx / 5) * 0.11).toFixed(4)),
            z: 0,
          })),
    lines: {
      lifeLine: [
        { x: 0.44, y: 0.54 },
        { x: 0.40, y: 0.62 },
        { x: 0.46, y: 0.76 },
      ],
      headLine: [
        { x: 0.44, y: 0.56 },
        { x: 0.52, y: 0.60 },
        { x: 0.60, y: 0.65 },
      ],
      heartLine: [
        { x: 0.60, y: 0.53 },
        { x: 0.52, y: 0.52 },
        { x: 0.43, y: 0.52 },
      ],
    },
    palmScaleRatio: 0.34,
    sampledFrameCount: 1,
  };
}