import type React from 'react';
import { FeedbackSection } from '../components/FeedbackSection';
import type {
  FaceFeatureVector,
  FeedbackRecord,
  GwansangResult,
} from '../types/gwansang';
import { submitGwansangFeedbackOnServer } from '../utils/gwansangApi';
import type { Landmark3D } from '../utils/mediaPipeLandmarker';

interface FeedbackPageProps {
  accuracy: number;
  onChangeAccuracy: React.Dispatch<React.SetStateAction<number>>;
  faceReportKeywords: string[] | undefined;
  faceReportScores: GwansangResult['scores'] | undefined;
  selectedKeywords: string[];
  onToggleKeyword: (keyword: string) => void;
  onReconfigure: () => void;
  feedbackSubmitted: FeedbackRecord | null;
  onFeedbackSubmitted: (record: FeedbackRecord) => void;
  features: FaceFeatureVector;
  faceLandmarks478: Landmark3D[] | null;
}

export function FeedbackPage({
  accuracy,
  onChangeAccuracy,
  faceReportKeywords,
  faceReportScores,
  selectedKeywords,
  onToggleKeyword,
  onReconfigure,
  feedbackSubmitted,
  onFeedbackSubmitted,
  features,
  faceLandmarks478,
}: FeedbackPageProps) {
  const handleSubmitFeedback = async () => {
    const record: FeedbackRecord = {
      accuracy,
      selectedKeywords,
      submittedAt: new Date().toLocaleTimeString(),
    };
    const baseScores = faceReportScores ?? {
      wealth: 75,
      leadership: 75,
      relationship: 75,
    };
    await submitGwansangFeedbackOnServer(
      features,
      record,
      baseScores,
      faceLandmarks478
    );
    onFeedbackSubmitted(record);
  };

  return (
    <FeedbackSection
      accuracy={accuracy}
      onChangeAccuracy={onChangeAccuracy}
      keywords={faceReportKeywords ?? ['균형감각', '대인신뢰', '생활 리듬']}
      selectedKeywords={selectedKeywords}
      onToggleKeyword={onToggleKeyword}
      onReconfigure={onReconfigure}
      feedbackSubmitted={feedbackSubmitted}
      onSubmitFeedback={handleSubmitFeedback}
    />
  );
}