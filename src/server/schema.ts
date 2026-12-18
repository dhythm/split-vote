import {
  sqliteTable,
  integer,
  text,
  uniqueIndex,
  index,
} from "drizzle-orm/sqlite-core";
import { sql } from "drizzle-orm";
const base = () => ({
  id: integer().primaryKey(),
  createdAt: integer()
    .notNull()
    .default(sql`(unixepoch())`),
});
export const topics = sqliteTable("topics", {
  ...base(),
  slug: text().notNull().unique(),
  stem: text(),
  optionA: text().notNull(),
  optionB: text().notNull(),
  category: text().notNull(),
});
export const votes = sqliteTable(
  "votes",
  {
    ...base(),
    topicId: integer()
      .notNull()
      .references(() => topics.id),
    choice: text({ enum: ["A", "B"] }).notNull(),
    userKey: text().notNull(),
    ageGroup: text(),
    gender: text(),
    residencePref: text(),
    originPref: text(),
  },
  (t) => [
    uniqueIndex("one_vote").on(t.topicId, t.userKey),
    index("history").on(t.userKey),
  ],
);
