import { useCallback, useEffect, useRef, useState } from 'react';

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

export interface PalmDetectionFrame {
  landmarks21: PalmPoint[];
  lines: PalmLinesData;
  palmScaleRatio: number;
  isPalmFacing: boolean;
}

export function usePalmCamera() {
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

  // 원본 카메라 스트림 및 작업용 캔버스 즉시 파기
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
          '이 환경에서는 카메라 API를 지원하지 않아 기본 손금 분석 모드로 진행합니다.'
        );
        setIsCameraActive(false);
      }
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: { ideal: 'environment' },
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
          '카메라 권한이 거부되었거나 장치를 찾을 수 없어 기본 손금 분석 모드로 전환합니다.'
        );
        setIsCameraActive(false);
      }
    }
  }, [stopStream]);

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
    workCanvasRef,
    isCameraActive,
    cameraError,
    startCamera,
    stopStream,
    destroyRawFrame,
  };
}