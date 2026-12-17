import React, { useMemo } from 'react';
import type { CharacterProfile } from '../types/gwansang';
import { sanitizePalmCopy } from '../utils/palmTextSanitizer';

export interface CharacterAvatarSvgProps {
  profile: CharacterProfile & {
    earFeatures?: unknown;
  };
  size?: number;
}

type ComicMoodVariant = 'pioneer' | 'warm' | 'steady' | 'fluid';

interface ComicPalette {
  bgStart: string;
  bgEnd: string;
  skinBase: string;
  skinShadow: string;
  cheekColor: string;
  hairBase: string;
  hairHighlight: string;
  outfitBase: string;
  outfitShadow: string;
  accentColor: string;
  poseType: 'thumbs-up' | 'victory' | 'wave' | 'confident';
}

const PALETTES: Record<ComicMoodVariant, ComicPalette> = {
  pioneer: {
    bgStart: '#FFF3D6',
    bgEnd: '#FFD89B',
    skinBase: '#FCD5B5',
    skinShadow: '#E5B08B',
    cheekColor: '#FF8A7A',
    hairBase: '#273043',
    hairHighlight: '#4A5878',
    outfitBase: '#2563EB',
    outfitShadow: '#1D4ED8',
    accentColor: '#FACC15',
    poseType: 'thumbs-up',
  },
  warm: {
    bgStart: '#FFEFE5',
    bgEnd: '#FFC9A9',
    skinBase: '#FDE0C8',
    skinShadow: '#E8BC98',
    cheekColor: '#FF7B7B',
    hairBase: '#4A2C2A',
    hairHighlight: '#7A4945',
    outfitBase: '#EA580C',
    outfitShadow: '#C2410C',
    accentColor: '#FBBF24',
    poseType: 'wave',
  },
  steady: {
    bgStart: '#EEF2FF',
    bgEnd: '#CBD5E1',
    skinBase: '#FAD7BC',
    skinShadow: '#DFB290',
    cheekColor: '#F48C7F',
    hairBase: '#1E293B',
    hairHighlight: '#475569',
    outfitBase: '#0F766E',
    outfitShadow: '#115E59',
    accentColor: '#38BDF8',
    poseType: 'confident',
  },
  fluid: {
    bgStart: '#FEF3C7',
    bgEnd: '#FDE68A',
    skinBase: '#FCD8BD',
    skinShadow: '#E3B492',
    cheekColor: '#FB7185',
    hairBase: '#312E81',
    hairHighlight: '#4F46E5',
    outfitBase: '#D97706',
    outfitShadow: '#B45309',
    accentColor: '#FDE047',
    poseType: 'victory',
  },
};

function resolveVariant(profile: CharacterAvatarSvgProps['profile']): ComicMoodVariant {
  const text = sanitizePalmCopy(
    `${profile.title ?? ''} ${(profile.tags ?? []).join(' ')}`
  );

  if (text.includes('온기') || text.includes('공감') || text.includes('관계') || text.includes('대인')) {
    return 'warm';
  }
  if (text.includes('내실') || text.includes('실속') || text.includes('균형') || text.includes('안정')) {
    return 'steady';
  }
  if (text.includes('변화') || text.includes('유연') || text.includes('탐구') || text.includes('시선')) {
    return 'fluid';
  }
  return 'pioneer';
}

export const CharacterAvatarSvg: React.FC<CharacterAvatarSvgProps> = ({
  profile,
  size = 180,
}) => {
  const variant = useMemo(() => resolveVariant(profile), [profile]);
  const palette = PALETTES[variant];
  const ink = '#14171F';

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 240 240"
      role="img"
      aria-label={sanitizePalmCopy(profile.title, '활기찬 만화 성향 캐릭터')}
      style={{
        width: size,
        height: size,
        borderRadius: 18,
        border: `2.5px solid ${ink}`,
        boxShadow: '0 8px 20px rgba(20, 23, 31, 0.12)',
        display: 'block',
        overflow: 'hidden',
      }}
    >
      <defs>
        <linearGradient id={`comic-bg-${variant}`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor={palette.bgStart} />
          <stop offset="100%" stopColor={palette.bgEnd} />
        </linearGradient>
      </defs>

      {/* 따뜻한 만화 배경 & 속도선 포인트 */}
      <rect x="0" y="0" width="240" height="240" fill={`url(#comic-bg-${variant})`} />
      <circle cx="42" cy="44" r="22" fill="#FFFFFF" opacity="0.45" />
      <circle cx="198" cy="52" r="14" fill="#FFFFFF" opacity="0.35" />

      {/* 만화 느낌의 강조 기호 (!!) */}
      <g transform="translate(184, 24) rotate(12)">
        <path
          d="M6 2 L12 2 L10 22 L8 22 Z M6 26 L12 26 L12 32 L6 32 Z"
          fill={palette.accentColor}
          stroke={ink}
          strokeWidth="2.4"
          strokeLinejoin="round"
        />
        <path
          d="M18 6 L24 6 L22 25 L20 25 Z M18 29 L24 29 L24 35 L18 35 Z"
          fill={palette.accentColor}
          stroke={ink}
          strokeWidth="2.4"
          strokeLinejoin="round"
        />
      </g>

      {/* 뒤쪽 머리카락 */}
      <path
        d="M66 96 C64 52, 176 52, 174 96 L180 144 L60 144 Z"
        fill={palette.hairBase}
        stroke={ink}
        strokeWidth="3.5"
        strokeLinejoin="round"
      />

      {/* 상의 몸통 + 굵은 외곽선 */}
      <path
        d="M42 240 C46 184, 82 164, 120 164 C158 164, 194 184, 198 240 Z"
        fill={palette.outfitBase}
        stroke={ink}
        strokeWidth="3.5"
        strokeLinejoin="round"
      />
      {/* 상의 셀 셰이딩 그림자 면 */}
      <path
        d="M148 168 C174 176, 194 196, 198 240 L172 240 C168 206, 156 184, 140 172 Z"
        fill={palette.outfitShadow}
        opacity="0.55"
      />
      {/* 옷깃 / 셔츠 V라인 */}
      <path
        d="M98 164 L120 198 L142 164"
        fill="#FFFFFF"
        stroke={ink}
        strokeWidth="3"
        strokeLinejoin="round"
      />

      {/* 목 & 얼굴 그림자 */}
      <path
        d="M102 138 L102 170 C102 178, 138 178, 138 170 L138 138 Z"
        fill={palette.skinShadow}
        stroke={ink}
        strokeWidth="3.2"
        strokeLinejoin="round"
      />

      {/* 귀 */}
      <ellipse
        cx="69"
        cy="114"
        rx="11"
        ry="16"
        fill={palette.skinBase}
        stroke={ink}
        strokeWidth="3.2"
      />
      <ellipse
        cx="171"
        cy="114"
        rx="11"
        ry="16"
        fill={palette.skinBase}
        stroke={ink}
        strokeWidth="3.2"
      />

      {/* 얼굴 윤곽 */}
      <path
        d="M72 94 C72 62, 168 62, 168 94 C168 128, 148 152, 120 152 C92 152, 72 128, 72 94 Z"
        fill={palette.skinBase}
        stroke={ink}
        strokeWidth="3.5"
        strokeLinejoin="round"
      />

      {/* 볼 홍조 포인트 */}
      <ellipse cx="89" cy="118" rx="10" ry="6" fill={palette.cheekColor} opacity="0.55" />
      <ellipse cx="151" cy="118" rx="10" ry="6" fill={palette.cheekColor} opacity="0.55" />

      {/* 눈썹 (활기찬 각도) */}
      <path
        d="M84 92 Q96 84 108 91"
        fill="none"
        stroke={ink}
        strokeWidth="3.4"
        strokeLinecap="round"
      />
      <path
        d="M132 91 Q144 84 156 92"
        fill="none"
        stroke={ink}
        strokeWidth="3.4"
        strokeLinecap="round"
      />

      {/* 눈 (생기 있는 눈동자 + 하이라이트) */}
      <g>
        <ellipse cx="96" cy="104" rx="8.5" ry="10.5" fill={ink} />
        <circle cx="93" cy="100" r="3.4" fill="#FFFFFF" />
        <circle cx="99" cy="107" r="1.6" fill="#FFFFFF" />

        <ellipse cx="144" cy="104" rx="8.5" ry="10.5" fill={ink} />
        <circle cx="141" cy="100" r="3.4" fill="#FFFFFF" />
        <circle cx="147" cy="107" r="1.6" fill="#FFFFFF" />
      </g>

      {/* 코 포인트 */}
      <path
        d="M120 105 L116 117 L123 119"
        fill="none"
        stroke={ink}
        strokeWidth="2.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* 활짝 웃는 만화 입 */}
      <path
        d="M98 128 Q120 148 142 128 Q120 132 98 128 Z"
        fill="#E11D48"
        stroke={ink}
        strokeWidth="3.2"
        strokeLinejoin="round"
      />
      <path
        d="M104 131 Q120 135 136 131"
        fill="none"
        stroke="#FFFFFF"
        strokeWidth="3.5"
        strokeLinecap="round"
      />

      {/* 앞머리 (굵은 선 + 하이라이트) */}
      <path
        d="M68 96 C70 54, 170 54, 172 96 C158 76, 144 74, 134 94 C125 74, 112 74, 102 95 C92 76, 78 78, 68 96 Z"
        fill={palette.hairBase}
        stroke={ink}
        strokeWidth="3.5"
        strokeLinejoin="round"
      />
      <path
        d="M86 68 L108 62 M126 62 L152 68"
        stroke={palette.hairHighlight}
        strokeWidth="3"
        strokeLinecap="round"
        opacity="0.7"
      />

      {/* 생동감 있는 손 포즈 (우측 하단) */}
      {palette.poseType === 'thumbs-up' && (
        <g transform="translate(154, 152)">
          <path
            d="M14 48 L36 30 L52 44 L26 72 Z"
            fill={palette.outfitBase}
            stroke={ink}
            strokeWidth="3.2"
            strokeLinejoin="round"
          />
          <path
            d="M28 32 L28 10 C28 4, 38 4, 38 11 L38 26 L56 26 C62 26, 62 35, 56 35 L58 44 C58 50, 50 52, 44 50 L28 42 Z"
            fill={palette.skinBase}
            stroke={ink}
            strokeWidth="3.2"
            strokeLinejoin="round"
          />
        </g>
      )}

      {palette.poseType === 'wave' && (
        <g transform="translate(152, 142)">
          <path
            d="M12 58 L34 32 L50 44 L24 78 Z"
            fill={palette.outfitBase}
            stroke={ink}
            strokeWidth="3.2"
            strokeLinejoin="round"
          />
          <path
            d="M28 34 L22 10 M36 30 L36 6 M44 33 L52 12 M48 40 L60 26"
            stroke={ink}
            strokeWidth="3.2"
            strokeLinecap="round"
          />
          <circle
            cx="38"
            cy="34"
            r="15"
            fill={palette.skinBase}
            stroke={ink}
            strokeWidth="3.2"
          />
        </g>
      )}

      {palette.poseType === 'victory' && (
        <g transform="translate(154, 146)">
          <path
            d="M12 54 L34 32 L48 46 L24 74 Z"
            fill={palette.outfitBase}
            stroke={ink}
            strokeWidth="3.2"
            strokeLinejoin="round"
          />
          <path
            d="M32 34 L26 8 M40 34 L48 10"
            stroke={ink}
            strokeWidth="3.6"
            strokeLinecap="round"
          />
          <circle
            cx="38"
            cy="36"
            r="14"
            fill={palette.skinBase}
            stroke={ink}
            strokeWidth="3.2"
          />
        </g>
      )}

      {palette.poseType === 'confident' && (
        <g transform="translate(152, 156)">
          <path
            d="M12 44 L36 28 L50 42 L24 68 Z"
            fill={palette.outfitBase}
            stroke={ink}
            strokeWidth="3.2"
            strokeLinejoin="round"
          />
          <rect
            x="24"
            y="22"
            width="28"
            height="20"
            rx="8"
            fill={palette.skinBase}
            stroke={ink}
            strokeWidth="3.2"
          />
        </g>
      )}
    </svg>
  );
};