import { useEffect, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import { list, detail, vote } from "./api";
import { ResultTabs } from "./ResultTabs";
import { keys, fields, labels, valid, type Profile } from "./shared";
const storage = "split-vote-user-key";
type Result = Awaited<ReturnType<typeof detail>>;
type Row = Result["rows"][number];
function Bar({ a, total }: { a: number; total: number }) {
  if (!total) return <p>まだ投票がありません</p>;
  const percent = Math.round((a * 100) / total);
  return (
    <>
      <div className="line">
        <strong>
          {percent}% · {a}票
        </strong>
        <b>
          {100 - percent}% · {total - a}票
        </b>
      </div>
      <div className="track">
        <div style={{ width: (100 * a) / total + "%" }} />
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
              `select[data-field="${first}"]`,
            ) as HTMLSelectElement | null
          )?.focus({ preventScroll: true }),
        400,
      );
    });
    return false;
  }
  async function choose(id: number, c: "A" | "B") {
    if (!requireProfile()) return;
    setBusy(true);
    note("");
    try {
      await vote({ data: { topicId: id, userKey, choice: c, profile } });
      setResult(undefined);
      reload((x) => x + 1);
    } catch {
      note("投票を確認できません。再読み込みしてください。");
    } finally {
      setBusy(false);
    }
  }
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
          {keys.map((k) => (
            <label key={k}>
              {labels[k]}
              <select
                data-field={k}
                className={
                  showMissing && missing.includes(k) ? "missing" : undefined
                }
                aria-invalid={showMissing && missing.includes(k)}
                value={profile[k] || ""}
                onChange={(e) => {
                  const next = { ...profile, [k]: e.target.value };
                  setProfile(next);
                  if (
                    keys.every((x) => next[x] && fields[x].includes(next[x]))
                  )
                    setShowMissing(false);
                  localStorage.setItem("split-profile", JSON.stringify(next));
                }}
              >
                <option value="">未選択</option>
                {fields[k].map((x) => (
                  <option key={x}>{x}</option>
                ))}
              </select>
            </label>
          ))}
        </div>
      </details>
      {!single && (
        <>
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
          {visible.map((t) => {
            const score = splitScore(t);
            return (
              <button
                key={t.id}
                className="card"
                onClick={() => openTopic(t)}
              >
                <span className="line meta end">
                  <span className="plain">
                    {t.total}票{score !== null && `　真っ二つ度 ${score}`}
                  </span>
                </span>
                <span className="versus">
                  {t.aName} <small>vs</small> {t.bName}
                </span>
                {t.mine ? (
                  <span className="mini">
                    <span className="line">
                      <strong>{Math.round((t.a * 100) / t.total)}%</strong>
                      <b>{100 - Math.round((t.a * 100) / t.total)}%</b>
                    </span>
                    <span className="track">
                      <span
                        className="fill"
                        style={{ width: (100 * t.a) / t.total + "%" }}
                      />
                    </span>
                    <span className="mine">
                      ✓ 投票済：{t.mine === "A" ? t.aName : t.bName}
                    </span>
                  </span>
                ) : (
                  <span className="cta">タップして投票 →</span>
                )}
              </button>
            );
          })}
        </div>
      ) : (
        result?.rows.map((t) => (
          <article key={t.id}>
            <div className="line meta end">
              {t.total}票　真っ二つ度 {splitScore(t) ?? "—"}
            </div>
            <h2>
              {t.aName} <small>vs</small> {t.bName}
            </h2>
            {!t.mine && (
              <div className="grid">
                <button disabled={busy} onClick={() => choose(t.id, "A")}>
                  {t.aName}
                </button>
                <button disabled={busy} onClick={() => choose(t.id, "B")}>
                  {t.bName}
                </button>
              </div>
            )}
            {t.mine && (
              <p>
                ✓ あなたの投票　
                <strong>{t.mine === "A" ? t.aName : t.bName}</strong>
              </p>
            )}
            {(single || t.mine) && <Bar {...t} />}
            <ResultTabs groups={result.groups} aName={t.aName} bName={t.bName} />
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
            <div className="line meta end">
              {dialogRow.total}票　真っ二つ度 {splitScore(dialogRow) ?? "—"}
            </div>
            <h2>
              {dialogRow.aName} <small>vs</small> {dialogRow.bName}
            </h2>
            {dialogRow.mine ? (
              <>
                <p>
                  ✓ あなたの投票　
                  <strong>
                    {dialogRow.mine === "A" ? dialogRow.aName : dialogRow.bName}
                  </strong>
                </p>
                <Bar {...dialogRow} />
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
                      aria-pressed={choice === c}
                      onClick={() => setChoice(c)}
                    >
                      {c === "A" ? dialogRow.aName : dialogRow.bName}
                    </button>
                  ))}
                </div>
                <p>
                  選んでから「投票する」を押すまで、投票は確定しません。投票後の変更はできません。
                  {profileSummary &&
                    ` いまの属性（${profileSummary}）が票に付きます。`}
                </p>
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
