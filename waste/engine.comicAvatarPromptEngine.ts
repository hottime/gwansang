import type { CharacterProfile, GwansangResult } from '../types/gwansang';
import { sanitizePalmCopy } from '../utils/palmTextSanitizer';
import type {
  PersonalityArchetypeId,
  UserMoodState,
} from './personalityVarietyEngine';

export interface ComicCharacterPromptSpec {
  archetypeId: PersonalityArchetypeId;
  styleLabel: string;
  vibeSummary: string;
  positivePrompt: string;
  negativePrompt: string;
  presetAssetPath: string;
}

const ARCHETYPE_COMIC_STYLES: Record<
  PersonalityArchetypeId,
  {
    assetPath: string;
    styleLabel: string;
    poseAndExpression: string;
    paletteAndLighting: string;
    comicAccent: string;
  }
> = {
  'pioneer-insight': {
    assetPath: '/comic-avatars/pioneer-energetic.webp',
    styleLabel: '활기찬 만화 일러스트 · 주도 결',
    poseAndExpression:
      'confident energetic expression, bright sparkling eyes, decisive warm grin, dynamic upper-body angle, expressive hand gesture',
    paletteAndLighting:
      'vibrant warm studio lighting, crisp cel shading, clean bold dark ink outlines, lively warm highlights',
    comicAccent:
      'subtle dynamic speed lines and expressive comic energy accents in a cozy illustrated setting',
  },
  'warm-connector': {
    assetPath: '/comic-avatars/warm-cheerful.webp',
    styleLabel: '활기찬 만화 일러스트 · 공감 결',
    poseAndExpression:
      'heartwarming big smile, friendly crinkled eyes, welcoming open posture, lively approachable charm, expressive hand wave or thumbs-up',
    paletteAndLighting:
      'golden warm indoor light, soft rosy cheeks, rich cel shading, neat confident ink linework',
    comicAccent:
      'warm cheerful comic sparkles and inviting atmosphere with subtle background depth',
  },
  'steady-craftsman': {
    assetPath: '/comic-avatars/steady-composed.webp',
    styleLabel: '활기찬 만화 일러스트 · 내실 결',
    poseAndExpression:
      'assured calm smile, clear focused eyes, grounded relaxed shoulders, reliable friendly presence',
    paletteAndLighting:
      'balanced warm daylight tones, clean layered cel shading, crisp ink contours, subtle rim light',
    comicAccent:
      'refined comic panel feel with tidy background details and calm balanced composition',
  },
  'fluid-explorer': {
    assetPath: '/comic-avatars/fluid-playful.webp',
    styleLabel: '활기찬 만화 일러스트 · 탐구 결',
    poseAndExpression:
      'curious lively expression, playful bright eyes, spirited smile, spontaneous dynamic pose',
    paletteAndLighting:
      'lively multi-toned warm colors, crisp cel shading, bold expressive ink outlines, bright highlights',
    comicAccent:
      'playful comic exclamation motifs and imaginative scene depth without clutter',
  },
};

function resolveMoodTone(mood: UserMoodState): string {
  if (mood === 'energized') {
    return 'high-spirited upbeat energy, bright lively atmosphere';
  }
  if (mood === 'tired') {
    return 'gentle soothing warmth, relaxed unhurried mood';
  }
  return 'natural pleasant everyday energy, clear balanced mood';
}

export function buildComicCharacterPromptSpec(params: {
  archetypeId: PersonalityArchetypeId;
  mood?: UserMoodState;
  profile: CharacterProfile;
  report: GwansangResult;
}): ComicCharacterPromptSpec {
  const { archetypeId, mood = 'normal', profile, report } = params;
  const base = ARCHETYPE_COMIC_STYLES[archetypeId];
  const cleanArchetype = sanitizePalmCopy(report.archetype, '고유한 성향 결');
  const cleanTags = profile.tags
    .map((t) => sanitizePalmCopy(t))
    .filter(Boolean)
    .slice(0, 3)
    .join(', ');

  const positivePrompt = [
    'vibrant Japanese manga and comic illustration, expressive character artwork, upper body framing',
    base.poseAndExpression,
    base.paletteAndLighting,
    base.comicAccent,
    resolveMoodTone(mood),
    cleanTags ? `character traits: ${cleanTags}` : '',
    `inspired by ${cleanArchetype}`,
    'polished professional illustration, sharp lineart, rich color depth',
  ]
    .filter(Boolean)
    .join(', ');

  const negativePrompt = [
    'childish scribble, crude doodle, messy crayon sketch, stick figure, rough unfinished lines, low effort MS Paint',
    'photorealistic, 3d render, blurry, low resolution, deformed hands, extra fingers, distorted face, watermark, text',
  ].join(', ');

  return {
    archetypeId,
    styleLabel: base.styleLabel,
    vibeSummary: `${cleanArchetype} · ${base.styleLabel}`,
    positivePrompt,
    negativePrompt,
    presetAssetPath: base.assetPath,
  };
}