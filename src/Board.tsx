import { useEffect, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import { list, detail, vote, undo } from "./api";
import { ResultTabs } from "./ResultTabs";
import { keys, fields, labels, valid, type Profile } from "./shared";
import { look } from "./looks";
const storage = "split-vote-user-key";
type Result = Awaited<ReturnType<typeof detail>>;
type Row = Result["rows"][number];
function Field({ t, today = false }: { t: Row; today?: boolean }) {
  const colors = look(t.slug);
  const split = t.mine ? (100 * t.a) / t.total : 50;
  const score = splitScore(t);
  return (
    <span className="field">
      <span
        className="wash"
        style={{
          background: `linear-gradient(90deg,${colors.A.style.background} ${split}%,${colors.B.style.background} ${split}%)`,
        }}
      />
      {today && <span className="today">今日の対決</span>}
      {(["A", "B"] as const).map((c) => {
        const side = colors[c];
        return (
          <span className="half" key={c} style={{ color: side.style.color }}>
            <span className="emoji">{side.emoji}</span>
            <span>
              {t.mine === c && "✓ "}
              {c === "A" ? t.aName : t.bName}
            </span>
            {t.mine && (
              <span className="pct">
                {c === "A" ? Math.round(split) : 100 - Math.round(split)}%
              </span>
            )}
          </span>
        );
      })}
      {score !== null && (
        <span
          className="score"
          style={{
            left: `clamp(${today ? 50 : 36}px,${split}%,100% - ${today ? 50 : 36}px)`,
          }}
        >
          真っ二つ度<b>{score}</b>
        </span>
      )}
      <span className="count">{t.total ? t.total + "票" : "1票目になる"}</span>
    </span>
  );
}
type PickSide = "A" | "B";
function Swipe({
  t,
  busy,
  act,
}: {
  t: Row;
  busy: boolean;
  act: (c: PickSide | "skip") => void;
}) {
  const start = useRef<{ x: number; y: number; id: number } | null>(null);
  const [{ x, y }, move] = useState({ x: 0, y: 0 });
  const direction =
    Math.abs(y) > Math.abs(x) ? (y < 0 ? "skip" : null) : x > 0 ? "B" : "A";
  function reset() {
    start.current = null;
    move({ x: 0, y: 0 });
  }
  const colors = look(t.slug);
  return (
    <>
      <div
        className="swipe"
        style={{
          transform: `translate(${x}px,${y}px) rotate(${x / 10}deg)`,
          transition: start.current ? "none" : "transform .25s",
        }}
        onPointerDown={(e) => {
          if (busy || !e.isPrimary || e.button !== 0) return;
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
          if (direction && Math.max(Math.abs(x), Math.abs(y)) >= 76)
            act(direction);
        }}
      >
        <Field t={t} />
        {direction && Math.max(Math.abs(x), Math.abs(y)) > 12 && (
          <b className="stamp">
            {direction === "skip"
              ? "スキップ"
              : direction === "A"
                ? t.aName
                : t.bName}
          </b>
        )}
      </div>
      <div className="controls">
        <button disabled={busy} style={colors.A.style} onClick={() => act("A")}>
          ← {t.aName}
        </button>
        <button disabled={busy} onClick={() => act("skip")}>
          ↑ スキップ
        </button>
        <button disabled={busy} style={colors.B.style} onClick={() => act("B")}>
          {t.bName} →
        </button>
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
  const [busy, setBusy] = useState(false);
  const [message, note] = useState("");
  const [revision, reload] = useState(0);
  const [status, setStatus] = useState<"all" | "open" | "voted">("all");
  const [openId, setOpenId] = useState<number | null>(null);
  const [dialogData, setDialogData] = useState<Result>();
  const [choice, setChoice] = useState<"A" | "B" | null>(null);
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
  }, [userKey, popular, topicId, revision]);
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
  const [last, setLast] = useState<number>();
  const [flash, setFlash] = useState("");
  useEffect(() => {
    const timer = setTimeout(() => setFlash(""), 3500);
    return () => clearTimeout(timer);
  }, [flash]);
  async function change(id: number, c?: PickSide) {
    if (busy || (c && !requireProfile())) return;
    setBusy(true);
    note("");
    try {
      const data = { topicId: id, userKey };
      if (c) await vote({ data: { ...data, choice: c, profile } });
      else await undo({ data });
      setLast(c ? id : undefined);
      setFlash("");
      const rows = await list({ data: { userKey, popular } });
      setResult({ rows, groups: [] });
      const t = rows.find((r) => r.id === id);
      if (c && t?.mine) {
        const a = Math.round((100 * t.a) / t.total);
        setFlash(t.aName + " " + a + "% ／ " + t.bName + " " + (100 - a) + "%");
      }
    } catch {
      note("更新を確認できません。再読み込みしてください。");
    } finally {
      setBusy(false);
    }
  }
  function save(k: (typeof keys)[number], value: string) {
    const next = { ...profile, [k]: value };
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
  const current = rows.find((t) => !t.mine && !skipped.includes(t.id));
  const today = [...rows].sort((a, b) => a.id - b.id)[
    Math.floor((Date.now() + 9 * 3600000) / 86400000) % rows.length
  ];
  async function openTopic(t: Row) {
    // 投票済の結果を見るのは止めない。未投票は属性が揃うまでパネルへ誘導
    if (!t.mine && !requireProfile()) return;
    const id = t.id;
    setOpenId(id);
    setDialogData(undefined);
    setChoice(null);
    dialogRef.current?.showModal();
    try {
      setDialogData(await detail({ data: { userKey, topicId: id } }));
    } catch {
      note("読み込めませんでした。再読み込みしてください。");
    }
  }
  function closeDialog() {
    dialogRef.current?.close();
    setOpenId(null);
    setDialogData(undefined);
    setChoice(null);
  }
  async function confirmVote() {
    if (openId === null || !choice) return;
    if (!profileComplete) {
      closeDialog();
      requireProfile();
      return;
    }
    setBusy(true);
    try {
      await vote({ data: { topicId: openId, userKey, choice, profile } });
      setLast(undefined);
      setFlash("");
      setDialogData(await detail({ data: { userKey, topicId: openId } }));
      setResult(undefined);
      reload((x) => x + 1);
    } catch {
      note("投票を確認できません。再読み込みしてください。");
    } finally {
      setBusy(false);
    }
  }
  const visible = (result?.rows ?? []).filter(
    (t) => status === "all" || (status === "voted") === Boolean(t.mine),
  );
  const profileSummary = keys
    .filter((k) => profile[k])
    .map((k) => `${labels[k]}：${profile[k]}`)
    .join(" / ");
  const dialogRow = dialogData?.rows[0];
  return (
    <main className={single ? "" : "wide"}>
      <header>
        <Link to="/">
          <i />
          あなたは、どっち？
        </Link>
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
      {!single && (
        <>
          {today && (
            <>
              <div className="progress">
                <b>
                  {done} / {rows.length}
                </b>
                <progress value={done} max={rows.length} />
              </div>
              <button
                className="hero duel"
                disabled={busy}
                onClick={() => openTopic(today)}
              >
                <Field t={today} today />
              </button>
              <div className="deck">
                {current ? (
                  <Swipe
                    key={current.id}
                    t={current}
                    busy={busy}
                    act={(c) =>
                      c === "skip"
                        ? skip([...skipped, current.id])
                        : change(current.id, c)
                    }
                  />
                ) : done === rows.length ? (
                  <p>すべて投票済です</p>
                ) : (
                  <button onClick={() => skip([])}>
                    スキップした対決に戻る
                  </button>
                )}
                <div role="status">{flash}</div>
                {last !== undefined && (
                  <button disabled={busy} onClick={() => change(last)}>
                    いまの1票を取り消す
                  </button>
                )}
              </div>
            </>
          )}
          <nav>
            {["新着順", "票数順"].map((x, i) => (
              <button
                key={x}
                disabled={busy}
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
          <div className="chips" role="group" aria-label="投票状態で絞り込み">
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
      )}
      {message && <p role="alert">{message}</p>}
      {!result && !message && <p>読み込み中…</p>}
      {result?.rows.length === 0 && <p>トピックがありません</p>}
      {!single && result && visible.length === 0 && (
        <p>条件に合うトピックがありません</p>
      )}
      {!single ? (
        <div className="cards">
          {visible.map((t) => (
            <button
              disabled={busy}
              className="duel"
              key={t.id}
              onClick={() => openTopic(t)}
            >
              <Field t={t} />
            </button>
          ))}
        </div>
      ) : (
        rows.map((t) => (
          <article key={t.id}>
            <Field t={t} />
            {t.mine ? (
              <ResultTabs
                groups={result!.groups}
                aName={t.aName}
                bName={t.bName}
              />
            ) : (
              <button disabled={busy} onClick={() => openTopic(t)}>
                選んで投票する
              </button>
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
          setOpenId(null);
          setDialogData(undefined);
          setChoice(null);
        }}
      >
        {!dialogRow && <p>読み込み中…</p>}
        {dialogRow && (
          <div className="sheet-body">
            {dialogRow.mine ? (
              <>
                <Field t={dialogRow} />
                <ResultTabs
                  groups={dialogData.groups}
                  aName={dialogRow.aName}
                  bName={dialogRow.bName}
                />
                <button onClick={closeDialog}>閉じる</button>
              </>
            ) : (
              <>
                <div className="options">
                  {(["A", "B"] as const).map((c) => (
                    <button
                      key={c}
                      className="option"
                      style={look(dialogRow.slug)[c].style}
                      aria-pressed={choice === c}
                      onClick={() => setChoice(c)}
                    >
                      <span className="emoji">
                        {look(dialogRow.slug)[c].emoji}
                      </span>
                      {c === "A" ? dialogRow.aName : dialogRow.bName}
                    </button>
                  ))}
                </div>
                <p>{profileSummary}</p>
                {!profileComplete && (
                  <p className="profile-alert" role="alert">
                    投票するには、{missing.map((k) => labels[k]).join("・")}
                    を選んでください。
                  </p>
                )}
                <div className="actions">
                  <button className="cancel" onClick={closeDialog}>
                    キャンセル
                  </button>
                  <button
                    className="confirm"
                    disabled={!choice || busy || !profileComplete}
                    onClick={confirmVote}
                  >
                    投票する
                  </button>
                </div>
              </>
            )}
          </div>
        )}
      </dialog>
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
          onSubmit={(e) => {
            e.preventDefault();
            const key = String(new FormData(e.currentTarget).get("key")).trim();
            if (!valid(key) || key === userKey) return;
            localStorage.setItem(storage, key);
            setResult(undefined);
            setLast(undefined);
            skip([]);
            setFlash("");
            setKey(key);
            note("");
            e.currentTarget.reset();
          }}
        >
          <input
            name="key"
            required
            pattern="sv_[0-9a-f]{32}"
            placeholder="別端末のキーを入力"
            aria-label="別端末のキー"
          />
          <button disabled={busy}>キーを変更して履歴を復元</button>
        </form>
      </details>
    </main>
  );
}
