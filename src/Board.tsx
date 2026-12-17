import { useEffect, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import { list, detail, vote } from "./api";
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
function Breakdown({ result }: { result: Result }) {
  const t = result.rows[0];
  if (!t) return null;
  return (
    <>
      <p>
        左が「{t.aName}」、右が「{t.bName}
        」。内訳は各グループに10票以上集まると表示されます。
      </p>
      {result.groups.map((g) => (
        <section key={g.key}>
          <h3>{labels[g.key]}別</h3>
          {!g.items.length && <p>データを集めています</p>}
          {g.items.map((item) => (
            <div key={item.label}>
              {item.label}
              <Bar {...item} />
            </div>
          ))}
        </section>
      ))}
    </>
  );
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
  const [category, setCategory] = useState("すべて");
  const [status, setStatus] = useState<"all" | "open" | "voted">("all");
  const [openId, setOpenId] = useState<number | null>(null);
  const [dialogData, setDialogData] = useState<Result>();
  const [choice, setChoice] = useState<"A" | "B" | null>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    try {
      let key = localStorage.getItem(storage) || "";
      if (!valid(key)) {
        key = "sv_" + crypto.randomUUID().replaceAll("-", "");
        localStorage.setItem(storage, key);
      }
      setKey(key);
      setProfile(
        JSON.parse(localStorage.getItem("split-profile") || "{}") || {},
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
  async function choose(id: number, c: "A" | "B") {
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
  async function openTopic(id: number) {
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
  const categories = [
    "すべて",
    ...Array.from(new Set((result?.rows ?? []).map((t) => t.category))),
  ];
  const visible = (result?.rows ?? []).filter(
    (t) =>
      (category === "すべて" || t.category === category) &&
      (status === "all" || (status === "voted") === Boolean(t.mine)),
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
          split-vote
        </Link>
        {single && <Link to="/">← 一覧へ</Link>}
      </header>
      {!single && (
        <>
          <h1>あなたは、どっち派？</h1>
          <p>
            永遠の二択に一票。カードを開いて選んでから投票するので、押し間違いはありません。投票後の変更はできません。
          </p>
          <details>
            <summary>あなたの属性（任意）</summary>
            <p>この端末に保存し、次の投票から票と一緒に送信します。</p>
            <div className="grid">
              {keys.map((k) => (
                <label key={k}>
                  {labels[k]}
                  <select
                    value={profile[k] || ""}
                    onChange={(e) => {
                      const next = { ...profile, [k]: e.target.value };
                      setProfile(next);
                      localStorage.setItem(
                        "split-profile",
                        JSON.stringify(next),
                      );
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
          <div className="chips" role="group" aria-label="カテゴリで絞り込み">
            {categories.map((c) => (
              <button
                key={c}
                className="chip"
                aria-pressed={category === c}
                onClick={() => setCategory(c)}
              >
                {c}
              </button>
            ))}
          </div>
          <div className="chips" role="group" aria-label="投票状態で絞り込み">
            {(
              [
                ["all", "すべて"],
                ["open", "未投票"],
                ["voted", "投票済み"],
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
                onClick={() => openTopic(t.id)}
              >
                <span className="line meta">
                  <span className="tag">{t.category}</span>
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
                      ✓ 投票済み：{t.mine === "A" ? t.aName : t.bName}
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
            <div className="line meta">
              <span>{t.category}</span>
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
            {result && <Breakdown result={result} />}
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
            <div className="line meta">
              <span>{dialogRow.category}</span>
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
                {dialogData && <Breakdown result={dialogData} />}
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
                <div className="actions">
                  <button className="cancel" onClick={closeDialog}>
                    キャンセル
                  </button>
                  <button
                    className="confirm"
                    disabled={!choice || busy}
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
