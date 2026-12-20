export const siteName = "あなたは、どっち？";
export const siteUrl = "https://split-vote.dhythm.workers.dev/";

export function topicTitle(stem: string | null, a: string, b: string) {
  return (stem ? stem + "、" : "") + a + "？" + b + "？";
}
