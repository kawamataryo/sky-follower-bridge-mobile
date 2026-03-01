# Sky Follower Bridge Mobile - プロジェクト知識

## プロジェクト概要

X (Twitter) のフォロー一覧から Bluesky ユーザーを検索し、一括フォローできる React Native (Expo) モバイルアプリ。
既存のブラウザ拡張機能 Sky Follower Bridge のモバイル版。

## 核心フロー

```
1. Bluesky 認証 (App Password)
2. WebView で X にログイン
3. X の Following ページを WebView で表示
4. WebView 内の DOM からユーザーデータを抽出 (JS Injection)
5. 抽出データで Bluesky ユーザーを検索・マッチング (重複排除付き)
6. 結果一覧を表示 (フィルター付き)
7. 個別 / 一括フォロー
```

## 技術スタック

| カテゴリ | 技術 |
|---------|------|
| フレームワーク | Expo SDK 53+ (Managed Workflow) |
| 言語 | TypeScript |
| WebView | react-native-webview |
| Bluesky API | @atproto/api |
| セキュアストレージ | expo-secure-store |
| 状態管理 | Zustand |
| UI | NativeWind (TailwindCSS) |
| ナビゲーション | expo-router |
| 文字列類似度 | jaro-winkler |

## ディレクトリ構成

```
sky-follower-bridge-mobile/
├── app/                          # expo-router ページ
│   ├── _layout.tsx               # Root Layout (ポリフィル読込)
│   ├── index.tsx                 # ログイン画面
│   ├── webview.tsx               # X WebView 画面
│   └── results.tsx               # 検索結果一覧画面
├── src/
│   ├── components/               # UI コンポーネント
│   ├── lib/                      # ビジネスロジック
│   │   ├── bskyClient.ts         # Bluesky API クライアント
│   │   ├── bskyHelpers.ts        # ユーザーマッチング
│   │   ├── searchBskyUsers.ts    # 検索ロジック
│   │   ├── webviewScripts.ts     # WebView 注入 JS
│   │   └── constants.ts          # 定数
│   ├── stores/                   # Zustand ストア
│   │   ├── authStore.ts          # 認証状態
│   │   └── usersStore.ts         # 検出ユーザー
│   └── types/                    # 型定義
```

## データフロー

```
Login Screen → X WebView Screen → Results Screen
     │                │                  │
     │          JS Injection             │
     │          (DOM Scrape)             │
     │                │                  │
     ▼                ▼                  ▼
              Zustand Store
    - auth (session, credentials)
    - users (detected bsky users)
                  │
                  ▼
         @atproto/api (BskyClient)
    - searchActors() / follow() / deleteFollow()
```

## 既存コード流用マップ

| 既存ファイル | 変更度 | 主な変更点 |
|---|---|---|
| bskyClient.ts | 小〜中 | ストレージ層 → expo-secure-store、`term` → `q` |
| bskyHelpers.ts | 小 | `ProfileView` インポートパス変更 |
| searchBskyUsers.ts | 小〜中 | Client 差し替え、パスエイリアス修正 |
| types.ts | なし | そのまま流用 |
| constants.ts | 中 | `chrome.i18n` 除去 |
| xService.ts | 中 | DOM ロジック → WebView JS Injection に変換 |

既存コード参照先: `/Users/ryokawamata/ghq/github.com/kawamataryo/sky-follower-bridge`

## プラットフォーム固有の制約

- **expo-secure-store**: 値の上限 2048 バイト。JWT は分割保存が必須
- **Hermes エンジン**: ポリフィル必要 (crypto, URL, TextEncoder)
- **WebView**: postMessage は JSON 文字列のみ、injectJavaScript 末尾に `true;` 必須
- **X の WebView 検出**: userAgent 偽装、Cookie 設定が必要な可能性あり

## 開発フェーズ

1. **Phase 1**: 基盤構築（Expo 初期化、パッケージ、ポリフィル）
2. **Phase 2**: Bluesky 認証（ログイン画面、SecureStore 永続化）
3. **Phase 3**: X 連携（WebView、JS Injection）← 最高リスク
4. **Phase 4**: 検索・マッチング（既存ロジック移植）
5. **Phase 5**: 結果表示・フォロー（UI、一括操作）
6. **Phase 6**: テスト・仕上げ（エラーハンドリング、EAS Build）
