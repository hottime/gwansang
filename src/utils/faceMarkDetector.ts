import type { FaceMark, FaceZone } from '../types/gwansang';

export interface DetectedMarkCandidate {
  mark: FaceMark;
  confidence: number;
  normalizedX: number;
  normalizedY: number;
}

export function mapNormalizedPointToZone(nx: number, ny: number): FaceZone {
  if (nx < 0.14 || nx > 0.86) return 'ear';
  if (ny < 0.28) return 'forehead';
  if (ny > 0.74) return 'chin';
  if (nx >= 0.42 && nx <= 0.58 && ny >= 0.34 && ny <= 0.66) return 'nose';
  return 'cheek';
}

function buildMarkLabel(zone: FaceZone, kind: 'mole' | 'scar'): string {
  const zoneLabel: Record<FaceZone, string> = {
    forehead: '이마',
    nose: '코',
    cheek: '볼/광대',
    chin: '턱',
    ear: '귀',
  };
  return `${zoneLabel[zone]} ${kind === 'mole' ? '점' : '흉터'}`;
}

function isLikelyEyeOrMouthShadow(nx: number, ny: number): boolean {
  // 눈·눈썹·입술 중심부의 자연스러운 음영 구간을 1차로 걸러냅니다.
  const inEyeBand = ny >= 0.31 && ny <= 0.44 && ((nx >= 0.24 && nx <= 0.45) || (nx >= 0.55 && nx <= 0.76));
  const inMouthBand = ny >= 0.62 && ny <= 0.72 && nx >= 0.38 && nx <= 0.62;
  return inEyeBand || inMouthBand;
}

/**
 * 원본 미저장·즉시 파기 원칙에 맞춰, 포착 확정 시점에만 1회 호출하는 경량 후보 추출기.
 * 픽셀 버퍼(ImageData)는 함수 종료 직전 참조를 해제해 메모리에 남기지 않습니다.
 */
export function detectMarksFromCanvas(
  canvas: HTMLCanvasElement,
  faceBox: { x: number; y: number; width: number; height: number }
): DetectedMarkCandidate[] {
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx || canvas.width === 0 || canvas.height === 0) return [];

  const sx = Math.max(0, Math.floor(faceBox.x));
  const sy = Math.max(0, Math.floor(faceBox.y));
  const sw = Math.min(canvas.width - sx, Math.floor(faceBox.width));
  const sh = Math.min(canvas.height - sy, Math.floor(faceBox.height));
  if (sw < 40 || sh < 40) return [];

  let imageData: ImageData | null = ctx.getImageData(sx, sy, sw, sh);
  const data = imageData.data;

  let sumLuma = 0;
  const pixelCount = sw * sh;
  for (let i = 0; i < data.length; i += 4) {
    sumLuma += 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
  }
  const meanLuma = sumLuma / pixelCount;

  const foundById = new Map<string, DetectedMarkCandidate>();
  const step = Math.max(4, Math.floor(Math.min(sw, sh) / 40));

  for (let py = step; py < sh - step; py += step) {
    for (let px = step; px < sw - step; px += step) {
      const nx = px / sw;
      const ny = py / sh;

      if (isLikelyEyeOrMouthShadow(nx, ny)) {
        continue;
      }

      const idx = (py * sw + px) * 4;
      const luma = 0.299 * data[idx] + 0.587 * data[idx + 1] + 0.114 * data[idx + 2];

      const upIdx = ((py - step) * sw + px) * 4;
      const downIdx = ((py + step) * sw + px) * 4;
      const leftIdx = (py * sw + (px - step)) * 4;
      const rightIdx = (py * sw + (px + step)) * 4;

      const neighborMean =
        (0.299 * data[upIdx] +
          0.587 * data[upIdx + 1] +
          0.114 * data[upIdx + 2] +
          0.299 * data[downIdx] +
          0.587 * data[downIdx + 1] +
          0.114 * data[downIdx + 2] +
          0.299 * data[leftIdx] +
          0.587 * data[leftIdx + 1] +
          0.114 * data[leftIdx + 2] +
          0.299 * data[rightIdx] +
          0.587 * data[rightIdx + 1] +
          0.114 * data[rightIdx + 2]) /
        4;

      const localDrop = neighborMean - luma;
      const globalDrop = meanLuma - luma;

      if (localDrop > 30 && globalDrop > 22) {
        const zone = mapNormalizedPointToZone(nx, ny);
        const kind: 'mole' | 'scar' =
          Math.abs(data[idx] - data[idx + 2]) > 22 ? 'scar' : 'mole';
        const id = `${kind}-${zone}`;
        const confidence = Math.min(0.92, Number((0.55 + localDrop / 120).toFixed(2)));
        const roundedX = Number(nx.toFixed(3));
        const roundedY = Number(ny.toFixed(3));
        const sizeRatio = Number(Math.min(0.08, Math.max(0.015, localDrop / 1400)).toFixed(3));

        const prev = foundById.get(id);
        if (!prev || prev.confidence < confidence) {
          foundById.set(id, {
            mark: {
              id,
              zone,
              kind,
              label: buildMarkLabel(zone, kind),
              x: roundedX,
              y: roundedY,
              sizeRatio,
            },
            confidence,
            normalizedX: roundedX,
            normalizedY: roundedY,
          });
        }
      }
    }
  }

  imageData = null;
  return Array.from(foundById.values()).slice(0, 4);
}