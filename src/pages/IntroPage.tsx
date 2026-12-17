import type { DailyCondition } from '../types/gwansang';

interface IntroPageProps {
  condition: DailyCondition;
  conditionOptions: Array<{ value: DailyCondition; label: string }>;
  onSelectConditionAndStart: (condition: DailyCondition) => void;
}

const CONDITION_SUBTITLES: Record<DailyCondition, string> = {
  energized: '가볍고 힘 있는 흐름 · 누르면 바로 포착 시작',
  normal: '잔잔하고 균형 잡힌 흐름 · 누르면 바로 포착 시작',
  tired: '천천히 쉬어가고 싶은 흐름 · 누르면 바로 포착 시작',
};

export function IntroPage({
  condition,
  conditionOptions,
  onSelectConditionAndStart,
}: IntroPageProps) {
  return (
    <section className="gp-card gp-card--hero">
      <div style={{ maxWidth: 680 }}>
        <span className="gp-eyebrow">4SKY · 성향 &amp; 손금 안내</span>
        <h1 className="gp-foundation__title" style={{ marginTop: 10 }}>
          오늘 기분은 어떠신가요?
        </h1>
        <p
          className="gp-foundation__lead"
          style={{ color: '#334155', fontWeight: 500, marginTop: 8 }}
        >
          아래 기분 중 하나를 선택하면 바로 특이점 추출 단계로 넘어갑니다.
          원본 영상은 저장하지 않으며 추출한 특징점으로 성향 결을 정리합니다.
        </p>

        <div
          role="group"
          aria-label="오늘 기분 선택"
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))',
            gap: 12,
            marginTop: 20,
          }}
        >
          {conditionOptions.map((opt) => {
            const isSelected = condition === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => onSelectConditionAndStart(opt.value)}
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'flex-start',
                  gap: 6,
                  padding: '14px 16px',
                  borderRadius: 14,
                  border: isSelected
                    ? '2px solid #2563EB'
                    : '1px solid #CBD5E1',
                  backgroundColor: isSelected ? '#EFF6FF' : '#FFFFFF',
                  color: '#0F172A',
                  cursor: 'pointer',
                  textAlign: 'left',
                  transition: 'all 0.15s ease',
                }}
              >
                <span
                  style={{
                    fontSize: 15,
                    fontWeight: 700,
                    color: isSelected ? '#1D4ED8' : '#0F172A',
                  }}
                >
                  {opt.label} →
                </span>
                <span
                  style={{
                    fontSize: 12.5,
                    lineHeight: 1.4,
                    color: '#475569',
                    fontWeight: 500,
                  }}
                >
                  {CONDITION_SUBTITLES[opt.value]}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}