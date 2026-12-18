import React, { useCallback, useEffect, useState } from 'react';
import {
  AUTO_CAPTURE_TIMEOUT_MS,
  CONDITION_OPTIONS,
  REQUIRED_STABLE_FRAMES,
  useCaptureProcessor,
} from './hooks/useCaptureProcessor';
import { useFaceCamera } from './hooks/useFaceCamera';
import { CapturePage } from './pages/CapturePage';
import { FeedbackPage } from './pages/FeedbackPage';
import { IntroPage } from './pages/IntroPage';
import { ReadingPage } from './pages/ReadingPage';
import './styles/gwansangPalmStudio.css';
import type {
  FeedbackRecord,
  IntegratedReadingResult,
  PalmCapturePayload,
  PalmLinesData,
  PalmPoint,
  PalmReadingResult,
} from './types/gwansang';

export type {
  IntegratedReadingResult,
  PalmCapturePayload,
  PalmLinesData,
  PalmPoint,
  PalmReadingResult,
};

type MenuStep = 'intro' | 'capture' | 'reading' | 'feedback';

const MENU_ITEMS: Array<{ id: MenuStep; label: string }> = [
  { id: 'intro', label: '시작' },
  { id: 'capture', label: '영상' },
  { id: 'reading', label: '풀이' },
  { id: 'feedback', label: '평가' },
];

export function App() {
  const [menuStep, setMenuStep] = useState<MenuStep>('intro');
  const [accuracy, setAccuracy] = useState<number>(4);
  const [selectedKeywords, setSelectedKeywords] = useState<string[]>([
    '균형감각',
    '대인신뢰',
  ]);
  const [feedbackSubmitted, setFeedbackSubmitted] = useState<FeedbackRecord | null>(null);

  const {
    videoRef,
    isCameraActive,
    cameraError,
    startCamera,
    destroyRawFrame,
  } = useFaceCamera();

  // 안전장치: 영상 단계를 벗어나면 카메라 스트림과 원본 프레임을 즉시 파기
  useEffect(() => {
    if (menuStep !== 'capture') {
      destroyRawFrame();
    }
  }, [menuStep, destroyRawFrame]);

  const handleResetFeedback = useCallback(() => {
    setFeedbackSubmitted(null);
  }, []);

  const processor = useCaptureProcessor({
    menuStep,
    onNavigateStep: setMenuStep,
    onResetFeedback: handleResetFeedback,
    selectedKeywords,
    videoRef,
    isCameraActive,
    startCamera,
    destroyRawFrame,
  });

  const handleNavigateStep = useCallback(
    (nextStep: MenuStep) => {
      if (nextStep !== 'capture') {
        destroyRawFrame();
      }
      if (nextStep === 'intro') {
        processor.handleResetDefaults();
      }
      setMenuStep(nextStep);
    },
    [destroyRawFrame, processor]
  );

  const handleGoModality = useCallback(
    (modality: 'face' | 'palm') => {
      processor.handleSelectModality(modality);
      setMenuStep('capture');
      void startCamera();
    },
    [processor, startCamera]
  );

  const toggleKeyword = (kw: string) => {
    setSelectedKeywords((prev) =>
      prev.includes(kw) ? prev.filter((item) => item !== kw) : [...prev, kw]
    );
  };

  const currentStepIndex = MENU_ITEMS.findIndex((m) => m.id === menuStep);

  return (
    <div className="gp-shell">
      <header className="gp-privacy-banner">
        <div className="gp-privacy-banner__inner">
          <span>
            <strong>원본 즉시 파기 · </strong>
            원본 영상은 저장하지 않고 특징점과 성향의 결만 살펴봅니다.
          </span>
          <span className="gp-privacy-banner__tag">4SKY STUDIO</span>
        </div>
      </header>

      <main className="gp-main">
        <nav aria-label="진행 단계" className="gp-step-nav">
          <div className="gp-step-nav__steps">
            {MENU_ITEMS.map((item, idx) => {
              const isCurrent = menuStep === item.id;
              const isPassed = idx < currentStepIndex;
              const isCaptureItem = item.id === 'capture';
              const isCaptureLive = isCaptureItem && isCameraActive;
              const isCaptureError = isCaptureItem && !isCameraActive && Boolean(cameraError);
              const isCaptureOff =
                isCaptureItem && !isCameraActive && !cameraError && !processor.isAnalyzing;

              const btnClass = [
                isCurrent
                  ? 'gp-step-btn gp-step-btn--active'
                  : isPassed
                    ? 'gp-step-btn gp-step-btn--passed'
                    : 'gp-step-btn',
                isCaptureLive ? 'gp-step-btn--live' : '',
                isCaptureError ? 'gp-step-btn--cam-error' : '',
                isCaptureOff ? 'gp-step-btn--cam-off' : '',
              ]
                .filter(Boolean)
                .join(' ');

              const dotClass = isCameraActive
                ? 'gp-live-dot gp-live-dot--active'
                : cameraError
                  ? 'gp-live-dot gp-live-dot--error'
                  : processor.isAnalyzing
                    ? 'gp-live-dot gp-live-dot--analyzing'
                    : 'gp-live-dot gp-live-dot--off';

              return (
                <React.Fragment key={item.id}>
                  <button
                    type="button"
                    onClick={() => handleNavigateStep(item.id)}
                    className={btnClass}
                  >
                    <span className="gp-step-btn__num">{idx + 1}</span>
                    <span>{item.label}</span>
                    {isCaptureItem && <span aria-hidden="true" className={dotClass} />}
                  </button>

                  {idx < MENU_ITEMS.length - 1 && (
                    <span
                      aria-hidden="true"
                      className={
                        idx < currentStepIndex
                          ? 'gp-step-connector gp-step-connector--done'
                          : 'gp-step-connector'
                      }
                    />
                  )}
                </React.Fragment>
              );
            })}
          </div>
        </nav>

        {/* 모든 메뉴 공통: 얇은 1줄 상태 서브바 */}
        <div className="gp-status-subbar" aria-label="포착 상태">
          <button
            type="button"
            onClick={() => handleGoModality('face')}
            className={
              processor.hasFaceResult
                ? 'gp-status-pill gp-status-pill--done'
                : 'gp-status-pill'
            }
          >
            얼굴 {processor.hasFaceResult ? '완료' : '대기'}
          </button>
          <button
            type="button"
            onClick={() => handleGoModality('palm')}
            className={
              processor.hasPalmResult
                ? 'gp-status-pill gp-status-pill--done'
                : 'gp-status-pill'
            }
          >
            손금 {processor.hasPalmResult ? '완료' : '대기'}
          </button>
        </div>

        {processor.isAnalyzing && (
          <div role="status" className="gp-status-hud gp-status-hud--ready">
            <strong>{processor.phaseMessage}</strong>
            <span>특징점 분석 중</span>
          </div>
        )}

        {menuStep === 'intro' && (
          <IntroPage
            condition={processor.features.condition}
            conditionOptions={CONDITION_OPTIONS}
            onSelectConditionAndStart={processor.handleSelectConditionAndStart}
          />
        )}

        {menuStep === 'capture' && (
          <CapturePage
            capturePhase={processor.capturePhase}
            phaseMessage={processor.phaseMessage}
            activeModality={processor.activeModality}
            onSelectModality={processor.handleSelectModality}
            videoRef={videoRef}
            isCameraActive={isCameraActive}
            cameraError={cameraError}
            onStartCamera={startCamera}
            isAnalyzing={processor.isAnalyzing}
            requiredStableFrames={REQUIRED_STABLE_FRAMES}
            autoCaptureTimeoutMs={AUTO_CAPTURE_TIMEOUT_MS}
            faceStatus={processor.faceStatus}
            faceRawDisposed={processor.faceRawDisposed}
            hasFaceLandmarks={Boolean(processor.faceLandmarks478)}
            activeFaceGuide={processor.activeFaceGuide}
            activeFaceCount={processor.activeFaceCount}
            latestFaceLandmarks={processor.latestFaceLandmarks}
            palmStage={processor.palmStage}
            palmStatus={processor.palmStatus}
            palmRawDisposed={processor.palmRawDisposed}
            hasPalmCaptureData={Boolean(processor.palmCaptureData)}
            palmGuideText={processor.palmGuideText}
            palmReadyFrame={processor.palmReadyFrame}
            activePalmCount={processor.activePalmCount}
            latestPalmFrame={processor.latestPalmFrame}
            palmCaptureData={processor.palmCaptureData}
            showTimeoutActions={processor.showTimeoutActions}
            onManualFallbackAnalyze={processor.handleManualFallbackAnalyze}
            onRetryAutoScan={processor.handleRetryAutoScan}
            onResetDefaults={processor.handleResetDefaults}
          />
        )}

        {menuStep === 'reading' && (
          <ReadingPage
            hasAnyCapturedResult={processor.hasAnyCapturedResult}
            hasFaceResult={processor.hasFaceResult}
            hasPalmResult={processor.hasPalmResult}
            lastCapturedModality={processor.lastCapturedModality}
            faceLandmarks478={processor.faceLandmarks478}
            palmCaptureData={processor.palmCaptureData}
            palmReading={processor.palmReading}
            activeFaceReport={processor.activeFaceReport}
            integratedReading={processor.integratedReading}
            characterProfile={processor.characterProfile}
            earFeatures={processor.features.earFeatures}
            condition={processor.features.condition}
            selectedKeywords={selectedKeywords}
            accuracy={accuracy}
            engineLabel={processor.engineLabel}
            foundationOriginBadge={processor.foundationOriginBadge}
            onGoToCapture={() => {
              setMenuStep('capture');
              void startCamera();
            }}
            onStartNextModality={processor.handleStartNextModality}
          />
        )}

        {menuStep === 'feedback' && (
          <FeedbackPage
            accuracy={accuracy}
            onChangeAccuracy={setAccuracy}
            faceReportKeywords={processor.activeFaceReport?.keywords}
            faceReportScores={processor.activeFaceReport?.scores}
            selectedKeywords={selectedKeywords}
            onToggleKeyword={toggleKeyword}
            onReconfigure={() => setMenuStep('capture')}
            feedbackSubmitted={feedbackSubmitted}
            onFeedbackSubmitted={(record) => {
              setFeedbackSubmitted(record);
              setMenuStep('reading');
            }}
            features={processor.features}
            faceLandmarks478={processor.faceLandmarks478}
          />
        )}
      </main>
    </div>
  );
}

export default App;