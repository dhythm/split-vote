import { useEffect, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import { list, detail, vote, undo, restoreProfile } from "./api";
import { ResultTabs } from "./ResultTabs";
import { keys, fields, labels, valid, type Profile } from "./shared";
import { siteName, siteUrl, topicTitle } from "./site";
import { look } from "./looks";
function readSkipped(key: string): number[] {
  try {
    const ids = JSON.parse(localStorage.getItem("split-vote-skipped:" + key) ?? "[]");
    return Array.isArray(ids) ? ids.filter(Number.isSafeInteger) : [];
  } catch {
    return [];
  }
}

const storage = "split-vote-user-key";
type Result = Awaited<ReturnType<typeof detail>>;
type Row = Result["rows"][number];
function Field({
  t,
  today = false,
  pick,
  onOpen,
}: {
  t: Row;
  onOpen?: () => void;
  pick?: (c: PickSide) => void;
  today?: boolean;
}) {
  const Card = onOpen ? "button" : "span";
  const scoreMin = onOpen ? (today ? 130 : 115) : today ? 50 : 36;
  const colors = look(t.slug);
  const split = t.mine ? (100 * t.a) / t.total : 50;
  const boundary = Math.max(32, Math.min(68, split));
  const score = t.total >= 10 ? splitScore(t) : null;
  return (
    <Card
      className="field"
      type={onOpen ? "button" : undefined}
      onClick={onOpen}
      aria-label={onOpen ? `${t.stem ?? ""}${t.aName} vs ${t.bName}の内訳を見る` : undefined}
    >
      <span
        className="wash"
        style={{
          background: `linear-gradient(90deg,${colors.A.style.background} 50%,${colors.B.style.background} 50%)`,
          transform: `translateX(${(boundary - 50) / 2}%)`,
        }}
      />
      {today && <span className="today">今日の対決</span>}
      {t.stem && (
        <span
          className="stem"
          style={{
            backgroundImage: `linear-gradient(90deg, ${colors.A.style.color} ${boundary}%, ${colors.B.style.color} ${boundary}%)`,
          }}
        >
          {t.stem}
        </span>
      )}
      {(["A", "B"] as const).map((c) => {
        const side = colors[c];
        const percent = c === "A" ? Math.round(split) : 100 - Math.round(split);
        const name = c === "A" ? t.aName : t.bName;
        const length = Array.from(name).length;
        const columns = length > 7 ? Math.ceil(length / 2) : length;
        return (
          <span
            className="half"
            key={c}
            style={{
              color: side.style.color,
              width: t.mine
                ? (c === "A" ? boundary : 100 - boundary) + "%"
                : undefined,
            }}
          >
            <span className="emoji">{side.emoji}</span>
            <span
              className="choice-name"
              style={{
                fontSize: `min(${98 / Math.max(columns, 1)}cqi, 1em)`,
              }}
            >
              {name}
            </span>
            {t.mine && (
              <span
                className="pct"
                style={{
                  fontSize: `min(${percent >= 100 ? 38 : 48}cqi, max(24px, calc(var(--pct-size) * ${0.48 + 0.52 * Math.min(percent / 47, 1) ** 2})))`,
                }}
              >
                {percent}
                <small>%</small>
              </span>
            )}
            {t.mine === c && <span className="mine">✓</span>}
          </span>
        );
      })}
      {score !== null && score > 0 && (
        <span
          className="score"
          style={{
            left: `clamp(${scoreMin}px,${boundary}%,100% - ${today ? 50 : 36}px)`,
          }}
        >
          真っ二つ度<b>{score}</b>
        </span>
      )}
      {t.total > 0 && (
        <span className="count" style={{ color: colors.B.style.color }}>
          {t.total}票
        </span>
      )}
      {!t.mine &&
        pick &&
        (["A", "B"] as const).map((c) => (
          <button
            key={c}
            type="button"
            className={"vote-side " + c}
            aria-label={(t.stem ?? "") + (c === "A" ? t.aName : t.bName) + "に投票"}
            onClick={() => pick(c)}
          />
        ))}
      {onOpen && (
        <span className="breakdown-hint" aria-hidden="true">
          <svg width="12" height="12" viewBox="0 0 12 12">
            <path d="M2 11V6 M6 11V1 M10 11V4" stroke="currentColor" strokeWidth="2" />
          </svg>
          内訳 ›
        </span>
      )}
    </Card>
  );
}
type PickSide = "A" | "B";
function Swipe({
  first,
  t,
  act,
}: {
  t: Row;

  first: boolean;
  act: (c: PickSide | "skip") => void;
}) {
  const card = useRef<HTMLDivElement>(null);
  const [hint, setHint] = useState(first);
  useEffect(() => {
    const node = card.current!;
    function preventMove(event: TouchEvent) {
      if (event.cancelable) event.preventDefault();
    }
    node.addEventListener("touchmove", preventMove, { passive: false });
    return () => node.removeEventListener("touchmove", preventMove);
  }, []);
  function play(c: PickSide | "skip") {
    const node = card.current;
    if (node && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
      const copy = node.cloneNode(true) as HTMLElement;
      copy.classList.remove("nudge");
      Object.assign(copy.style, {
        position: "absolute",
        inset: "0",
        height: node.offsetHeight + "px",
        pointerEvents: "none",
        zIndex: 2,
      });
      node.parentElement!.appendChild(copy);
      const end =
        c === "skip"
          ? "translateY(-100%)"
          : "translateX(" + (c === "A" ? -110 : 110) + "%)";
      copy.animate(
        [{ transform: node.style.transform }, { transform: end, opacity: 0 }],
        180,
      ).onfinish = () => copy.remove();
    }
    act(c);
  }
  const start = useRef<{ x: number; y: number; id: number } | null>(null);
  const [{ x, y }, move] = useState({ x: 0, y: 0 });
  const direction =
    Math.abs(y) > Math.abs(x) ? (y < 0 ? "skip" : null) : x > 0 ? "B" : "A";
  const distance = Math.max(Math.abs(x), Math.abs(y));
  const active = distance > 12 ? direction : null;
  const ready = distance >= 76;
  function reset() {
    start.current = null;
    move({ x: 0, y: 0 });
  }
  return (
    <>
      <div
        ref={card}
        className={hint && first ? "swipe nudge" : "swipe"}
        style={{
          transform: `translate(${x}px,${y}px) rotate(${x / 10}deg)`,
          transition: start.current ? "none" : "transform .25s",
        }}
        onPointerDown={(e) => {
          if (!e.isPrimary || e.button !== 0) return;
          setHint(false);
          e.currentTarget.setPointerCapture(e.pointerId);
          start.current = { x: e.clientX, y: e.clientY, id: e.pointerId };
        }}
        onPointerMove={(e) => {
          const s = start.current;
          if (s?.id === e.pointerId)
            move({ x: e.clientX - s.x, y: e.clientY - s.y });
        }}
        onLostPointerCapture={reset}
        onPointerCancel={reset}
        onPointerUp={(e) => {
          if (start.current?.id !== e.pointerId) return;
          reset();
          if (direction && ready)
            play(direction);
        }}
      >
        <Field t={t} />
        {active && (
          <b className={ready ? "stamp ready" : "stamp"}>
            {direction === "skip"
              ? "スキップ"
              : direction === "A" ? "← " + t.aName : t.bName + " →"}
          </b>
        )}
      </div>
      <div>
        <div className="swipe-hints" data-side={active} data-ready={ready}>
          <span>← <span>{t.aName}</span></span>
          <strong>スワイプ<br />して投票</strong>
          <span><span>{t.bName}</span> →</span>
        </div>
        <div className="controls">
          <button onClick={() => play("skip")}>↑ スキップ</button>
        </div>
      </div>
    </>
  );
}
function splitScore(t: Row) {
  return t.total
    ? Math.round(100 - Math.abs((t.a * 100) / t.total - 50) * 2)
    : null;
}
export function Board({ topicId }: { topicId?: number }) {
  const single = topicId !== undefined;
  const [userKey, setKey] = useState("");
  const [profile, setProfile] = useState<Profile>({});
  const [popular, sort] = useState(false);
  const [result, setResult] = useState<Result>();

  const [message, note] = useState("");

  const [status, setStatus] = useState<"all" | "open" | "voted">("all");

  const [dialogData, setDialogData] = useState<Result>();

  const [panelOpen, setPanelOpen] = useState(true);
  const [showMissing, setShowMissing] = useState(false);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const panelRef = useRef<HTMLDetailsElement>(null);
  const missing = keys.filter(
    (k) => !profile[k] || !fields[k].includes(profile[k]),
  );
  const profileComplete = missing.length === 0;
  useEffect(() => {
    try {
      let key = localStorage.getItem(storage) || "";
      if (!valid(key)) {
        key = "sv_" + crypto.randomUUID().replaceAll("-", "");
        localStorage.setItem(storage, key);
      }
      if (topicId === undefined) skip(readSkipped(key));
      setKey(key);
      const saved: Profile =
        JSON.parse(localStorage.getItem("split-profile") || "{}") || {};
      setProfile(saved);
      // 揃っている人には畳んで出し、足りない間は開いたままにする
      setPanelOpen(
        keys.some((k) => !saved[k] || !fields[k].includes(saved[k])),
      );
    } catch {
      note("ブラウザの保存設定をご確認ください");
    }
  }, []);
  useEffect(() => {
    if (!userKey) return;
    let active = true;
    const request =
      topicId === undefined
        ? list({ data: { popular, userKey } }).then((rows) => ({
            rows,
            groups: [],
          }))
        : detail({ data: { userKey, topicId } });
    request
      .then((data) => {
        if (active) setResult(data);
      })
      .catch(() => {
        if (active) note("読み込めませんでした。再読み込みしてください。");
      });
    return () => {
      active = false;
    };
  }, [userKey, popular, topicId]);
  function requireProfile() {
    if (profileComplete) return true;
    setShowMissing(true);
    setPanelOpen(true);
    const first = missing[0];
    requestAnimationFrame(() => {
      panelRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      window.setTimeout(
        () =>
          (
            panelRef.current?.querySelector(
              `[data-field="${first}"]`,
            ) as HTMLElement | null
          )?.focus({ preventScroll: true }),
        400,
      );
    });
    return false;
  }

  const [skipped, skip] = useState<number[]>([]);
  const [resultId, setResultId] = useState<number>();
  const [flash, setFlash] = useState("");
  useEffect(() => {
    const timer = setTimeout(() => setFlash(""), 3500);
    return () => clearTimeout(timer);
  }, [flash]);
  const [mobile, setMobile] = useState(false);
  const [showHistory, setHistory] = useState(false);
  const [front, setFront] = useState<number>();
  const pending = useRef(new Map<number, Promise<Row>>());
  const [restoring, setRestoring] = useState(false);
  const [sending, setSending] = useState(false);
  useEffect(() => {
    const query = matchMedia("(max-width: 720px)");
    const sync = () => setMobile(query.matches);
    sync();
    query.addEventListener("change", sync);
    return () => query.removeEventListener("change", sync);
  }, []);
  const phone = mobile && !single;
  useEffect(() => {
    if (!userKey || single) return;
    try {
      localStorage.setItem("split-vote-skipped:" + userKey, JSON.stringify(skipped));
    } catch {
      // 保存できない環境でもセッション中はスキップできる。
    }
  }, [userKey, single, skipped]);
  function replaceRow(row: Row) {
    setResult(
      (old) =>
        old && {
          ...old,
          rows: old.rows.map((t) => (t.id === row.id ? row : t)),
        },
    );
  }
  function change(id: number, c?: PickSide) {
    const row = rows.find((t) => t.id === id);
    if (!row || Boolean(row.mine) === Boolean(c) || (c && !requireProfile()))
      return;
    const next = {
      ...row,
      mine: c ?? null,
      total: row.total + (c ? 1 : -1),
      a: row.a + Number(c === "A") - Number(row.mine === "A"),
    };
    if (phone && history && !c) {
      setHistory(true);
      skip((ids) => ids.filter((x) => x !== id));
    }
    replaceRow(next);
    setFront(c ? undefined : id);
    if (deck) setResultId(c ? id : undefined);
    setSending(true);
    // 同じ対決だけ直列化し、最後に確定した状態を次の操作へ渡す。
    const previous = pending.current.get(id) ?? Promise.resolve(row);
    const task: Promise<Row> = previous.then(async (confirmed) => {
      const data = { topicId: id, userKey };
      let saved = next;
      try {
        if (c) {
          const response = await vote({
            data: { ...data, choice: c, profile },
          });
          if (!response) throw Error();
          saved = {
            ...next,
            mine: response.choice,
            a: next.a - Number(c === "A") + Number(response.choice === "A"),
          };
        } else await undo({ data });
      } catch {
        saved = confirmed;
        setFlash(
          (row.stem ?? "") +
            row.aName +
            " ／ " +
            row.bName +
            "：" +
            (c ? "投票" : "取り消し") +
            "に失敗しました",
        );
      }
      if (pending.current.get(id) === task) {
        if (single && saved.mine) {
          try {
            const updated = await detail({ data });
            if (pending.current.get(id) === task) setResult(updated);
          } catch {
            note("内訳を読み込めませんでした。");
          }
          if (pending.current.get(id) !== task) return saved;
        }
        pending.current.delete(id);
        setSending(pending.current.size > 0);
        replaceRow(saved);
        if (!saved.mine) setResultId((old) => (old === id ? undefined : old));
        else if (!c) {
          skip((ids) => ids.filter((x) => x !== id));
        }
      }
      return saved;
    });
    pending.current.set(id, task);
  }
  function save(k: (typeof keys)[number], value: string) {
    saveProfile({ ...profile, [k]: value });
  }
  function saveProfile(next: Profile) {
    setProfile(next);
    if (
      !profileComplete &&
      keys.every((x) => next[x] && fields[x].includes(next[x]))
    ) {
      setShowMissing(false);
      setPanelOpen(false);
    }
    localStorage.setItem("split-profile", JSON.stringify(next));
  }
  const rows = result?.rows ?? [];
  const done = rows.filter((t) => t.mine).length;
  const current =
    rows.find((t) => t.id === front && !t.mine && !skipped.includes(t.id)) ??
    rows.find((t) => !t.mine && !skipped.includes(t.id));
  const today = [...rows].sort((a, b) => a.id - b.id)[
    Math.floor((Date.now() + 9 * 3600000) / 86400000) % rows.length
  ];

  const dialogRequest = useRef(0);
  async function openTopic(t: Row) {
    const request = ++dialogRequest.current;
    setDialogData(undefined);
    dialogRef.current?.showModal();
    try {
      const saved = await pending.current.get(t.id);
      if (request !== dialogRequest.current) return;
      if (saved && !saved.mine) return closeDialog();
      const data = await detail({ data: { userKey, topicId: t.id } });
      if (request === dialogRequest.current) setDialogData(data);
    } catch {
      if (request !== dialogRequest.current) return;
      closeDialog();
      note("読み込めませんでした。再読み込みしてください。");
    }
  }
  function closeDialog() {
    dialogRequest.current++;
    dialogRef.current?.close();
  }
  async function share(t?: Row) {
    const url = t ? siteUrl + "topics/" + t.id : siteUrl;
    const text = t ? topicTitle(t.stem, t.aName, t.bName) : siteName;
    if (navigator.share) {
      try {
        await navigator.share({ text, url });
      } catch {
        // Dismissing the share sheet needs no feedback.
      }
      return;
    }
    try {
      await navigator.clipboard.writeText(url);
      setFlash("URLをコピーしました");
    } catch {
      setFlash("コピーできませんでした");
    }
  }
  function shareButton(t?: Row) {
    return (
      <button className="share" onClick={() => share(t)}>
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none"
          stroke="currentColor" strokeWidth="2" strokeLinecap="round"
          strokeLinejoin="round" aria-hidden="true">
          <path d="M12 15V2m-5 5 5-5 5 5M5 11H3v10h18V11h-2" />
        </svg>
        {t ? "共有" : "サイトを共有"}
      </button>
    );
  }
  function duel(t: Row, hero = false) {
    return (
      <div key={t.id} className={hero ? "hero duel" : "duel"}>
        <Field
          t={t}
          today={hero}
          pick={(c) => change(t.id, c)}
          onOpen={t.mine && !single ? () => openTopic(t) : undefined}
        />
        {single && (
          <div className="vote-actions">
            {shareButton(t)}
            {t.mine && <button onClick={() => change(t.id)}>取り消す</button>}
          </div>
        )}
      </div>
    );
  }
  const [recap, setRecap] = useState(false);
  const showingRecap = recap && done > 0;
  function myShare(t: Row) {
    return (t.mine === "A" ? t.a : t.total - t.a) / t.total;
  }
  const visible = showingRecap
    ? rows.filter((t) => t.mine && t.total >= 10 && myShare(t) < 0.5)
        .sort((a, b) => myShare(a) - myShare(b))
    : rows.filter((t) =>
    phone
      ? Boolean(t.mine)
      : status === "all" || (status === "voted") === Boolean(t.mine),
  );
  const dialogRow = dialogData?.rows[0];
  const voted = rows.find((t) => t.id === resultId && t.mine);
  const skippedCount = rows.filter((t) => !t.mine && skipped.includes(t.id)).length;
  const hasCard = Boolean(current || voted);
  const history = Boolean(result) && (showHistory || !hasCard);
  const deck = phone && !history;
  const links = (
    <span className="header-links">
      {single && <Link to="/">← 一覧へ</Link>}
      <a
        href="https://github.com/dhythm/split-vote/issues/new?template=topic-proposal.yml"
        target="_blank"
        rel="noreferrer"
        title="GitHubアカウントが必要です"
      >
        対決を提案
      </a>
      <a
        className="github"
        href="https://github.com/dhythm/split-vote"
        target="_blank"
        rel="noreferrer"
        aria-label="GitHubリポジトリ"
      >
        <svg viewBox="0 0 16 16" width="22" height="22" aria-hidden="true">
          <path
            fill="currentColor"
            d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27s1.36.09 2 .27c1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.06-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0016 8c0-4.42-3.58-8-8-8z"
          />
        </svg>
      </a>
    </span>
  );
  return (
    <main
      inert={restoring}
      className={
        single
          ? ""
          : deck && profileComplete && !panelOpen
            ? "wide playing"
            : "wide"
      }
    >
      <header>
        <Link to="/">
          <img src="/icon.png" alt="" />
          あなたは、どっち？
        </Link>
        {phone ? hasCard && (
          <button className="chip" onClick={() => setHistory(!history)}>
            {history ? "スワイプ" : "投票済"}
          </button>
        ) : (
          links
        )}
      </header>
      <details
        ref={panelRef}
        className="profile"
        open={panelOpen}
        onToggle={(e) => setPanelOpen(e.currentTarget.open)}
      >
        <summary>
          あなたの属性
          {profileComplete ? (
            <span className="profile-state">✓</span>
          ) : (
            <span className="profile-state">あと{missing.length}つ</span>
          )}
        </summary>
        <p>属性別の集計に使います。4つすべて選ぶと投票できます。</p>
        {showMissing && !profileComplete && (
          <p className="profile-alert" role="alert">
            投票するには、{missing.map((k) => labels[k]).join("・")}
            を選んでください。
          </p>
        )}
        <div className="grid">
          {keys.map((k) =>
            k === "ageGroup" || k === "gender" ? (
              <div key={k} role="group" aria-label={labels[k]}>
                {labels[k]} {missing.includes(k) && <small>未選択</small>}
                <div className="chips">
                  {fields[k].map((x) => (
                    <button
                      key={x}
                      className="chip"
                      data-field={k}
                      aria-pressed={profile[k] === x}
                      onClick={() => save(k, x)}
                    >
                      {x}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <label key={k}>
                {labels[k]}
                <select
                  data-field={k}
                  className={
                    showMissing && missing.includes(k) ? "missing" : undefined
                  }
                  aria-invalid={showMissing && missing.includes(k)}
                  value={profile[k] || ""}
                  onChange={(e) => save(k, e.target.value)}
                >
                  <option value="">未選択</option>
                  {fields[k].map((x) => (
                    <option key={x}>{x}</option>
                  ))}
                </select>
              </label>
            ),
          )}
        </div>
      </details>
      {(!deck || panelOpen) && (
        <details>
          <summary>ユーザーキー・履歴の引き継ぎ</summary>
          <p>
            このキーで投票や履歴の確認ができます。他人に共有せず、変更前に控えてください。
          </p>
          <code>{userKey}</code>
          <button
            onClick={async (e) => {
              const button = e.currentTarget;
              try {
                await navigator.clipboard.writeText(userKey);
                button.textContent = "コピーしました";
              } catch {
                button.textContent = "手動でコピーしてください";
              }
            }}
          >
            コピー
          </button>
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              const key = String(
                new FormData(e.currentTarget).get("key"),
              ).trim();
              if (!valid(key) || key === userKey) return;
              const form = e.currentTarget;
              setRestoring(true);
              try {
                const restored = await restoreProfile({ data: { userKey: key } });
                if (Object.keys(restored).length)
                  saveProfile({ ...profile, ...restored });
                localStorage.setItem(storage, key);
              } catch {
                note("復元できませんでした。もう一度お試しください。");
                return;
              } finally {
                setRestoring(false);
              }
              setResult(undefined);
              setResultId(undefined);
              skip(single ? [] : readSkipped(key));
              setHistory(false);
              setFlash("");
              setKey(key);
              note("");
              form.reset();
            }}
          >
            <input
              name="key"
              required
              pattern="sv_[0-9a-f]{32}"
              placeholder="別端末のキーを入力"
              aria-label="別端末のキー"
            />
            <button disabled={sending}>キーを変更して履歴を復元</button>
          </form>
        </details>
      )}
      {!single && (!phone || (deck && profileComplete && !panelOpen)) && (
        <>
          {today && (
            <>
              <div className="progress">
                <b>
                  {done} / {rows.length}
                </b>
                <progress value={done} max={rows.length} />
              </div>
              {!phone ? (
                duel(today, true)
              ) : (
                <div className="deck">
                  {voted ? (
                    <>
                      <button
                        className="swipe result-card"
                        onClick={() => setResultId(undefined)}
                      >
                        <Field t={voted} />
                      </button>
                      <div className="controls">
                        <button onClick={() => openTopic(voted)}>内訳</button>
                        {shareButton(voted)}
                        <button onClick={() => change(voted.id)}>
                          取り消す
                        </button>
                      </div>
                      <button
                        className="next"
                        onClick={() => setResultId(undefined)}
                      >
                        次の対決へ
                      </button>
                    </>
                  ) : current ? (
                    <Swipe
                      key={current.id}
                      first={!done && !skipped.length}
                      t={current}

                      act={(c) =>
                        c === "skip"
                          ? skip([...skipped, current.id])
                          : change(current.id, c)
                      }
                    />
                  ) : null}
                </div>
              )}
            </>
          )}
          {!phone && !showingRecap && (
            <>
              <nav>
                {["新着順", "票数順"].map((x, i) => (
                  <button
                    key={x}
                    disabled={sending}
                    aria-pressed={popular === !!i}
                    onClick={() => {
                      if (popular !== !!i) {
                        setResult(undefined);
                        sort(!!i);
                      }
                    }}
                  >
                    {x}
                  </button>
                ))}
              </nav>
              <div
                className="chips"
                role="group"
                aria-label="投票状態で絞り込み"
              >
                {(
                  [
                    ["all", "すべて"],
                    ["open", "未投票"],
                    ["voted", "投票済"],
                  ] as const
                ).map(([v, label]) => (
                  <button
                    key={v}
                    className="chip ghost"
                    aria-pressed={status === v}
                    onClick={() => setStatus(v)}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </>
          )}{" "}
        </>
      )}
      {flash && (
        <div className="toast" role="alert">
          {flash}
        </div>
      )}
      {message && <p role="alert">{message}</p>}
      {!result && !message && <p>読み込み中…</p>}
      {result?.rows.length === 0 && <p>トピックがありません</p>}
      {phone && history && skippedCount > 0 && (
        <button
          className="chip"
          onClick={() => {
            skip([]);
            setResultId(undefined);
            setHistory(false);
          }}
        >
          スキップした{skippedCount}件に投票する
        </button>
      )}
      {!single && !deck && result && (
        <div className="result-tools">
          {done > 0 && (
            <button className="chip" aria-pressed={showingRecap}
              onClick={() => setRecap(!showingRecap)}>
              少数派だった対決
            </button>
          )}
          {shareButton()}
        </div>
      )}
      {!single && !deck && showingRecap && (
        visible.length ? <h3>あなたは少数派でした（{visible.length}件）</h3>
          : <p>少数派デビューはまだみたい。</p>
      )}
      {!showingRecap && !single && !deck && result && visible.length === 0 && (!phone || (rows.length > 0 && !skippedCount)) && (
        <p>条件に合うトピックがありません</p>
      )}
      {phone && history && links}
      {deck ? null : !single ? (
        <div className="cards">{visible.map((t) => duel(t))}</div>
      ) : (
        rows.map((t) => (
          <article key={t.id}>
            {duel(t)}
            {t.mine && !sending && (
              <ResultTabs
                slug={t.slug}
                groups={result!.groups}
                aName={t.aName}
                bName={t.bName}
              />
            )}
          </article>
        ))
      )}
      <dialog
        ref={dialogRef}
        className="sheet"
        onClick={(e) => {
          if (e.target === e.currentTarget) closeDialog();
        }}
        onClose={() => {
          dialogRequest.current++;
          setDialogData(undefined);
        }}
      >
        {flash && <div className="toast" role="alert">{flash}</div>}
        <div className="sheet-body">
          {!dialogRow && <p>読み込み中…</p>}
          {dialogRow && (
            <>
              <Field t={dialogRow} />
              <div className="vote-actions">{shareButton(dialogRow)}</div>
              <ResultTabs
                slug={dialogRow.slug}
                groups={dialogData.groups}
                aName={dialogRow.aName}
                bName={dialogRow.bName}
              />
              <button
                onClick={() => {
                  closeDialog();
                  change(dialogRow.id);
                }}
              >
                取り消す
              </button>
            </>
          )}
          <button onClick={closeDialog}>閉じる</button>
        </div>
      </dialog>
    </main>
  );
}
