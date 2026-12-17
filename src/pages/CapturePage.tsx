import type React from 'react';
import { useEffect, useRef } from 'react';
import {
  type CaptureModality,
  CameraCaptureStep,
  type ModalityCaptureState,
} from '../components/CameraCaptureStep';
import type { CapturePhase } from '../hooks/useCaptureProcessor';
import type { PalmCapturePayload } from '../types/gwansang';
import type {
  CameraGuideStatus,
  Landmark3D,
} from '../utils/mediaPipeLandmarker';
import type {
  PalmCaptureStage,
  PalmFrameSample,
} from '../utils/palmDetector';

interface CapturePageProps {
  capturePhase: CapturePhase;
  phaseMessage: string;
  activeModality: CaptureModality;
  onSelectModality: (modality: CaptureModality) => void;
  videoRef: React.RefObject<HTMLVideoElement | null>;
  isCameraActive: boolean;
  cameraError: string | null;
  onStartCamera: () => void | Promise<void>;
  isAnalyzing: boolean;
  requiredStableFrames: number;
  autoCaptureTimeoutMs: number;
  faceStatus: ModalityCaptureState;
  faceRawDisposed: boolean;
  hasFaceLandmarks: boolean;
  activeFaceGuide: CameraGuideStatus;
  activeFaceCount: number;
  latestFaceLandmarks: Landmark3D[] | null;
  palmStage: PalmCaptureStage;
  palmStatus: ModalityCaptureState;
  palmRawDisposed: boolean;
  hasPalmCaptureData: boolean;
  palmGuideText: string;
  palmReadyFrame: boolean;
  activePalmCount: number;
  latestPalmFrame: PalmFrameSample | null;
  palmCaptureData: PalmCapturePayload | null;
  showTimeoutActions: boolean;
  onManualFallbackAnalyze: () => void | Promise<void>;
  onRetryAutoScan: () => void;
  onResetDefaults: () => void;
}

const CAPTURE_PHASE_LABELS: Record<CapturePhase, string> = {
  idle: '대기 중',
  detecting_target: '대상 확인 중',
  target_confirmed: '대상 포착됨',
  extracting_features: '특징점 추출 중',
  ready: '준비 완료',
};

export function CapturePage({
  capturePhase,
  phaseMessage,
  activeModality,
  onSelectModality,
  videoRef,
  isCameraActive,
  cameraError,
  onStartCamera,
  isAnalyzing,
  requiredStableFrames,
  autoCaptureTimeoutMs,
  faceStatus,
  faceRawDisposed,
  hasFaceLandmarks,
  activeFaceGuide,
  activeFaceCount,
  latestFaceLandmarks,
  palmStage,
  palmStatus,
  palmRawDisposed,
  hasPalmCaptureData,
  palmGuideText,
  palmReadyFrame,
  activePalmCount,
  latestPalmFrame,
  palmCaptureData,
  showTimeoutActions,
  onManualFallbackAnalyze,
  onRetryAutoScan,
  onResetDefaults,
}: CapturePageProps) {
  const autoStartAttemptedRef = useRef(false);

  useEffect(() => {
    if (!isCameraActive && !isAnalyzing && !cameraError && !autoStartAttemptedRef.current) {
      autoStartAttemptedRef.current = true;
      void onStartCamera();
    }
    if (isCameraActive) {
      autoStartAttemptedRef.current = false;
    }
  }, [isCameraActive, isAnalyzing, cameraError, onStartCamera]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div className="gp-status-hud" role="status">
        <strong>
          {activeModality === 'face' ? '얼굴 특이점 자동 포착' : '손금 특이점 자동 포착'} ·{' '}
          {CAPTURE_PHASE_LABELS[capturePhase]}
        </strong>
        <span>{phaseMessage}</span>
      </div>

      <CameraCaptureStep
        activeModality={activeModality}
        onSelectModality={onSelectModality}
        videoRef={videoRef}
        isCameraActive={isCameraActive}
        cameraError={cameraError}
        onStartCamera={onStartCamera}
        isAnalyzing={isAnalyzing}
        requiredStableFrames={requiredStableFrames}
        autoCaptureTimeoutMs={autoCaptureTimeoutMs}
        faceStatus={faceStatus}
        faceRawDisposed={faceRawDisposed}
        hasFaceLandmarks={hasFaceLandmarks}
        activeFaceGuide={activeFaceGuide}
        activeFaceCount={activeFaceCount}
        latestFaceLandmarks={latestFaceLandmarks}
        palmStage={palmStage}
        palmStatus={palmStatus}
        palmRawDisposed={palmRawDisposed}
        hasPalmCaptureData={hasPalmCaptureData}
        palmGuideText={palmGuideText}
        palmReadyFrame={palmReadyFrame}
        activePalmCount={activePalmCount}
        latestPalmFrame={latestPalmFrame}
        palmCaptureData={palmCaptureData}
        showTimeoutActions={showTimeoutActions}
        onManualFallbackAnalyze={onManualFallbackAnalyze}
        onRetryAutoScan={onRetryAutoScan}
        onResetDefaults={onResetDefaults}
      />
    </div>
  );
}