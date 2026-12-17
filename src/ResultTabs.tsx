import { useMemo, useState } from "react";
import {
  mockAge,
  mockGender,
  mockPrefs,
  tilePos,
  shortName,
  type Slice,
} from "./mock";

const A = "#4658D6";
const B = "#F2B8C6";
const NEUTRAL = "#E9E5DC";

function mix(shareA: number) {
  // 0%=B色, 50%=ニュートラル, 100%=A色 の3点補間
  const hex = (c: string) => [
    parseInt(c.slice(1, 3), 16),
    parseInt(c.slice(3, 5), 16),
    parseInt(c.slice(5, 7), 16),
  ];
  const [ar, ag, ab] = hex(A);
  const [br, bg, bb] = hex(B);
  const [nr, ng, nb] = hex(NEUTRAL);
  const t = shareA / 100;
  const f = (x: number, n: number, y: number) =>
    Math.round(t < 0.5 ? x + (n - x) * (t * 2) : n + (y - n) * ((t - 0.5) * 2));
  return `rgb(${f(br, nr, ar)},${f(bg, ng, ag)},${f(bb, nb, ab)})`;
}
const pct = (s: Slice) => Math.round((s.a * 100) / s.total);
const splitOf = (s: Slice) =>
  Math.round(100 - Math.abs(pct(s) - 50) * 2);

function StackBar({ s, aName, bName }: { s: Slice; aName: string; bName: string }) {
  const p = pct(s);
  return (
    <div className="stack-row">
      <div className="stack-head">
        <span className="stack-label">{s.label}</span>
        <span className="stack-total">{s.total}票</span>
      </div>
      <div className="stack-bar">
        <div className="stack-a" style={{ width: p + "%" }}>
          {p >= 18 && `${aName} ${p}%`}
        </div>
        <div className="stack-b" style={{ width: 100 - p + "%" }}>
          {100 - p >= 18 && `${100 - p}% ${bName}`}
        </div>
      </div>
    </div>
  );
}

function AgeView({ data, aName, bName }: { data: Slice[]; aName: string; bName: string }) {
  const hottest = data.reduce((m, s) => (splitOf(s) > splitOf(m) ? s : m), data[0]);
  return (
    <>
      <p className="insight">
        いちばん割れているのは <strong>{hottest.label}</strong>（真っ二つ度{" "}
        {splitOf(hottest)}）
      </p>
      {data.map((s) => (
        <StackBar key={s.label} s={s} aName={aName} bName={bName} />
      ))}
    </>
  );
}

function Donut({ s, aName }: { s: Slice; aName: string }) {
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
        <text x="42" y="40" textAnchor="middle" className="donut-pct">
          {p}%
        </text>
        <text x="42" y="56" textAnchor="middle" className="donut-name">
          {aName}
        </text>
      </svg>
      <figcaption>
        {s.label}（{s.total}票）
      </figcaption>
    </figure>
  );
}

function GenderView({ data, aName, bName }: { data: Slice[]; aName: string; bName: string }) {
  return (
    <>
      <div className="donuts">
        {data.map((s) => (
          <Donut key={s.label} s={s} aName={aName} />
        ))}
      </div>
      {data.map((s) => (
        <StackBar key={s.label} s={s} aName={aName} bName={bName} />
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
  const [selected, setSelected] = useState<Slice | null>(null);
  const maxRow = Math.max(...Object.values(tilePos).map(([, r]) => r));
  const ranked = [...data].sort((x, y) => y.total - x.total);
  const topA = [...data].sort((x, y) => pct(y) - pct(x))[0];
  const topB = [...data].sort((x, y) => pct(x) - pct(y))[0];
  return (
    <>
      <p className="insight">
        {aName}が最も強いのは <strong>{topA.label}</strong>（{pct(topA)}%）、
        {bName}が最も強いのは <strong>{topB.label}</strong>（{100 - pct(topB)}%）
      </p>
      <div
        className="tilemap"
        style={{
          gridTemplateRows: `repeat(${maxRow + 1}, 1fr)`,
        }}
      >
        {data.map((s) => {
          const pos = tilePos[s.label];
          if (!pos) return null;
          const p = pct(s);
          return (
            <button
              key={s.label}
              className="tile"
              style={{
                gridColumn: pos[0] + 1,
                gridRow: pos[1] + 1,
                background: mix(p),
                color: p > 68 || p < 24 ? "white" : "#23262b",
                outline: selected?.label === s.label ? "2px solid #23262b" : undefined,
              }}
              onClick={() => setSelected(s)}
              aria-label={`${s.label} ${aName}${p}%`}
            >
              {shortName(s.label)}
            </button>
          );
        })}
      </div>
      <div className="legend">
        <span>{bName}</span>
        <span
          className="legend-bar"
          style={{ background: `linear-gradient(90deg, ${B}, ${NEUTRAL}, ${A})` }}
        />
        <span>{aName}</span>
      </div>
      {selected ? (
        <p className="tile-detail">
          <strong>{selected.label}</strong>：{aName} {pct(selected)}%（
          {selected.a}票） / {bName} {100 - pct(selected)}%（
          {selected.total - selected.a}票）・全{selected.total}票
        </p>
      ) : (
        <p className="tile-detail">都道府県をタップすると内訳が見られます</p>
      )}
      <div className="rank">
        {ranked.slice(0, 5).map((s) => (
          <StackBar key={s.label} s={s} aName={aName} bName={bName} />
        ))}
        <p className="rank-note">票数の多い都道府県 上位5件</p>
      </div>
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
  topicId,
  aName,
  bName,
}: {
  topicId: number;
  aName: string;
  bName: string;
}) {
  const [tab, setTab] = useState<TabId>("age");
  const age = useMemo(() => mockAge(topicId), [topicId]);
  const gender = useMemo(() => mockGender(topicId), [topicId]);
  const residence = useMemo(() => mockPrefs(topicId, 37), [topicId]);
  const origin = useMemo(() => mockPrefs(topicId, 53), [topicId]);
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
        <span className="mock-badge">モックデータ（デザイン確認用）</span>
      </div>
      {tab === "age" && <AgeView data={age} aName={aName} bName={bName} />}
      {tab === "gender" && (
        <GenderView data={gender} aName={aName} bName={bName} />
      )}
      {tab === "residence" && (
        <MapView data={residence} aName={aName} bName={bName} />
      )}
      {tab === "origin" && <MapView data={origin} aName={aName} bName={bName} />}
    </div>
  );
}
