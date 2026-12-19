import { useState } from "react";
import japanMap from "@svg-maps/japan";
const japan = japanMap as unknown as {
  viewBox: string;
  locations: { name: string; id: string; path: string }[];
};

export type Slice = { label: string; a: number; total: number };
export type Breakdown = {
  key: "ageGroup" | "gender" | "residencePref" | "originPref";
  items: { label: string | null; a: number; total: number }[];
};

const prefById: Record<string, string> = {
  aichi: "愛知県", akita: "秋田県", aomori: "青森県", chiba: "千葉県",
  ehime: "愛媛県", fukui: "福井県", fukuoka: "福岡県", fukushima: "福島県",
  gifu: "岐阜県", gunma: "群馬県", hiroshima: "広島県", hokkaido: "北海道",
  hyogo: "兵庫県", ibaraki: "茨城県", ishikawa: "石川県", iwate: "岩手県",
  kagawa: "香川県", kagoshima: "鹿児島県", kanagawa: "神奈川県", kochi: "高知県",
  kumamoto: "熊本県", kyoto: "京都府", mie: "三重県", miyagi: "宮城県",
  miyazaki: "宮崎県", nagano: "長野県", nagasaki: "長崎県", nara: "奈良県",
  niigata: "新潟県", oita: "大分県", okayama: "岡山県", okinawa: "沖縄県",
  osaka: "大阪府", saga: "佐賀県", saitama: "埼玉県", shiga: "滋賀県",
  shimane: "島根県", shizuoka: "静岡県", tochigi: "栃木県", tokushima: "徳島県",
  tokyo: "東京都", tottori: "鳥取県", toyama: "富山県", wakayama: "和歌山県",
  yamagata: "山形県", yamaguchi: "山口県", yamanashi: "山梨県",
};

const A = "#4658D6";
const B = "#F2B8C6";
const MIDPOINT = "#CDC4EF";
const NEUTRAL = "#E9E5DC";

function mix(shareA: number) {
  // 0%=B色, 50%=薄紫, 100%=A色 の3点補間
  const hex = (c: string) => [
    parseInt(c.slice(1, 3), 16),
    parseInt(c.slice(3, 5), 16),
    parseInt(c.slice(5, 7), 16),
  ];
  const [ar, ag, ab] = hex(A);
  const [br, bg, bb] = hex(B);
  const [nr, ng, nb] = hex(MIDPOINT);
  const t = shareA / 100;
  const f = (x: number, n: number, y: number) =>
    Math.round(t < 0.5 ? x + (n - x) * (t * 2) : n + (y - n) * ((t - 0.5) * 2));
  return `rgb(${f(br, nr, ar)},${f(bg, ng, ag)},${f(bb, nb, ab)})`;
}
const pct = (s: Slice) => Math.round((s.a * 100) / s.total);
const splitOf = (s: Slice) =>
  Math.round(100 - Math.abs(pct(s) - 50) * 2);

function StackBar({ s }: { s: Slice }) {
  const p = pct(s);
  return (
    <div className="stack-row">
      <div className="stack-head">
        <span className="stack-label">{s.label}</span>
        <span className="stack-total">{s.total}票</span>
      </div>
      <div className="stack-values">
        <span>{p}%</span>
        <div className="stack-bar">
          <div style={{ width: p + "%", background: A }} />
        </div>
        <span>{100 - p}%</span>
      </div>
    </div>
  );
}

function Collecting() {
  return <p className="insight">一定数のデータが集まるまで集計中です。</p>;
}

function AgeView({ data }: { data: Slice[] }) {
  const hottest = data.reduce((m, s) => (splitOf(s) > splitOf(m) ? s : m), data[0]);
  return (
    <>
      <p className="insight">
        いちばん割れているのは <strong>{hottest.label}</strong>（真っ二つ度{" "}
        {splitOf(hottest)}）
      </p>
      {data.map((s) => (
        <StackBar key={s.label} s={s} />
      ))}
    </>
  );
}

function Donut({ s }: { s: Slice }) {
  const p = pct(s);
  const r = 34;
  const c = 2 * Math.PI * r;
  return (
    <figure className="donut">
      <svg viewBox="0 0 84 84" width="96" height="96" role="img">
        <circle cx="42" cy="42" r={r} fill="none" stroke={B} strokeWidth="13" />
        <circle
          cx="42"
          cy="42"
          r={r}
          fill="none"
          stroke={A}
          strokeWidth="13"
          strokeDasharray={`${(c * p) / 100} ${c}`}
          transform="rotate(-90 42 42)"
          strokeLinecap="butt"
        />
        <text x="42" y="49" textAnchor="middle" className="donut-pct">
          {p}%
        </text>
      </svg>
      <figcaption>
        {s.label}（{s.total}票）
      </figcaption>
    </figure>
  );
}

function GenderView({ data }: { data: Slice[] }) {
  return (
    <>
      <div className="donuts">
        {data.map((s) => (
          <Donut key={s.label} s={s} />
        ))}
      </div>
      {data.map((s) => (
        <StackBar key={s.label} s={s} />
      ))}
    </>
  );
}

function MapView({
  data,
  aName,
  bName,
}: {
  data: Slice[];
  aName: string;
  bName: string;
}) {
  const byLabel = new Map(data.map((s) => [s.label, s]));
  const ranked = [...data].sort((x, y) => y.total - x.total);
  const topA = [...data].sort((x, y) => pct(y) - pct(x))[0];
  const topB = [...data].sort((x, y) => pct(x) - pct(y))[0];
  return (
    <>
      {topA !== topB && (
        <p className="insight">
          {aName}が最も強いのは <strong>{topA.label}</strong>（{pct(topA)}%）、
          {bName}が最も強いのは <strong>{topB.label}</strong>（{100 - pct(topB)}%）
        </p>

      )}
      <div className="map-wrap">
        <svg
          viewBox="92 -2 351 392"
          className="japan-map"
          role="img"
          aria-label="都道府県別の比率を色で示した日本地図"
        >
          {japan.locations
            .filter((loc) => loc.id !== "okinawa")
            .map((loc) => {
              const s = byLabel.get(prefById[loc.id]);
              return (
                <path
                  key={loc.id}
                  d={loc.path}
                  fill={s ? mix(pct(s)) : NEUTRAL}
                  stroke="#fff"
                  strokeWidth={0.7}
                />
              );
            })}
        </svg>
        <div className="map-inset" aria-hidden="true">
          <svg viewBox="42 428 74 64">
            {japan.locations
              .filter((loc) => loc.id === "okinawa")
              .map((loc) => {
                const s = byLabel.get(prefById[loc.id]);
                return (
                  <path
                    key={loc.id}
                    d={loc.path}
                    fill={s ? mix(pct(s)) : NEUTRAL}
                    stroke="#B9B2A4"
                    strokeWidth={1.1}
                  />
                );
              })}
          </svg>
        </div>
      </div>
      <p className="map-credit">地図：@svg-maps/japan（CC BY 4.0）</p>
      {data.length > 0 && (
        <div className="rank">
          {ranked.map((s) => (
            <StackBar key={s.label} s={s} />
          ))}
          <p className="rank-note">都道府県別（票数順）</p>
        </div>
      )}
    </>
  );
}

const TABS = [
  { id: "age", label: "年代別" },
  { id: "gender", label: "性別別" },
  { id: "residence", label: "居住地別" },
  { id: "origin", label: "出身地別" },
] as const;
type TabId = (typeof TABS)[number]["id"];

export function ResultTabs({
  groups,
  aName,
  bName,
}: {
  groups: Breakdown[];
  aName: string;
  bName: string;
}) {
  const [tab, setTab] = useState<TabId>("age");
  const slices = (key: Breakdown["key"]): Slice[] =>
    (groups.find((g) => g.key === key)?.items ?? [])
      .filter((i): i is Slice => Boolean(i.label) && i.total > 0)
      .map(({ label, a, total }) => ({ label, a, total }));
  const data = slices(({
    age: "ageGroup",
    gender: "gender",
    residence: "residencePref",
    origin: "originPref",
  } as const)[tab]);
  return (
    <div className="result-tabs">
      <div className="tab-row" role="tablist" aria-label="分布の切り替え">
        {TABS.map((t) => (
          <button
            key={t.id}
            role="tab"
            className="tab"
            aria-selected={tab === t.id}
            onClick={() => setTab(t.id)}
          >
            {t.label}
          </button>
        ))}
      </div>
      {!data.length ? (
        <Collecting />
      ) : (
        <>
          <div className="choice-key">
            <span><b style={{ color: A }}>●</b> {aName}</span>
            <span><b style={{ color: B }}>●</b> {bName}</span>
          </div>
          {tab === "age" ? <AgeView data={data} /> :
            tab === "gender" ? <GenderView data={data} /> :
            <MapView data={data} aName={aName} bName={bName} />}
        </>
      )}
    </div>
  );
}
