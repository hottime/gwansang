import { useCallback, useEffect, useRef, useState } from 'react';
import type { FaceFeatureVector, FaceMark } from '../types/gwansang';
import { detectMarksFromCanvas } from '../utils/faceMarkDetector';
import {
  detectLandmarksFromCanvas,
  type Landmark3D,
} from '../utils/mediaPipeLandmarker';
import {
  extractFeaturesFromLandmarks,
  type NormalizedPoint,
} from '../utils/mediapipeFeatures';

export interface CaptureExtractionResult {
  extractedPatch: Partial<FaceFeatureVector>;
  detectedMarks: FaceMark[];
}

function toNormalizedPoints(landmarks: Landmark3D[]): NormalizedPoint[] {
  return landmarks.map((pt) => ({
    x: pt.x,
    y: pt.y,
    z: pt.z,
  }));
}

function computeFaceBoxFromLandmarks(
  landmarks: Landmark3D[] | null,
  canvasWidth: number,
  canvasHeight: number
): { x: number; y: number; width: number; height: number } {
  const fallbackBox = {
    x: canvasWidth * 0.27,
    y: canvasHeight * 0.16,
    width: canvasWidth * 0.46,
    height: canvasHeight * 0.62,
  };

  if (!landmarks || landmarks.length === 0) {
    return fallbackBox;
  }

  let minX = 1;
  let maxX = 0;
  let minY = 1;
  let maxY = 0;

  for (const pt of landmarks) {
    if (typeof pt.x === 'number' && Number.isFinite(pt.x)) {
      if (pt.x < minX) minX = pt.x;
      if (pt.x > maxX) maxX = pt.x;
    }
    if (typeof pt.y === 'number' && Number.isFinite(pt.y)) {
      if (pt.y < minY) minY = pt.y;
      if (pt.y > maxY) maxY = pt.y;
    }
  }

  if (maxX <= minX || maxY <= minY) {
    return fallbackBox;
  }

  const padX = (maxX - minX) * 0.08;
  const padY = (maxY - minY) * 0.08;
  const clampedMinX = Math.max(0, minX - padX);
  const clampedMaxX = Math.min(1, maxX + padX);
  const clampedMinY = Math.max(0, minY - padY);
  const clampedMaxY = Math.min(1, maxY + padY);

  return {
    x: clampedMinX * canvasWidth,
    y: clampedMinY * canvasHeight,
    width: Math.max(20, (clampedMaxX - clampedMinX) * canvasWidth),
    height: Math.max(20, (clampedMaxY - clampedMinY) * canvasHeight),
  };
}

export function useFaceCamera() {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const workCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const sessionRef = useRef<number>(0);

  const [isCameraActive, setIsCameraActive] = useState<boolean>(false);
  const [cameraError, setCameraError] = useState<string | null>(null);

  const stopStream = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => {
        track.stop();
      });
      streamRef.current = null;
    }

    if (videoRef.current) {
      videoRef.current.pause();
      videoRef.current.srcObject = null;
    }

    setIsCameraActive(false);
  }, []);

  const clearWorkCanvas = useCallback(() => {
    const canvas = workCanvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
    canvas.width = 0;
    canvas.height = 0;
    workCanvasRef.current = null;
  }, []);

  // 원본 카메라 스트림 및 캔버스 버퍼 즉시 파기
  const destroyRawFrame = useCallback(() => {
    sessionRef.current += 1;
    clearWorkCanvas();
    stopStream();
  }, [clearWorkCanvas, stopStream]);

  const startCamera = useCallback(async () => {
    const currentSession = ++sessionRef.current;
    setCameraError(null);

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      if (sessionRef.current === currentSession) {
        setCameraError(
          '이 환경에서는 카메라 API를 지원하지 않아 기본 좌표 분석 모드로 진행합니다.'
        );
        setIsCameraActive(false);
      }
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: 'user',
          width: { ideal: 640 },
          height: { ideal: 480 },
        },
        audio: false,
      });

      if (sessionRef.current !== currentSession) {
        stream.getTracks().forEach((track) => track.stop());
        return;
      }

      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }

      if (sessionRef.current !== currentSession) {
        stopStream();
        return;
      }

      setIsCameraActive(true);
    } catch {
      if (sessionRef.current === currentSession) {
        setCameraError(
          '카메라 권한이 거부되었거나 장치를 찾을 수 없어 기본 좌표 분석 모드로 전환합니다.'
        );
        setIsCameraActive(false);
      }
    }
  }, [stopStream]);

  const captureAndExtractLocally = useCallback(
    async (
      currentFeatures: FaceFeatureVector
    ): Promise<CaptureExtractionResult> => {
      const video = videoRef.current;
      if (!video || video.videoWidth === 0 || video.videoHeight === 0) {
        return { extractedPatch: {}, detectedMarks: [] };
      }

      if (!workCanvasRef.current) {
        workCanvasRef.current = document.createElement('canvas');
      }

      const canvas = workCanvasRef.current;
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;

      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      if (!ctx) {
        return { extractedPatch: {}, detectedMarks: [] };
      }

      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

      const landmarks = await detectLandmarksFromCanvas(canvas);
      const extractedPatch = landmarks
        ? extractFeaturesFromLandmarks(
            toNormalizedPoints(landmarks),
            currentFeatures
          )
        : {};

      const faceBox = computeFaceBoxFromLandmarks(
        landmarks,
        canvas.width,
        canvas.height
      );
      const candidates = detectMarksFromCanvas(canvas, faceBox);
      const detectedMarks: FaceMark[] = candidates.map((c) => c.mark);

      return {
        extractedPatch,
        detectedMarks,
      };
    },
    []
  );

  useEffect(() => {
    const handleVisibilityOrHide = () => {
      if (document.hidden) {
        destroyRawFrame();
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityOrHide);
    window.addEventListener('pagehide', destroyRawFrame);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityOrHide);
      window.removeEventListener('pagehide', destroyRawFrame);
      destroyRawFrame();
    };
  }, [destroyRawFrame]);

  return {
    videoRef,
    isCameraActive,
    cameraError,
    startCamera,
    stopStream,
    captureAndExtractLocally,
    destroyRawFrame,
  };
}