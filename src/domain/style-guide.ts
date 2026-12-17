/** Brand voice config. Bump version on any change. */
export const STYLE_GUIDE = {
  version: "v1",
  tone: "warm, factual and concise; second person is fine; no hype",
  minChars: 100,
  maxChars: 1200,
  bannedWords: ["stunning", "unique", "perfect", "dream", "luxurious", "exclusive", "must-see", "once-in-a-lifetime"],
} as const;
