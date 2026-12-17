import React from 'react';
import type { GwansangSummaryResponse } from '../types/gwansangSummary';
import { IntegratedReadingCard } from './IntegratedReadingCard';

interface StoredHistorySummaryPanelProps {
  summary: GwansangSummaryResponse | null;
  loading: boolean;
  error: string | null;
  onRefresh: () => void;
}

function formatHistoryDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleString('ko-KR', {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export const StoredHistorySummaryPanel: React.FC<
  StoredHistorySummaryPanelProps
> = ({ summary, loading, error, onRefresh }) => {
  const latestFace = summary?.latestFace ?? null;
  const latestPalm = summary?.recentPalmSummary?.latestPalm ?? null;
  const integrated = summary?.integratedSummary ?? null;
  const counts = summary?.counts;

  return (
    <section
      aria-label="저장된 관상·손금·통합 이력"
      className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 text-slate-800 shadow-2xs"
    >
      <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-2.5">
        <div>
          <h3 className="text-sm font-bold text-slate-900">
            저장된 분석 및 통합 이력
          </h3>
          {counts && (
            <p className="mt-0.5 text-[11px] text-slate-500">
              관상 {counts.analysisLogs}건 · 손금 {counts.palmAnalysisLogs}건 · 피드백{' '}
              {counts.feedbackLogs}건
            </p>
          )}
        </div>
        <button
          type="button"
          onClick={onRefresh}
          disabled={loading}
          className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700 transition hover:bg-slate-100 disabled:opacity-50"
        >
          {loading ? '불러오는 중...' : '새로고침'}
        </button>
      </div>

      {error && (
        <p className="rounded-lg bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">
          {error}
        </p>
      )}

      {!loading && !error && !latestFace && !latestPalm && (
        <p className="rounded-xl border border-dashed border-slate-200 bg-slate-50/70 p-3 text-xs text-slate-600">
          아직 저장된 관상 또는 손금 분석 이력이 없습니다. 분석을 진행하면 이곳에서 최근 이력과 통합 풀이를 확인할 수 있습니다.
        </p>
      )}

      <div className="grid gap-2.5 sm:grid-cols-2">
        {latestFace && (
          <div className="rounded-xl border border-slate-200/80 bg-slate-50/60 p-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-slate-900">
                최근 관상 이력
              </span>
              <span className="text-[11px] text-slate-500">
                {formatHistoryDate(latestFace.createdAt)}
              </span>
            </div>
            <p className="mt-1 text-xs font-semibold text-slate-800">
              {latestFace.estimatedAgeGroup} · 조화 {latestFace.overallHarmony}점
            </p>
            <p className="mt-1 text-[11px] text-slate-600">
              재물 {latestFace.scores.wealth} · 리더십 {latestFace.scores.leadership} · 대인{' '}
              {latestFace.scores.relationship}
            </p>
          </div>
        )}

        {latestPalm && (
          <div className="rounded-xl border border-indigo-200/80 bg-indigo-50/40 p-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-indigo-950">
                최근 손금 이력 ({latestPalm.score}점)
              </span>
              <span className="text-[11px] text-slate-500">
                {formatHistoryDate(latestPalm.createdAt)}
              </span>
            </div>
            <p className="mt-1 text-xs font-semibold text-slate-900">
              {latestPalm.headline}
            </p>
            <p className="mt-1 line-clamp-2 text-[11px] leading-relaxed text-slate-700">
              {latestPalm.summary}
            </p>
          </div>
        )}
      </div>

      {integrated && <IntegratedReadingCard integrated={integrated} />}
    </section>
  );
};