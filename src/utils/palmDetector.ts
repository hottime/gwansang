export type PalmCaptureStage = 'far' | 'near';

export interface PalmPoint {
  x: number;
  y: number;
  z?: number;
  conf?: number;
}

export interface PalmLinesData {
  lifeLine: PalmPoint[];
  headLine: PalmPoint[];
  heartLine: PalmPoint[];
}

export interface PalmCapturePayload {
  landmarks21: PalmPoint[];
  lines: PalmLinesData;
  palmScaleRatio: number;
  sampledFrameCount: number;
}

export interface PalmFrameSample {
  stage: PalmCaptureStage;
  ready: boolean;
  message: string;
  landmarks21: PalmPoint[];
  lines: PalmLinesData;
  palmScaleRatio: number;
  isPalmFacing: boolean;
  farJointsCaptured: boolean;
}

// 1단계(원거리 21관절): 손 전체가 들어오는 거리
export const MIN_FAR_PALM_SCALE_RATIO = 0.12;
export const MAX_FAR_PALM_SCALE_RATIO = 0.48;

// 2단계(근거리 3대선): 손바닥 선이 선명해지도록 가까이 다가간 거리 (1단계 상한과 일부 중첩)
export const MIN_NEAR_PALM_SCALE_RATIO = 0.28;
export const MAX_NEAR_PALM_SCALE_RATIO = 0.82;

// 전체 안내 호환용 상수
export const MIN_PALM_SCALE_RATIO = MIN_FAR_PALM_SCALE_RATIO;
export const MAX_PALM_SCALE_RATIO = MAX_NEAR_PALM_SCALE_RATIO;

export const INITIAL_PALM_GUIDE_MESSAGE =
  '1단계(원거리): 손바닥을 펴서 21개 관절이 모두 보이게 맞춰주세요. 확보되면 가까이 대서 3대선을 포착합니다.';

export const NEAR_STAGE_PALM_GUIDE_MESSAGE =
  '2단계(근거리): 관절이 잡혔습니다. 생명선·두뇌선·감정선이 보이도록 손바닥을 카메라에 조금 더 가까이 가져와 주세요.';

interface PalmDetectorGlobalWindow {
  __palmDetector?: (el: HTMLVideoElement) => {
    landmarks21?: PalmPoint[];
    jointConfidences?: number[];
    lines?: Partial<PalmLinesData>;
    palmScaleRatio?: number;
    isPalmFacing?: boolean;
  } | null;
}

// 비디오 프레임의 간이 밝기(0~255) 및 주변 배경 복잡도(0~1) 측정
export function measureVideoLightingAndClutter(video: HTMLVideoElement): {
  avgLuma: number;
  clutterScore: number;
} {
  const probeCanvas = document.createElement('canvas');
  const w = 96;
  const h = 72;
  probeCanvas.width = w;
  probeCanvas.height = h;
  const ctx = probeCanvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) {
    return { avgLuma: 128, clutterScore: 0 };
  }

  ctx.drawImage(video, 0, 0, w, h);
  const img = ctx.getImageData(0, 0, w, h);
  const data = img.data;

  let lumaSum = 0;
  let edgeSum = 0;
  let edgeCount = 0;

  for (let y = 1; y < h - 1; y += 2) {
    for (let x = 1; x < w - 1; x += 2) {
      const idx = (y * w + x) * 4;
      const luma = 0.299 * data[idx] + 0.587 * data[idx + 1] + 0.114 * data[idx + 2];
      lumaSum += luma;

      const nx = x / w;
      const ny = y / h;
      const isOutsidePalmCore = nx < 0.3 || nx > 0.68 || ny < 0.2 || ny > 0.82;
      if (isOutsidePalmCore) {
        const rightIdx = (y * w + (x + 1)) * 4;
        const downIdx = ((y + 1) * w + x) * 4;
        const rLuma =
          0.299 * data[rightIdx] + 0.587 * data[rightIdx + 1] + 0.114 * data[rightIdx + 2];
        const dLuma =
          0.299 * data[downIdx] + 0.587 * data[downIdx + 1] + 0.114 * data[downIdx + 2];
        const grad = Math.abs(luma - rLuma) + Math.abs(luma - dLuma);
        if (grad > 34) edgeSum += 1;
        edgeCount += 1;
      }
    }
  }

  const sampledPixels = Math.max(1, Math.floor(w / 2) * Math.floor(h / 2));
  const avgLuma = lumaSum / sampledPixels;
  const clutterScore = Math.min(1, edgeSum / Math.max(1, edgeCount) / 0.28);

  probeCanvas.width = 0;
  probeCanvas.height = 0;

  return { avgLuma, clutterScore };
}

function hasValid21JointsInBounds(
  landmarks: PalmPoint[],
  jointConfidences?: number[]
): boolean {
  if (landmarks.length < 21) return false;

  const validCount = landmarks.slice(0, 21).filter(
    (pt) =>
      pt &&
      typeof pt.x === 'number' &&
      typeof pt.y === 'number' &&
      Number.isFinite(pt.x) &&
      Number.isFinite(pt.y) &&
      pt.x >= 0.03 &&
      pt.x <= 0.97 &&
      pt.y >= 0.03 &&
      pt.y <= 0.97
  ).length;

  if (validCount < 21) return false;

  if (Array.isArray(jointConfidences) && jointConfidences.length > 0) {
    const lowConfCount = jointConfidences
      .slice(0, 21)
      .filter((c) => typeof c === 'number' && c < 0.55).length;
    if (lowConfCount >= 4) return false;
  }

  return true;
}

function hasCompleteThreeLines(lines: PalmLinesData): boolean {
  return (
    lines.lifeLine.length >= 2 &&
    lines.headLine.length >= 2 &&
    lines.heartLine.length >= 2
  );
}

// 2단계(원거리 21관절 -> 근거리 3대선) 손금 프레임 검출기
export function detectPalmFrameFromVideo(
  video: HTMLVideoElement,
  stage: PalmCaptureStage = 'far'
): PalmFrameSample {
  const { avgLuma, clutterScore } = measureVideoLightingAndClutter(video);
  const isLowLight = avgLuma < 68;
  const isClutteredBackground = clutterScore > 0.58;

  const win = window as unknown as PalmDetectorGlobalWindow;

  if (typeof win.__palmDetector !== 'function') {
    let message =
      stage === 'far'
        ? '1단계(원거리): 손바닥을 펴서 21개 관절을 맞춰주세요. (검출기 연결 전 현재 좌표 분석 가능)'
        : '2단계(근거리): 생명선·두뇌선·감정선이 보이도록 손바닥을 가까이 가져와 주세요. (검출기 연결 전 현재 좌표 분석 가능)';

    if (isLowLight) {
      message =
        '화면이나 주변 조명이 어두워 손금 인식이 어렵습니다. 조명을 밝히고 손바닥을 보여주세요.';
    } else if (isClutteredBackground) {
      message =
        '손 배경 뒤가 어지러워 인식 정확도가 떨어질 수 있습니다. 단색 벽이나 단순한 배경으로 정리해 주세요.';
    }

    return {
      stage,
      ready: false,
      message,
      landmarks21: [],
      lines: { lifeLine: [], headLine: [], heartLine: [] },
      palmScaleRatio: 0,
      isPalmFacing: false,
      farJointsCaptured: false,
    };
  }

  const raw = win.__palmDetector(video);
  const rawLandmarks = Array.isArray(raw?.landmarks21) ? raw.landmarks21 : [];
  const lines: PalmLinesData = {
    lifeLine: Array.isArray(raw?.lines?.lifeLine) ? raw.lines.lifeLine : [],
    headLine: Array.isArray(raw?.lines?.headLine) ? raw.lines.headLine : [],
    heartLine: Array.isArray(raw?.lines?.heartLine) ? raw.lines.heartLine : [],
  };
  const scaleRatio = typeof raw?.palmScaleRatio === 'number' ? raw.palmScaleRatio : 0;
  const facing = Boolean(raw?.isPalmFacing);
  const jointsOk = hasValid21JointsInBounds(rawLandmarks, raw?.jointConfidences);
  const linesOk = hasCompleteThreeLines(lines);

  const farScaleOk =
    scaleRatio >= MIN_FAR_PALM_SCALE_RATIO &&
    scaleRatio <= MAX_FAR_PALM_SCALE_RATIO;

  const nearScaleOk =
    scaleRatio >= MIN_NEAR_PALM_SCALE_RATIO &&
    scaleRatio <= MAX_NEAR_PALM_SCALE_RATIO;

  if (!facing) {
    return {
      stage,
      ready: false,
      message: '손등이 아닌 손바닥이 카메라를 향하도록 정면으로 펼쳐 보여주세요.',
      landmarks21: rawLandmarks.slice(0, 21),
      lines,
      palmScaleRatio: scaleRatio,
      isPalmFacing: false,
      farJointsCaptured: stage === 'near' && jointsOk,
    };
  }

  // 1단계: 원거리에서 21개 관절과 손 전체 비율 확보
  if (stage === 'far') {
    if (!jointsOk) {
      let message =
        '1단계(원거리): 손가락은 일부 보이지만 21개 관절·마디가 모두 잡히지 않았습니다. ';
      if (isLowLight) {
        message += '화면과 조명이 어두우니 밝기를 높이고 손바닥을 정면으로 비춰주세요.';
      } else if (isClutteredBackground) {
        message +=
          '배경 뒤가 어지러워 관절 경계가 흐릿합니다. 단색·단순 배경에서 손가락을 펼쳐주세요.';
      } else {
        message +=
          '손목부터 손가락 끝까지 21개 관절이 들어오도록 손가락 사이를 살짝 벌려주세요.';
      }

      return {
        stage: 'far',
        ready: false,
        message,
        landmarks21: rawLandmarks.slice(0, 21),
        lines,
        palmScaleRatio: scaleRatio,
        isPalmFacing: facing,
        farJointsCaptured: false,
      };
    }

    if (!farScaleOk) {
      const message =
        scaleRatio < MIN_FAR_PALM_SCALE_RATIO
          ? '1단계(원거리): 손바닥을 카메라에 조금 더 가까이 가져와 21개 관절을 맞춰주세요.'
          : '1단계(원거리): 21개 관절 전체가 보이도록 손바닥을 카메라에서 조금만 뒤로 물려 주세요.';

      return {
        stage: 'far',
        ready: false,
        message,
        landmarks21: rawLandmarks.slice(0, 21),
        lines,
        palmScaleRatio: scaleRatio,
        isPalmFacing: facing,
        farJointsCaptured: false,
      };
    }

    return {
      stage: 'far',
      ready: true,
      message:
        '1단계(원거리): 손가락과 21개 관절이 안정적으로 잡히고 있습니다. 잠시 유지해 주세요.',
      landmarks21: rawLandmarks.slice(0, 21),
      lines,
      palmScaleRatio: scaleRatio,
      isPalmFacing: facing,
      farJointsCaptured: true,
    };
  }

  // 2단계: 근거리에서 생명선·두뇌선·감정선(3대선) 포착
  if (!nearScaleOk) {
    const message =
      scaleRatio < MIN_NEAR_PALM_SCALE_RATIO
        ? '2단계(근거리): 생명선·두뇌선·감정선이 선명히 잡히도록 손바닥을 카메라에 조금 더 가까이 대주세요.'
        : '2단계(근거리): 손바닥이 너무 가까워 초점이 흐릴 수 있습니다. 손바닥을 반 뼘 정도만 살짝 뒤로 빼주세요.';

    return {
      stage: 'near',
      ready: false,
      message,
      landmarks21: rawLandmarks.slice(0, 21),
      lines,
      palmScaleRatio: scaleRatio,
      isPalmFacing: facing,
      farJointsCaptured: jointsOk,
    };
  }

  if (!linesOk) {
    const message = isLowLight
      ? '2단계(근거리): 조명이 어두워 생명선·두뇌선·감정선이 보이지 않습니다. 밝은 빛을 비추고 손바닥을 펴주세요.'
      : isClutteredBackground
        ? '2단계(근거리): 배경이 어지러워 3대선 판별이 어렵습니다. 배경을 단순하게 두고 손바닥을 살짝 펴주세요.'
        : '2단계(근거리): 생명선·두뇌선·감정선이 이어져 보이도록 손바닥을 조금 더 펴주세요.';

    return {
      stage: 'near',
      ready: false,
      message,
      landmarks21: rawLandmarks.slice(0, 21),
      lines,
      palmScaleRatio: scaleRatio,
      isPalmFacing: facing,
      farJointsCaptured: jointsOk,
    };
  }

  return {
    stage: 'near',
    ready: true,
    message:
      '2단계(근거리): 생명선·두뇌선·감정선(3대선)이 선명하게 잡혔습니다. 안정화 중입니다.',
    landmarks21: rawLandmarks.slice(0, 21),
    lines,
    palmScaleRatio: scaleRatio,
    isPalmFacing: facing,
    farJointsCaptured: jointsOk,
  };
}

// 안정화된 손금 여러 프레임을 평균화해 서버 전송용 페이로드 생성
export function averagePalmFrames(
  frames: Array<{
    landmarks21: PalmPoint[];
    lines: PalmLinesData;
    palmScaleRatio: number;
  }>
): PalmCapturePayload {
  const count = frames.length;
  const avgLandmarks: PalmPoint[] = [];

  for (let i = 0; i < 21; i += 1) {
    let sx = 0;
    let sy = 0;
    let sz = 0;
    let valid = 0;
    for (const f of frames) {
      const pt = f.landmarks21[i];
      if (pt) {
        sx += pt.x;
        sy += pt.y;
        sz += pt.z ?? 0;
        valid += 1;
      }
    }
    avgLandmarks.push({
      x: Number((sx / Math.max(1, valid)).toFixed(5)),
      y: Number((sy / Math.max(1, valid)).toFixed(5)),
      z: Number((sz / Math.max(1, valid)).toFixed(5)),
    });
  }

  let latestLines: PalmLinesData = {
    lifeLine: [],
    headLine: [],
    heartLine: [],
  };
  for (let i = count - 1; i >= 0; i -= 1) {
    if (hasCompleteThreeLines(frames[i].lines)) {
      latestLines = frames[i].lines;
      break;
    }
  }
  if (!hasCompleteThreeLines(latestLines) && count > 0) {
    latestLines = frames[count - 1].lines;
  }

  const avgScale =
    frames.reduce((acc, cur) => acc + cur.palmScaleRatio, 0) / Math.max(1, count);

  return {
    landmarks21: avgLandmarks,
    lines: latestLines,
    palmScaleRatio: Number(avgScale.toFixed(4)),
    sampledFrameCount: count,
  };
}