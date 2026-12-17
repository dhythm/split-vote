import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { list, detail, vote } from "./api";
import { keys, fields, labels, valid, type Profile } from "./shared";
const storage = "split-vote-user-key";
type Result = Awaited<ReturnType<typeof detail>>;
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
export function Board({ topicId }: { topicId?: number }) {
  const single = topicId !== undefined;
  const [userKey, setKey] = useState("");
  const [profile, setProfile] = useState<Profile>({});
  const [popular, sort] = useState(false);
  const [result, setResult] = useState<Result>();
  const [busy, setBusy] = useState(false);
  const [message, note] = useState("");
  const [revision, reload] = useState(0);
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
  async function choose(id: number, choice: "A" | "B") {
    setBusy(true);
    note("");
    try {
      await vote({ data: { topicId: id, userKey, choice, profile } });
      setResult(undefined);
      reload((x) => x + 1);
    } catch {
      note("投票を確認できません。再読み込みしてください。");
    } finally {
      setBusy(false);
    }
  }
  return (
    <main>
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
          <p>永遠の二択に、ワンタップで一票。投票後の変更はできません。</p>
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
        </>
      )}
      {message && <p role="alert">{message}</p>}
      {!result && !message && <p>読み込み中…</p>}
      {result?.rows.length === 0 && <p>トピックがありません</p>}
      {result?.rows.map((t) => (
        <article key={t.id}>
          <div className="line meta">
            <span>{t.category}</span>
            {t.total}票　真っ二つ度{" "}
            {t.total
              ? Math.round(100 - Math.abs((t.a * 100) / t.total - 50) * 2)
              : "—"}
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
          {!single ? (
            <Link to="/topics/$topicId" params={{ topicId: String(t.id) }}>
              結果と内訳を見る →
            </Link>
          ) : (
            <>
              <p>
                左が「{t.aName}」、右が「{t.bName}
                」。内訳は各グループに10票以上集まると表示されます。
              </p>
              {result?.groups.map((g) => (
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
          )}
        </article>
      ))}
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
