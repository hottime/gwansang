import type { CharacterProfile, FaceMark, GwansangResult } from '../types/gwansang';

export interface AnimeCharacterSpec {
  presetImageUrl: string;
  styleBadge: string;
  positivePrompt: string;
  negativePrompt: string;
  summaryLine: string;
}

function describeMarksForPrompt(marks: FaceMark[]): string {
  if (marks.length === 0) return 'clean smooth skin without extra marks';

  const zoneMap: Record<FaceMark['zone'], string> = {
    forehead: 'on forehead',
    nose: 'on nose bridge',
    cheek: 'on cheek',
    chin: 'on chin',
    ear: 'near ear',
  };

  return marks
    .map((m) => {
      const kindText = m.kind === 'mole' ? 'small beauty mole' : 'subtle scar line';
      return `${kindText} ${zoneMap[m.zone]}`;
    })
    .join(', ');
}

function resolvePresetImageUrl(profile: CharacterProfile, report: GwansangResult): string {
  if (report.archetype.includes('여우')) return '/anime-avatars/fox-vibe.webp';
  if (report.archetype.includes('청룡')) return '/anime-avatars/dragon-vibe.webp';
  if (profile.mouthStyle === 'smile') return '/anime-avatars/smile-vibe.webp';
  return '/anime-avatars/default-vibe.webp';
}

export function buildAnimeCharacterSpec(
  profile: CharacterProfile,
  report: GwansangResult
): AnimeCharacterSpec {
  const eyeDesc =
    profile.eyeStyle === 'upward'
      ? 'sharp upturned anime eyes, sparkling iris highlights, expressive gaze'
      : profile.eyeStyle === 'soft'
        ? 'gentle drooping anime eyes, warm soft gaze, delicate eyelashes'
        : 'clear balanced anime eyes, crisp pupil shading';

  const browDesc =
    profile.browStyle === 'arch' ? 'softly arched eyebrows' : 'neat straight eyebrows';

  const noseDesc =
    profile.noseStyle === 'prominent' ? 'defined anime nose tip' : 'cute minimal anime nose';

  const mouthDesc =
    profile.mouthStyle === 'smile'
      ? 'friendly cheerful anime smile, subtle rosy cheeks'
      : 'calm composed anime expression, soft rosy cheeks';

  const hairDesc =
    'styled anime hair with layered bangs, glossy hair highlights, clean dark lineart';

  const marksDesc = describeMarksForPrompt(profile.marks);

  const positivePrompt = [
    'Japanese anime character portrait, upper body avatar, centered front view',
    eyeDesc,
    browDesc,
    noseDesc,
    mouthDesc,
    hairDesc,
    marksDesc,
    `vibe inspired by "${report.archetype}"`,
    'cel shading, soft pastel gradient background, high quality 2D illustration, clean contours',
  ].join(', ');

  const negativePrompt = [
    'photorealistic, 3d render, photograph, raw camera photo, distorted face, extra eyes, asymmetric eyes, blurry, lowres, watermark, text, ugly',
  ].join(', ');

  return {
    presetImageUrl: resolvePresetImageUrl(profile, report),
    styleBadge: '일본 애니풍 아바타 프롬프트',
    positivePrompt,
    negativePrompt,
    summaryLine: `${report.archetype} · ${profile.tags.join(' / ')}`,
  };
}