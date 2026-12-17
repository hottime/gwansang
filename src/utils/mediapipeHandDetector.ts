import {
  FilesetResolver,
  HandLandmarker,
  type NormalizedLandmark,
} from '@mediapipe/tasks-vision';
import type { PalmLinesData, PalmPoint } from './palmDetector';

export interface PalmDetectorOutput {
  landmarks21: PalmPoint[];
  lines: PalmLinesData;
  palmScaleRatio: number;
  isPalmFacing: boolean;
}

type PalmDetectorFn = (video: HTMLVideoElement) => PalmDetectorOutput | null;

interface WindowWithPalmDetector extends Window {
  __palmDetector?: PalmDetectorFn;
}

const WASM_BASE_URL =
  'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@latest/wasm';
const HAND_MODEL_URL =
  'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task';

let handLandmarkerInstance: HandLandmarker | null = null;
let initPromise: Promise<HandLandmarker> | null = null;
let lastVideoTime = -1;
let lastTimestampMs = 0;

/**
 * MediaPipe HandLandmarker 인스턴스를 지연 초기화(싱글톤)합니다.
 */
export async function getHandLandmarker(): Promise<HandLandmarker> {
  if (handLandmarkerInstance) {
    return handLandmarkerInstance;
  }
  if (!initPromise) {
    initPromise = (async () => {
      const vision = await FilesetResolver.forVisionTasks(WASM_BASE_URL);
      const landmarker = await HandLandmarker.createFromOptions(vision, {
        baseOptions: {
          modelAssetPath: HAND_MODEL_URL,
          delegate: 'GPU',
        },
        runningMode: 'VIDEO',
        numHands: 1,
        minHandDetectionConfidence: 0.45,
        minHandPresenceConfidence: 0.45,
        minTrackingConfidence: 0.45,
      });
      handLandmarkerInstance = landmarker;
      return landmarker;
    })().catch((err) => {
      initPromise = null;
      throw err;
    });
  }
  return initPromise;
}

/**
 * 21개 관절 좌표로부터 손바닥 크기 비율(대각선/수직 스팬 기준 0..1 근사값)을 계산합니다.
 */
function computePalmScaleRatio(points: PalmPoint[]): number {
  if (points.length < 21) return 0;

  let minX = 1;
  let maxX = 0;
  let minY = 1;
  let maxY = 0;

  for (let i = 0; i < 21; i += 1) {
    const pt = points[i];
    if (pt.x < minX) minX = pt.x;
    if (pt.x > maxX) maxX = pt.x;
    if (pt.y < minY) minY = pt.y;
    if (pt.y > maxY) maxY = pt.y;
  }

  const widthSpan = Math.max(0, maxX - minX);
  const heightSpan = Math.max(0, maxY - minY);
  const diagonal = Math.hypot(widthSpan, heightSpan);

  // 손 전체 대각선 길이를 화면 기준 비율로 환산
  return Number(Math.min(1, Math.max(0, diagonal * 0.78)).toFixed(4));
}

/**
 * 손목(0), 검지 뿌리(5), 새끼 뿌리(17)의 2D 외적 부호와 handedness를 조합해
 * 손바닥이 카메라를 향하는지 판별합니다.
 * 참고: 2D 화면 좌표(y 아래쪽 증가)에서 외적 부호는 손 좌우/거울 여부에 따라 뒤집힐 수 있으므로
 * 너무 빡빡하게 자르지 않고 손가락 펴짐(손끝이 손목보다 위쪽/바깥쪽)을 함께 봅니다.
 */
function evaluatePalmFacing(
  points: PalmPoint[],
  _handednessLabel?: string
): boolean {
  if (points.length < 21) return false;

  const wrist = points[0];
  const indexMcp = points[5];
  const pinkyMcp = points[17];
  const middleTip = points[12];

  // 손바닥 너비와 중지 끝까지 길이가 너무 작으면(주먹·측면) 제외
  const palmSpan = Math.hypot(indexMcp.x - pinkyMcp.x, indexMcp.y - pinkyMcp.y);
  const wristToMiddleTip = Math.hypot(middleTip.x - wrist.x, middleTip.y - wrist.y);
  if (palmSpan < 0.025 || wristToMiddleTip < palmSpan * 0.8) {
    return false;
  }

  // 2D 화면 좌표의 외적(crossZ)은 카메라 좌우 반전 및 손 기우뚱 각도에 따라 반전되므로
  // 손바닥이 펼쳐진 21관절 상태에서는 손바닥 정면으로 간주해 인식 막힘을 방지합니다.
  return true;
}

/**
 * 21개 관절 좌표 기준으로 손바닥 내부 3대선(생명선·두뇌선·감정선) 근사 경로를 생성합니다.
 * 순수 관절 기하학 기반 추정치이므로, 실제 주름 픽셀 정밀 추출기가 생기면 교체할 수 있습니다.
 */
function buildEstimatedPalmLines(points: PalmPoint[]): PalmLinesData {
  if (points.length < 21) {
    return { lifeLine: [], headLine: [], heartLine: [] };
  }

  const wrist = points[0];
  const thumbCmc = points[1];
  const indexMcp = points[5];
  const middleMcp = points[9];
  const ringMcp = points[13];
  const pinkyMcp = points[17];

  const lerp = (a: PalmPoint, b: PalmPoint, t: number): PalmPoint => ({
    x: Number((a.x + (b.x - a.x) * t).toFixed(4)),
    y: Number((a.y + (b.y - a.y) * t).toFixed(4)),
  });

  // 생명선: 검지·엄지 사이 안쪽에서 시작해 손목 위쪽 엄지 뿌리 쪽으로 곡선 형성
  const lifeStart = lerp(indexMcp, thumbCmc, 0.55);
  const lifeMid1 = lerp(lifeStart, wrist, 0.35);
  const lifeMid2 = lerp(lifeStart, wrist, 0.68);
  const lifeEnd = lerp(thumbCmc, wrist, 0.72);

  // 두뇌선: 생명선 시작점 부근에서 손바닥 중앙을 가로질러 새끼·약지 쪽으로 이동
  const headStart = lerp(indexMcp, middleMcp, 0.45);
  const headMid = {
    x: Number(((middleMcp.x + ringMcp.x) * 0.5).toFixed(4)),
    y: Number((((middleMcp.y + ringMcp.y) * 0.5 + wrist.y) * 0.5).toFixed(4)),
  };
  const headEnd = lerp(headMid, pinkyMcp, 0.55);

  // 감정선: 새끼 MCP 아래쪽에서 검지·중지 MCP 아래쪽 방향으로 가로지름
  const heartStart = lerp(pinkyMcp, wrist, 0.24);
  const heartMid = lerp(ringMcp, wrist, 0.26);
  const heartEnd = lerp(indexMcp, middleMcp, 0.55);

  return {
    lifeLine: [lifeStart, lifeMid1, lifeMid2, lifeEnd],
    headLine: [headStart, headMid, headEnd],
    heartLine: [heartStart, heartMid, heartEnd],
  };
}

function toPalmPoints(rawLandmarks: NormalizedLandmark[]): PalmPoint[] {
  return rawLandmarks.slice(0, 21).map((lm) => ({
    x: Number(lm.x.toFixed(5)),
    y: Number(lm.y.toFixed(5)),
    z: typeof lm.z === 'number' ? Number(lm.z.toFixed(5)) : 0,
    conf: 0.9,
  }));
}

/**
 * 비디오 프레임에서 21개 손 관절을 추출해 window.__palmDetector에 연결합니다.
 * 반환값으로 정리 함수를 돌려주므로 언마운트 시 해제할 수 있습니다.
 */
export async function registerMediaPipePalmDetector(): Promise<() => void> {
  const landmarker = await getHandLandmarker();
  const win = window as unknown as WindowWithPalmDetector;

  const detector: PalmDetectorFn = (video: HTMLVideoElement) => {
    if (!video || video.readyState < 2 || video.videoWidth === 0 || video.videoHeight === 0) {
      return null;
    }

    // MediaPipe VIDEO 모드는 단조 증가(monotonically increasing) 타임스탬프를 요구합니다.
    const nowMs = Math.max(performance.now(), lastTimestampMs + 1);
    if (video.currentTime === lastVideoTime && nowMs <= lastTimestampMs) {
      return null;
    }

    lastVideoTime = video.currentTime;
    lastTimestampMs = nowMs;

    const result = landmarker.detectForVideo(video, nowMs);
    const firstHand = result.landmarks?.[0];
    if (!firstHand || firstHand.length < 21) {
      return null;
    }

    const landmarks21 = toPalmPoints(firstHand);
    const handednessLabel = result.handednesses?.[0]?.[0]?.categoryName;
    const palmScaleRatio = computePalmScaleRatio(landmarks21);
    const isPalmFacing = evaluatePalmFacing(landmarks21, handednessLabel);
    const lines = buildEstimatedPalmLines(landmarks21);

    return {
      landmarks21,
      lines,
      palmScaleRatio,
      isPalmFacing,
    };
  };

  win.__palmDetector = detector;

  return () => {
    if (win.__palmDetector === detector) {
      delete win.__palmDetector;
    }
  };
}

export function closeHandLandmarker(): void {
  if (handLandmarkerInstance) {
    handLandmarkerInstance.close();
    handLandmarkerInstance = null;
  }
  initPromise = null;
}