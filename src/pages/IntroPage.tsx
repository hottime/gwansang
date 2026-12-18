import type { DailyCondition } from '../types/gwansang';

interface IntroPageProps {
  condition: DailyCondition;
  conditionOptions: Array<{ value: DailyCondition; label: string }>;
  onSelectConditionAndStart: (condition: DailyCondition) => void;
}

const CONDITION_SUBTITLES: Record<DailyCondition, string> = {
  energized: '가볍고 힘 있는 흐름 · 바로 포착',
  normal: '잔잔하고 균형 잡힌 흐름 · 바로 포착',
  tired: '천천히 쉬어가는 흐름 · 바로 포착',
};

export function IntroPage({
  condition,
  conditionOptions,
  onSelectConditionAndStart,
}: IntroPageProps) {
  return (
    <section className="gp-card gp-card--hero gp-intro">
      <div className="gp-intro__inner">
        <span className="gp-eyebrow">4SKY · 성향 &amp; 손금 안내</span>
        <h1 className="gp-foundation__title gp-intro__title">
          오늘 기분은 어떠신가요?
        </h1>
        <p className="gp-foundation__lead gp-intro__lead">
          기분을 누르면 바로 특이점 추출로 넘어갑니다. 원본 영상은 저장하지 않습니다.
        </p>

        <div role="group" aria-label="오늘 기분 선택" className="gp-mood-grid">
          {conditionOptions.map((opt) => {
            const isSelected = condition === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => onSelectConditionAndStart(opt.value)}
                className={`gp-mood-card ${isSelected ? 'gp-mood-card--selected' : ''}`}
              >
                <span className="gp-mood-card__title">{opt.label} →</span>
                <span className="gp-mood-card__sub">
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