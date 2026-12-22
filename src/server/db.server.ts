import { getRequestHeader } from "@tanstack/react-start/server";
import { env } from "cloudflare:workers";
import { drizzle } from "drizzle-orm/d1";
import { and, count, desc, eq, isNotNull, sql } from "drizzle-orm";
import { topics as t, votes as v } from "./schema";
import { keys, fields, type Profile } from "../shared";
declare global {
  namespace Cloudflare {
    interface Env {
      DB: D1Database;
    }
  }
}
const db = () => drizzle(env.DB);
const total = count(v.id);
const counts = {
  total,
  a: sql<number>`count(case when ${v.choice}='A' then 1 end)`,
};
type RequestData = { userKey: string; topicId: number };
export async function summary({
  userKey,
  topicId,
  popular,
}: Partial<RequestData> & { userKey: string; popular?: boolean }) {
  return db()
    .select({
      id: t.id,
      slug: t.slug,
      stem: t.stem,
      aName: t.optionA,
      bName: t.optionB,
      category: t.category,
      ...counts,
      mine: sql<
        "A" | "B" | null
      >`max(case when ${v.userKey}=${userKey} then ${v.choice} end)`,
    })
    .from(t)
    .leftJoin(v, eq(t.id, v.topicId))
    .where(topicId === undefined ? undefined : eq(t.id, topicId))
    .groupBy(t.id)
    .orderBy(...(popular ? [desc(total)] : []), desc(t.createdAt), desc(t.id));
}
export async function details(data: RequestData) {
  const rows = await summary(data);
  if ((rows[0]?.total ?? 0) < 10) {
    return { rows, groups: keys.map((key) => ({ key, items: [] })) };
  }
  const groups = await Promise.all(
    keys.map(async (key) => {
      const col = v[key];
      const items = await db()
        .select({ label: col, ...counts })
        .from(v)
        .where(and(eq(v.topicId, data.topicId), isNotNull(col)))
        .groupBy(col);
      return {
        key,
        items: items.sort(
          (a, b) =>
            fields[key].indexOf(a.label!) - fields[key].indexOf(b.label!),
        ),
      };
    }),
  );
  return { rows, groups };
}
export async function history(userKey: string) {
  return db()
    .select({ topicId: v.topicId, choice: v.choice })
    .from(v)
    .where(eq(v.userKey, userKey));
}
export async function cast({
  profile,
  ...data
}: RequestData & { choice: "A" | "B"; profile?: Profile }) {
  const { topicId, userKey } = data;
  const connection = db();
  if (
    !(await connection
      .select({ id: t.id })
      .from(t)
      .where(eq(t.id, topicId))
      .get())
  )
    throw Error("トピックがありません");
  const attrs: Profile = {};
  for (const key of keys) {
    const value = profile?.[key];
    if (value && fields[key].includes(value)) attrs[key] = value;
  }
  // 属性別の集計が核なので、4項目が揃っていない票は受け付けない
  if (keys.some((key) => !attrs[key]))
    throw Error("属性をすべて選んでください");
  await connection
    .insert(v)
    .values({ ...data, ...attrs })
    .onConflictDoNothing({ target: [v.topicId, v.userKey] });
  return connection
    .select({ topicId: v.topicId, choice: v.choice })
    .from(v)
    .where(and(eq(v.topicId, topicId), eq(v.userKey, userKey)))
    .get();
}
export async function undo({ userKey, topicId }: RequestData) {
  await db()
    .delete(v)
    .where(and(eq(v.topicId, topicId), eq(v.userKey, userKey)));
}

export async function latestProfile(userKey: string): Promise<Profile> {
  const [row] = await db()
    .select({
      ageGroup: v.ageGroup,
      gender: v.gender,
      residencePref: v.residencePref,
      originPref: v.originPref,
    })
    .from(v)
    .where(eq(v.userKey, userKey))
    .orderBy(desc(v.createdAt), desc(v.id))
    .limit(1);
  const profile: Profile = {};
  for (const key of keys) {
    const value = row?.[key];
    if (value && fields[key].includes(value)) profile[key] = value;
  }
  return profile;
}

export async function topicName(topicId: number) {
  const row = await db()
    .select({ stem: t.stem, optionA: t.optionA, optionB: t.optionB })
    .from(t)
    .where(eq(t.id, topicId))
    .get();
  return row ?? null;
}

async function sha256(value: string) {
  const bytes = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return Array.from(new Uint8Array(bytes), b => b.toString(16).padStart(2, "0")).join("");
}

export async function issueTransferCode(userKey: string) {
  for (let attempt = 0; attempt < 5; attempt++) {
    const random = crypto.getRandomValues(new Uint32Array(1))[0];
    if (random >= 4294000000) continue;
    const code = String(random % 1000000).padStart(6, "0");
    const hash = await sha256(code);
    try {
      // D1 rolls back invalidation on a hash collision.
      const [, , inserted] = await env.DB.batch<Record<string, unknown>>([
        env.DB.prepare("DELETE FROM transfer_codes WHERE expires_at <= unixepoch()"),
        env.DB.prepare("UPDATE transfer_codes SET used_at = unixepoch() WHERE user_key = ? AND used_at IS NULL").bind(userKey),
        env.DB.prepare("INSERT INTO transfer_codes(code_hash,user_key,expires_at) VALUES (?,?,unixepoch()+300) RETURNING expires_at").bind(hash, userKey),
      ]);
      return { code, expiresAt: Number(inserted.results[0].expires_at) };
    } catch (error) {
      if (!String(error).includes("UNIQUE constraint failed")) throw error;
    }
  }
  throw Error("コードを発行できませんでした");
}

export async function redeemTransferCode(code: string) {
  const ip = getRequestHeader("cf-connecting-ip")?.trim() ||
    getRequestHeader("x-forwarded-for")?.split(",")[0].trim() || "unknown";
  const [ipHash, hash] = await Promise.all([sha256(ip), sha256(code)]);
  // Reserve one attempt and clear it on success within the same D1 transaction.
  const [, redeemed] = await env.DB.batch<Record<string, unknown>>([
    env.DB.prepare(`INSERT INTO transfer_attempts VALUES (?,unixepoch(),1)
      ON CONFLICT(ip_hash) DO UPDATE SET
        failures = CASE WHEN window_start <= unixepoch()-600 THEN 1 ELSE min(failures+1,11) END,
        window_start = CASE WHEN window_start <= unixepoch()-600 THEN unixepoch() ELSE window_start END`).bind(ipHash),
    env.DB.prepare(`UPDATE transfer_codes SET used_at = unixepoch()
      WHERE code_hash = ? AND used_at IS NULL AND expires_at > unixepoch()
      AND (SELECT failures FROM transfer_attempts WHERE ip_hash = ?) <= 10
      RETURNING user_key`).bind(hash, ipHash),
    env.DB.prepare("DELETE FROM transfer_attempts WHERE ip_hash = ? AND changes() = 1").bind(ipHash),
  ]);
  if (redeemed.results.length !== 1) throw Error("コードを確認できませんでした");
  return { userKey: String(redeemed.results[0].user_key) };
}
