import {
  ArrowLeft, ArrowRight, ArrowUp, ChartNoAxesColumn, Check, ChevronRight,
  Menu, Minus, Plus, Share, Undo2, X,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import { list, detail, vote, undo, issueTransferCode, redeemTransferCode, restoreProfile } from "./api";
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
  hideResults = false,
  pick,
  onOpen,
}: {
  t: Row;
  onOpen?: () => void;
  pick?: (c: PickSide) => void;
  hideResults?: boolean;
}) {
  const Card = onOpen ? "button" : "span";
  const colors = look(t.slug);
  const show = !hideResults && Boolean(t.mine || onOpen || !pick);
  const split = show && t.total ? (100 * t.a) / t.total : 50;
  const boundary = Math.max(32, Math.min(68, split));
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
        const percent = !t.total ? 0 : c === "A" ? Math.round(split) : 100 - Math.round(split);
        const name = c === "A" ? t.aName : t.bName;
        const length = Array.from(name).length;
        const columns = length > 7 ? Math.ceil(length / 2) : length;
        return (
          <span
            className="half"
            key={c}
            style={{
              color: side.style.color,
              width: show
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
            {show && (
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
            {t.mine === c && <span className="mine"><Check size="1em" strokeWidth={3} /></span>}
          </span>
        );
      })}
      {!hideResults && (show || t.total > 0) && (
        <span className="count" style={{ color: colors.B.style.color }}>
          {t.total}票
        </span>
      )}
      {!t.mine &&
        !onOpen &&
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
          <ChartNoAxesColumn size={12} strokeWidth={3} />
          内訳<ChevronRight size={12} />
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
        <Field t={t} hideResults />
        {active && (
          <b className={ready ? "stamp ready" : "stamp"}>
            {direction === "skip"
              ? "スキップ"
              : direction === "A" ? <><ArrowLeft size="1em" /> {t.aName}</> : <>{t.bName} <ArrowRight size="1em" /></>}
          </b>
        )}
      </div>
      <div>
        <div className="swipe-hints" data-side={active} data-ready={ready}>
          <span><ArrowLeft size="1em" /><span>{t.aName}</span></span>
          <strong>スワイプ<br />して投票</strong>
          <span><span>{t.bName}</span><ArrowRight size="1em" /></span>
        </div>
        <div className="controls">
          <button onClick={() => play("skip")}><ArrowUp size="1em" /> スキップ</button>
        </div>
      </div>
    </>
  );
}
export function Board({ topicId }: { topicId?: number }) {
  const single = topicId !== undefined;
  const [userKey, setKey] = useState("");
  const [profile, setProfile] = useState<Profile>({});
  const [result, setResult] = useState<Result>();

  const [message, note] = useState("");

  const [dialogData, setDialogData] = useState<Result>();

  const [showMissing, setShowMissing] = useState(false);
  const menuRef = useRef<HTMLDialogElement>(null);
  const [menuOpen, setMenuOpen] = useState(false);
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
    } catch {
      note("ブラウザの保存設定をご確認ください");
    }
  }, []);
  useEffect(() => {
    if (!userKey) return;
    let active = true;
    const request =
      topicId === undefined
        ? list({ data: { popular: false, userKey } }).then((rows) => ({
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
  }, [userKey, topicId]);
  function requireProfile() {
    if (profileComplete) return true;
    setShowMissing(true);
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
  const [mobile, setMobile] = useState(false);
  const [mode, setMode] = useState<"auto" | "vote" | "results">("auto");
  const [front, setFront] = useState<number>();
  const pending = useRef(new Map<number, Promise<Row>>());
  const [restoring, setRestoring] = useState(false);
  const [sending, setSending] = useState(false);
  useEffect(() => {
    const query = matchMedia("(max-width: 720px)");
    const sync = () => {
      setMobile(query.matches);
    };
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
    if (!single) {
      setLast(deck && c ? id : undefined);
      skip(ids => ids.filter(x => x !== id));
    }
    replaceRow(next);
    setFront(c ? undefined : id);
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
        if (!saved.mine) setLast(old => old === id ? undefined : old);
      }
      return saved;
    });
    pending.current.set(id, task);
  }
  function save(k: (typeof keys)[number], value: string) {
    saveProfile({ ...profile, [k]: value });
  }
  function saveProfile(next: Profile) {
    if (profileComplete && keys.some(k => !next[k])) menuRef.current?.close();
    setProfile(next);
    if (
      !profileComplete &&
      keys.every((x) => next[x] && fields[x].includes(next[x]))
    ) {
      setShowMissing(false);
    }
    localStorage.setItem("split-profile", JSON.stringify(next));
  }
  const rows = result?.rows ?? [];
  const done = rows.filter((t) => t.mine).length;
  const current =
    rows.find((t) => t.id === front && !t.mine && !skipped.includes(t.id)) ??
    rows.find((t) => !t.mine && !skipped.includes(t.id));
  const dialogRequest = useRef(0);
  async function openTopic(t: Row) {
    const request = ++dialogRequest.current;
    setDialogData(undefined);
    dialogRef.current?.showModal();
    try {
      await pending.current.get(t.id);
      if (request !== dialogRequest.current) return;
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
    if (!t) menuRef.current?.close();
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
        <Share size={16} />
        {t ? "共有" : "サイトを共有"}
      </button>
    );
  }
  function duel(t: Row) {
    return (
      <div key={t.id} className="duel">
        <Field
          t={t}
          pick={single ? (c) => change(t.id, c) : undefined}
          onOpen={!single ? () => openTopic(t) : undefined}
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
    : [...rows].sort((a, b) => b.total - a.total);
  const dialogRow = dialogData?.rows[0];
  const skippedCount = rows.filter((t) => !t.mine && skipped.includes(t.id)).length;
  const deck = !single && mode !== "results" && !!current;
  const empty = !single && mode === "vote" && rows.length > 0 && !current;
  const history = !single && !!result && !deck && !empty;
  const handled = done + skippedCount;
  const remaining = rows.length - handled;
  useEffect(() => {
    if (last === undefined) return;
    if (!deck) {
      setLast(undefined);
      return;
    }
    const timer = window.setTimeout(() => setLast(undefined), 4000);
    return () => window.clearTimeout(timer);
  }, [deck, last]);

  function act(choice: PickSide | "skip") {
    if (!current) return;
    if (remaining === 1) setMode("auto");
    if (choice !== "skip") return change(current.id, choice);
    setLast(current.id);
    skip(ids => ids.includes(current.id) ? ids : [...ids, current.id]);
    setFront(undefined);
  }
  function back() {
    const row = rows.find(t => t.id === last);
    if (!row) return;
    if (row.mine) change(row.id);
    else skip(ids => ids.filter(id => id !== row.id));
    setFront(row.id);
    setLast(undefined);
    setMode("auto");
  }
  useEffect(() => {
    if (!deck || phone || restoring) return;
    function keydown(e: KeyboardEvent) {
      if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey ||
          dialogRef.current?.open || menuRef.current?.open || (e.target instanceof HTMLElement &&
          ((e.key === " " && e.target.matches(".undo-toast")) || e.target.isContentEditable || e.target.closest("input,textarea,select,[role=textbox]")))) return;
      const choice = e.key === "ArrowLeft" ? "A" : e.key === "ArrowRight" ? "B"
        : e.key === "ArrowUp" || e.key === " " ? "skip" : null;
      if (!choice) return;
      e.preventDefault();
      if (!e.repeat) act(choice);
    }
    window.addEventListener("keydown", keydown);
    return () => window.removeEventListener("keydown", keydown);
  });
  const resumeButton = skippedCount > 0 && (
    <button
      className="chip"
      onClick={() => {
        setFront(rows.find(t => !t.mine && skipped.includes(t.id))?.id);
        skip([]);
        setLast(undefined);
        setMode("auto");
      }}
    >
      スキップした{skippedCount}件に投票する
    </button>
  );
  const links = (
    <span className="header-links">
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
  const needsProfile = !profileComplete;
  const profilePanel = (
      <details
        ref={panelRef}
        className="profile"
        open={needsProfile}
      >
        <summary onClick={needsProfile ? (e) => e.preventDefault() : undefined}>
          あなたの属性
          {profileComplete ? (
            <span className="profile-state"><Check size="1em" strokeWidth={3} /></span>
          ) : (
            <span className="profile-state">あと{missing.length}つ</span>
          )}
          <Plus size="1em" />
          <Minus size="1em" />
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
  );
  const transferRef = useRef<HTMLDetailsElement>(null);
  const [inputCode, setInputCode] = useState("");
  const [issued, setIssued] = useState<{ code: string; expiresAt: number; qr: string }>();
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [busy, setBusy] = useState(false);
  const [transferError, setTransferError] = useState("");
  useEffect(() => {
    const url = new URL(window.location.href);
    const code = url.searchParams.get("transfer");
    if (code === null) return;
    setInputCode(/^\d{6}$/.test(code) ? code : "");
    if (transferRef.current) transferRef.current.open = true;
    menuRef.current?.showModal();
    setMenuOpen(true);
    url.searchParams.delete("transfer");
    window.history.replaceState(window.history.state, "", url);
  }, []);
  useEffect(() => {
    if (!issued) return;
    const timer = window.setInterval(() => {
      const left = issued.expiresAt - Math.floor(Date.now() / 1000);
      setSecondsLeft(left);
      if (left <= 0) window.clearInterval(timer);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [issued]);

  async function restoreKey(key: string) {
    setIssued(undefined);
    setInputCode("");
    menuRef.current?.close();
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
    setLast(undefined);
    setFront(undefined);
    setRecap(false);
    skip(single ? [] : readSkipped(key));
    setMode("auto");
    setFlash("");
    setKey(key);
    note("");
  }

  const transferPanel = (
    <details ref={transferRef} className="transfer">
      <summary>履歴の引き継ぎ<Plus size="1em" /><Minus size="1em" /></summary>
      <h3>別の端末に引き継ぐ</h3>
      {issued && secondsLeft > 0 ? (
        <div className="transfer-code">
          <img src={issued.qr} alt="引き継ぎ用QRコード" />
          <strong>{issued.code}</strong>
          あと {Math.floor(secondsLeft / 60)}:{String(secondsLeft % 60).padStart(2, "0")}
        </div>
      ) : (
        <>
          <p>{issued ? "期限が切れました" : "コードは5分だけ有効です"}</p>
          <button disabled={busy || !userKey} onClick={async () => {
            setBusy(true);
            setTransferError("");
            try {
              const QRCode = await import("qrcode");
              const result = await issueTransferCode({ data: { userKey } });
              const qr = await QRCode.toDataURL(siteUrl + "?transfer=" + result.code);
              setSecondsLeft(result.expiresAt - Math.floor(Date.now() / 1000));
              setIssued({ ...result, qr });
            } catch {
              setTransferError("コードを発行できませんでした");
            } finally {
              setBusy(false);
            }
          }}>{issued ? "再発行" : "コードを発行"}</button>
        </>
      )}
      <h3>コードで引き継ぐ</h3>
      <form onSubmit={async e => {
        e.preventDefault();
        setBusy(true);
        setTransferError("");
        try {
          const result = await redeemTransferCode({ data: { code: inputCode } });
          await restoreKey(result.userKey);
        } catch {
          setTransferError("コードを確認できません。時間をおいてお試しください");
        } finally {
          setBusy(false);
        }
      }}>
        <input required inputMode="numeric" pattern="[0-9]{6}" maxLength={6}
          aria-label="6桁のコード" placeholder="6桁のコード" value={inputCode}
          onChange={e => setInputCode(e.target.value)} />
        <button disabled={busy || sending}>引き継ぐ</button>
      </form>
      {transferError && <p role="alert">{transferError}</p>}
      <details>
        <summary>キーで引き継ぐ（バックアップ用）<Plus size="1em" /><Minus size="1em" /></summary>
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
              await restoreKey(key);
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
            <button disabled={busy || sending}>キーを変更して履歴を復元</button>
          </form>
        </details>
    </details>
  );
  return (
    <main
      inert={restoring}
      className={
        single
          ? ""
          : deck && profileComplete
            ? "wide playing"
            : "wide"
      }
    >
      <header>
        <Link to="/">
          <img src="/icon.png" alt="" />
          あなたは、どっち？
        </Link>
        <div className="header-actions">
          {single && <Link to="/"><ArrowLeft size="1em" /> 一覧へ</Link>}
          {!mobile && links}
          <button className="menu-control" aria-label="メニュー"
            aria-expanded={menuOpen} aria-haspopup="dialog"
            onClick={() => {
              menuRef.current?.showModal();
              setMenuOpen(true);
            }}>
            <Menu size={24} />
          </button>
        </div>
      </header>
      {!single && (
        <div className="modes">
          <button
            aria-pressed={deck || empty}
            aria-label={remaining ? `投票、残り${remaining}件` : "投票"}
            onClick={() => setMode("vote")}
          >
            投票{remaining > 0 && <span className="remaining">{remaining}</span>}
          </button>
          <button aria-pressed={history} onClick={() => setMode("results")}>結果を見る</button>
        </div>
      )}
      {needsProfile && profilePanel}
      <dialog
        className="site-menu"
        aria-label="メニュー"
        ref={menuRef}
        onClose={() => setMenuOpen(false)}
        onClick={(e) => {
          if (e.target === e.currentTarget) e.currentTarget.close();
        }}
      >
        <div>
          <button className="menu-control" aria-label="閉じる"
            onClick={() => menuRef.current?.close()}>
            <X size={24} />
          </button>
          {profileComplete && profilePanel}
          {transferPanel}
          {shareButton()}
          {mobile && links}
        </div>
      </dialog>
      {deck && current && (
        <>
          <div className="progress">
            <b>{handled} / {rows.length}</b>
            <progress value={handled} max={rows.length} />
            {last !== undefined && <button className="undo-toast" onClick={back}><Undo2 size="1em" /> 取り消す</button>}
          </div>
          <div className="deck">
            {phone ? (
              <Swipe key={current.id} first={!handled} t={current} act={act} />
            ) : (
              <div key={current.id} className="desktop-card">
                <Field t={current} hideResults pick={act} />
                <p>← 左に投票　→ 右に投票　↑ / Space スキップ</p>
                <button onClick={() => act("skip")}><ArrowUp size="1em" /> スキップ</button>
              </div>
            )}
          </div>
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
      {empty && (
        <section className="vote-empty">
          <h2>全部終わっています</h2>
          <div className="vote-counts">
            <span>全{rows.length}件</span>
            {done > 0 && <span>投票済み{done}件</span>}
            {skippedCount > 0 && <span>スキップ{skippedCount}件</span>}
          </div>
          {resumeButton}
          <button onClick={() => setMode("results")}>結果を見る</button>
        </section>
      )}
      {history && (
        <div className="result-tools compact">
          {resumeButton}
          {done > 0 && (
            <button className="chip" aria-pressed={showingRecap}
              onClick={() => setRecap(!showingRecap)}>
              少数派だった対決
            </button>
          )}
        </div>
      )}
      {history && showingRecap && (
        visible.length ? <h3>あなたは少数派でした（{visible.length}件）</h3>
          : <p>少数派デビューはまだみたい。</p>
      )}
      {history && (
        <div className="cards">{visible.map((t) => duel(t))}</div>
      )}
      {single && (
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
              {dialogRow.mine && <button
                onClick={() => {
                  closeDialog();
                  setMode("results");
                  change(dialogRow.id);
                }}
              >
                取り消す
              </button>}
            </>
          )}
          <button onClick={closeDialog}>閉じる</button>
        </div>
      </dialog>
    </main>
  );
}
