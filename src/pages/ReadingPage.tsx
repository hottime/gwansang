import { useEffect, useMemo, useRef, useState } from 'react';
import type { CaptureModality } from '../components/CameraCaptureStep';
import { FaceLandmarkSvg } from '../components/FaceLandmarkSvg';
import type {
  CharacterProfile,
  DailyCondition,
  EarFeatures,
  GwansangResult,
  IntegratedReadingResult,
  PalmCapturePayload,
  PalmPoint,
  PalmReadingResult,
} from '../types/gwansang';
import type { Landmark3D } from '../utils/mediaPipeLandmarker';
import { sanitizePalmCopy } from '../utils/palmTextSanitizer';

export interface ReadingOriginBadge {
  label: string;
  kind: 'live' | 'cache' | 'fallback';
}

interface ReadingPageProps {
  hasAnyCapturedResult: boolean;
  hasFaceResult: boolean;
  hasPalmResult: boolean;
  lastCapturedModality: CaptureModality | null;
  faceLandmarks478: Landmark3D[] | null;
  palmCaptureData: PalmCapturePayload | null;
  palmReading: PalmReadingResult | null;
  activeFaceReport: GwansangResult | null;
  integratedReading: IntegratedReadingResult | null;
  characterProfile: CharacterProfile;
  earFeatures?: EarFeatures;
  condition: DailyCondition;
  selectedKeywords: string[];
  accuracy: number;
  engineLabel: string;
  foundationOriginBadge?: ReadingOriginBadge | null;
  onGoToCapture: () => void;
  onStartNextModality: (modality: CaptureModality) => void;
}

interface FaceSectionItem {
  title?: string;
  body?: string;
}

const CONDITION_LABELS: Record<DailyCondition, string> = {
  energized: '상쾌·활기찬 결',
  normal: '차분·고른 결',
  tired: '여유·휴식 필요한 결',
};

const CONDITION_GUIDANCE: Record<DailyCondition, string> = {
  energized:
    '활기가 살아 있는 날인 만큼 새로운 제안이나 핵심 일정을 앞쪽에 배치하면 추진력이 깔끔하게 이어집니다.',
  normal:
    '흐름이 고른 날에는 급히 서두르기보다 우선순위를 차분히 매기며 실속을 챙기는 편이 잘 맞습니다.',
  tired:
    '호흡을 한 템포 늦추고 무리한 일정은 줄이면서 내면의 여유와 회복 시간을 확보하는 것이 좋습니다.',
};

const HAND_CHAINS: number[][] = [
  [0, 1, 2, 3, 4],
  [0, 5, 6, 7, 8],
  [0, 9, 10, 11, 12],
  [0, 13, 14, 15, 16],
  [0, 17, 18, 19, 20],
];

const PALM_KNUCKLE_BRIDGE = [5, 9, 13, 17];

function sanitizeReadingText(text: string | undefined | null, fallback = ''): string {
  const cleaned = sanitizePalmCopy(text, fallback);
  return cleaned
    .replace(/\benergized\b/gi, CONDITION_LABELS.energized)
    .replace(/\bnormal\b/gi, CONDITION_LABELS.normal)
    .replace(/\btired\b/gi, CONDITION_LABELS.tired)
    .replace(/손선\s+와\b/g, '손선과')
    .replace(/손바닥\s+과\b/g, '손바닥과')
    .replace(/포착된\s+손선\s+와/g, '포착된 손선과')
    .replace(/\b을\s+(?=[가-힣])/g, '')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

function toPalmPointsString(
  points: PalmPoint[] | undefined,
  size: number,
  pad = 0.06
): string {
  if (!points || points.length === 0) return '';
  return points
    .map((pt) => {
      const x = Math.max(pad, Math.min(1 - pad, pt.x)) * size;
      const y = Math.max(pad, Math.min(1 - pad, pt.y)) * size;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');
}

function buildRichFaceSections(
  report: GwansangResult,
  ext: (GwansangResult & { summary?: string; sections?: FaceSectionItem[]; advice?: string }) | null,
  condition: DailyCondition,
  selectedKeywords: string[]
): FaceSectionItem[] {
  if (Array.isArray(ext?.sections) && ext.sections.length > 0) {
    return ext.sections.map((s) => ({
      title: sanitizeReadingText(s.title, '세부 관상 결'),
      body: sanitizeReadingText(s.body, ''),
    }));
  }

  const kwText =
    selectedKeywords.length > 0 ? selectedKeywords.slice(0, 3).join(', ') : '균형과 주도성';
  const condText = CONDITION_LABELS[condition];
  const baseHeadline = sanitizeReadingText(report.headline, '');

  return [
    {
      title: '눈매와 시선 흐름',
      body: `눈꼬리와 시선의 결에서 목표를 향한 집중력과 상황 판단력이 함께 읽힙니다. ${baseHeadline} 현재 ${condText} 상태에서 상대의 의도를 빠르게 파악하면서도 자기 기준을 잃지 않는 힘이 돋보입니다.`,
    },
    {
      title: '중심축과 코·입매 조화',
      body: `얼굴 중앙의 균형과 입매의 여백은 대화를 풀어 가는 태도와 연결됩니다. 말을 앞세우기보다 핵심을 정리해 전할 때 신뢰감이 커지며, ${kwText} 같은 성향이 자연스럽게 드러납니다.`,
    },
    {
      title: '전체 인상과 활용 팁',
      body: `실속·재물(${report.scores.wealth}점), 주도·추진(${report.scores.leadership}점), 공감·대인(${report.scores.relationship}점)의 균형을 보면 혼자 결정을 내릴 때와 여럿이 호흡을 맞출 때의 강점이 모두 살아 있습니다. ${CONDITION_GUIDANCE[condition]}`,
    },
  ];
}

function FaceLandmarkIllustrationCard({
  title,
  landmarks,
}: {
  title: string;
  landmarks: Landmark3D[];
}) {
  return (
    <div
      style={{
        borderRadius: 18,
        padding: 16,
        background: 'linear-gradient(160deg, #F8FAFC 0%, #EEF2FF 100%)',
        border: '1px solid #E2E8F0',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: 10,
      }}
    >
      <div style={{ width: '100%', maxWidth: 236 }}>
        <FaceLandmarkSvg
          landmarks={landmarks}
          size={236}
          showDots={true}
          cuteStyle={true}
          fillRatio={0.68}
          ariaLabel={`${title} 얼굴 특징점 일러스트`}
          style={{
            borderRadius: 14,
            backgroundColor: '#FFFDF8',
            border: '1.5px solid #CBD5E1',
          }}
        />
      </div>

      <span style={{ fontSize: 12, fontWeight: 700, color: '#334155' }}>
        {title} · 얼굴 흐름
      </span>
    </div>
  );
}

function PalmLandmarkIllustrationCard({
  title,
  palmCaptureData,
}: {
  title: string;
  palmCaptureData: PalmCapturePayload;
}) {
  const size = 236;

  const illustration = useMemo(() => {
    const joints = palmCaptureData.landmarks21 ?? [];

    const fingerPolylines = HAND_CHAINS.map((chain, idx) => {
      const pts = chain
        .filter((i) => i >= 0 && i < joints.length)
        .map((i) => joints[i]);
      return {
        key: `finger-${idx}`,
        isThumb: idx === 0,
        points: toPalmPointsString(pts, size),
      };
    }).filter((item) => Boolean(item.points));

    const knucklePoints = toPalmPointsString(
      PALM_KNUCKLE_BRIDGE.filter((i) => i < joints.length).map((i) => joints[i]),
      size
    );

    const palmPolygonPoints = toPalmPointsString(
      [0, 5, 9, 13, 17]
        .filter((i) => i < joints.length)
        .map((i) => joints[i]),
      size
    );

    const lifeLineStr = toPalmPointsString(palmCaptureData.lines?.lifeLine, size);
    const headLineStr = toPalmPointsString(palmCaptureData.lines?.headLine, size);
    const heartLineStr = toPalmPointsString(palmCaptureData.lines?.heartLine, size);

    const jointCircles = joints.map((pt, idx) => ({
      key: idx,
      cx: Math.max(0.06, Math.min(0.94, pt.x)) * size,
      cy: Math.max(0.06, Math.min(0.94, pt.y)) * size,
      isWrist: idx === 0,
      isTip: idx === 4 || idx === 8 || idx === 12 || idx === 16 || idx === 20,
    }));

    return {
      fingerPolylines,
      knucklePoints,
      palmPolygonPoints,
      lifeLineStr,
      headLineStr,
      heartLineStr,
      jointCircles,
    };
  }, [palmCaptureData, size]);

  return (
    <div
      style={{
        borderRadius: 18,
        padding: 16,
        background: 'linear-gradient(160deg, #F0FDFA 0%, #ECFEFF 100%)',
        border: '1px solid #99F6E4',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: 10,
      }}
    >
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        role="img"
        aria-label={`${title} 손금 특징점 일러스트`}
        style={{
          width: '100%',
          maxWidth: size,
          height: 'auto',
          borderRadius: 14,
          backgroundColor: '#F8FAFC',
          border: '1.5px solid #99F6E4',
        }}
      >
        <defs>
          <radialGradient id="readingPalmGlow" cx="52%" cy="56%" r="55%">
            <stop offset="0%" stopColor="#99F6E4" stopOpacity="0.65" />
            <stop offset="100%" stopColor="#F8FAFC" stopOpacity="0" />
          </radialGradient>
        </defs>

        <circle
          cx={size * 0.52}
          cy={size * 0.56}
          r={size * 0.36}
          fill="url(#readingPalmGlow)"
        />

        {illustration.palmPolygonPoints && (
          <polygon
            points={illustration.palmPolygonPoints}
            fill="#CCFBF1"
            fillOpacity="0.48"
            stroke="#5EEAD4"
            strokeWidth="1.4"
            strokeLinejoin="round"
          />
        )}

        {illustration.fingerPolylines.map((chain) => (
          <polyline
            key={chain.key}
            points={chain.points}
            fill="none"
            stroke={chain.isThumb ? '#0D9488' : '#334155'}
            strokeWidth={chain.isThumb ? '3.2' : '2.6'}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        ))}

        {illustration.knucklePoints && (
          <polyline
            points={illustration.knucklePoints}
            fill="none"
            stroke="#64748B"
            strokeWidth="1.9"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        )}

        {illustration.lifeLineStr && (
          <polyline
            points={illustration.lifeLineStr}
            fill="none"
            stroke="#EA580C"
            strokeWidth="2.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        )}

        {illustration.headLineStr && (
          <polyline
            points={illustration.headLineStr}
            fill="none"
            stroke="#0D9488"
            strokeWidth="2.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        )}

        {illustration.heartLineStr && (
          <polyline
            points={illustration.heartLineStr}
            fill="none"
            stroke="#E11D48"
            strokeWidth="2.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        )}

        {illustration.jointCircles.map((pt) => (
          <circle
            key={pt.key}
            cx={pt.cx}
            cy={pt.cy}
            r={pt.isWrist ? 4.8 : pt.isTip ? 4 : 3}
            fill={pt.isWrist ? '#0F766E' : pt.isTip ? '#0D9488' : '#FFFFFF'}
            stroke={pt.isTip ? '#FFFFFF' : '#0F766E'}
            strokeWidth="1.5"
          />
        ))}
      </svg>

      <span style={{ fontSize: 12, fontWeight: 700, color: '#0F766E' }}>
        {title} · 손금 흐름
      </span>
    </div>
  );
}

export function ReadingPage({
  hasAnyCapturedResult,
  hasFaceResult,
  hasPalmResult,
  lastCapturedModality,
  faceLandmarks478,
  palmCaptureData,
  palmReading,
  activeFaceReport,
  integratedReading,
  characterProfile,
  earFeatures,
  condition,
  selectedKeywords,
  accuracy,
  engineLabel,
  foundationOriginBadge,
  onGoToCapture,
  onStartNextModality,
}: ReadingPageProps) {
  const [activeTab, setActiveTab] = useState<'face' | 'palm' | 'integrated'>('face');
  const sectionRefs = useRef<Record<'face' | 'palm' | 'integrated', HTMLElement | null>>({
    face: null,
    palm: null,
    integrated: null,
  });

  const hasValidFaceLandmarks =
    Array.isArray(faceLandmarks478) && faceLandmarks478.length >= 300;
  const hasValidPalmData =
    Boolean(palmCaptureData) &&
    ((palmCaptureData?.landmarks21?.length ?? 0) > 0 ||
      Boolean(palmCaptureData?.lines?.lifeLine?.length) ||
      Boolean(palmCaptureData?.lines?.headLine?.length) ||
      Boolean(palmCaptureData?.lines?.heartLine?.length));

  const effectiveFaceResult =
    hasFaceResult || hasValidFaceLandmarks || Boolean(activeFaceReport);
  const effectivePalmResult =
    hasPalmResult || hasValidPalmData || Boolean(palmReading);
  const hasBothResults = effectiveFaceResult && effectivePalmResult;

  const isFallbackMode =
    foundationOriginBadge?.kind === 'fallback' ||
    palmReading?.source === 'fallback';

  useEffect(() => {
    if (hasBothResults) {
      setActiveTab('integrated');
    } else if (effectivePalmResult && !effectiveFaceResult) {
      setActiveTab('palm');
    } else {
      setActiveTab('face');
    }
  }, [hasBothResults, effectivePalmResult, effectiveFaceResult]);

  const scrollToSection = (target: 'face' | 'palm' | 'integrated') => {
    setActiveTab(target);
    const el = sectionRefs.current[target];
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const faceReportExtended = activeFaceReport as
    | (GwansangResult & {
        summary?: string;
        sections?: FaceSectionItem[];
        advice?: string;
      })
    | null;

  const defaultSummary = useMemo(() => {
    const tags = characterProfile.tags?.slice(0, 2).join('·') || '고유 성향';
    const earNote = earFeatures ? '이목구비와 귀 균형 흐름' : '인상과 성향 흐름';
    return `${tags} 결을 중심으로 ${earNote}을 함께 살펴본 상세 풀이입니다.`;
  }, [characterProfile.tags, earFeatures]);

  const heroTitle = useMemo(() => {
    if (effectiveFaceResult && activeFaceReport) {
      return sanitizeReadingText(activeFaceReport.headline, characterProfile.title);
    }
    if (effectivePalmResult && palmReading) {
      return sanitizeReadingText(palmReading.headline, characterProfile.title);
    }
    return sanitizeReadingText(characterProfile.title, '오늘의 성향 결');
  }, [
    effectiveFaceResult,
    effectivePalmResult,
    activeFaceReport,
    palmReading,
    characterProfile.title,
  ]);

  const heroLead = useMemo(() => {
    const condLabel = CONDITION_LABELS[condition];
    const kwLabel =
      selectedKeywords.length > 0 ? selectedKeywords.slice(0, 2).join('·') : '고유 성향';

    if (effectiveFaceResult && activeFaceReport) {
      const base = sanitizeReadingText(
        faceReportExtended?.summary ?? activeFaceReport.headline,
        defaultSummary
      );
      return `${base} ${condLabel} 상태에서 ${kwLabel} 흐름을 함께 고려해 균형점을 짚었습니다.`;
    }
    if (effectivePalmResult && palmReading) {
      const base = sanitizeReadingText(palmReading.summary, defaultSummary);
      return `${base} ${condLabel} 리듬과 ${kwLabel} 결이 어떻게 맞물리는지 중심으로 정리했습니다.`;
    }
    return sanitizeReadingText(defaultSummary);
  }, [
    effectiveFaceResult,
    effectivePalmResult,
    faceReportExtended,
    activeFaceReport,
    palmReading,
    defaultSummary,
    condition,
    selectedKeywords,
  ]);

  const richFaceSections = useMemo(() => {
    if (!activeFaceReport) return [];
    return buildRichFaceSections(
      activeFaceReport,
      faceReportExtended,
      condition,
      selectedKeywords
    );
  }, [activeFaceReport, faceReportExtended, condition, selectedKeywords]);

  const scores = activeFaceReport?.scores ?? {
    wealth: 78,
    leadership: 80,
    relationship: 82,
  };

  const nextModality: CaptureModality | null = useMemo(() => {
    if (hasBothResults) return null;
    if (effectiveFaceResult && !effectivePalmResult) return 'palm';
    if (effectivePalmResult && !effectiveFaceResult) return 'face';
    return lastCapturedModality === 'face' ? 'palm' : 'face';
  }, [hasBothResults, effectiveFaceResult, effectivePalmResult, lastCapturedModality]);

  if (!hasAnyCapturedResult) {
    return (
      <section className="gp-card gp-card--hero">
        <span className="gp-eyebrow">상세 풀이 안내</span>
        <h2 className="gp-card__title">아직 포착된 특징점이 없습니다</h2>
        <p className="gp-reading-panel__para">
          먼저 영상 포착 단계에서 얼굴 또는 손금을 확인해 주세요. 포착이 끝나면 성향 결 풀이가 자동으로 정리됩니다.
        </p>
        <div>
          <button
            type="button"
            className="gp-btn-primary gp-btn-primary--auto"
            onClick={onGoToCapture}
          >
            영상 포착으로 이동
          </button>
        </div>
      </section>
    );
  }

  const safeTitle = sanitizeReadingText(characterProfile.title, '오늘의 성향 결');
  const showFaceIllustration = effectiveFaceResult && hasValidFaceLandmarks;
  const showPalmIllustration = effectivePalmResult && hasValidPalmData && palmCaptureData;

  return (
    <div className="gp-reading-stack">
      <section className="gp-card--foundation">
        <div className="gp-foundation__top">
          <span className="gp-foundation__eyebrow">기반 성향 풀이</span>
          {foundationOriginBadge && (
            <span
              className={`gp-foundation__meta-tag gp-foundation__meta-tag--${foundationOriginBadge.kind}`}
            >
              {sanitizeReadingText(foundationOriginBadge.label)}
            </span>
          )}
        </div>

        <div className="gp-foundation__copy">
          <h1 className="gp-foundation__title">{heroTitle}</h1>
          <p className="gp-foundation__lead">{heroLead}</p>
        </div>

        {isFallbackMode && (
          <p
            className="gp-reading-panel__para"
            style={{
              marginTop: 10,
              padding: '10px 12px',
              borderRadius: 12,
              backgroundColor: 'rgba(255, 255, 255, 0.08)',
              fontSize: 12.5,
              lineHeight: 1.55,
            }}
          >
            현재 온라인 AI 풀이 연결이 원활하지 않아 오프라인 기본 성향 풀이로 먼저 보여드리고 있습니다. 네트워크 연결 후 다시 시도하시면 보다 세밀한 AI 풀이를 받아보실 수 있습니다.
          </p>
        )}

        <div className="gp-score-grid">
          <div className="gp-score-tile gp-score-tile--wealth">
            <span className="gp-score-tile__label">실속·재물 감각</span>
            <strong className="gp-score-tile__value">{scores.wealth}점</strong>
          </div>
          <div className="gp-score-tile gp-score-tile--leadership">
            <span className="gp-score-tile__label">주도·추진력</span>
            <strong className="gp-score-tile__value">{scores.leadership}점</strong>
          </div>
          <div className="gp-score-tile gp-score-tile--relationship">
            <span className="gp-score-tile__label">공감·대인 조율</span>
            <strong className="gp-score-tile__value">{scores.relationship}점</strong>
          </div>
        </div>
      </section>

      <section className="gp-card gp-card--hero">
        <div className="gp-card__header">
          <div>
            <span className="gp-eyebrow">LANDMARK &amp; PALM ILLUSTRATION</span>
            <h2 className="gp-card__title">
              {safeTitle} · 특이점 일러스트
            </h2>
          </div>
        </div>

        <p className="gp-reading-panel__para">
          오늘 포착된 성향과 흐름을 바탕으로 그린 특이점 일러스트입니다.
        </p>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns:
              showFaceIllustration && showPalmIllustration
                ? 'repeat(auto-fit, minmax(220px, 1fr))'
                : 'minmax(0, 360px)',
            justifyContent: 'center',
            gap: 14,
            width: '100%',
          }}
        >
          {showFaceIllustration && faceLandmarks478 && (
            <FaceLandmarkIllustrationCard
              title={safeTitle}
              landmarks={faceLandmarks478}
            />
          )}
          {showPalmIllustration && palmCaptureData && (
            <PalmLandmarkIllustrationCard
              title={safeTitle}
              palmCaptureData={palmCaptureData}
            />
          )}
        </div>
      </section>

      <div className="gp-chip-list" role="tablist" aria-label="풀이 섹션 선택">
        {effectiveFaceResult && (
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'face'}
            onClick={() => scrollToSection('face')}
            className={`gp-chip ${activeTab === 'face' ? 'gp-chip--face-active' : ''}`}
          >
            관상 풀이
          </button>
        )}
        {effectivePalmResult && (
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'palm'}
            onClick={() => scrollToSection('palm')}
            className={`gp-chip ${activeTab === 'palm' ? 'gp-chip--palm-active' : ''}`}
          >
            손금 풀이
          </button>
        )}
        {integratedReading && (
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'integrated'}
            onClick={() => scrollToSection('integrated')}
            className={`gp-chip ${activeTab === 'integrated' ? 'gp-chip--selected' : ''}`}
          >
            종합 결 풀이
          </button>
        )}
      </div>

      {effectiveFaceResult && activeFaceReport && (
        <section
          ref={(el) => {
            sectionRefs.current.face = el;
          }}
          className="gp-card"
        >
          <div className="gp-card__header">
            <div>
              <span className="gp-eyebrow">관상 풀이</span>
              <h2 className="gp-card__title">
                {sanitizeReadingText(activeFaceReport.headline)}
              </h2>
            </div>
            <span className="gp-badge">{sanitizeReadingText(engineLabel, '관상 풀이')}</span>
          </div>

          <div className="gp-reading-panel">
            <p className="gp-reading-panel__lead">
              {sanitizeReadingText(
                faceReportExtended?.summary ?? activeFaceReport.headline,
                defaultSummary
              )}
            </p>
            {richFaceSections.map((sec, idx) => (
              <p key={idx} className="gp-reading-panel__para">
                <strong>{sec.title} · </strong>
                {sec.body}
              </p>
            ))}
            <p className="gp-reading-panel__closing">
              {sanitizeReadingText(
                faceReportExtended?.advice,
                CONDITION_GUIDANCE[condition]
              )}
            </p>
          </div>
        </section>
      )}

      {effectivePalmResult && palmReading && (
        <section
          ref={(el) => {
            sectionRefs.current.palm = el;
          }}
          className="gp-card"
        >
          <div className="gp-card__header">
            <div>
              <span className="gp-eyebrow gp-eyebrow--palm">손금 풀이</span>
              <h2 className="gp-card__title">
                {sanitizeReadingText(palmReading.headline)}
              </h2>
            </div>
            <span className="gp-badge gp-badge--palm">
              {sanitizeReadingText(palmReading.archetypeBadge, '손금 흐름')}
            </span>
          </div>

          <div className="gp-reading-panel">
            <p className="gp-reading-panel__lead">
              {sanitizeReadingText(palmReading.summary)}
            </p>
            <div className="gp-reading-panel__divider">
              <p className="gp-reading-panel__para">
                <strong>생활 호흡 · </strong>
                {sanitizeReadingText(palmReading.lifeLineNote)}
              </p>
              <p className="gp-reading-panel__para">
                <strong>판단 흐름 · </strong>
                {sanitizeReadingText(palmReading.headLineNote)}
              </p>
              <p className="gp-reading-panel__para">
                <strong>관계 결 · </strong>
                {sanitizeReadingText(palmReading.heartLineNote)}
              </p>
              <p className="gp-reading-panel__para">
                <strong>손바닥 흐름 · </strong>
                {sanitizeReadingText(palmReading.mountNote)}
              </p>
            </div>
            <p className="gp-reading-panel__closing">
              {sanitizeReadingText(palmReading.handComparisonNote)}
            </p>
          </div>

          {palmReading.keywords && palmReading.keywords.length > 0 && (
            <div className="gp-chip-list">
              {palmReading.keywords.map((kw, i) => (
                <span key={i} className="gp-chip">
                  #{sanitizeReadingText(kw)}
                </span>
              ))}
            </div>
          )}
        </section>
      )}

      {integratedReading && (
        <section
          ref={(el) => {
            sectionRefs.current.integrated = el;
          }}
          className="gp-card"
        >
          <div className="gp-card__header">
            <div>
              <span className="gp-eyebrow">종합 결 풀이</span>
              <h2 className="gp-card__title">
                {integratedReading.hasBothModalities
                  ? '얼굴 인상과 손금 흐름이 만나는 지점'
                  : '현재 포착된 흐름의 중심'}
              </h2>
            </div>
            <span className="gp-sub-badge">
              {CONDITION_LABELS[condition]} · 체감 {accuracy}점
            </span>
          </div>

          <div className="gp-reading-panel">
            <p className="gp-reading-panel__lead">
              {sanitizeReadingText(integratedReading.summary)}
            </p>
            {faceLandmarks478 && (
              <p className="gp-reading-panel__para">
                <strong>얼굴 인상 결 · </strong>
                {sanitizeReadingText(integratedReading.faceInsight)}
              </p>
            )}
            {palmCaptureData && (
              <p className="gp-reading-panel__para">
                <strong>손금 흐름 결 · </strong>
                {sanitizeReadingText(integratedReading.palmInsight)}
              </p>
            )}
            <p className="gp-reading-panel__closing">
              {CONDITION_GUIDANCE[condition]}
            </p>
          </div>

          {(integratedReading.keywords.length > 0 || selectedKeywords.length > 0) && (
            <div className="gp-chip-list">
              {Array.from(new Set([...integratedReading.keywords, ...selectedKeywords])).map(
                (kw, i) => (
                  <span key={i} className="gp-chip gp-chip--selected">
                    #{sanitizeReadingText(kw)}
                  </span>
                )
              )}
            </div>
          )}
        </section>
      )}

      {nextModality ? (
        <section className="gp-next-cta">
          <div className="gp-next-cta__copy">
            <span className="gp-next-cta__eyebrow">이어서 확인하기</span>
            <div className="gp-next-cta__title">
              {nextModality === 'palm'
                ? '손금 흐름도 이어서 확인해 보시겠어요?'
                : '얼굴 관상도 이어서 확인해 보시겠어요?'}
            </div>
            <p className="gp-next-cta__desc">
              {nextModality === 'palm'
                ? '손바닥의 결까지 함께 보면 일상 속 호흡과 성향의 조화를 더 입체적으로 살펴볼 수 있습니다.'
                : '얼굴의 표정과 이목구비 흐름까지 함께 보면 첫인상과 행동 결의 조화를 더 입체적으로 살펴볼 수 있습니다.'}
            </p>
          </div>

          <button
            type="button"
            className={`gp-btn-primary gp-btn-primary--auto ${
              nextModality === 'palm' ? 'gp-btn-primary--teal' : ''
            }`}
            onClick={() => onStartNextModality(nextModality)}
          >
            {nextModality === 'palm' ? '손금 이어서 포착하기' : '얼굴 이어서 포착하기'}
          </button>
        </section>
      ) : (
        <section className="gp-next-cta">
          <div className="gp-next-cta__copy">
            <span className="gp-next-cta__eyebrow">포착 완료</span>
            <div className="gp-next-cta__title">
              얼굴 관상과 손금 흐름이 모두 풀이에 반영되었습니다.
            </div>
            <p className="gp-next-cta__desc">
              위 탭에서 관상 풀이, 손금 풀이, 종합 결 풀이를 자유롭게 비교해 보실 수 있습니다.
            </p>
          </div>
        </section>
      )}
    </div>
  );
}