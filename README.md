# zin3.cc

じんさん（zin3）のポートフォリオサイト。React 19 + MUI + Vite（SPA）で構築し、Cloudflare Pages にデプロイする。

## 技術スタック

- **React 19** + **TypeScript**
- **MUI v9**（`@mui/material` / emotion）+ カスタムテーマ（auto / light / dark）
- **react-router v7**（SPA ルーティング）
- **Vite 8**（ビルド / 開発サーバ）
- **Vitest 4** + **React Testing Library**（テスト）
- **react-icons**（ブランドアイコン）・**@fontsource**（フォントのセルフホスト）
- パッケージマネージャ: **pnpm**

## 前提

- **Node.js 24**（`mise.toml` / `.node-version` で `24.18.0` に固定）。[mise](https://mise.jdx.dev/) 利用時は `mise install` でセットアップ。
- **pnpm 11**（`packageManager` で固定。corepack: `corepack enable pnpm`）。

## 開発コマンド

```bash
pnpm install      # 依存インストール
pnpm dev          # 開発サーバ（Functions は動かない）
pnpm dev:cli      # ビルドして Pages Functions 込みで起動（http://localhost:8788）
pnpm build        # 本番ビルド（tsc 型チェック + vite build → dist/）
pnpm preview      # ビルド成果物のプレビュー
pnpm check        # 型チェック
pnpm test         # テスト（watch）
pnpm test:run     # テスト（1回）
pnpm lint         # prettier + eslint
pnpm format       # 自動整形
```

## ルーティング

- `/` — ホーム（プロフィール + SNS / Blog / git / gpg / Create のリンク）
- `/lt` — LT実績（Speaker Deck 埋め込み）
- `/create/unipostor` — UniPostor（アプリ紹介）
- `/create/poe_plus_plus_plus_plus_plus` — PoE+++++（ネタTシャツ）

### curl 向け表示

- `curl -L zin3.cc` — ロゴアニメーションとプロフィール
- `curl -L zin3.cc/lt` — LT実績の一覧
- `curl -L zin3.cc/qr` — サイトURLの QR コード（`public/qr.png` と同じもの。差し替え時は `src/cli/qr.ts` も更新する）
- `curl -L zin3.cc/plain` — 装飾なしのプロフィール（パイプ用。ブラウザにもテキストを返す）

`/`、`/lt`、`/qr` は User-Agent が `curl/` で始まる場合だけテキストを返す。表示内容は `src/data/` から生成する。

## ディレクトリ

- `src/theme/` — MUI テーマ・カラーモード（`ColorModeProvider`）
- `src/data/` — リンク・LT実績のデータ
- `src/components/` — `Layout`（ヘッダ/ナビ/フッタ）・`LinkCard`
- `src/pages/` — 各画面
- `src/cli/` — curl 向けの判定・描画・アニメーション
- `functions/` — Cloudflare Pages Functions の入口（`.ts` はすべてルートになるため、テストは `src/cli/` に置く）
- `public/` — 静的アセット（favicon・アイコン・`.well-known/*`・`_redirects` 等）

## デプロイ（Cloudflare Pages）

- Build command: `pnpm run build`
- Output directory: `dist`
- `public/_redirects`（`/* /index.html 200`）で SPA フォールバック。
- `public/_routes.json` で Functions の対象を `/`、`/lt`、`/plain`、`/qr` に限定する。対象パスには `_redirects` が効かない。
- ダッシュボードの Settings > Runtime は Fail open にする（Functions の日次上限を超えてもサイトを表示するため）。
- `dev:cli` の `--compatibility-date` は、ダッシュボードの設定に合わせる。
- `dev:cli` は `OTEL_EXPORTER_OTLP_ENDPOINT` を外して起動する。`OTEL_EXPORTER_OTLP_PROTOCOL=grpc` と併用していると workerd が起動に失敗するため。

## メモ

- 外部画像はホットリンク（自己ホストせず URL 参照）：
  - プロフィール画像 … X のプロフィール画像（`src/data/site.ts` の `PROFILE_IMG`）
  - Blog カードのアイコン … zinntikumugai.com の favicon（`src/data/sections.ts` の `iconImg`）
  - UniPostor スクショ … App Store（mzstatic）の画像（`src/pages/UniPostor.tsx`）
  - PoE のツイート … `react-tweet` によるライブ埋め込み
    自己ホストしたい場合は各画像を `public/` に保存し、参照先を差し替える。
- Google Tag Manager を使う場合は `.env` に `VITE_GTM_ID` を設定する。
