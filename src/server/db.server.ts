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
