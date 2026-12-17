// デザイン確認用のモック集計データ。
// 実データの集計が育ったら、同じ形（label, a, total）をサーバー集計に差し替える。
// topicId から決定的に生成するので、開くたびに同じ分布になる。
import { fields } from "./shared";

export type Slice = { label: string; a: number; total: number };

function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function slices(
  topicId: number,
  salt: number,
  labels: string[],
  base: number,
  spread: number,
  minTotal: number,
  maxTotal: number,
): Slice[] {
  const rand = rng(topicId * 1000 + salt);
  const center = 38 + rand() * 24; // 全体の寄り具合 38〜62%
  return labels.map((label) => {
    const total = Math.round(minTotal + rand() * (maxTotal - minTotal));
    const share = Math.min(
      88,
      Math.max(12, center + (rand() - 0.5) * spread + base),
    );
    return { label, a: Math.round((total * share) / 100), total };
  });
}

export function mockAge(topicId: number): Slice[] {
  return slices(topicId, 11, fields.ageGroup, 0, 34, 90, 460);
}
export function mockGender(topicId: number): Slice[] {
  return slices(topicId, 23, fields.gender.slice(0, 3), 0, 22, 180, 720);
}
export function mockPrefs(topicId: number, salt: number): Slice[] {
  const rand = rng(topicId * 1000 + salt);
  const center = 38 + rand() * 24;
  return fields.residencePref.map((label) => {
    // 人口の多い都道府県は票も多い、という大まかな重み
    const big = ["東京都", "神奈川県", "大阪府", "愛知県", "埼玉県", "千葉県", "兵庫県", "北海道", "福岡県"].includes(label);
    const total = Math.round(15 + rand() * (big ? 620 : 150));
    const share = Math.min(85, Math.max(15, center + (rand() - 0.5) * 44));
    return { label, a: Math.round((total * share) / 100), total };
  });
}

// 都道府県タイルマップの配置（col, row）。地理の近さを保った格子配置。
export const tilePos: Record<string, [number, number]> = {
  北海道: [8, 0],
  青森県: [8, 1],
  秋田県: [7, 2],
  岩手県: [8, 2],
  山形県: [7, 3],
  宮城県: [8, 3],
  福島県: [8, 4],
  新潟県: [6, 4],
  富山県: [5, 4],
  石川県: [4, 4],
  福井県: [4, 5],
  長野県: [6, 5],
  岐阜県: [5, 5],
  群馬県: [7, 5],
  栃木県: [8, 5],
  茨城県: [9, 5],
  埼玉県: [8, 6],
  千葉県: [9, 6],
  山梨県: [7, 6],
  滋賀県: [4, 6],
  京都府: [3, 6],
  兵庫県: [2, 6],
  鳥取県: [1, 5],
  島根県: [0, 5],
  岡山県: [1, 6],
  広島県: [0, 6],
  東京都: [8, 7],
  神奈川県: [8, 8],
  静岡県: [6, 7],
  愛知県: [5, 7],
  大阪府: [3, 7],
  奈良県: [4, 7],
  山口県: [0, 7],
  三重県: [5, 8],
  和歌山県: [3, 8],
  香川県: [2, 8],
  愛媛県: [1, 8],
  徳島県: [2, 9],
  高知県: [1, 9],
  福岡県: [0, 10],
  佐賀県: [0, 11],
  長崎県: [0, 12],
  熊本県: [1, 11],
  大分県: [1, 10],
  宮崎県: [2, 11],
  鹿児島県: [1, 12],
  沖縄県: [0, 14],
};
export const shortName = (name: string) =>
  name.replace(/県$/, "").replace(/府$/, "").replace(/^東京都$/, "東京");
