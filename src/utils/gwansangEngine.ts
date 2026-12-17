import type {
  AgeGroupEstimate,
  CharacterProfile,
  EarFeatures,
  FaceFeatureVector,
  FaceMark,
  FaceZone,
  GwansangResult,
  HarmonyMetrics,
  ScoreBreakdown,
  WrinkleBreakdown,
} from '../types/gwansang';

export const AVAILABLE_MARKS: FaceMark[] = [
  { id: 'mole-forehead', zone: 'forehead', kind: 'mole', label: '이마 점', x: 0.54, y: 0.22, sizeRatio: 0.025 },
  { id: 'scar-forehead', zone: 'forehead', kind: 'scar', label: '이마 흉터', x: 0.44, y: 0.24, sizeRatio: 0.045 },
  { id: 'mole-nose', zone: 'nose', kind: 'mole', label: '코 점', x: 0.53, y: 0.52, sizeRatio: 0.022 },
  { id: 'mole-cheek', zone: 'cheek', kind: 'mole', label: '광대/볼 점', x: 0.68, y: 0.56, sizeRatio: 0.028 },
  { id: 'scar-cheek', zone: 'cheek', kind: 'scar', label: '볼/눈가 흉터', x: 0.31, y: 0.55, sizeRatio: 0.048 },
  { id: 'mole-chin', zone: 'chin', kind: 'mole', label: '턱 점', x: 0.52, y: 0.84, sizeRatio: 0.024 },
  { id: 'mole-ear', zone: 'ear', kind: 'mole', label: '귓불/귓바퀴 점', x: 0.88, y: 0.52, sizeRatio: 0.025 },
  { id: 'scar-ear', zone: 'ear', kind: 'scar', label: '귀 흉터', x: 0.12, y: 0.53, sizeRatio: 0.04 },
];

export const DEFAULT_EAR_FEATURES: EarFeatures = {
  heightLevel: 'aligned',
  sizeRatio: 0.31,
  protrusionIndex: 0.45,
  lobeType: 'thick',
  symmetryScore: 0.9,
};

export const DEFAULT_WRINKLE_BREAKDOWN: WrinkleBreakdown = {
  forehead: 0.25,
  glabella: 0.2,
  crowFeet: 0.25,
  nasolabial: 0.25,
};

export const DEFAULT_FEATURES: FaceFeatureVector = {
  samjeongRatio: [0.33, 0.34, 0.33],
  eyeSlantAngle: 4.5,
  glabellaRatio: 0.25,
  noseWidthRatio: 0.29,
  mouthCornerAngle: 3.2,
  jawWidthRatio: 0.74,
  marks: [],
  condition: 'normal',
  earFeatures: DEFAULT_EAR_FEATURES,
  ageFeatures: {
    wrinkleIndex: 0.24,
    wrinkleBreakdown: DEFAULT_WRINKLE_BREAKDOWN,
    lowerFaceRatio: 0.33,
    lipVolumeIndex: 0.55,
  },
};

export function buildCharacterFromFeatures(features: FaceFeatureVector): CharacterProfile {
  const faceShape: CharacterProfile['faceShape'] =
    features.jawWidthRatio > 0.82 ? 'square' : features.jawWidthRatio < 0.68 ? 'oval' : 'round';

  const eyeStyle: CharacterProfile['eyeStyle'] =
    features.eyeSlantAngle > 3.5 ? 'upward' : features.eyeSlantAngle < -2.5 ? 'soft' : 'sharp';

  const browStyle: CharacterProfile['browStyle'] =
    features.samjeongRatio[0] >= 0.34 ? 'arch' : 'straight';

  const noseStyle: CharacterProfile['noseStyle'] =
    features.noseWidthRatio >= 0.3 ? 'prominent' : 'balanced';

  const mouthStyle: CharacterProfile['mouthStyle'] =
    features.mouthCornerAngle >= 1.5 ? 'smile' : 'calm';

  const ear = features.earFeatures ?? DEFAULT_EAR_FEATURES;

  const tags: string[] = [
    eyeStyle === 'upward' ? '총명한 눈빛' : eyeStyle === 'soft' ? '온화한 인상' : '뚜렷한 주견',
    noseStyle === 'prominent' ? '재물 추진력' : '균형 감각',
    mouthStyle === 'smile' ? '긍정 에너지' : '신중한 언행',
    ear.lobeType === 'thick'
      ? '풍성한 귓불'
      : ear.heightLevel === 'high'
        ? '높은 귀 위치'
        : '균형 잡힌 귀',
    ...features.marks.map((m) => `${m.label} 반영`),
  ];

  return {
    title: '4SKY 맞춤형 관상 캐릭터',
    faceShape,
    eyeStyle,
    browStyle,
    noseStyle,
    mouthStyle,
    skinColor: '#FDE2C4',
    hairColor: '#27272A',
    marks: features.marks,
    tags,
  };
}

function hashFeaturesToIndex(features: FaceFeatureVector, poolLength: number): number {
  if (poolLength <= 0) return 0;
  const raw = JSON.stringify({
    s: features.samjeongRatio.map((n) => Number(n.toFixed(3))),
    e: Number(features.eyeSlantAngle.toFixed(2)),
    g: Number(features.glabellaRatio.toFixed(3)),
    n: Number(features.noseWidthRatio.toFixed(3)),
    m: Number(features.mouthCornerAngle.toFixed(2)),
    j: Number(features.jawWidthRatio.toFixed(3)),
    c: features.condition,
    ear: features.earFeatures,
    age: features.ageFeatures,
    marks: features.marks.map((mk) => `${mk.id}:${mk.x ?? ''}:${mk.y ?? ''}:${mk.sizeRatio ?? ''}`),
  });

  let hash = 2166136261;
  for (let i = 0; i < raw.length; i += 1) {
    hash ^= raw.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return Math.abs(hash >>> 0) % poolLength;
}

function resolveWrinkleIndex(features: FaceFeatureVector): {
  wrinkle: number;
  breakdown: WrinkleBreakdown;
} {
  const wb = features.ageFeatures?.wrinkleBreakdown;
  if (wb) {
    const breakdown: WrinkleBreakdown = {
      forehead: Math.min(1, Math.max(0, wb.forehead ?? 0.25)),
      glabella: Math.min(1, Math.max(0, wb.glabella ?? 0.2)),
      crowFeet: Math.min(1, Math.max(0, wb.crowFeet ?? 0.25)),
      nasolabial: Math.min(1, Math.max(0, wb.nasolabial ?? 0.25)),
    };
    const avg =
      breakdown.forehead * 0.25 +
      breakdown.glabella * 0.2 +
      breakdown.crowFeet * 0.25 +
      breakdown.nasolabial * 0.3;
    return { wrinkle: Number(avg.toFixed(3)), breakdown };
  }

  const base = Math.min(1, Math.max(0, features.ageFeatures?.wrinkleIndex ?? 0.24));
  return {
    wrinkle: base,
    breakdown: {
      forehead: base,
      glabella: Number((base * 0.85).toFixed(3)),
      crowFeet: Number((base * 1.05).toFixed(3)),
      nasolabial: Number((base * 1.1).toFixed(3)),
    },
  };
}

export function estimateAgeGroupFromFeatures(features: FaceFeatureVector): {
  ageGroup: AgeGroupEstimate;
  note: string;
} {
  const { wrinkle, breakdown } = resolveWrinkleIndex(features);
  const lowerRatio = features.ageFeatures?.lowerFaceRatio ?? features.samjeongRatio[2] ?? 0.33;
  const lipVolume = Math.min(1, Math.max(0, features.ageFeatures?.lipVolumeIndex ?? 0.55));

  const ageScore =
    wrinkle * 55 +
    breakdown.nasolabial * 15 +
    Math.max(0, (lowerRatio - 0.32) * 135) +
    (1 - lipVolume) * 14;

  const detailNote = `(이마 ${Math.round(breakdown.forehead * 100)}%, 미간 ${Math.round(
    breakdown.glabella * 100
  )}%, 눈가 ${Math.round(breakdown.crowFeet * 100)}%, 팔자 ${Math.round(
    breakdown.nasolabial * 100
  )}%)`;

  if (ageScore < 22) {
    return {
      ageGroup: '10대 후반~20대 초',
      note: `특징점 비율·부위별 선 밀도 ${detailNote} 기준 10대 후반~20대 초반 인상으로 추정됩니다(참고용).`,
    };
  }
  if (ageScore < 38) {
    return {
      ageGroup: '20대 중반~30대 초',
      note: `특징점 비율·부위별 선 밀도 ${detailNote} 기준 20대 중반~30대 초반 인상으로 추정됩니다(참고용).`,
    };
  }
  if (ageScore < 55) {
    return {
      ageGroup: '30대 중반~40대 초',
      note: `특징점 비율·부위별 선 밀도 ${detailNote} 기준 30대 중반~40대 초반 인상으로 추정됩니다(참고용).`,
    };
  }
  if (ageScore < 72) {
    return {
      ageGroup: '40대 중반~50대',
      note: `특징점 비율·부위별 선 밀도 ${detailNote} 기준 40대 중반~50대 인상으로 추정됩니다(참고용).`,
    };
  }
  return {
    ageGroup: '60대 이상',
    note: `특징점 비율·부위별 선 밀도 ${detailNote} 기준 60대 이상 인상으로 추정됩니다(참고용).`,
  };
}

export function calculateHarmonyMetrics(features: FaceFeatureVector): HarmonyMetrics {
  const [upper, middle, lower] = features.samjeongRatio;
  const ideal = 1 / 3;
  const deviation =
    Math.abs(upper - ideal) + Math.abs(middle - ideal) + Math.abs(lower - ideal);
  const samjeongBalance = Math.min(100, Math.max(45, Math.round(100 - deviation * 190)));

  const ear = features.earFeatures ?? DEFAULT_EAR_FEATURES;
  const mouthAsymmetryPenalty = Math.min(18, Math.abs(features.mouthCornerAngle) * 0.8);
  const earSymmetryScore = Math.min(100, Math.max(50, Math.round(ear.symmetryScore * 100)));
  const leftRightSymmetry = Math.min(
    100,
    Math.max(45, Math.round(earSymmetryScore * 0.7 + (100 - mouthAsymmetryPenalty) * 0.3))
  );

  const noseBalancePenalty = Math.abs(features.noseWidthRatio - 0.29) * 110;
  const jawBalancePenalty = Math.abs(features.jawWidthRatio - 0.75) * 45;
  const overallHarmony = Math.min(
    100,
    Math.max(
      45,
      Math.round(
        samjeongBalance * 0.4 +
          leftRightSymmetry * 0.35 +
          (100 - noseBalancePenalty - jawBalancePenalty) * 0.25
      )
    )
  );

  return {
    samjeongBalance,
    leftRightSymmetry,
    overallHarmony,
  };
}

function formatAngle(angle: number): string {
  const cleaned = Math.abs(angle) < 0.05 ? 0 : Number(angle.toFixed(1));
  return `${cleaned > 0 ? '+' : ''}${cleaned.toFixed(1)}°`;
}

function formatSigned(value: number, digits = 1): string {
  const cleaned = Math.abs(value) < 0.05 ? 0 : Number(value.toFixed(digits));
  const fixed = cleaned.toFixed(digits);
  return cleaned >= 0 ? `+${fixed}` : fixed;
}

function describeFineEye(angle: number, variantIdx: number): string {
  if (angle >= 8.0) {
    return [
      `눈꼬리 각도(${formatAngle(angle)})가 가파르게 치켜올라가 승부욕·개척 본능·집중력이 매우 강한 상`,
      `눈꼬리 각도(${formatAngle(angle)})가 예리하게 뻗어 난관을 정면 돌파하는 기세가 뚜렷한 상`,
    ][variantIdx % 2];
  }
  if (angle >= 4.5) {
    return [
      `눈꼬리 각도(${formatAngle(angle)})가 힘 있게 올라가 목표 의식과 주도력이 또렷한 상`,
      `눈꼬리 각도(${formatAngle(angle)})가 생동감 있게 기울어 실무 추진과 시선 집중력이 돋보이는 상`,
    ][variantIdx % 2];
  }
  if (angle >= 1.5) {
    return [
      `눈꼬리 각도(${formatAngle(angle)})가 은은하게 올라가 차분한 자신감과 실행력을 함께 갖춘 상`,
      `눈꼬리 각도(${formatAngle(angle)})가 경쾌하게 뻗어 계획과 행동의 균형이 자연스러운 상`,
    ][variantIdx % 2];
  }
  if (angle > -1.5) {
    return [
      `눈꼬리 각도(${formatAngle(angle)})가 수평에 가까워 감정의 흔들림을 줄이고 객관적으로 살피는 상`,
      `눈꼬리 각도(${formatAngle(angle)})가 반듯하게 자리해 원칙과 현실 감각이 단단한 상`,
    ][variantIdx % 2];
  }
  if (angle > -4.5) {
    return [
      `눈꼬리 각도(${formatAngle(angle)})가 부드럽게 내려와 상대에게 심리적 안정감을 주는 상`,
      `눈꼬리 각도(${formatAngle(angle)})가 온화하게 기울어 경청과 공감 능력이 돋보이는 상`,
    ][variantIdx % 2];
  }
  return [
    `눈꼬리 각도(${formatAngle(angle)})가 깊고 온순하게 내려와 포용력과 중재 감각이 큰 상`,
    `눈꼬리 각도(${formatAngle(angle)})가 차분하게 아래를 향해 주변의 긴장을 풀어주는 상`,
  ][variantIdx % 2];
}

function describeFineNose(ratio: number, variantIdx: number): string {
  if (ratio >= 0.36) {
    return [
      `코 너비 비율(${ratio.toFixed(2)})이 당당하고 풍성해 재물 운용과 판을 키우는 힘이 큰 편`,
      `코 너비 비율(${ratio.toFixed(2)})이 묵직하게 자리해 자원 확보와 사업적 감각이 돋보이는 편`,
    ][variantIdx % 2];
  }
  if (ratio >= 0.32) {
    return [
      `코 너비 비율(${ratio.toFixed(2)})이 안정감 있게 잡혀 실속 챙기기와 재정 관리에 유리한 편`,
      `코 너비 비율(${ratio.toFixed(2)})이 단단한 비율을 보여 현실적인 가치 판단에 강한 편`,
    ][variantIdx % 2];
  }
  if (ratio >= 0.295) {
    return [
      `코 너비 비율(${ratio.toFixed(2)})이 든든한 중용대에 있어 수입과 지출의 템포를 잘 맞추는 편`,
      `코 너비 비율(${ratio.toFixed(2)})이 균형 있게 자리해 무리 없이 실리를 챙기는 편`,
    ][variantIdx % 2];
  }
  if (ratio >= 0.265) {
    return [
      `코 너비 비율(${ratio.toFixed(2)})이 정갈하게 균형을 이뤄 상황에 맞게 유연하게 대처하는 편`,
      `코 너비 비율(${ratio.toFixed(2)})이 깔끔하게 정돈되어 세심한 조율과 기획에 어울리는 편`,
    ][variantIdx % 2];
  }
  return [
    `코 너비 비율(${ratio.toFixed(2)})이 섬세하고 날렵해 디테일 점검과 비용 절감 감각이 뛰어난 편`,
    `코 너비 비율(${ratio.toFixed(2)})이 예민할 만큼 정교해 불필요한 리스크를 걸러내는 편`,
  ][variantIdx % 2];
}

function describeFineMouth(angle: number, variantIdx: number): string {
  if (angle >= 5.0) {
    return [
      `입꼬리 각도(${formatAngle(angle)})가 밝게 올라가 첫인상 호감과 사교 에너지가 넘치는 입매`,
      `입꼬리 각도(${formatAngle(angle)})가 활짝 웃는 결을 띠어 모임이나 협업에서 분위기를 밝히는 입매`,
    ][variantIdx % 2];
  }
  if (angle >= 2.0) {
    return [
      `입꼬리 각도(${formatAngle(angle)})가 부드럽게 올라가 대화의 여백과 따뜻함을 전하는 입매`,
      `입꼬리 각도(${formatAngle(angle)})가 자연스럽게 상승해 대인 신뢰를 쌓기 좋은 입매`,
    ][variantIdx % 2];
  }
  if (angle > -0.5) {
    return [
      `입꼬리 각도(${formatAngle(angle)})가 단정하게 맞춰져 말과 행동의 무게 중심이 잡힌 입매`,
      `입꼬리 각도(${formatAngle(angle)})가 차분히 균형을 이뤄 신중하고 믿음직한 인상을 주는 입매`,
    ][variantIdx % 2];
  }
  if (angle > -3.0) {
    return [
      `입꼬리 각도(${formatAngle(angle)})가 차분하게 정돈되어 핵심만 간결히 말하는 입매`,
      `입꼬리 각도(${formatAngle(angle)})가 신중하게 가라앉아 성급한 약속을 삼가는 입매`,
    ][variantIdx % 2];
  }
  return [
    `입꼬리 각도(${formatAngle(angle)})가 깊고 진지하게 모아져 자기 절제와 원칙이 강한 입매`,
    `입꼬리 각도(${formatAngle(angle)})가 단단히 다물어진 결을 띠어 내실과 집중력이 돋보이는 입매`,
  ][variantIdx % 2];
}

function describeEar(ear: EarFeatures, variantIdx: number): string {
  const heightDesc =
    ear.heightLevel === 'high'
      ? [
          '귀 위치가 높게 자리해 이상 추구와 큰 그림을 보는 안목이 돋보이는 편',
          '귀 상단이 높게 위치해 목표 의식과 선구적인 기질이 강하게 드러나는 편',
        ][variantIdx % 2]
      : ear.heightLevel === 'low'
        ? [
            '귀 위치가 차분하게 낮게 자리해 현실 감각과 생활 밀착형 판단력이 뛰어난 편',
            '귀 위치가 안정감 있게 낮아 흔들림 없이 실속을 챙기는 신중함이 돋보이는 편',
          ][variantIdx % 2]
        : [
            '귀 위치가 눈·코 흐름과 고르게 맞춰져 내면과 외면의 균형이 안정적인 편',
            '귀 높이가 중안부와 조화를 이뤄 상황별 완급 조절이 매끄러운 편',
          ][variantIdx % 2];

  const lobeDesc =
    ear.lobeType === 'thick'
      ? '귓불이 도톰해 포용력과 장기적인 기반 유지력이 든든한 편'
      : ear.lobeType === 'thin'
        ? '귓불이 깔끔하고 예민해 직관과 빠른 상황 전환에 강점이 있는 편'
        : '귓불 두께가 균일해 무난하고 유연한 대인 조율을 보이는 편';

  return `${heightDesc}입니다. 귀 길이 비율(${ear.sizeRatio.toFixed(2)}), 돌출 지수(${Math.round(
    ear.protrusionIndex * 100
  )}%), 좌우 균형도(${Math.round(ear.symmetryScore * 100)}%)를 보이며, ${lobeDesc}.`;
}

function describeHarmony(metrics: HarmonyMetrics): string {
  const tone =
    metrics.overallHarmony >= 85
      ? '상·중·하정과 이목구비·귀의 조화가 매우 매끄러워 흐름이 막힘 없이 이어지는 상태'
      : metrics.overallHarmony >= 70
        ? '전체적인 균형이 안정적이되 특정 부위의 강점을 살리면 시너지가 커지는 상태'
        : '부위별 개성과 대비가 뚜렷해 개성 발휘와 컨디션 관리가 함께 중요한 상태';

  return `삼정 균형 ${metrics.samjeongBalance}점, 좌우 대칭 ${metrics.leftRightSymmetry}점, 전체 조화도 ${metrics.overallHarmony}점입니다. ${tone}로 풀이됩니다.`;
}

function describeMarks(marks: FaceMark[]): string {
  if (marks.length === 0) {
    return '등록된 점·흉터 마커가 없어 이목구비 비율과 귀·전체 조화도 중심으로 다층 분석했습니다.';
  }

  const zoneGuide: Record<FaceZone, { name: string; focus: string }> = {
    forehead: { name: '이마', focus: '초년운과 기획·판단 흐름' },
    nose: { name: '코', focus: '중년운과 재물 관리 감각' },
    cheek: { name: '볼/광대', focus: '대인 교류와 활동 반경' },
    chin: { name: '턱', focus: '말년운과 생활 기반·지속력' },
    ear: { name: '귀', focus: '청문(聽聞)과 신중함·균형 감각' },
  };

  const parts = marks.map((m) => {
    const info = zoneGuide[m.zone];
    const posText =
      typeof m.x === 'number' && typeof m.y === 'number'
        ? `좌표(${Math.round(m.x * 100)}%, ${Math.round(m.y * 100)}%)`
        : '구역 기준';
    const sizeText =
      typeof m.sizeRatio === 'number' ? `크기 지수 ${m.sizeRatio.toFixed(2)}` : '보통 크기';
    return `${info.name} ${m.label}(${posText}, ${sizeText})은 ${info.focus}과 연결됩니다.`;
  });

  return parts.join(' ');
}

const ARCHETYPE_CATALOG = [
  '풍요와 실속을 이끄는 황금 여우상',
  '섬세한 통찰로 재복을 가꾸는 옥토끼상',
  '자산 흐름을 꿰뚫는 은빛 사슴상',
  '실리 균형을 잡는 금빛 다람쥐상',
  '결단과 추진력이 빛나는 청룡상',
  '신뢰로 판을 이끄는 붉은 매상',
  '높은 시야로 길을 여는 푸른 독수리상',
  '단단한 주견을 지닌 쇠황소상',
  '따뜻한 온기로 인복을 모으는 백호상',
  '깊은 공감과 여운을 남기는 학두루미상',
  '부드러운 조율로 마음을 여는 흰사슴상',
  '정다운 기운을 전하는 봄바람 제비상',
  '삼재 균형을 품은 조화로운 현자상',
  '외유내강의 균형 잡힌 기린상',
  '차분한 깊이를 지닌 청수 거북상',
  '맑고 명료한 시선을 가진 백옥 원숭이상',
  '꾸준함으로 성취를 쌓는 흙곰상',
  '기민한 감각으로 기회를 잡는 바람 고양이상',
  '품격과 절제를 겸비한 묵향 학상',
  '현실 감각이 선명한 황토 여울상',
  '협력과 연대를 이끄는 등대 펭귄상',
  '날카로운 통찰을 품은 밤하늘 부엉이상',
  '온화한 회복력을 지닌 햇살 수달상',
  '단단한 기반을 지키는 바위 호랑이상',
] as const;

function pickArchetype(
  scores: { wealth: number; leadership: number; relationship: number },
  features: FaceFeatureVector,
  variantIdx: number
): string {
  const { wealth, leadership, relationship } = scores;
  const maxVal = Math.max(wealth, leadership, relationship);
  const minVal = Math.min(wealth, leadership, relationship);

  if (maxVal - minVal <= 5) {
    const balancedPool = [
      ARCHETYPE_CATALOG[12],
      ARCHETYPE_CATALOG[13],
      ARCHETYPE_CATALOG[14],
      ARCHETYPE_CATALOG[15],
    ];
    return balancedPool[variantIdx % balancedPool.length];
  }

  if (wealth === maxVal) {
    const wealthPool = [
      ARCHETYPE_CATALOG[0],
      ARCHETYPE_CATALOG[1],
      ARCHETYPE_CATALOG[2],
      ARCHETYPE_CATALOG[3],
      ARCHETYPE_CATALOG[17],
      ARCHETYPE_CATALOG[19],
    ];
    const offset = features.noseWidthRatio >= 0.32 ? 0 : 1;
    return wealthPool[(variantIdx + offset) % wealthPool.length];
  }

  if (leadership === maxVal) {
    const leaderPool = [
      ARCHETYPE_CATALOG[4],
      ARCHETYPE_CATALOG[5],
      ARCHETYPE_CATALOG[6],
      ARCHETYPE_CATALOG[7],
      ARCHETYPE_CATALOG[16],
      ARCHETYPE_CATALOG[21],
    ];
    const offset = features.eyeSlantAngle >= 4 ? 0 : 1;
    return leaderPool[(variantIdx + offset) % leaderPool.length];
  }

  const relPool = [
    ARCHETYPE_CATALOG[8],
    ARCHETYPE_CATALOG[9],
    ARCHETYPE_CATALOG[10],
    ARCHETYPE_CATALOG[11],
    ARCHETYPE_CATALOG[20],
    ARCHETYPE_CATALOG[22],
    ARCHETYPE_CATALOG[23],
  ];
  const offset = features.mouthCornerAngle >= 2 ? 0 : 1;
  return relPool[(variantIdx + offset) % relPool.length];
}

export function generateGwansangReport(
  features: FaceFeatureVector,
  targetDate: Date = new Date()
): GwansangResult {
  const [upper, middle, lower] = features.samjeongRatio;
  const ear = features.earFeatures ?? DEFAULT_EAR_FEATURES;
  const harmonyMetrics = calculateHarmonyMetrics(features);
  const ageEstimate = estimateAgeGroupFromFeatures(features);
  const variantIdx = hashFeaturesToIndex(features, 24);

  const daySeed =
    targetDate.getFullYear() * 10000 + (targetDate.getMonth() + 1) * 100 + targetDate.getDate();
  const dayMod = ((targetDate.getDate() % 7) - 3) * 1.5;

  const conditionDelta =
    features.condition === 'energized' ? 5 : features.condition === 'tired' ? -6 : 0;

  const markImpact = features.marks.reduce((acc, m) => {
    const scale = Math.min(2.2, Math.max(0.6, (m.sizeRatio ?? 0.03) / 0.03));
    const kindSign = m.kind === 'mole' ? 1.5 : -1.0;
    return acc + kindSign * scale;
  }, 0);

  const earWealthBonus =
    (ear.lobeType === 'thick' ? 3 : ear.lobeType === 'thin' ? -1 : 0) +
    (ear.sizeRatio - 0.31) * 35;

  const earLeaderBonus =
    (ear.heightLevel === 'high' ? 3 : ear.heightLevel === 'low' ? 1 : 0) +
    (ear.protrusionIndex - 0.45) * 12;

  const earRelBonus = (ear.symmetryScore - 0.85) * 20;
  const harmonyBonus = (harmonyMetrics.overallHarmony - 75) * 0.25;

  const noseDelta = (features.noseWidthRatio - 0.3) * 145;
  const mouthWealthDelta = features.mouthCornerAngle * 1.9;
  const lowerWealthDelta = (lower - 0.33) * 65;
  const dailyWealthDelta = conditionDelta + dayMod * 0.6;
  const wealthRaw =
    74 +
    noseDelta +
    mouthWealthDelta +
    lowerWealthDelta +
    earWealthBonus +
    harmonyBonus * 0.5 +
    markImpact * 0.5 +
    dailyWealthDelta;

  const upperLeaderDelta = (upper - 0.33) * 100;
  const slantLeaderDelta = features.eyeSlantAngle * 2.2;
  const jawLeaderDelta = (features.jawWidthRatio - 0.75) * 48;
  const dailyLeaderDelta = conditionDelta * 0.8 + dayMod * 0.5;
  const leadershipRaw =
    73 +
    upperLeaderDelta +
    slantLeaderDelta +
    jawLeaderDelta +
    earLeaderBonus +
    harmonyBonus * 0.5 +
    markImpact * 0.4 +
    dailyLeaderDelta;

  const mouthRelDelta = features.mouthCornerAngle * 2.7;
  const eyeRelDelta =
    features.eyeSlantAngle < 0
      ? Math.abs(features.eyeSlantAngle) * 1.5
      : -features.eyeSlantAngle * 0.6;
  const middleRelDelta = (middle - 0.34) * 55;
  const dailyRelDelta = conditionDelta + dayMod * 0.7;
  const relationshipRaw =
    75 +
    mouthRelDelta +
    eyeRelDelta +
    middleRelDelta +
    earRelBonus +
    harmonyBonus +
    markImpact * 0.4 +
    dailyRelDelta;

  const clampScore = (v: number) => Math.min(97, Math.max(52, Math.round(v)));

  const scores = {
    wealth: clampScore(wealthRaw),
    leadership: clampScore(leadershipRaw),
    relationship: clampScore(relationshipRaw),
  };

  const noseText = describeFineNose(features.noseWidthRatio, variantIdx);
  const eyeText = describeFineEye(features.eyeSlantAngle, variantIdx);
  const mouthText = describeFineMouth(features.mouthCornerAngle, variantIdx);

  const scoreBreakdown: ScoreBreakdown = {
    wealth: [
      `${noseText} (${formatSigned(noseDelta)})`,
      `입꼬리·말년비율·귓불/귀크기 (${formatSigned(mouthWealthDelta + lowerWealthDelta + earWealthBonus)})`,
      `조화도·마커·컨디션 (${formatSigned(harmonyBonus * 0.5 + markImpact * 0.5 + dailyWealthDelta)})`,
    ],
    leadership: [
      `${eyeText} (${formatSigned(slantLeaderDelta)})`,
      `초년비율·하관·귀위치/돌출 (${formatSigned(upperLeaderDelta + jawLeaderDelta + earLeaderBonus)})`,
      `조화도·마커·컨디션 (${formatSigned(harmonyBonus * 0.5 + markImpact * 0.4 + dailyLeaderDelta)})`,
    ],
    relationship: [
      `${mouthText} (${formatSigned(mouthRelDelta)})`,
      `중년비율·눈매·귀대칭 (${formatSigned(middleRelDelta + eyeRelDelta + earRelBonus)})`,
      `전체조화도·마커·컨디션 (${formatSigned(harmonyBonus + markImpact * 0.4 + dailyRelDelta)})`,
    ],
  };

  const archetype = pickArchetype(scores, features, variantIdx);

  const themes = [
    {
      title: '말투와 표정의 여백이 운을 여는 날',
      message: '결론을 서두르기보다 상대의 의도를 한 박자 먼저 확인하면 실속 있는 합의가 만들어집니다.',
      caution: '피로가 쌓인 상태에서 즉흥적인 약속이나 지출을 확정하는 것은 피하세요.',
    },
    {
      title: '작은 정리와 기록이 큰 흐름을 만드는 날',
      message: '미뤄둔 일정이나 메모를 정돈하면 막혔던 우선순위가 선명해집니다.',
      caution: '사소한 오해를 확대 해석하지 말고 사실 확인부터 진행하세요.',
    },
    {
      title: '익숙한 강점을 차분히 발휘하는 날',
      message: '새로운 모험보다 기존에 잘하던 방식의 완성도를 높일 때 신뢰가 쌓입니다.',
      caution: '주변의 부탁을 모두 떠맡아 컨디션을 떨어뜨리지 않도록 선을 지키세요.',
    },
    {
      title: '핵심 한 가지에 집중할 때 성과가 나는 날',
      message: '여러 일을 동시에 벌이기보다 가장 중요한 과제 하나를 마무리하면 흐름이 트입니다.',
      caution: '성급한 판단으로 주변의 조언을 흘려듣지 않도록 주의하세요.',
    },
    {
      title: '부드러운 소통이 막힌 길을 여는 날',
      message: '직설적인 표현보다 사실과 감정을 구분해 전하면 오해 없이 뜻이 전달됩니다.',
      caution: '컨디션 저하가 느껴질 때는 무리한 일정 추가를 미루세요.',
    },
    {
      title: '기반을 다지며 다음 도약을 준비하는 날',
      message: '당장의 속도보다 페이스 유지와 내실 다지기에 힘을 실으면 장기적인 이득이 됩니다.',
      caution: '단기 성과에 조급해해 원칙을 흔들지 않도록 균형을 지키세요.',
    },
    {
      title: '관찰과 질문이 실수를 막아주는 날',
      message: '추측으로 움직이기보다 한 줄의 질문과 확인 절차를 거치면 매끄럽게 풀립니다.',
      caution: '감정이 앞선 상태에서 중요한 메시지를 보내는 것은 한 템포 늦추세요.',
    },
    {
      title: '여유로운 리듬이 집중력을 살리는 날',
      message: '중간중간 호흡과 휴식을 챙기면 후반부 판단력이 오히려 더 날카로워집니다.',
      caution: '과도한 일정 압축으로 수면 리듬이 깨지지 않도록 조절하세요.',
    },
  ] as const;

  const chosenTheme = themes[(Math.abs(daySeed) + variantIdx) % themes.length] ?? themes[0];
  const dateLabel = `${targetDate.getMonth() + 1}월 ${targetDate.getDate()}일 오늘의 관상 포인트`;

  const remedies = [
    '바쁜 일정 속에서도 하루 5분 호흡을 고르고 밝은 미소와 정돈된 자세를 유지하면 운의 흐름이 부드러워집니다.',
    '중요한 결정 전 한 번 더 수치를 점검하고, 충분한 수면과 수분 섭취로 컨디션 변동 폭을 줄여 보세요.',
    '상대의 말을 끝까지 들은 뒤 핵심만 요약해 전하면 대인 신뢰와 협업 효율이 함께 높아집니다.',
    '하루의 마무리 시간에 짧은 기록을 남기면 감정 정리가 빨라지고 다음 날 판단이 선명해집니다.',
    '결정하기 어려운 일은 하루를 넘겨 아침 컨디션으로 다시 살펴보면 훨씬 명쾌해집니다.',
    '주변 사람에게 고마움과 피드백을 구체적으로 표현하면 인복의 결이 더욱 단단해집니다.',
    '책상과 동선 주변을 가볍게 정돈하면 생각의 산만함이 줄고 실행 속도가 붙습니다.',
    '무리한 양보보다 내가 지킬 수 있는 기준선을 먼저 정해 두면 관계의 피로도가 낮아집니다.',
  ];

  return {
    archetype,
    headline: `${eyeText}, ${mouthText}, ${noseText} 및 전체 조화도(${harmonyMetrics.overallHarmony}점)를 입체적으로 반영했습니다.`,
    estimatedAgeGroup: ageEstimate.ageGroup,
    ageEstimationNote: ageEstimate.note,
    harmonyMetrics,
    dailyFocus: {
      dateLabel,
      themeTitle: chosenTheme.title,
      message: chosenTheme.message,
      caution: chosenTheme.caution,
    },
    scores,
    scoreBreakdown,
    samjeongText: `초년운(${Math.round(upper * 100)}%)·중년운(${Math.round(
      middle * 100
    )}%)·말년운(${Math.round(
      lower * 100
    )}%) 비율과 삼정 균형(${harmonyMetrics.samjeongBalance}점) 기준으로, 단계적으로 기반을 쌓아가는 성향입니다.`,
    ogwanText: `${eyeText}. 또한 ${mouthText}이며, ${noseText}으로 나타납니다.`,
    earText: describeEar(ear, variantIdx),
    harmonyText: describeHarmony(harmonyMetrics),
    marksText: describeMarks(features.marks),
    remedyText: remedies[variantIdx % remedies.length],
    keywords: ['균형감각', '대인신뢰', '실속추구', '자기주도', '컨디션조율'],
  };
}