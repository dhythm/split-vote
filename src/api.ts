import { createServerFn } from "@tanstack/react-start";
import { valid, type Profile } from "./shared";
function identity(data: { userKey: string }) {
  if (!valid(data.userKey)) throw Error("キーが無効です");
  return { userKey: data.userKey };
}
function topic(data: { userKey: string; topicId: number }) {
  if (!Number.isSafeInteger(data.topicId) || data.topicId < 1)
    throw Error("無効なトピック");
  return { ...identity(data), topicId: data.topicId };
}
export const list = createServerFn({ method: "POST" })
  .validator((d: { userKey: string; popular: boolean }) => ({
    ...identity(d),
    popular: d.popular === true,
  }))
  .handler(async ({ data }) =>
    (await import("./server/db.server")).summary(data),
  );
export const detail = createServerFn({ method: "POST" })
  .validator(topic)
  .handler(async ({ data }) =>
    (await import("./server/db.server")).details(data),
  );
export const history = createServerFn({ method: "POST" })
  .validator(identity)
  .handler(async ({ data }) =>
    (await import("./server/db.server")).history(data.userKey),
  );
export const vote = createServerFn({ method: "POST" })
  .validator(
    (d: {
      userKey: string;
      topicId: number;
      choice: "A" | "B";
      profile?: Profile;
    }) => {
      if (d.choice !== "A" && d.choice !== "B") throw Error("無効な選択");
      return { ...topic(d), choice: d.choice, profile: d.profile };
    },
  )
  .handler(async ({ data }) => (await import("./server/db.server")).cast(data));
export const undo = createServerFn({ method: "POST" })
  .validator(topic)
  .handler(async ({ data }) => (await import("./server/db.server")).undo(data));
export const restoreProfile = createServerFn({ method: "POST" })
  .validator(identity)
  .handler(async ({ data }) =>
    (await import("./server/db.server")).latestProfile(data.userKey),
  );

export const topicName = createServerFn({ method: "GET" })
  .validator((id: number) => (Number.isSafeInteger(id) && id > 0 ? id : null))
  .handler(async ({ data }) =>
    data === null ? null : (await import("./server/db.server")).topicName(data),
  );

export const issueTransferCode = createServerFn({ method: "POST" })
  .validator(identity)
  .handler(async ({ data }) =>
    (await import("./server/db.server")).issueTransferCode(data.userKey),
  );

export const redeemTransferCode = createServerFn({ method: "POST" })
  .validator(({ code }: { code: string }) => {
    if (typeof code !== "string" || !/^[0-9]{6}$/.test(code))
      throw Error("6桁のコードを入力してください");
    return code;
  })
  .handler(async ({ data }) =>
    (await import("./server/db.server")).redeemTransferCode(data),
  );
