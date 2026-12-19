import { look } from "./looks";
import { mapScale, textColor } from "./resultColors";
import { type CSSProperties, useState } from "react";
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

const A = "var(--surface-a)";
const B = "var(--surface-b)";
const NEUTRAL = "#E9E5DC";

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
          <div style={{ width: p + "%", background: A,
            boxShadow: p > 0 && p < 100 ? "1px 0 white" : undefined,
          }} />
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
  mix,
  data,
  aName,
  bName,
}: {
  mix: (shareA: number) => string;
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
  { id: "age", label: "年代" },
  { id: "gender", label: "性別" },
  { id: "residence", label: "居住地" },
  { id: "origin", label: "出身地" },
] as const;
type TabId = (typeof TABS)[number]["id"];

export function ResultTabs({
  slug,
  groups,
  aName,
  bName,
}: {
  slug: string;
  groups: Breakdown[];
  aName: string;
  bName: string;
}) {
  const cards = look(slug);
  const a = cards.A.style.background;
  const b = cards.B.style.background;
  const colors = {
    "--surface-a": a,
    "--surface-b": b,
    "--text-a": textColor(a),
    "--text-b": textColor(b),
  } as CSSProperties;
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
    <div className="result-tabs" style={colors}>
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
            <MapView mix={mapScale(a, b)} data={data} aName={aName} bName={bName} />}
        </>
      )}
    </div>
  );
}
