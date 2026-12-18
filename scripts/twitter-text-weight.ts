/**
 * X（旧 Twitter）の投稿文字数（weight）を計算する。
 * 規則は X 公式の twitter-text（config v3）に合わせる。
 * - 次のコードポイント範囲の文字は 1、それ以外は 2 と数える
 *   - U+0000〜U+10FF（ラテン文字・基本記号など）
 *   - U+2000〜U+200D、U+2010〜U+201F、U+2032〜U+2037（一般句読点の一部）
 *   例えば「…」（U+2026）や全角の句読点はこの範囲の外なので 2 になる
 * - 絵文字は、結合した列（肌色・ZWJ シーケンスなど）を含めて 1 つで 2 と数える
 * - URL は実際の長さに関わらず 23 と数える
 * - 数える前に NFC 正規化する
 * @see https://docs.x.com/fundamentals/counting-characters
 * @see https://github.com/twitter/twitter-text/blob/master/config/v3.json
 */

// weight 1 として数えるコードポイント範囲（両端を含む）
const SINGLE_WEIGHT_RANGES: ReadonlyArray<readonly [number, number]> = [
  [0x0000, 0x10ff],
  [0x2000, 0x200d],
  [0x2010, 0x201f],
  [0x2032, 0x2037],
];

const DEFAULT_WEIGHT = 2;
const EMOJI_WEIGHT = 2;
const URL_WEIGHT = 23;

const URL_REGEX = /https?:\/\/[^\s]+/g;
const EMOJI_REGEX = /\p{Extended_Pictographic}/u;

const segmenter = new Intl.Segmenter(undefined, { granularity: "grapheme" });

const weightOfCodePoint = (code: number): number => {
  const isSingle = SINGLE_WEIGHT_RANGES.some(([start, end]) => code >= start && code <= end);
  return isSingle ? 1 : DEFAULT_WEIGHT;
};

// URL を含まない文字列の weight を数える
const weightOfPlainText = (text: string): number => {
  let weight = 0;
  for (const { segment } of segmenter.segment(text)) {
    if (EMOJI_REGEX.test(segment)) {
      weight += EMOJI_WEIGHT;
      continue;
    }
    for (const char of segment) {
      weight += weightOfCodePoint(char.codePointAt(0) ?? 0);
    }
  }
  return weight;
};

export const calculateTwitterWeight = (text: string): number => {
  const normalized = text.normalize("NFC");
  const urlCount = normalized.match(URL_REGEX)?.length ?? 0;
  // URL を取り除いた残りの部分を、それぞれ別に数える
  const plainParts = normalized.split(URL_REGEX);
  const plainWeight = plainParts.reduce((sum, part) => sum + weightOfPlainText(part), 0);
  return plainWeight + urlCount * URL_WEIGHT;
};

// Xの投稿可能な最大文字数
// @see https://docs.x.com/fundamentals/counting-characters
export const MAX_TWEET_LENGTH = 280;
