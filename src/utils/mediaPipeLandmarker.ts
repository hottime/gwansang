import { FaceLandmarker, FilesetResolver } from '@mediapipe/tasks-vision';

export interface Landmark3D {
  x: number;
  y: number;
  z: number;
}

export interface CameraGuideStatus {
  detected: boolean;
  landmarkCount: number;
  statusLevel: 'idle' | 'warning' | 'ready';
  guideMessage: string;
  rollDeg: number;
  yawRatio: number;
  faceWidthRatio: number;
}

let landmarkerInstance: FaceLandmarker | null = null;
let initializingPromise: Promise<FaceLandmarker> | null = null;

const VISION_WASM_ROOT =
  'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@latest/wasm';
const FACE_LANDMARKER_MODEL_URL =
  'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task';

export async function getFaceLandmarker(): Promise<FaceLandmarker> {
  if (landmarkerInstance) {
    return landmarkerInstance;
  }
  if (!initializingPromise) {
    initializingPromise = (async () => {
      const vision = await FilesetResolver.forVisionTasks(VISION_WASM_ROOT);
      const created = await FaceLandmarker.createFromOptions(vision, {
        baseOptions: {
          modelAssetPath: FACE_LANDMARKER_MODEL_URL,
          delegate: 'GPU',
        },
        runningMode: 'VIDEO',
        numFaces: 1,
        outputFaceBlendshapes: false,
        outputFacialTransformationMatrixes: false,
      });
      landmarkerInstance = created;
      return created;
    })();
  }
  return initializingPromise;
}

function normalize478Landmarks(
  rawLandmarks?: Array<{ x: number; y: number; z?: number }>
): Landmark3D[] | null {
  if (!rawLandmarks || rawLandmarks.length < 468) {
    return null;
  }

  return rawLandmarks.slice(0, 478).map((pt) => ({
    x: Number(pt.x.toFixed(5)),
    y: Number(pt.y.toFixed(5)),
    z: Number((pt.z ?? 0).toFixed(5)),
  }));
}

export function detect478LandmarksFromVideo(
  video: HTMLVideoElement,
  timestampMs: number
): Landmark3D[] | null {
  if (!landmarkerInstance || video.readyState < 2 || video.videoWidth === 0) {
    return null;
  }

  const result = landmarkerInstance.detectForVideo(video, timestampMs);
  return normalize478Landmarks(result.faceLandmarks?.[0]);
}

export async function detectLandmarksFromCanvas(
  canvas: HTMLCanvasElement,
  timestampMs: number = performance.now()
): Promise<Landmark3D[] | null> {
  if (canvas.width === 0 || canvas.height === 0) {
    return null;
  }

  const landmarker = await getFaceLandmarker();
  const result = landmarker.detectForVideo(canvas, timestampMs);
  return normalize478Landmarks(result.faceLandmarks?.[0]);
}

export function evaluateRealtimeCameraGuide(landmarks: Landmark3D[] | null): CameraGuideStatus {
  if (!landmarks || landmarks.length === 0) {
    return {
      detected: false,
      landmarkCount: 0,
      statusLevel: 'warning',
      guideMessage: '얼굴을 찾지 못했습니다. 카메라 정면 가이드 원 안에 얼굴을 맞춰 주세요.',
      rollDeg: 0,
      yawRatio: 0,
      faceWidthRatio: 0,
    };
  }

  const leftEye = landmarks[33];
  const rightEye = landmarks[263];
  const noseTip = landmarks[1];
  const leftCheekEdge = landmarks[454];
  const rightCheekEdge = landmarks[234];

  if (!leftEye || !rightEye || !noseTip || !leftCheekEdge || !rightCheekEdge) {
    return {
      detected: true,
      landmarkCount: landmarks.length,
      statusLevel: 'warning',
      guideMessage: `${landmarks.length}개 좌표 인식 중 — 정면을 향해 위치를 맞춰 주세요.`,
      rollDeg: 0,
      yawRatio: 0,
      faceWidthRatio: 0,
    };
  }

  const dx = rightEye.x - leftEye.x;
  const dy = rightEye.y - leftEye.y;
  const rollDeg = Number(((Math.atan2(dy, dx) * 180) / Math.PI).toFixed(1));

  const faceWidthRatio = Number(Math.abs(leftCheekEdge.x - rightCheekEdge.x).toFixed(3));
  const midX = (leftCheekEdge.x + rightCheekEdge.x) / 2;
  const yawRatio = Number(((noseTip.x - midX) / Math.max(0.08, faceWidthRatio)).toFixed(2));

  if (faceWidthRatio < 0.24) {
    return {
      detected: true,
      landmarkCount: landmarks.length,
      statusLevel: 'warning',
      guideMessage: `얼굴이 조금 멀어요 (${landmarks.length}점 인식). 카메라에 살짝 가까이 다가와 주세요.`,
      rollDeg,
      yawRatio,
      faceWidthRatio,
    };
  }

  if (faceWidthRatio > 0.68) {
    return {
      detected: true,
      landmarkCount: landmarks.length,
      statusLevel: 'warning',
      guideMessage: `얼굴이 너무 가까워요 (${landmarks.length}점 인식). 한 걸음만 뒤로 물러나 주세요.`,
      rollDeg,
      yawRatio,
      faceWidthRatio,
    };
  }

  if (Math.abs(rollDeg) > 10) {
    return {
      detected: true,
      landmarkCount: landmarks.length,
      statusLevel: 'warning',
      guideMessage: `고개가 ${rollDeg > 0 ? '오른쪽' : '왼쪽'}으로 ${Math.abs(rollDeg)}° 기울어졌어요. 수평을 맞춰 주세요.`,
      rollDeg,
      yawRatio,
      faceWidthRatio,
    };
  }

  if (Math.abs(yawRatio) > 0.16) {
    return {
      detected: true,
      landmarkCount: landmarks.length,
      statusLevel: 'warning',
      guideMessage: `얼굴이 ${yawRatio > 0 ? '옆쪽으로' : '반대쪽으로'} 살짝 돌아갔어요. 정면을 봐 주세요.`,
      rollDeg,
      yawRatio,
      faceWidthRatio,
    };
  }

  return {
    detected: true,
    landmarkCount: landmarks.length,
    statusLevel: 'ready',
    guideMessage: `정면 정렬 완료 (${landmarks.length}개 3D 좌표 안정적 포착) — 지금 촬영 가능`,
    rollDeg,
    yawRatio,
    faceWidthRatio,
  };
}