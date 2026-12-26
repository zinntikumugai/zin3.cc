# curl 向けターミナル表示 設計書

- 日付: 2026-12-26
- ブランチ: `feature/curl-cli`

## 目的

`curl -L zin3.cc` を実行した人に、短いロゴアニメーションと neofetch 風のプロフィールを見せる。
ブラウザ向けの表示は変えない。サーバーは追加せず、既存の Cloudflare Pages に Pages Functions を足す。

### 対象外

- `curl | sh` 形式のスクリプト配布
- 末尾スラッシュ付きの `/lt/` と `/plain/`（従来どおり静的配信）
- sixel 画像、対話操作、端末幅の自動判定
- `-L` なしの HTTP 応答（ゾーンの HTTPS 転送設定は変更しない）
- curl 以外のコマンドラインクライアントの自動判定（`/plain` は利用できる）

## 公開仕様

| パス     | curl                                       | それ以外           |
| -------- | ------------------------------------------ | ------------------ |
| `/`      | 約2秒のアニメーション後、プロフィール      | SPA                |
| `/lt`    | LT実績の一覧（色付き、アニメーションなし） | SPA                |
| `/plain` | 装飾なしのプロフィール                     | 同じテキストを返す |

### 判定

- User-Agent が `curl/` で始まれば curl とみなす（大文字小文字は区別しない）。
- curl でも `Accept` に `text/html` を含む場合は SPA を返す。
- 判定は `/` と `/lt` に適用する。`/plain` は User-Agent と `Accept` を見ない。
- 対象メソッドは GET と HEAD。HEAD は GET と同じヘッダーで本文なし。その他は、`/plain` も含めて後述の SPA へのフォールバックに渡す。

### テキスト応答のヘッダー

- `Content-Type: text/plain; charset=utf-8`
- `Cache-Control: no-store, no-transform`
- `Vary: User-Agent, Accept`
- `X-Content-Type-Options: nosniff`

User-Agent、IP アドレス、クエリなど、リクエスト由来の値は本文に含めない。

## 表示

### プロフィール

左にロゴ、右に情報を並べる。80桁、20行以内とする。

```text
███████╗██████╗    zin3@zin3.cc
╚══███╔╝╚════██╗   ------------
  ███╔╝  █████╔╝   X        @uesitananame55
 ███╔╝   ╚═══██╗   Bluesky  @zin3.cc
███████╗██████╔╝   Blog     じんさんです!
╚══════╝╚═════╝    GitHub   zinntikumugai
                   keyoxide 961F516ECD5646B15936218CEC5C53A3AB6800E5
                   LT       バックアップとLTO (2026.06.20)

                   Web      https://zin3.cc
                   More     curl -L zin3.cc/lt
```

- X、Bluesky、Blog、GitHub、keyoxide は `src/data/sections.ts` から名前で選び、`handle` を表示する。
- LT は `src/data/talks.ts` の先頭（最新）を表示する。80桁を超える場合はタイトルの末尾を `…` で省略し、日付は残す。
- 指定した項目がデータにない場合は例外とし、テストで検出する。
- ロゴとラベルに色を付ける。`/plain` は同じ配置で、ESC を一切含めない。
- 全角文字は2桁、半角カナと曖昧幅の文字は1桁として数える。曖昧幅を2桁で描く端末でのずれは許容する。

### LT実績

`talks` の順に、日付とタイトル、イベント名、スライド URL を表示する。行数は制限しない。URL は折り返しも省略もしない。

### アニメーション

- 100ミリ秒間隔で20フレーム送る。ロゴを左から順に表示し、最終フレームをプロフィールにする。
- 全フレームの行数を揃え、2フレーム目以降の先頭でカーソルを上へ戻して上書きする。各行で行末までを消去する。
- 各フレームは改行で終える。curl の行バッファリングで途中のフレームが滞留するのを防ぐためである。
- カーソルを隠さず、代替画面も使わない。中断されても端末の状態を戻す必要がない。
- 色は行ごとにリセットする。

## 構成

```text
リクエスト
  └ _routes.json
      ├ /, /lt, /plain → functions/*.ts → src/cli/handler.ts
      │                    ├ テキスト対象 → src/cli の描画結果
      │                    └ それ以外     → env.ASSETS の / (index.html)
      └ その他 → 静的配信（Functions を呼ばない）
```

| ファイル                                  | 責務                                                   |
| ----------------------------------------- | ------------------------------------------------------ |
| `functions/index.ts`, `lt.ts`, `plain.ts` | パスごとの描画と `env.ASSETS` を `handler` に渡す      |
| `functions/tsconfig.json`                 | Functions 用の型検査設定                               |
| `pnpm-workspace.yaml`                     | 依存パッケージのビルドスクリプトの許可                 |
| `public/_routes.json`                     | Functions の対象を3パスに限定する                      |
| `src/cli/handler.ts`                      | メソッドと UA の判定、ヘッダー、例外時のフォールバック |
| `src/cli/text.ts`                         | 表示幅の計算、桁揃え、ANSI 装飾                        |
| `src/cli/profile.ts`                      | プロフィールの描画（色の有無を引数で受ける）           |
| `src/cli/talks.ts`                        | LT実績の描画                                           |
| `src/cli/animation.ts`                    | フレーム生成と、フレーム列の `ReadableStream` 化       |

`src/cli/` は Web 標準 API だけに依存し、React と Cloudflare の型パッケージを参照しない。`env.ASSETS` は、`fetch` だけを持つ最小の型として `handler.ts` が受け取る。

### SPA へのフォールバック

`_redirects` は Pages Functions が処理するリクエストには適用されない。`/lt` を `next()` に任せると、SPA が返る保証がない。
そのため3パス共通で、`handler.ts` が元のリクエストの URL を `/` に置き換えて `env.ASSETS.fetch()` に渡し、`index.html` を返す。URL はブラウザ側で変わらないので、react-router が `/lt` を描画する。
SPA の応答には `Vary: User-Agent, Accept` を追加する。

## 異常時の動作

| 事象                       | 動作                                                        |
| -------------------------- | ----------------------------------------------------------- |
| 描画中の例外               | フォールバックを返す。全フレームは応答開始前に生成する      |
| クライアントの切断         | `ReadableStream` の `cancel` でタイマーを止め、送信を終える |
| Functions の日次上限の超過 | Fail open により静的配信へ切り替わる。curl にも HTML が返る |

`/plain` の描画に失敗した場合も SPA の `index.html` を返す。

## インフラ

- Workers Free の上限は1日10万リクエスト、CPU 時間は1リクエスト10ミリ秒である。`/` と `/lt` へのブラウザアクセスも前者に含まれる。
- `_routes.json` の `include` は `/`、`/lt`、`/plain` の完全一致とし、画像や JS を枠に含めない。
- タイマーの待機が CPU 時間に含まれるかは、公式文書に明記がない。プレビュー環境の実測で確認する。
- ビルドコマンド `pnpm run build` と出力先 `dist` は変えない。`functions/` はリポジトリ直下に置く。

ダッシュボードで人が行う作業:

1. Settings > Runtime を Fail open にする。
2. ゾーンの Cache Rules に、HTML を一律にキャッシュする規則がないことを確認する。
3. Functions の compatibility date を確認し、`dev:cli` に指定する値として実装者に伝える。

## 開発環境

- `wrangler` を devDependencies に追加し、`pnpm dev:cli` で `pnpm build && wrangler pages dev dist` を実行する。`vite dev` では Functions は動かない。
- `pnpm check` と `pnpm build` の型検査に `functions/` を含める（`tsc --noEmit -p functions`）。型は、使用する `request` と `env.ASSETS.fetch` だけを `src/cli/handler.ts` に最小限で定義する。DOM の型と衝突するため `@cloudflare/workers-types` は使わない。
- `wrangler` の依存にはインストール時スクリプトを持つものがあり、pnpm 11 は未承認のものがあると install を失敗させる。`pnpm-workspace.yaml` の `allowBuilds` で、実際に必要なパッケージだけを許可し、不要なものは `false` と明記する。
- `wrangler.toml` は置かず、本番の設定はダッシュボードを正とする。`dev:cli` には、本番と同じ日付を `--compatibility-date` で指定する。
- README と CLAUDE.md に、コマンド、構成、デプロイ設定を追記する。

## テスト

TDD で進め、失敗するテストを先にコミットする。テストは `src/cli/` に置く（`functions/` 内の `.ts` はルートとして扱われるため）。Vitest の projects で `src/cli/` を node 環境、既存テストを jsdom 環境に分け、`src/test/setup.ts` は jsdom 側だけで読み込む。次を確認する。

- UA、`Accept`、メソッドによる分岐と、応答ヘッダー
- 全角、半角カナ、ANSI 装飾を含む文字列の表示幅
- プロフィールが80桁、20行以内であること。`/plain` に ESC が含まれないこと
- LT実績に全件のタイトルと URL が含まれること
- 全フレームの行数が等しく改行で終わること。最終フレームからカーソル移動と行末消去の制御列を除くと、色付きプロフィールと一致すること
- 偽タイマーを使った送信間隔と、切断時の停止
- 描画の例外時にフォールバックが返ること
- `/lt` のフォールバックが `/` のアセットを要求すること
- `_routes.json` の対象が3パスだけであること

プレビュー環境では、curl の表示と中断、ブラウザの `/` と `/lt` 直接アクセス、CPU 時間を確認する。

## 完了条件

- `pnpm install --frozen-lockfile`、`pnpm test:run`、`pnpm lint`、`pnpm build` が成功する。
- プレビュー環境の確認項目をすべて満たす。
- 既存ページの表示とルーティングが変わらない。
