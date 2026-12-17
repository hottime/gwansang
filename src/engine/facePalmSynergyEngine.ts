import type { PalmReadingLike } from '../types/palmReading';
import { sanitizePalmCopy } from '../utils/palmTextSanitizer';
import type {
  PersonalityArchetypeId,
  UserMoodState,
} from './personalityVarietyEngine';

export type FaceVibeKind = 'pioneer' | 'warm' | 'steady' | 'fluid';
export type PalmVibeKind = 'pioneer' | 'warm' | 'steady' | 'fluid';
export type SynergyPairKey = `${FaceVibeKind}->${PalmVibeKind}`;

export interface FacePalmSynergyStory {
  mode: 'harmony' | 'twist';
  modeBadge: string;
  title: string;
  subtitle: string;
  facePerspective: string;
  palmPerspective: string;
  combinedNarrative: string;
  charmPoint: string;
  watchoutPoint: string;
}

interface SynergyStoryEntry {
  title: string;
  narrative: string;
  charm: string;
  watchout: string;
}

const FACE_VIBE_LABELS: Record<FaceVibeKind, { name: string; trait: string }> = {
  pioneer: {
    name: '선명한 주도 인상',
    trait: '첫인상에서부터 또렷한 눈빛과 주체적인 기운이 느껴지는 얼굴 결',
  },
  warm: {
    name: '부드러운 온기 인상',
    trait: '상대의 마음을 편하게 풀어 주는 다정하고 섬세한 표정 결',
  },
  steady: {
    name: '단단한 중심 인상',
    trait: '흔들림 없이 차분하고 신뢰감을 주는 묵직한 인상 결',
  },
  fluid: {
    name: '유연한 변화 인상',
    trait: '생동감 있는 표정 변화와 열린 감각이 살아 있는 인상 결',
  },
};

const PALM_VIBE_LABELS: Record<PalmVibeKind, { name: string; trait: string }> = {
  pioneer: {
    name: '개척하는 실행 결',
    trait: '스스로 방향을 정하고 앞장서서 길을 여는 손금 흐름',
  },
  warm: {
    name: '잇는 조율 결',
    trait: '사람과 상황 사이의 온도를 맞추며 함께 가는 손금 흐름',
  },
  steady: {
    name: '다지는 내실 결',
    trait: '한 번 잡은 흐름을 깊게 굳히며 실속을 쌓는 손금 흐름',
  },
  fluid: {
    name: '확장하는 탐구 결',
    trait: '새로움과 다채로운 가능성을 열어 두는 손금 흐름',
  },
};

const SYNERGY_STORIES: Record<SynergyPairKey, SynergyStoryEntry> = {
  'pioneer->pioneer': {
    title: '주도적인 인상과 개척하는 손금 결이 맞물린 힘',
    narrative:
      '겉으로 드러나는 당찬 분위기와 행동으로 옮기는 흐름이 같은 방향을 향해, 새로운 국면에서도 스스로 기준을 세우고 앞장서 나가는 힘이 선명합니다.',
    charm: '방향이 정해졌을 때 망설임 없이 추진하는 결단력이 돋보입니다.',
    watchout: '앞서가는 속도가 빨라질수록 주변의 호흡을 한 번씩 살피면 완성도가 높아집니다.',
  },
  'pioneer->warm': {
    title: '단단한 첫인상 뒤의 따뜻한 배려 반전',
    narrative:
      '겉으로는 카리스마 있고 결단력이 강해 보여 쉽게 다가서기 어려워 보일 수 있지만, 속마음과 손금의 흐름은 주변 사람을 챙기고 관계를 잇는 쪽으로 따뜻하게 열려 있습니다.',
    charm: '처음엔 강해 보이다가 가까이 지낼수록 다정해지는 반전 매력이 큽니다.',
    watchout: '마음은 부드러운데 표정이 단단해 보일 수 있으니 가벼운 미소로 여백을 남겨 보세요.',
  },
  'pioneer->steady': {
    title: '앞장서는 눈빛과 차분한 내실의 조화',
    narrative:
      '분위기를 이끄는 당찬 인상과 달리, 실제 행동을 이어 갈 때는 꼼꼼하게 기초를 다지고 실속을 챙기는 신중함이 함께 작동합니다.',
    charm: '시작과 마무리를 모두 책임지는 믿음직한 모습으로 신뢰를 얻습니다.',
    watchout: '혼자 다 감당하려 하지 말고 믿을 만한 사람에게 역할을 나누는 연습이 좋습니다.',
  },
  'pioneer->fluid': {
    title: '뚜렷한 인상에 담긴 자유로운 변주',
    narrative:
      '한 번 보면 잊히지 않는 또렷한 인상을 지녔지만, 내면의 흐름은 한 가지 틀에 머물지 않고 새로운 아이디어와 변화를 즐겁게 받아들이는 쪽으로 열려 있습니다.',
    charm: '정형화된 이미지에 갇히지 않고 새로운 시도를 자연스럽게 소화합니다.',
    watchout: '흥미가 생길 때 방향이 자주 바뀌면 피로가 쌓일 수 있으니 핵심만 남겨 두세요.',
  },
  'warm->pioneer': {
    title: '다정한 미소 속에 숨겨진 결단력 반전',
    narrative:
      '부드럽고 친근한 인상 덕분에 온화한 사람으로 비치지만, 정작 중요한 순간에는 스스로 기준을 세워 과감하게 결정하는 단단한 승부 기질이 자리 잡고 있습니다.',
    charm: '부드러운 대화로 마음을 연 뒤, 결정적인 순간에 확실한 방향을 제시합니다.',
    watchout: '평소 온화한 결이 강하다 보니 결단할 때 주변이 놀랄 수 있으니 배경을 함께 나눠 보세요.',
  },
  'warm->warm': {
    title: '다정한 표정과 관계를 잇는 손금 결의 깊은 공명',
    narrative:
      '사람의 마음을 편안하게 여는 인상과 함께 갈 길을 조율하는 손금 흐름이 어우러져, 함께 있을 때 분위기가 한결 부드럽고 따뜻해집니다.',
    charm: '상대의 이야기를 자연스럽게 끌어내고 마음을 잇는 포용력이 강점입니다.',
    watchout: '남의 부탁을 거절하지 못해 지칠 때가 있으니 나만의 휴식 시간을 먼저 지켜 주세요.',
  },
  'warm->steady': {
    title: '온기 있는 공감과 흔들리지 않는 실속',
    narrative:
      '사람들의 이야기를 잘 들어 주는 따뜻한 인상과 함께, 현실적인 기반과 생활의 안정을 차근차근 쌓아 가는 성실한 흐름이 맞물려 있습니다.',
    charm: '마음도 따뜻하고 실속도 놓치지 않아 오래가는 인연을 만들기 좋습니다.',
    watchout: '주변을 챙기느라 정작 내 컨디션 신호를 놓치지 않도록 살펴보세요.',
  },
  'warm->fluid': {
    title: '포근한 분위기 속의 반짝이는 상상력',
    narrative:
      '편안하고 다정한 인상을 주면서도, 생각의 결은 고정 관념을 벗어나 새로운 조합과 흥미로운 가능성을 찾아내는 창의적인 방향으로 흐릅니다.',
    charm: '사람들이 편한 상태에서 신선한 아이디어를 내놓아 분위기에 활기를 줍니다.',
    watchout: '주변 분위기에 너무 맞추려다 보면 본래 품은 기발한 생각이 흐려질 수 있습니다.',
  },
  'steady->pioneer': {
    title: '차분한 겉모습과 뜨거운 개척 에너지의 반전',
    narrative:
      '침착하고 안정적인 인상 때문에 조용한 성향으로 보이기 쉽지만, 안에서는 새로운 길을 열고 직접 부딪쳐 답을 찾으려는 추진력이 살아 있습니다.',
    charm: '조용히 준비하다가 한 번 움직일 때 남다른 돌파력을 보여 줍니다.',
    watchout: '안에서 끓어오르는 에너지를 혼자만 품고 있으면 답답함이 쌓일 수 있습니다.',
  },
  'steady->warm': {
    title: '묵직한 신뢰감과 섬세한 정서 온도의 만남',
    narrative:
      '단단하고 믿음직한 인상 아래, 상대의 미세한 기분 변화와 말투의 온도를 놓치지 않고 살피는 세심한 마음이 함께 흐릅니다.',
    charm: '위기나 고민이 생겼을 때 가장 먼저 찾게 되는 든든하고 따뜻한 버팀목이 됩니다.',
    watchout: '감정 표현을 아끼는 편이라 고마운 마음도 조용히 넘어갈 때가 많습니다.',
  },
  'steady->steady': {
    title: '흔들리지 않는 중심과 깊은 내실이 만나는 안정 결',
    narrative:
      '차분한 인상과 단단히 다져 가는 손금 흐름이 같은 결을 이루며, 시간이 갈수록 깊이와 신뢰가 쌓이는 묵직한 강점을 보여 줍니다.',
    charm: '급변하는 상황에서도 중심을 지키며 끝까지 해내는 믿음직함이 있습니다.',
    watchout: '신중함이 지나치면 새 출발이 늦어질 수 있으니 작은 단위부터 가볍게 시작해 보세요.',
  },
  'steady->fluid': {
    title: '안정된 중심 위에서 피어나는 유연한 변화',
    narrative:
      '흔들림 없는 중심축을 단단히 잡고 있으면서도, 새로운 트렌드나 다른 관점을 두려워하지 않고 자연스럽게 흡수하는 균형 감각이 돋보입니다.',
    charm: '변화가 큰 시기에도 중심을 잃지 않고 새로운 흐름을 기회로 바꿉니다.',
    watchout: '생각의 폭이 넓어질수록 오늘 당장 할 일과 나중 일을 구분해 두면 좋습니다.',
  },
  'fluid->pioneer': {
    title: '유연한 감각과 거침없는 실행력의 결합',
    narrative:
      '상황에 맞춰 유연하게 반응하는 감각에 더해, 마음이 정해지면 곧바로 행동으로 옮기는 추진력이 더해져 빠른 변화 속에서도 주도권을 쥡니다.',
    charm: '빠른 상황 파악과 결단력이 만나 새로운 기회를 남들보다 먼저 포착합니다.',
    watchout: '속도가 빨라질수록 주변의 호흡과 차이가 날 수 있으니 중간중간 숨을 고르세요.',
  },
  'fluid->warm': {
    title: '자유로운 영혼과 사람 중심의 따뜻한 결',
    narrative:
      '열려 있고 생기 넘치는 인상을 지녔으면서도, 결국 마음이 향하는 곳은 사람과의 진심 어린 교류와 정서적 유대입니다.',
    charm: '밝고 자유로운 에너지로 주변 사람들에게 활기와 편안함을 함께 전합니다.',
    watchout: '여러 곳에 마음을 나누다 보면 정작 내 마음의 중심이 흐트러질 수 있습니다.',
  },
  'fluid->steady': {
    title: '다채로운 시선과 차분한 마무리 힘의 반전',
    narrative:
      '호기심과 변화의 결이 살아 있으면서도, 일을 마무리할 때는 흐트러짐 없이 기준을 세우고 끝까지 매듭짓는 의외의 뚝심이 있습니다.',
    charm: '아이디어가 풍부할 뿐 아니라 결과물로 완성해 내는 힘까지 갖추고 있습니다.',
    watchout: '시작할 때의 설렘이 식은 뒤에도 끝맺음을 지을 수 있도록 작은 목표를 나눠 보세요.',
  },
  'fluid->fluid': {
    title: '열린 시선과 유연한 흐름이 어우러지는 변화 결',
    narrative:
      '생동감 넘치는 인상과 새로운 가능성을 열어 두는 손금 흐름이 함께 흐르며, 낯선 환경에서도 빠르게 적응하고 새로운 결을 만들어 냅니다.',
    charm: '고정된 틀에 얽매이지 않고 상황에 맞춰 신선한 해법을 찾아냅니다.',
    watchout: '자극이 많아지면 집중력이 분산될 수 있으니 하루에 한 번 조용히 정리하는 시간을 가져 보세요.',
  },
};

function mapArchetypeToVibe(archetypeId: PersonalityArchetypeId): FaceVibeKind {
  if (archetypeId === 'pioneer-insight') return 'pioneer';
  if (archetypeId === 'warm-connector') return 'warm';
  if (archetypeId === 'steady-craftsman') return 'steady';
  return 'fluid';
}

function inferFaceVibe(
  reading: PalmReadingLike,
  fallbackPalmVibe: FaceVibeKind
): FaceVibeKind {
  const combined = sanitizePalmCopy(
    `${reading.integrated?.faceInsight ?? ''} ${reading.integrated?.summary ?? ''}`
  );

  if (combined.includes('온기') || combined.includes('공감') || combined.includes('관계')) {
    return 'warm';
  }
  if (combined.includes('내실') || combined.includes('안정') || combined.includes('균형')) {
    return 'steady';
  }
  if (combined.includes('변화') || combined.includes('유연') || combined.includes('시선')) {
    return 'fluid';
  }
  if (combined.includes('주도') || combined.includes('추진') || combined.includes('결단')) {
    return 'pioneer';
  }

  return fallbackPalmVibe;
}

export function buildFacePalmSynergyStory(params: {
  reading: PalmReadingLike;
  palmArchetypeId: PersonalityArchetypeId;
  mood?: UserMoodState;
}): FacePalmSynergyStory {
  const { reading, palmArchetypeId, mood = 'normal' } = params;

  const palmVibe = mapArchetypeToVibe(palmArchetypeId);
  const faceVibe = inferFaceVibe(reading, palmVibe);

  const faceInfo = FACE_VIBE_LABELS[faceVibe];
  const palmInfo = PALM_VIBE_LABELS[palmVibe];
  const isHarmony = faceVibe === palmVibe;

  const facePerspective =
    sanitizePalmCopy(reading.integrated?.faceInsight) ||
    `${faceInfo.name} — ${faceInfo.trait}.`;

  const palmPerspective =
    sanitizePalmCopy(reading.integrated?.palmInsight) ||
    `${palmInfo.name} — ${palmInfo.trait}.`;

  const pairKey: SynergyPairKey = `${faceVibe}->${palmVibe}`;
  const entry = SYNERGY_STORIES[pairKey];

  const moodSuffix =
    mood === 'tired'
      ? ' 지금은 에너지를 무리하게 쓰기보다 차분히 숨을 고르며 내면의 흐름을 다독여 보세요.'
      : mood === 'energized'
        ? ' 지금은 이 흐름이 대인 관계와 새로운 시도에 색다른 생기를 불어넣기 좋습니다.'
        : '';

  return {
    mode: isHarmony ? 'harmony' : 'twist',
    modeBadge: isHarmony
      ? '결이 겹치는 조화 스토리'
      : '겉과 속이 다르게 빛나는 반전 스토리',
    title: entry.title,
    subtitle: `${faceInfo.name} × ${palmInfo.name}`,
    facePerspective,
    palmPerspective,
    combinedNarrative: `${entry.narrative}${moodSuffix}`,
    charmPoint: entry.charm,
    watchoutPoint: entry.watchout,
  };
}