import React, { useState } from 'react';
import { useGwansangFeedbackSubmit } from '../hooks/useGwansangFeedbackSubmit';
import { FeedbackSection } from './FeedbackSection';

const DEFAULT_KEYWORDS = ['균형감각', '대인신뢰', '실속추구', '자기주도'];

export interface GwansangFeedbackContainerProps {
  features: unknown;
  landmarks478?: unknown;
  scores?: {
    wealth: number;
    leadership: number;
    relationship: number;
  };
  onReconfigure: () => void;
  onAfterFeedbackSaved?: () => Promise<void> | void;
  apiBaseUrl?: string;
}

export const GwansangFeedbackContainer: React.FC<
  GwansangFeedbackContainerProps
> = ({
  features,
  landmarks478,
  scores,
  onReconfigure,
  onAfterFeedbackSaved,
  apiBaseUrl = '',
}) => {
  const [accuracy, setAccuracy] = useState<number>(4);
  const [selectedKeywords, setSelectedKeywords] = useState<string[]>(['균형감각']);

  const {
    feedbackSubmitted,
    submitting,
    errorMessage,
    onSubmitFeedback: submitToApi,
    resetFeedbackSubmitted,
  } = useGwansangFeedbackSubmit({
    apiBaseUrl,
    onSuccess: async () => {
      await onAfterFeedbackSaved?.();
    },
  });

  const handleToggleKeyword = (kw: string) => {
    setSelectedKeywords((prev) =>
      prev.includes(kw) ? prev.filter((item) => item !== kw) : [...prev, kw]
    );
  };

  const handleSubmitFeedback = async () => {
    await submitToApi({
      features,
      landmarks478,
      scores,
      accuracy,
      selectedKeywords,
    });
  };

  const handleReconfigure = () => {
    resetFeedbackSubmitted();
    onReconfigure();
  };

  return (
    <FeedbackSection
      accuracy={accuracy}
      onChangeAccuracy={setAccuracy}
      keywords={DEFAULT_KEYWORDS}
      selectedKeywords={selectedKeywords}
      onToggleKeyword={handleToggleKeyword}
      onReconfigure={handleReconfigure}
      feedbackSubmitted={feedbackSubmitted}
      onSubmitFeedback={handleSubmitFeedback}
      submitting={submitting}
      errorMessage={errorMessage}
    />
  );
};