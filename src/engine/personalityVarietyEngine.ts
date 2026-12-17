import type {
  PalmExtensionLevel,
  PalmHeadLifeRelation,
  PalmReadingLike,
} from '../types/palmReading';
import { sanitizePalmCopy } from '../utils/palmTextSanitizer';

export type UserMoodState = 'energized' | 'normal' | 'tired';

export type PersonalityArchetypeId =
  | 'pioneer-insight'
  | 'warm-connector'
  | 'steady-craftsman'
  | 'fluid-explorer';

export interface DiverseReadingProfile {
  archetypeId: PersonalityArchetypeId;
  archetypeTitle: string;
  archetypeSubtitle: string;
  vibeBadge: string;
  openingStory: string;
  harmonyOrTwistStory: string;
  todayRhythmGuide: string;
  lineStories: {
    life: { title: string; focus: string; story: string; cue: string };
    head: { title: string; focus: string; story: string; cue: string };
    heart: { title: string; focus: string; story: string; cue: string };
    mount: { title: string; focus: string; story: string; cue: string };
    combo: { title: string; focus: string; story: string; cue: string };
  };
  signatureKeywords: string[];
}

interface ArchetypeBlueprint {
  id: PersonalityArchetypeId;
  title: string;
  subtitle: string;
  vibeBadge: string;
  opening: string;
  rhythmByMood: Record<UserMoodState, string>;
  keywords: string[];
}

const ARCHETYPE_BLUEPRINTS: Record<PersonalityArchetypeId, ArchetypeBlueprint> = {
  'pioneer-insight': {
    id: 'pioneer-insight',
    title: '스스로 길을 여는 직관·추진 결',
    subtitle: '남의 속도에 맞추기보다 나만의 방향과 기준을 세우는 성향',
    vibeBadge: '선명한 주체성',
    opening:
      '흐릿한 윤곽 속에서도 본질을 먼저 짚어내고, 마음이 움직이면 망설임 없이 첫발을 떼는 결이 살아 있습니다.',
    rhythmByMood: {
      energized:
        '오늘의 활기가 좋은 추진력으로 이어집니다. 새 기획이나 미뤄둔 결단을 실행에 옮기기에 잘 맞는 날입니다.',
      normal:
        '차분한 페이스로 우선순위를 정하면 속도와 완성도가 함께 올라갑니다. 핵심 한 가지에 집중해 보세요.',
      tired:
        '앞서가려는 마음을 잠시 내려놓고 호흡을 고를 때입니다. 결정은 내일로 미루고 에너지를 채우는 편이 유리합니다.',
    },
    keywords: ['주체적 결단', '선명한 기준', '실행 온도', '새 방향 탐색'],
  },
  'warm-connector': {
    id: 'warm-connector',
    title: '사람과 온기를 잇는 공감·조율 결',
    subtitle: '분위기와 감정의 미세한 결을 읽고 관계를 부드럽게 만드는 성향',
    vibeBadge: '섬세한 조율력',
    opening:
      '말과 표정 뒤에 숨은 마음의 결을 자연스럽게 알아차리고, 주변 사람들의 긴장을 풀어 주는 따뜻한 중심축 역할을 합니다.',
    rhythmByMood: {
      energized:
        '교류와 대화 속에서 좋은 아이디어와 인연이 살아납니다. 사람들과의 접점을 넓히면 시너지가 커집니다.',
      normal:
        '타인의 감정과 내 감정의 경계를 고르게 유지할 때 가장 편안합니다. 듣는 힘과 내 마음을 지키는 선을 함께 챙겨 보세요.',
      tired:
        '모두의 온도를 맞추려 애쓰기보다 내 마음부터 돌봐야 할 때입니다. 혼자만의 조용한 시간을 확보해 보세요.',
    },
    keywords: ['공감 온도', '관계 조율', '진정성', '대화 감각'],
  },
  'steady-craftsman': {
    id: 'steady-craftsman',
    title: '깊이와 완성도를 다지는 내실·집중 결',
    subtitle: '화려함보다 흔들리지 않는 기반과 실질적인 결과를 쌓는 성향',
    vibeBadge: '단단한 내실',
    opening:
      '한 번 붙잡은 일이나 관계의 결을 끝까지 다듬어 내는 힘이 깊습니다. 겉치레보다 실제 쓸모와 신뢰를 남기는 편입니다.',
    rhythmByMood: {
      energized:
        '꾸준히 쌓아 온 경험이 가시적인 성과로 이어지기 좋은 흐름입니다. 완성도를 끌어올리는 작업에 힘을 실어 보세요.',
      normal:
        '익숙한 루틴 안에서 불필요한 군더더기를 덜어내면 마음이 한결 가벼워집니다. 차근차근 매듭을 지어 보세요.',
      tired:
        '스스로에게 요구하는 기준이 높아져 피로가 쌓일 수 있습니다. 완벽함보다 충분함에 만족하는 하루를 만들어 보세요.',
    },
    keywords: ['내실 다지기', '깊은 집중', '신뢰 축적', '실질적 완성'],
  },
  'fluid-explorer': {
    id: 'fluid-explorer',
    title: '다르게 보고 유연하게 흐르는 탐구·변화 결',
    subtitle: '고정된 틀에 갇히지 않고 새로운 시각과 가능성을 연결하는 성향',
    vibeBadge: '유연한 시선',
    opening:
      '익숙한 장면에서도 다른 각도를 발견하고, 상황의 변화에 맞춰 생각을 유연하게 전환하는 창의적인 결이 돋보입니다.',
    rhythmByMood: {
      energized:
        '호기심과 영감이 활발하게 살아납니다. 새로운 시도나 색다른 관점의 대화가 즐거운 자극이 됩니다.',
      normal:
        '흩어진 아이디어를 한 줄기로 엮어낼 때 빛이 납니다. 가볍게 떠올린 생각을 메모로 남겨 두면 큰 자산이 됩니다.',
      tired:
        '자극이 많아지면 생각이 쉽게 흩어질 수 있습니다. 오늘은 새로운 일보다 익숙하고 편안한 공간에서 쉬어 보세요.',
    },
    keywords: ['유연한 시선', '창의적 연결', '새로움 감각', '리듬 전환'],
  },
};

function selectArchetypeId(
  reading: PalmReadingLike,
  selectedFeedbackKeywords: string[]
): PersonalityArchetypeId {
  const ext: PalmExtensionLevel | undefined = reading.geometry?.extensionLevel;
  const rel: PalmHeadLifeRelation | undefined = reading.geometry?.headLifeRelation;
  const joinedText = `${reading.headline ?? ''} ${reading.summary ?? ''} ${selectedFeedbackKeywords.join(' ')}`;

  if (
    joinedText.includes('공감') ||
    joinedText.includes('대인') ||
    joinedText.includes('관계') ||
    joinedText.includes('온도')
  ) {
    return 'warm-connector';
  }

  if (
    joinedText.includes('실속') ||
    joinedText.includes('내실') ||
    ext === 'compact' ||
    rel === 'joined'
  ) {
    return 'steady-craftsman';
  }

  if (
    joinedText.includes('탐구') ||
    joinedText.includes('변화') ||
    joinedText.includes('아이디어') ||
    ext === 'open'
  ) {
    return 'fluid-explorer';
  }

  return 'pioneer-insight';
}

export function buildDiverseReadingProfile(params: {
  reading: PalmReadingLike;
  mood?: UserMoodState;
  selectedFeedbackKeywords?: string[];
  feedbackAccuracy?: number;
}): DiverseReadingProfile {
  const {
    reading,
    mood = 'normal',
    selectedFeedbackKeywords = [],
    feedbackAccuracy,
  } = params;

  const archetypeId = selectArchetypeId(reading, selectedFeedbackKeywords);
  const blueprint = ARCHETYPE_BLUEPRINTS[archetypeId];
  const ext = reading.geometry?.extensionLevel ?? 'balanced';
  const rel = reading.geometry?.headLifeRelation ?? 'joined';

  const hasIntegrated = Boolean(reading.integrated?.hasBothModalities);
  const harmonyOrTwistStory = hasIntegrated
    ? '얼굴에서 읽히는 인상과 손바닥에서 이어지는 흐름이 서로 다른 결을 비출 때 오히려 매력적인 반전이 생깁니다. 첫인상과 실제 행동 결의 차이를 나만의 개성으로 활용해 보세요.'
    : '지금 손금에서 읽히는 흐름을 중심으로 성향의 결을 잡았습니다. 여기에 얼굴의 표정·이목구비 흐름까지 함께 겹쳐 보면 타고난 인상과 행동 결의 조화가 더 입체적으로 드러납니다.';

  const feedbackLine =
    typeof feedbackAccuracy === 'number' && feedbackAccuracy >= 4
      ? '직접 남기신 높은 체감 피드백이 반영되어, 지금 공감하신 성향 결을 중심으로 이야기가 더 선명해졌습니다.'
      : selectedFeedbackKeywords.length > 0
        ? `선택하신 ${selectedFeedbackKeywords.map((k) => sanitizePalmCopy(k)).filter(Boolean).join(', ')} 결이 현재 해석의 방향과 함께 어우러집니다.`
        : '';

  const lifeStory =
    sanitizePalmCopy(reading.lifeLineNote) ||
    (ext === 'open'
      ? '활동 반경을 넓히며 움직일 때 생기가 살아나는 생활 결입니다. 답답한 환경보다 숨 쉴 공간이 있는 리듬에서 에너지가 잘 흐릅니다.'
      : '에너지를 아껴 쓰며 나만의 속도를 지키는 생활 결입니다. 무리하게 몰아붙이기보다 일정한 호흡을 유지할 때 컨디션이 안정됩니다.');

  const headStory =
    sanitizePalmCopy(reading.headLineNote) ||
    (rel === 'separated'
      ? '주변의 시선에 휩쓸리기보다 스스로 납득할 수 있는 기준을 세워 판단하는 결입니다. 독립적인 사고가 강점입니다.'
      : '현실 감각과 상황 파악이 조화롭게 맞물리는 판단 결입니다. 주변 맥락을 살피면서도 핵심을 놓치지 않는 안정감이 있습니다.');

  const heartStory =
    sanitizePalmCopy(reading.heartLineNote) ||
    '관계 속에서 정서적 거리와 온도를 섬세하게 조절하는 결입니다. 가볍게 스쳐 지나가기보다 믿음이 쌓일수록 깊은 마음을 나눕니다.';

  const mountStory =
    sanitizePalmCopy(reading.mountNote) ||
    '손바닥 언덕 전반의 기운이 한쪽으로만 치우치지 않고 여러 가능성을 품고 있습니다. 상황에 따라 주도적으로 나서거나 차분히 지켜보는 균형이 돋보입니다.';

  const comboStory = [
    sanitizePalmCopy(reading.summary),
    sanitizePalmCopy(reading.handComparisonNote),
    harmonyOrTwistStory,
    feedbackLine,
  ]
    .filter(Boolean)
    .join(' ');

  const mergedKeywords = Array.from(
    new Set([
      ...blueprint.keywords,
      ...selectedFeedbackKeywords.map((k) => sanitizePalmCopy(k)).filter(Boolean),
    ])
  ).slice(0, 5);

  return {
    archetypeId,
    archetypeTitle: blueprint.title,
    archetypeSubtitle: blueprint.subtitle,
    vibeBadge: blueprint.vibeBadge,
    openingStory: `${blueprint.opening} ${sanitizePalmCopy(reading.summary)}`.trim(),
    harmonyOrTwistStory,
    todayRhythmGuide: blueprint.rhythmByMood[mood],
    lineStories: {
      life: {
        title: '생명선',
        focus: '체력·생활 리듬',
        story: lifeStory,
        cue: '일과 휴식의 간격을 의식적으로 확보할 때 하루의 질이 높아집니다.',
      },
      head: {
        title: '두뇌선',
        focus: '사고·판단 결',
        story: headStory,
        cue: '결론을 내리기 전 나에게 가장 중요한 기준 한 가지만 먼저 떠올려 보세요.',
      },
      heart: {
        title: '감정선',
        focus: '대인·정서 온도',
        story: heartStory,
        cue: '마음속 고마움이나 서운함을 억누르기보다 부드러운 언어로 건네 보세요.',
      },
      mount: {
        title: '손바닥 언덕',
        focus: '기운·기회 흐름',
        story: mountStory,
        cue: '지금 끌리는 작은 관심사를 하나 골라 가볍게 시도해 보셔도 좋습니다.',
      },
      combo: {
        title: '조합 결',
        focus: '전체 어우러짐·반전',
        story: comboStory,
        cue: '타고난 성향과 지금의 생활 결이 만나는 지점에서 나만의 강점이 완성됩니다.',
      },
    },
    signatureKeywords: mergedKeywords,
  };
}