export function sanitizePalmCopy(raw?: string | null, fallback = ''): string {
  if (!raw || typeof raw !== 'string') return fallback;

  const cleaned = raw
    .replace(/478\s*개?/g, '')
    .replace(/21\s*관절/g, '손마디')
    .replace(/3대선/g, '주요 손금')
    .replace(/3\s*선/g, '주요 손금')
    .replace(/\([^)]*\d[^)]*\)/g, '')
    .replace(/[+-]?\d+(?:\.\d+)?\s*(?:도|°|%|점|회|개|초|분)/g, '')
    .replace(/\b\d+(?:\.\d+)?\b/g, '')
    .replace(
      /(?:랜드마크|좌표|관절|프레임|비율|센서|벡터|버킷|캐시|알고리즘|메타데이터|스냅샷|모달리티|시너지\s*지수|개방도|파라미터|스토리지)/gi,
      ''
    )
    .replace(/\s*·\s*·\s*/g, ' · ')
    .replace(/\s+([,.!?])/g, '$1')
    .replace(/\s{2,}/g, ' ')
    .trim();

  return cleaned || fallback;
}