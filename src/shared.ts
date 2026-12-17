const prefs =
  "北海道 青森県 岩手県 宮城県 秋田県 山形県 福島県 茨城県 栃木県 群馬県 埼玉県 千葉県 東京都 神奈川県 新潟県 富山県 石川県 福井県 山梨県 長野県 岐阜県 静岡県 愛知県 三重県 滋賀県 京都府 大阪府 兵庫県 奈良県 和歌山県 鳥取県 島根県 岡山県 広島県 山口県 徳島県 香川県 愛媛県 高知県 福岡県 佐賀県 長崎県 熊本県 大分県 宮崎県 鹿児島県 沖縄県".split(
    " ",
  );
export const fields = {
  ageGroup: ["10代", "20代", "30代", "40代", "50代", "60代", "70代以上"],
  gender: ["男性", "女性", "その他", "答えたくない"],
  residencePref: prefs,
  originPref: prefs,
};
export const labels = {
  ageGroup: "年代",
  gender: "性別",
  residencePref: "居住地",
  originPref: "出身地",
};
export const keys = Object.keys(fields) as (keyof typeof fields)[];
export const valid = (key: string) =>
  typeof key === "string" && /^sv_[0-9a-f]{32}$/.test(key);
export type Profile = Partial<Record<keyof typeof fields, string>>;
