# あなたは、どっち？（split-vote）

二択の「永遠の論争」に投票する掲示板サービス。

きのこの山 vs たけのこの里、犬 vs 猫、朝型 vs 夜型——誰もが一家言ある二択のトピックが
掲示板のように並び、通りすがりに1タップで投票できる。粗い属性（年代・性別・居住地・出身地）を
入れて投票すると、結果の「分布」が見えるのが核。

## コンセプト

- トピックは掲示板形式で随時追加されていく（新着順／票数順で並ぶ）
- ログインなし。個人情報は集めない
- 同一人物の判定はブラウザの localStorage に持つランダムなユーザーキーで行う
  （回答履歴・二重投票防止）。キーを文字列として表示し、別端末で入力すれば
  同じ人として履歴を引き継げる（任意）
- 属性4項目は投票に必須（性別は「答えたくない」可）・粗い粒度（年代は10年刻み、地域は都道府県まで）。属性別の集計が核なので、揃っていない票はサーバーでも受け付けない
- 分布表示：全体比、年代別、性別、地域別マップ、「真っ二つ度」、
  自分 vs 全体のズレなど。人数の少ないセルは表示しない

## 技術スタック

- TanStack Start（React / SSR / サーバー関数）
- Cloudflare Workers（`@cloudflare/vite-plugin` 経由でデプロイ）
- Cloudflare D1（SQLite）＋ Drizzle ORM
- 無料枠の範囲で運用する

## データの考え方

- 1票＝1行（対決ID、選択肢、年代、性別、居住地、出身地、ユーザーキー、日時）
  属性は粗い情報のみを持ち、分布はその場で集計する
- サーバーに個人を特定できる情報は持たない

## ローカル開発

Node.js 24 と npm を使用します。wrangler.jsonc の DB はローカル用の仮 ID です。

```sh
npm install
npx wrangler d1 migrations apply DB --local
npx wrangler d1 execute DB --local --file=seed.sql
npm run dev
```

Vite が表示する URL を開きます。Cloudflare Vite plugin が workerd を起動し、ローカル D1 は .wrangler 以下に保存されます。seed.sql は既存の slug をスキップするので再実行できます。新しい対決は固有の slug で追加します。

選択肢は文字通りの左右を最優先し、「左」を左側（A）、「右」を右側（B）に置きます。
地理は西を左、東を右に、時間は過去・朝を左、未来・夜を右に置きます。
既存の対決で左右を入れ替える場合は、同じ migration で既存票の `votes.choice` も A と B で反転します。

初回の dev または build で src/routeTree.gen.ts が生成されます。クリーンな環境では次の順に検証します。

```sh
npm run build
npm run typecheck
```

## データと制約

src/server/schema.ts が Drizzle スキーマです。初期 SQL は手書きで、Drizzle Kit のスナップショットはまだありません。初回は空の出力先に `npx drizzle-kit generate --out=./baseline` で生成し、初期 SQL と比較して履歴を整備してください。適用済み DB に初期テーブル作成を再実行しないでください。

キーは端末内の split-vote-user-key に保存します。キーを知る人は本人として投票できるため、公開しないでください。キーを失うと履歴を復元できません。属性は端末ごとに保存され、キー変更時も引き継がれます。内訳は属性ごとに未回答と10票未満のグループを除外します。全体の真っ二つ度は丸め前の A の割合から計算し、0票では未定義とします。

## Cloudflare へのデプロイ

初回は `npx wrangler login` と `npx wrangler d1 create split-vote` を実行し、wrangler.jsonc の database_id を取得した ID に置き換えます。バインディング名は DB のままにします。本番の対象アカウントと DB を確認して実行します。

```sh
npm run build
npm run typecheck
npx wrangler d1 migrations apply DB --remote
npx wrangler d1 execute DB --remote --file=seed.sql
npx wrangler deploy
```

### GitHub Actions からのデプロイ

main への push で `.github/workflows/deploy.yml` が build → D1 migration → seed → `wrangler deploy` を実行します。seed は既存 slug をスキップするので、新しいトピックは seed.sql に足してマージするだけで本番に入ります。

必要なリポジトリシークレットは3つです。

- `CLOUDFLARE_API_TOKEN` — Cloudflare の API トークン（テンプレート「Edit Cloudflare Workers」に Account > D1 > Edit を追加）
- `CLOUDFLARE_ACCOUNT_ID` — `npx wrangler whoami` で確認
- `CLOUDFLARE_D1_DATABASE_ID` — `npx wrangler d1 list` で確認。ワークフローがビルド前に wrangler.jsonc の仮IDと差し替えるので、本番IDをコミットする必要はありません
