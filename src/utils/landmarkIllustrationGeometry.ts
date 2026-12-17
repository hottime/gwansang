import type { Landmark3D } from './mediaPipeLandmarker';
import type { PalmCapturePayload, PalmPoint } from '../types/gwansang';

export interface Point2D {
  x: number;
  y: number;
}

export interface FaceIllustrationData {
  size: number;
  totalCount: number;
  oval: string;
  jawline: string;
  leftEyebrow: string;
  rightEyebrow: string;
  leftEye: string;
  rightEye: string;
  noseBridge: string;
  noseTip: string;
  lips: string;
  dots: Array<{ key: number; cx: number; cy: number }>;
}

export interface PalmIllustrationData {
  size: number;
  jointCount: number;
  palmPolygonPoints: string;
  knucklePoints: string;
  fingerPolylines: Array<{ key: string; isThumb: boolean; points: string }>;
  lifeLineStr: string;
  headLineStr: string;
  heartLineStr: string;
  jointCircles: Array<{
    key: number;
    cx: number;
    cy: number;
    isWrist: boolean;
    isTip: boolean;
  }>;
}

const FACE_OVAL_INDICES = [
  10, 338, 297, 332, 284, 251, 389, 356, 454, 323, 361, 288, 397, 365, 379, 378,
  400, 377, 152, 148, 176, 149, 150, 136, 172, 58, 132, 93, 234, 127, 162, 21,
  54, 103, 67, 109, 10,
];
const JAWLINE_INDICES = [
  234, 93, 132, 58, 172, 136, 150, 149, 176, 148, 152, 377, 400, 378, 379, 365,
  397, 288, 361, 323, 454,
];
const LEFT_EYEBROW_INDICES = [70, 63, 105, 66, 107];
const RIGHT_EYEBROW_INDICES = [336, 296, 334, 293, 300];
const LEFT_EYE_INDICES = [33, 160, 158, 133, 153, 144, 33];
const RIGHT_EYE_INDICES = [362, 385, 387, 263, 373, 380, 362];
const NOSE_BRIDGE_INDICES = [168, 6, 197, 195, 5, 4];
const NOSE_TIP_INDICES = [240, 99, 97, 2, 326, 328, 460];
const LIPS_INDICES = [
  61, 185, 40, 39, 37, 0, 267, 269, 270, 409, 291, 375, 321, 405, 314, 17, 84,
  181, 91, 146, 61,
];

const HAND_CHAINS: number[][] = [
  [0, 1, 2, 3, 4],
  [0, 5, 6, 7, 8],
  [0, 9, 10, 11, 12],
  [0, 13, 14, 15, 16],
  [0, 17, 18, 19, 20],
];

const PALM_KNUCKLE_BRIDGE = [5, 9, 13, 17];

export function normalizeFacePoints(
  landmarks: Landmark3D[],
  size: number,
  fillRatio = 0.84
): Point2D[] {
  if (landmarks.length === 0) return [];

  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;

  for (const pt of landmarks) {
    if (pt.x < minX) minX = pt.x;
    if (pt.x > maxX) maxX = pt.x;
    if (pt.y < minY) minY = pt.y;
    if (pt.y > maxY) maxY = pt.y;
  }

  const spanX = Math.max(maxX - minX, 0.08);
  const spanY = Math.max(maxY - minY, 0.08);
  const scale = (size * fillRatio) / Math.max(spanX, spanY);

  const centerX = (minX + maxX) * 0.5;
  const centerY = (minY + maxY) * 0.5;
  const targetCenter = size * 0.5;

  return landmarks.map((pt) => ({
    x: targetCenter + (pt.x - centerX) * scale,
    y: targetCenter + (pt.y - centerY) * scale,
  }));
}

function pointsToPolyline(points: Point2D[], indices: number[]): string {
  return indices
    .filter((idx) => idx >= 0 && idx < points.length)
    .map((idx) => `${points[idx].x.toFixed(1)},${points[idx].y.toFixed(1)}`)
    .join(' ');
}

export function buildFaceIllustrationData(
  landmarks: Landmark3D[] | null,
  size: number,
  includeDots: boolean,
  fillRatio = 0.84
): FaceIllustrationData | null {
  if (!landmarks || landmarks.length < 300) return null;
  const normalized = normalizeFacePoints(landmarks, size, fillRatio);

  return {
    size,
    totalCount: landmarks.length,
    oval: pointsToPolyline(normalized, FACE_OVAL_INDICES),
    jawline: pointsToPolyline(normalized, JAWLINE_INDICES),
    leftEyebrow: pointsToPolyline(normalized, LEFT_EYEBROW_INDICES),
    rightEyebrow: pointsToPolyline(normalized, RIGHT_EYEBROW_INDICES),
    leftEye: pointsToPolyline(normalized, LEFT_EYE_INDICES),
    rightEye: pointsToPolyline(normalized, RIGHT_EYE_INDICES),
    noseBridge: pointsToPolyline(normalized, NOSE_BRIDGE_INDICES),
    noseTip: pointsToPolyline(normalized, NOSE_TIP_INDICES),
    lips: pointsToPolyline(normalized, LIPS_INDICES),
    dots: includeDots
      ? normalized.map((pt, idx) => ({
          key: idx,
          cx: pt.x,
          cy: pt.y,
        }))
      : [],
  };
}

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

export function buildPalmIllustrationData(
  palmData: PalmCapturePayload | null,
  size = 260
): PalmIllustrationData | null {
  if (!palmData) return null;
  const joints = palmData.landmarks21 ?? [];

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

  const lifeLineStr = toPalmPointsString(palmData.lines?.lifeLine, size);
  const headLineStr = toPalmPointsString(palmData.lines?.headLine, size);
  const heartLineStr = toPalmPointsString(palmData.lines?.heartLine, size);

  const jointCircles = joints.map((pt, idx) => ({
    key: idx,
    cx: Math.max(0.06, Math.min(0.94, pt.x)) * size,
    cy: Math.max(0.06, Math.min(0.94, pt.y)) * size,
    isWrist: idx === 0,
    isTip: idx === 4 || idx === 8 || idx === 12 || idx === 16 || idx === 20,
  }));

  return {
    size,
    jointCount: joints.length,
    palmPolygonPoints,
    knucklePoints,
    fingerPolylines,
    lifeLineStr,
    headLineStr,
    heartLineStr,
    jointCircles,
  };
}