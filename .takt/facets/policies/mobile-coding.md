# モバイルコーディングポリシー

## 既存コード流用ルール

- ブラウザ拡張から流用するファイルは MOBILE_PLAN.md Section 6 の流用マップに従う
- 流用時は以下を必ず除去:
  - `chrome.*`, `browser.*` API 呼び出し
  - `process.env.PLASMO_*` 環境変数参照
  - `~` パスエイリアス（Plasmo 固有）
  - `localStorage`, `sessionStorage` 直接利用
  - `@atproto/api/dist/...` 内部パスインポート → `AppBskyActorDefs.*` 等に変更
- `chrome.i18n` は直接文字列 or i18n ライブラリに置換

## WebView スクリプトルール

- WebView 注入 JS は完全自己完結。外部変数・モジュール参照禁止
- スクリプト末尾に必ず `true;` を付与
- `window.ReactNativeWebView.postMessage()` で送信するデータは型定義済みの構造のみ
- WebView 内 JS にトークン・パスワード等のセンシティブ情報を渡さない

## ストレージルール

- 認証情報は必ず `expo-secure-store` に保存（AsyncStorage 禁止）
- 2048 バイト上限のため、JWT は分割保存（access / refresh / meta の 3 キー）
- セッション復元失敗時は SecureStore をクリアしてログイン画面に戻す

## React Native ルール

- 大量リストは `FlatList` 必須（`ScrollView` + map 禁止）
- スタイリングは NativeWind (`className`) を使用
- ナビゲーションは `expo-router` の API (`router.push` 等) を使用
- ポリフィルのインポート順序を守る（crypto → URL → TextEncoder）

## API ルール

- `@atproto/api` の `searchActors` は `q` パラメータを使用（`term` は非推奨）
- API コール間に wait を挿入（100-200ms）
- 一括フォロー時はレートリミット対策（指数バックオフ、30人ごとのクールダウン）
- エラー時は Section 8 のエラーハンドリング戦略に従う
