import React, { useEffect, useState } from 'react';
import type { PalmCapturePayload } from '../types/gwansang';
import type { CameraGuideStatus, Landmark3D } from '../utils/mediaPipeLandmarker';
import type { PalmCaptureStage, PalmFrameSample } from '../utils/palmDetector';
import { sanitizePalmCopy } from '../utils/palmTextSanitizer';

export type CaptureModality = 'face' | 'palm';

export type ModalityCaptureState =
  | 'IDLE'
  | 'SCANNING'
  | 'DISPOSING_RAW'
  | 'UPLOADED'
  | 'TIMEOUT';

export interface CameraCaptureStepStyles {
  cardStyle?: React.CSSProperties;
  chipStyle?: React.CSSProperties;
  primaryBtnStyle?: React.CSSProperties;
  secondaryBtnStyle?: React.CSSProperties;
}

export interface CameraCaptureStepProps {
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

function getModalityBadge(
  status: ModalityCaptureState,
  rawDisposed: boolean,
  hasResult: boolean
): { text: string; bg: string; fg: string } {
  if (rawDisposed || status === 'DISPOSING_RAW' || status === 'UPLOADED' || hasResult) {
    return { text: '완료', bg: '#DCFCE7', fg: '#166534' };
  }
  if (status === 'SCANNING') {
    return { text: '확인 중', bg: '#DBEAFE', fg: '#1E40AF' };
  }
  if (status === 'TIMEOUT') {
    return { text: '재시도 필요', bg: '#FEF3C7', fg: '#92400E' };
  }
  return { text: '미진행', bg: '#F1F5F9', fg: '#475569' };
}

export const CameraCaptureStep: React.FC<CameraCaptureStepProps> = ({
  activeModality,
  onSelectModality,
  videoRef,
  isCameraActive,
  cameraError,
  onStartCamera,
  isAnalyzing,
  requiredStableFrames = 5,
  faceStatus,
  faceRawDisposed,
  hasFaceLandmarks,
  activeFaceGuide,
  activeFaceCount = 0,
  latestFaceLandmarks,
  palmStage,
  palmStatus,
  palmRawDisposed,
  hasPalmCaptureData,
  palmGuideText,
  palmReadyFrame,
  activePalmCount = 0,
  latestPalmFrame,
  palmCaptureData,
  showTimeoutActions,
  onManualFallbackAnalyze,
  onRetryAutoScan,
  onResetDefaults,
}) => {
  const isFace = activeModality === 'face';
  const targetDetected = isFace ? activeFaceGuide.detected : palmReadyFrame;
  const currentStableCount = isFace ? activeFaceCount : activePalmCount;
  const progressRatio = Math.min(
    100,
    Math.round((currentStableCount / Math.max(1, requiredStableFrames)) * 100)
  );

  const [elapsedSec, setElapsedSec] = useState<number>(0);

  useEffect(() => {
    if (!isAnalyzing) {
      setElapsedSec(0);
      return;
    }
    const started = Date.now();
    const timer = window.setInterval(() => {
      setElapsedSec(Math.min(10, Math.floor((Date.now() - started) / 1000)));
    }, 500);
    return () => window.clearInterval(timer);
  }, [isAnalyzing]);

  const currentGuideMessage = isFace
    ? sanitizePalmCopy(
        activeFaceGuide.guideMessage,
        '정면을 향해 편안하게 바라봐 주세요.'
      )
    : sanitizePalmCopy(
        palmGuideText,
        palmStage === 'near'
          ? '손바닥 안쪽 선이 잘 보이도록 가까이 보여주세요.'
          : '손바닥 전체가 보이도록 자연스럽게 펼쳐 주세요.'
      );

  const faceBadge = getModalityBadge(faceStatus, faceRawDisposed, hasFaceLandmarks);
  const palmBadge = getModalityBadge(palmStatus, palmRawDisposed, hasPalmCaptureData);

  const faceKeyPoints = React.useMemo(() => {
    if (!isFace || !latestFaceLandmarks || latestFaceLandmarks.length === 0) {
      return [] as Array<{ x: number; y: number }>;
    }
    const indices = [1, 33, 263, 61, 291, 10, 152].filter(
      (idx) => idx < latestFaceLandmarks.length
    );
    return indices.map((idx) => ({
      x: Math.max(0.05, Math.min(0.95, latestFaceLandmarks[idx].x)),
      y: Math.max(0.05, Math.min(0.95, latestFaceLandmarks[idx].y)),
    }));
  }, [isFace, latestFaceLandmarks]);

  const palmKeyPoints = React.useMemo(() => {
    if (isFace) return [] as Array<{ x: number; y: number }>;
    const joints = latestPalmFrame?.landmarks21 ?? palmCaptureData?.landmarks21 ?? [];
    if (!joints || joints.length === 0) return [];
    const indices = [0, 4, 8, 12, 16, 20].filter((idx) => idx < joints.length);
    return indices.map((idx) => ({
      x: Math.max(0.05, Math.min(0.95, joints[idx].x)),
      y: Math.max(0.05, Math.min(0.95, joints[idx].y)),
    }));
  }, [isFace, latestPalmFrame, palmCaptureData]);

  const overlayPoints = isFace ? faceKeyPoints : palmKeyPoints;

  return (
    <section
      aria-label="얼굴과 손금 포착"
      style={{
        backgroundColor: '#FFFFFF',
        border: '1px solid #E2E8F0',
        borderRadius: 18,
        padding: 20,
        display: 'flex',
        flexDirection: 'column',
        gap: 18,
      }}
    >
      <style>{`
        @keyframes gpPulseRing {
          0% { transform: translate(-50%, -50%) scale(0.8); opacity: 0.95; }
          100% { transform: translate(-50%, -50%) scale(1.9); opacity: 0; }
        }
        @keyframes gpScanBar {
          0% { transform: translateX(-100%); }
          100% { transform: translateX(260%); }
        }
      `}</style>

      {/* 상단 제목 + 작은 초기화 버튼 */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 12,
        }}
      >
        <div>
          <span
            style={{
              display: 'inline-block',
              fontSize: 11.5,
              fontWeight: 700,
              color: '#1D4ED8',
              backgroundColor: '#EFF6FF',
              padding: '3px 9px',
              borderRadius: 999,
            }}
          >
            1. 대상 확인 → 2. 카메라 포착 → 3. 특징점 추출
          </span>
          <h2
            style={{
              margin: '6px 0 0',
              fontSize: 20,
              fontWeight: 800,
              color: '#0F172A',
            }}
          >
            어떤 대상을 먼저 살펴볼까요?
          </h2>
        </div>

        <button
          type="button"
          onClick={onResetDefaults}
          style={{
            padding: '6px 11px',
            borderRadius: 8,
            border: '1px solid #CBD5E1',
            backgroundColor: '#F8FAFC',
            color: '#475569',
            fontSize: 12,
            fontWeight: 600,
            cursor: 'pointer',
          }}
        >
          초기화
        </button>
      </div>

      {/* 대상 선택 카드 */}
      <div
        role="tablist"
        aria-label="포착 대상 선택"
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
          gap: 12,
        }}
      >
        <button
          type="button"
          role="tab"
          aria-selected={isFace}
          onClick={() => onSelectModality('face')}
          style={{
            textAlign: 'left',
            padding: '15px 16px',
            borderRadius: 14,
            cursor: 'pointer',
            border: isFace ? '2px solid #1D4ED8' : '1px solid #CBD5E1',
            backgroundColor: isFace ? '#EFF6FF' : '#FFFFFF',
            display: 'flex',
            flexDirection: 'column',
            gap: 6,
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <strong style={{ fontSize: 15.5, fontWeight: 800, color: '#0F172A' }}>
              얼굴 관상
            </strong>
            <span
              style={{
                fontSize: 11,
                fontWeight: 700,
                padding: '2px 8px',
                borderRadius: 999,
                backgroundColor: faceBadge.bg,
                color: faceBadge.fg,
              }}
            >
              {faceBadge.text}
            </span>
          </div>
          <span style={{ fontSize: 12.5, color: '#334155' }}>
            정면 얼굴을 확인해 관상 특징점을 추출합니다.
          </span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={!isFace}
          onClick={() => onSelectModality('palm')}
          style={{
            textAlign: 'left',
            padding: '15px 16px',
            borderRadius: 14,
            cursor: 'pointer',
            border: !isFace ? '2px solid #1D4ED8' : '1px solid #CBD5E1',
            backgroundColor: !isFace ? '#EFF6FF' : '#FFFFFF',
            display: 'flex',
            flexDirection: 'column',
            gap: 6,
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <strong style={{ fontSize: 15.5, fontWeight: 800, color: '#0F172A' }}>
              손금 보기
            </strong>
            <span
              style={{
                fontSize: 11,
                fontWeight: 700,
                padding: '2px 8px',
                borderRadius: 999,
                backgroundColor: palmBadge.bg,
                color: palmBadge.fg,
              }}
            >
              {palmBadge.text}
            </span>
          </div>
          <span style={{ fontSize: 12.5, color: '#334155' }}>
            손바닥 흐름과 주요 손금 특징점을 추출합니다.
          </span>
        </button>
      </div>

      {/* [서버 응답 대기 그래픽 패널] 특징점 확정 후 서버 응답 대기 시 시각 안내 */}
      {isAnalyzing && (
        <div
          role="status"
          aria-live="polite"
          style={{
            borderRadius: 16,
            padding: '16px 18px',
            background: 'linear-gradient(135deg, #0F172A 0%, #1E293B 100%)',
            color: '#F8FAFC',
            border: '1px solid #334155',
            display: 'flex',
            flexDirection: 'column',
            gap: 12,
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 12,
              flexWrap: 'wrap',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <span
                style={{
                  width: 12,
                  height: 12,
                  borderRadius: '50%',
                  backgroundColor: '#38BDF8',
                  boxShadow: '0 0 0 6px rgba(56, 189, 248, 0.22)',
                  display: 'inline-block',
                }}
              />
              <strong style={{ fontSize: 14.5, fontWeight: 800 }}>
                {isFace
                  ? '얼굴 특이점 확정 완료 · 성향 결 풀이를 생성하고 있습니다'
                  : '손금 특이점 확정 완료 · 손금 흐름 풀이를 생성하고 있습니다'}
              </strong>
            </div>
            <span
              style={{
                fontSize: 12,
                fontWeight: 700,
                padding: '3px 10px',
                borderRadius: 999,
                backgroundColor: 'rgba(56, 189, 248, 0.16)',
                color: '#7DD3FC',
              }}
            >
              서버 대기 {elapsedSec}초 / 최대 10초
            </span>
          </div>

          {/* 3단계 처리 흐름 그래픽 */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
              gap: 8,
              fontSize: 11.5,
            }}
          >
            <div
              style={{
                padding: '8px 10px',
                borderRadius: 10,
                backgroundColor: 'rgba(34, 197, 94, 0.16)',
                border: '1px solid rgba(74, 222, 128, 0.35)',
                color: '#BBF7D0',
                fontWeight: 700,
              }}
            >
              ① 특이점 포착 완료
            </div>
            <div
              style={{
                padding: '8px 10px',
                borderRadius: 10,
                backgroundColor: 'rgba(56, 189, 248, 0.18)',
                border: '1px solid rgba(125, 211, 252, 0.45)',
                color: '#E0F2FE',
                fontWeight: 700,
              }}
            >
              ② 서버 정밀 해석 중...
            </div>
            <div
              style={{
                padding: '8px 10px',
                borderRadius: 10,
                backgroundColor: 'rgba(148, 163, 184, 0.12)',
                border: '1px solid rgba(148, 163, 184, 0.25)',
                color: '#CBD5E1',
                fontWeight: 600,
              }}
            >
              ③ 풀이 리포트 구성
            </div>
          </div>

          {/* 흐르는 스캔 인디케이터 바 */}
          <div
            style={{
              position: 'relative',
              height: 6,
              borderRadius: 999,
              backgroundColor: 'rgba(148, 163, 184, 0.25)',
              overflow: 'hidden',
            }}
          >
            <div
              style={{
                position: 'absolute',
                top: 0,
                left: 0,
                width: '42%',
                height: '100%',
                borderRadius: 999,
                background: 'linear-gradient(90deg, #38BDF8, #34D399)',
                animation: 'gpScanBar 1.5s ease-in-out infinite',
              }}
            />
          </div>
        </div>
      )}

      {/* [실행 영역] 카메라 영역 + 특이점/단계 안내 그래픽 */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
          gap: 14,
          alignItems: 'stretch',
        }}
      >
        <div
          style={{
            position: 'relative',
            borderRadius: 14,
            backgroundColor: '#0F172A',
            minHeight: 244,
            padding: 18,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 12,
            color: '#F8FAFC',
            textAlign: 'center',
            overflow: 'hidden',
          }}
        >
          <video
            ref={videoRef}
            playsInline
            muted
            style={{
              width: '100%',
              maxHeight: 256,
              objectFit: 'cover',
              borderRadius: 10,
              display: isCameraActive ? 'block' : 'none',
            }}
          />

          {/* 카메라 활성 시 특이점 마커 & 가이드 프레임 오버레이 */}
          {isCameraActive && (
            <div
              aria-hidden="true"
              style={{
                position: 'absolute',
                inset: 18,
                borderRadius: 12,
                border: targetDetected
                  ? '2px solid rgba(52, 211, 153, 0.85)'
                  : '1.5px dashed rgba(148, 163, 184, 0.55)',
                pointerEvents: 'none',
              }}
            >
              {/* 상단 상태 칩 */}
              <div
                style={{
                  position: 'absolute',
                  top: 10,
                  left: 10,
                  right: 10,
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: 8,
                }}
              >
                <span
                  style={{
                    fontSize: 11,
                    fontWeight: 700,
                    padding: '4px 9px',
                    borderRadius: 999,
                    backgroundColor: 'rgba(15, 23, 42, 0.78)',
                    color: targetDetected ? '#6EE7B7' : '#E2E8F0',
                  }}
                >
                  {isFace
                    ? targetDetected
                      ? '얼굴 특이점 포착됨'
                      : '정면 얼굴 위치 확인 중'
                    : palmStage === 'near'
                      ? '2단계 · 주요 손금 근접 포착'
                      : '1단계 · 손바닥 전체 흐름 포착'}
                </span>

                <span
                  style={{
                    fontSize: 11,
                    fontWeight: 700,
                    padding: '4px 9px',
                    borderRadius: 999,
                    backgroundColor: 'rgba(15, 23, 42, 0.78)',
                    color: '#93C5FD',
                  }}
                >
                  {currentStableCount}/{requiredStableFrames}
                </span>
              </div>

              {/* 특이점 펄스 마커 */}
              {overlayPoints.map((pt, idx) => (
                <React.Fragment key={idx}>
                  <span
                    style={{
                      position: 'absolute',
                      left: `${pt.x * 100}%`,
                      top: `${pt.y * 100}%`,
                      width: 18,
                      height: 18,
                      borderRadius: '50%',
                      border: '2px solid #34D399',
                      animation: 'gpPulseRing 1.4s ease-out infinite',
                    }}
                  />
                  <span
                    style={{
                      position: 'absolute',
                      left: `${pt.x * 100}%`,
                      top: `${pt.y * 100}%`,
                      transform: 'translate(-50%, -50%)',
                      width: 8,
                      height: 8,
                      borderRadius: '50%',
                      backgroundColor: '#34D399',
                      boxShadow: '0 0 8px #34D399',
                    }}
                  />
                </React.Fragment>
              ))}
            </div>
          )}

          {!isCameraActive && (
            <>
              <div style={{ fontSize: 14, fontWeight: 700, color: '#FFFFFF' }}>
                {isFace ? '얼굴 관상 카메라 준비 중' : '손금 보기 카메라 준비 중'}
              </div>
              <p
                style={{
                  margin: 0,
                  fontSize: 12.5,
                  lineHeight: 1.6,
                  color: '#CBD5E1',
                  maxWidth: 280,
                }}
              >
                {cameraError
                  ? sanitizePalmCopy(cameraError, '카메라 권한을 확인해 주세요.')
                  : '카메라를 연결해 얼굴·손금 특이점을 자동으로 확인합니다.'}
              </p>
              {cameraError && (
                <button
                  type="button"
                  disabled={isAnalyzing}
                  onClick={() => void onStartCamera()}
                  style={{
                    width: '100%',
                    maxWidth: 240,
                    padding: '11px 16px',
                    borderRadius: 11,
                    border: 'none',
                    backgroundColor: '#2563EB',
                    color: '#FFFFFF',
                    fontSize: 13.5,
                    fontWeight: 800,
                    cursor: isAnalyzing ? 'default' : 'pointer',
                    opacity: isAnalyzing ? 0.6 : 1,
                  }}
                >
                  카메라 다시 시도
                </button>
              )}
            </>
          )}
        </div>

        <div
          style={{
            borderRadius: 14,
            padding: 16,
            backgroundColor: '#F8FAFC',
            border: '1px solid #E2E8F0',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            gap: 12,
          }}
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 8,
              }}
            >
              <strong style={{ fontSize: 14, fontWeight: 800, color: '#0F172A' }}>
                {isAnalyzing
                  ? '서버 정밀 풀이 생성 중'
                  : targetDetected
                    ? `${isFace ? '얼굴' : '손금'} 특이점 안정화 (${currentStableCount}/${requiredStableFrames})`
                    : isCameraActive
                      ? `${isFace ? '얼굴' : '손금'} 특이점 탐색 중`
                      : '대기 중'}
              </strong>
              <span
                style={{
                  fontSize: 11.5,
                  fontWeight: 700,
                  padding: '3px 9px',
                  borderRadius: 999,
                  backgroundColor: isAnalyzing
                    ? '#DBEAFE'
                    : targetDetected
                      ? '#DCFCE7'
                      : '#E2E8F0',
                  color: isAnalyzing
                    ? '#1E40AF'
                    : targetDetected
                      ? '#166534'
                      : '#334155',
                }}
              >
                {isAnalyzing
                  ? '응답 대기'
                  : targetDetected
                    ? `${progressRatio}%`
                    : isCameraActive
                      ? '탐색 중'
                      : '시작 전'}
              </span>
            </div>

            {/* 안정화 진행 게이지 바 */}
            <div
              style={{
                height: 7,
                borderRadius: 999,
                backgroundColor: '#E2E8F0',
                overflow: 'hidden',
              }}
            >
              <div
                style={{
                  width: `${isAnalyzing ? 100 : progressRatio}%`,
                  height: '100%',
                  borderRadius: 999,
                  backgroundColor: isAnalyzing ? '#2563EB' : '#10B981',
                  transition: 'width 180ms ease',
                }}
              />
            </div>

            <p style={{ margin: 0, fontSize: 13.5, lineHeight: 1.6, color: '#1E293B' }}>
              {isAnalyzing
                ? '특징점 추출을 마치고 서버에서 맞춤형 풀이를 정리하고 있습니다. 잠시만 기다려 주세요.'
                : currentGuideMessage}
            </p>
          </div>

          <div
            style={{
              paddingTop: 10,
              borderTop: '1px solid #E2E8F0',
              fontSize: 12,
              color: '#475569',
              lineHeight: 1.5,
            }}
          >
            포착이 끝나면 <strong>{isFace ? '얼굴 관상 풀이' : '손금 풀이'}</strong>를 먼저 보여드리고,
            아래에서 <strong>{isFace ? '손금 보기' : '얼굴 관상'}</strong>를 이어서 할지 선택할 수 있습니다.
          </div>
        </div>
      </div>

      {showTimeoutActions && (
        <div
          style={{
            padding: 14,
            borderRadius: 12,
            backgroundColor: '#FEF3C7',
            border: '1px solid #F59E0B',
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 10,
          }}
        >
          <span style={{ fontSize: 13, fontWeight: 700, color: '#78350F' }}>
            자동 포착이 길어졌습니다. 어떻게 진행할까요?
          </span>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button
              type="button"
              disabled={isAnalyzing}
              onClick={() => void onManualFallbackAnalyze()}
              style={{
                padding: '9px 14px',
                borderRadius: 9,
                border: 'none',
                backgroundColor: '#0F172A',
                color: '#FFFFFF',
                fontSize: 12.5,
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              지금 상태로 풀이 보기
            </button>
            <button
              type="button"
              disabled={isAnalyzing}
              onClick={onRetryAutoScan}
              style={{
                padding: '9px 14px',
                borderRadius: 9,
                border: '1px solid #B45309',
                backgroundColor: '#FFFFFF',
                color: '#92400E',
                fontSize: 12.5,
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              다시 맞추기
            </button>
          </div>
        </div>
      )}
    </section>
  );
};