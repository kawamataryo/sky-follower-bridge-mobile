# Sky Follower Bridge Mobile - 開発計画書

## 1. 概要

Sky Follower Bridge のモバイル版を React Native (Expo) で開発する。
X (Twitter) のフォロー一覧から Bluesky ユーザーを検索し、一括フォローできるアプリ。

### 核心フロー

```
1. Bluesky 認証 (App Password)
2. WebView で X にログイン
3. X の Following ページを WebView で表示
4. WebView 内の DOM からユーザーデータを抽出 (JS Injection)
5. 抽出データで Bluesky ユーザーを検索・マッチング (重複排除付き)
6. 結果一覧を表示 (フィルター付き)
7. 個別 / 一括フォロー
```

> **リポジトリ構成**:
> - 既存 (ブラウザ拡張): `/Users/ryokawamata/ghq/github.com/kawamataryo/sky-follower-bridge` (Plasmo)
> - 本リポジトリ (モバイルアプリ): `/Users/ryokawamata/ghq/github.com/kawamataryo/sky-follower-bridge-mobile` (Expo)
>
> **コード共有方針**:
> - 共通ロジック (`bskyHelpers.ts`, `searchBskyUsers.ts`, `types.ts` 等) は**コピーして利用**
> - コピー時に以下を変更: Plasmo 依存の除去、`chrome.i18n` 除去、インポートパス修正
> - 将来的に npm パッケージ or Monorepo (Turborepo) で共有パッケージ化を検討
> - ブラウザ拡張側のロジック変更はモバイル側にも手動で反映する必要がある（初期）

---

## 2. 技術スタック

| カテゴリ | 技術 | 理由 |
|---------|------|------|
| フレームワーク | **Expo SDK 53+** (Managed Workflow) | New Architecture デフォルト対応、開発効率、EAS Build 対応 |
| 言語 | **TypeScript** | 既存コードベースとの一貫性 |
| WebView | **react-native-webview** | JS Injection / postMessage でDOM操作可能 |
| Bluesky API | **@atproto/api** | 既存プロジェクトと同じ SDK、App Password 認証対応 |
| セキュアストレージ | **expo-secure-store** | 認証情報の安全な保存 |
| 状態管理 | **Zustand** | 軽量、シンプル、React Native 互換 |
| UI | **NativeWind (TailwindCSS)** | 既存プロジェクトの Tailwind スタイルに近い |
| ナビゲーション | **expo-router** | ファイルベースルーティング |
| 文字列類似度 | **jaro-winkler** | 既存プロジェクトと同じマッチングロジック |

---

## 3. アーキテクチャ設計

### 3.1 ディレクトリ構成

```
sky-follower-bridge-mobile/
├── app/                          # expo-router ページ
│   ├── _layout.tsx               # Root Layout
│   ├── index.tsx                 # ログイン画面
│   ├── webview.tsx               # X WebView 画面
│   └── results.tsx               # 検索結果一覧画面
├── src/
│   ├── components/
│   │   ├── LoginForm.tsx         # Bluesky ログインフォーム
│   │   ├── UserCard.tsx          # Bsky ユーザーカード
│   │   ├── UserList.tsx          # ユーザー一覧
│   │   ├── FilterBar.tsx         # フィルターバー
│   │   └── BulkActionBar.tsx     # 一括アクションバー
│   ├── lib/
│   │   ├── bskyClient.ts         # Bluesky API クライアント (既存流用)
│   │   ├── bskyHelpers.ts        # ユーザーマッチング (既存流用)
│   │   ├── searchBskyUsers.ts    # 検索ロジック (既存流用)
│   │   ├── constants.ts          # 定数 (既存流用)
│   │   ├── webviewScripts.ts     # WebView 注入 JS スクリプト
│   │   └── utils.ts              # ユーティリティ
│   ├── stores/
│   │   ├── authStore.ts          # 認証状態管理
│   │   └── usersStore.ts         # 検出ユーザー管理
│   └── types/
│       └── index.ts              # 型定義 (既存流用)
├── app.json
├── package.json
└── tsconfig.json
```

### 3.2 データフロー

```
┌─────────────────────────────────────────────────────┐
│                    React Native App                  │
│                                                      │
│  ┌──────────┐    ┌──────────────┐    ┌───────────┐  │
│  │ Login    │───→│  X WebView   │───→│ Results   │  │
│  │ Screen   │    │  Screen      │    │ Screen    │  │
│  └──────────┘    └──────┬───────┘    └─────┬─────┘  │
│       │                 │                  │         │
│       │          ┌──────┴───────┐          │         │
│       │          │ JS Injection │          │         │
│       │          │ (DOM Scrape) │          │         │
│       │          └──────┬───────┘          │         │
│       │                 │                  │         │
│       ▼                 ▼                  ▼         │
│  ┌──────────────────────────────────────────────┐   │
│  │              Zustand Store                    │   │
│  │  - auth (session, credentials)                │   │
│  │  - users (detected bsky users)                │   │
│  └──────────────────┬───────────────────────────┘   │
│                     │                                │
│                     ▼                                │
│  ┌──────────────────────────────────────────────┐   │
│  │         @atproto/api (BskyClient)             │   │
│  │  - searchActors()                             │   │
│  │  - follow() / deleteFollow()                  │   │
│  └──────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────┘
```

---

## 4. 画面設計

### 4.1 ログイン画面 (`app/index.tsx`)

- Bluesky ハンドル (or email) 入力フィールド
- App Password 入力フィールド
- 2FA トークン入力 (オプション表示)
- ログインボタン
- カスタム PDS サーバー設定 (オプション)

**既存コード流用**: `BskyClient.createAgent()` のロジックをそのまま使用

### 4.2 X WebView 画面 (`app/webview.tsx`)

- WebView で `https://x.com/following` を表示
- ユーザーが X にログイン
- ログイン後、Following ページで「スキャン開始」ボタンを表示
- JS Injection でユーザーデータを抽出
- 抽出データを `postMessage` で React Native に送信

### 4.3 結果一覧画面 (`app/results.tsx`)

- 検出された Bluesky ユーザーのリスト (FlatList)
- 各ユーザーカード: アバター、表示名、ハンドル、説明文、フォローボタン
- フィルターバー (マッチタイプ: handle / display_name / description)
- 一括フォローボタン
- 進捗表示 (スキャン中)

---

## 5. 核心実装の詳細設計

### 5.1 Bluesky 認証 (App Password)

既存の `BskyClient` クラスをほぼそのまま利用可能。変更点:

```typescript
// 既存コードの差分
// 1. Plasmo Storage → expo-secure-store に変更
// 2. process.env.PLASMO_PUBLIC_BSKY_DOMAIN → app.json の extra に移行
// 3. セッション永続化を SecureStore で実装

import * as SecureStore from 'expo-secure-store';
import { AtpAgent } from '@atproto/api';
import type { AppBskyActorDefs } from '@atproto/api'; // ⚠️ dist/ パスではなく公開 API を使用

// ⚠️ expo-secure-store は値の上限が 2048 バイト。JWT は 1000+ バイトのため分割保存が必須
async function saveSession(session: any, service: string) {
  await SecureStore.setItemAsync('bsky_session_access', session.accessJwt);
  await SecureStore.setItemAsync('bsky_session_refresh', session.refreshJwt);
  await SecureStore.setItemAsync('bsky_session_meta', JSON.stringify({
    did: session.did, handle: session.handle, email: session.email, service,
  }));
}

async function clearSession() {
  await SecureStore.deleteItemAsync('bsky_session_access');
  await SecureStore.deleteItemAsync('bsky_session_refresh');
  await SecureStore.deleteItemAsync('bsky_session_meta');
}

export class BskyMobileClient {
  agent: AtpAgent;

  static async createAgent(params: {
    identifier: string;
    password: string;
    service?: string;
    authFactorToken?: string;
  }) {
    const client = new BskyMobileClient();
    client.agent = new AtpAgent({
      service: params.service || 'https://bsky.social',
      persistSession: async (_evt, session) => {
        // ⚠️ セッションリフレッシュ時にも再保存する (W-1 対策)
        if (session) {
          await saveSession(session, params.service || 'https://bsky.social');
        }
      },
    });
    await client.agent.login({
      identifier: params.identifier,
      password: params.password,
      ...(params.authFactorToken && { authFactorToken: params.authFactorToken }),
    });
    await saveSession(client.agent.session, params.service || 'https://bsky.social');
    return client;
  }

  // セッション復元 (アプリ起動時)
  static async restoreSession(): Promise<BskyMobileClient | null> {
    const meta = await SecureStore.getItemAsync('bsky_session_meta');
    const access = await SecureStore.getItemAsync('bsky_session_access');
    const refresh = await SecureStore.getItemAsync('bsky_session_refresh');
    if (!meta || !access || !refresh) return null;
    try {
      const { did, handle, email, service } = JSON.parse(meta);
      const session = { did, handle, email, accessJwt: access, refreshJwt: refresh };
      const client = new BskyMobileClient();
      client.agent = new AtpAgent({
        service: service || 'https://bsky.social',
        persistSession: async (_evt, newSession) => {
          if (newSession) {
            await saveSession(newSession, service || 'https://bsky.social');
          }
        },
      });
      await client.agent.resumeSession(session);
      return client;
    } catch {
      await clearSession();
      return null; // セッション期限切れ → 再ログインが必要
    }
  }

  public searchUser = async ({ term, limit }: { term: string; limit: number }) => {
    const result = await this.agent.searchActors({
      q: term,  // ⚠️ 既存コードは 'term' を使用しているが、非推奨。'q' に変更必須
      limit,
    });
    return result.data.actors;
  };

  public follow = async (subjectDid: string) => {
    return await this.agent.follow(subjectDid);
  };

  public unfollow = async (followUri: string) => {
    return await this.agent.deleteFollow(followUri);
  };
}
```

### 5.2 WebView 通信プロトコル (型定義)

```typescript
// src/types/webview.ts — WebView ↔ React Native 間のメッセージ型

import type { CrawledUserInfo } from './index';

export type WebViewMessage =
  | {
      type: 'USERS_EXTRACTED';
      data: CrawledUserInfo[];
      totalExtracted: number;
      hasMore: boolean;
    }
  | {
      type: 'LOGIN_STATUS';
      isLoggedIn: boolean;
      isFollowingPage: boolean;
      currentUrl: string;
    }
  | {
      type: 'SCROLL_END';
    }
  | {
      type: 'ERROR';
      message: string;
    };

// React Native 側でのパース
export const parseWebViewMessage = (data: string): WebViewMessage => {
  return JSON.parse(data) as WebViewMessage;
};
```

### 5.3 WebView での X ユーザーデータ抽出

既存の `XService.extractUserData()` の DOM 操作ロジックを WebView 用 JS に変換:

```typescript
// src/lib/webviewScripts.ts

export const EXTRACT_USERS_SCRIPT = `
(function() {
  const BSKY_DOMAIN = 'bsky.social';

  // 既に抽出済みのユーザーを追跡 (重複防止)
  if (!window.__sfb_extracted) window.__sfb_extracted = new Set();

  const userCells = document.querySelectorAll(
    '[data-testid="primaryColumn"] [data-testid="UserCell"]'
  );

  const users = [];
  for (const userCell of userCells) {
    const anchors = Array.from(userCell.querySelectorAll('a'));
    const [avatarEl, displayNameEl] = anchors;
    const accountName = avatarEl?.getAttribute('href')?.replace('/', '') || '';

    // 既に抽出済みならスキップ
    if (!accountName || window.__sfb_extracted.has(accountName)) continue;
    window.__sfb_extracted.add(accountName);

    const displayName = displayNameEl?.textContent || '';

    const bskyHandleInDescription =
      userCell.textContent?.match(new RegExp('([^/\\\\s]+\\\\.' + BSKY_DOMAIN + ')'))?.[1] ||
      userCell.textContent?.match(/bsky\\.app\\/profile\\/([^/\\s]+)…?/)?.[1]?.replace('…', '') ||
      '';

    const originalAvatar = userCell
      .querySelector('[data-testid^="UserAvatar-Container"]')
      ?.querySelector('img')
      ?.getAttribute('src') || '';

    users.push({
      accountName,
      displayName,
      accountNameRemoveUnderscore: accountName.replaceAll('_', ''),
      accountNameReplaceUnderscore: accountName.replaceAll('_', '-'),
      bskyHandleInDescription,
      originalAvatar,
      originalAvatarDataUrl: '',
      originalProfileLink: 'https://x.com/' + accountName,
    });
  }

  window.ReactNativeWebView.postMessage(JSON.stringify({
    type: 'USERS_EXTRACTED',
    data: users,
    totalExtracted: window.__sfb_extracted.size,
    hasMore: document.documentElement.scrollHeight > document.documentElement.scrollTop + window.innerHeight,
  }));

  // スクロールして追加ユーザーを読み込む
  document.documentElement.scrollTop += window.innerHeight;
  true;
})();
`;

// ⚠️ X は SPA のため pushState 遷移を onNavigationStateChange で検出できない。
// setInterval で定期的に URL 変化を監視する (W-6 対策)
export const CHECK_LOGIN_STATUS_SCRIPT = `
(function() {
  let lastUrl = '';
  function checkStatus() {
    if (window.location.href === lastUrl) return;
    lastUrl = window.location.href;
    const isLoggedIn = !!document.querySelector('[data-testid="primaryColumn"]');
    const isFollowingPage = window.location.href.match(
      /https:\\/\\/(twitter|x)\\.com\\/[^/]+\\/(verified_follow|follow)/
    );
    window.ReactNativeWebView.postMessage(JSON.stringify({
      type: 'LOGIN_STATUS',
      isLoggedIn,
      isFollowingPage: !!isFollowingPage,
      currentUrl: window.location.href,
    }));
  }
  checkStatus();
  setInterval(checkStatus, 1500);
  true;
})();
`;
```

### 5.4 WebView コンポーネント実装

```typescript
// app/webview.tsx の核心部分

import { WebView } from 'react-native-webview';

export default function WebViewScreen() {
  const webViewRef = useRef<WebView>(null);
  const [isScanning, setIsScanning] = useState(false);
  const { addUsers } = useUsersStore();

  const handleMessage = useCallback((event: WebViewMessageEvent) => {
    const message = JSON.parse(event.nativeEvent.data);

    switch (message.type) {
      case 'LOGIN_STATUS':
        if (message.isLoggedIn && message.isFollowingPage) {
          setCanStartScan(true);
        }
        break;

      case 'USERS_EXTRACTED':
        // 新しいユーザーデータを処理
        processExtractedUsers(message.data);
        if (message.hasMore && isScanning) {
          // 2秒後に次のバッチを抽出
          setTimeout(() => {
            webViewRef.current?.injectJavaScript(EXTRACT_USERS_SCRIPT);
          }, 2000);
        }
        break;
    }
  }, [isScanning]);

  const startScan = () => {
    setIsScanning(true);
    webViewRef.current?.injectJavaScript(EXTRACT_USERS_SCRIPT);
  };

  return (
    <View style={{ flex: 1 }}>
      <WebView
        ref={webViewRef}
        source={{ uri: 'https://x.com' }}
        onMessage={handleMessage}
        injectedJavaScript={CHECK_LOGIN_STATUS_SCRIPT}
        onNavigationStateChange={(navState) => {
          // URL変更時にログイン状態をチェック
          webViewRef.current?.injectJavaScript(CHECK_LOGIN_STATUS_SCRIPT);
        }}
        userAgent="Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X)..."
        sharedCookiesEnabled={true}
        thirdPartyCookiesEnabled={true}
      />
      {canStartScan && (
        <FloatingButton onPress={startScan} title="スキャン開始" />
      )}
    </View>
  );
}
```

### 5.5 ユーザーマッチングロジック (既存流用)

以下のファイルは **ほぼそのまま流用可能**:

| 既存ファイル | 変更点 |
|---|---|
| `src/lib/bskyHelpers.ts` | `ProfileView` のインポートパスを `AppBskyActorDefs.ProfileView` に変更 |
| `src/lib/searchBskyUsers.ts` | `BskyServiceWorkerClient` → `BskyMobileClient` に差し替え、`debugLog` を `console.log` ベースに置換 |
| `src/types.ts` | `CrawledUserInfo`, `BskyUser`, `MatchType`, `FilterValue` をそのまま流用 |

> **アバター類似度比較**: MVP では除外する。`BskyUser.avatarSimilarityScore` は固定値 `0` を設定し、
> `AVATAR_NOT_SIMILAR` フィルターは非表示にする。将来の拡張 (Section 10) で対応。

### 5.6 一括フォロー

```typescript
// src/stores/usersStore.ts

interface UsersState {
  detectedUsers: BskyUser[];
  selectedUsers: Set<string>; // did set
  followAll: () => Promise<void>;
  followUser: (did: string) => Promise<void>;
}

export const useUsersStore = create<UsersState>((set, get) => ({
  detectedUsers: [],
  selectedUsers: new Set(),

  followAll: async () => {
    const { detectedUsers } = get();
    const unfollowed = detectedUsers.filter(u => !u.isFollowing);
    for (let i = 0; i < unfollowed.length; i++) {
      try {
        await get().followUser(unfollowed[i].did);
      } catch (error) {
        if (isRateLimitError(error)) {
          // 指数バックオフ
          const waitTime = Math.min(30000, 1000 * Math.pow(2, Math.floor(i / 50)));
          await new Promise(r => setTimeout(r, waitTime));
          i--; // リトライ
          continue;
        }
        throw error;
      }
      // 30人ごとに長めのクールダウン
      const wait = i % 30 === 0 && i > 0 ? 2000 : 300;
      await new Promise(r => setTimeout(r, wait));
    }
  },

  followUser: async (did: string) => {
    const client = useAuthStore.getState().client;
    await client.follow(did);
    set(state => ({
      detectedUsers: state.detectedUsers.map(u =>
        u.did === did ? { ...u, isFollowing: true } : u
      ),
    }));
  },
}));
```

---

## 6. 既存コードの流用マップ

| 既存ファイル | モバイル版での利用 | 変更度 |
|---|---|---|
| `src/lib/bskyClient.ts` | 認証・API操作のコア | 小〜中 (ストレージ層の差し替え、`searchActors` の `term` → `q` パラメータ修正、`persistSession` での SecureStore 再保存、カスタムPDS URL の保存・復元) |
| `src/lib/bskyHelpers.ts` | ユーザーマッチングロジック | 小 (`ProfileView` のインポートパスを `@atproto/api/dist/...` → `AppBskyActorDefs.ProfileView` に変更) |
| `src/lib/searchBskyUsers.ts` | 検索フロー | 小〜中 (`BskyServiceWorkerClient` → `BskyMobileClient` に差し替え、パスエイリアス `~` → Expo用に設定、`debugLog` の `consola` RN対応確認) |
| `src/types.ts` | 型定義 (`CrawledUserInfo`, `BskyUser`, `MatchType`, `FilterValue`) | なし (`IService` はモバイル版では不使用。`HTMLElement` 依存のためWebView側JSで代替) |
| `src/lib/constants.ts` | 定数 (マッチタイプ、フィルタータイプ等) | 中 (`chrome.i18n` → i18n ライブラリ or 直接文字列に置換、`FILTER_TYPE_LABEL_AND_COLOR` の i18n 依存を除去) |
| `src/services/xService.ts` | DOM 抽出ロジック → JS Injection スクリプトに変換 | 中 |
| `src/components/UserCard.tsx` | UIの参考 | 大 (React Native UI に書き直し) |
| `src/hooks/useRetrieveBskyUsers.ts` | スキャンループのロジック参考 | 大 (WebView ベースに書き直し) |

---

## 7. 技術的リスクと対策

### 7.1 X (Twitter) の WebView 制限 [CRITICAL]

**リスク**: X が WebView からのアクセスを積極的にブロックする可能性が高い。X は WebView を検出してネイティブアプリへのリダイレクトを強制したり、JS 環境のフィンガープリンティング（`navigator` プロパティ、WebGL 等）で WebView を検知する実績がある。`userAgent` の偽装だけでは不十分な場合がある。

**対策 (段階的)**:
1. **第1段階**: `applicationNameForUserAgent` でデフォルト UA を維持しつつ試行
2. **第2段階**: `userAgent` をデスクトップブラウザに設定して PC 版を強制表示
3. **第3段階**: `sharedCookiesEnabled` / `thirdPartyCookiesEnabled` を有効化
4. **第4段階 (フォールバック)**: システムブラウザ (`expo-web-browser`) で X にログインし、Cookie を WebView に転送


### 7.2 DOM 構造の変更

**リスク**: X の DOM 構造 (`data-testid="UserCell"` 等) が変更される可能性

**対策**:
- 既存の拡張機能と同じセレクターを使用（メンテナンスは1箇所）
- セレクターを設定ファイルに切り出してリモート更新可能にする (将来)

### 7.3 @atproto/api の React Native 互換性

**リスク**: Node.js 依存のポリフィルが必要な可能性

**対策**:
- Bluesky 公式アプリが React Native で `@atproto/api` を使用しているため、基本的に互換性あり
- 必要に応じて `react-native-get-random-values`, `text-encoding` ポリフィルを追加
- Expo の New Architecture は Web API の互換性が高い

### 7.4 レートリミット

**リスク**: Bluesky API のレートリミットに到達

**対策**:
- 既存と同様に API コール間に wait を挿入 (100-200ms)
- 一括フォロー時はより長い間隔を設定
- エラーハンドリングでリトライロジックを実装

### 7.5 X モバイル版 DOM 差異

**リスク**: X のモバイル版ページは PC 版と異なる DOM 構造やレスポンシブ表示になる可能性がある

**対策**:
- `userAgent` をデスクトップブラウザに設定してPC版を強制表示する手法も検討
- モバイル版 DOM で `data-testid="UserCell"` が存在するか事前検証
- 必要に応じてモバイル版用のセレクターセットを用意

### 7.6 大量ユーザーのメモリ管理

**リスク**: フォロー数が数千人のユーザーの場合、WebView 内の DOM + React Native 側のステートで大量メモリを消費

**対策**:
- WebView 側で抽出済みユーザーを `Set` で管理し重複排除
- React Native 側は FlatList で仮想化レンダリング
- バッチ処理（100人ずつ等）でメモリ消費を分散

### 7.7 アプリストア審査

**リスク**: WebView を使ったスクレイピングがストア審査で問題になる可能性

**対策**:
- 初期は TestFlight (iOS) / APK 直接配布 (Android) で提供
- ストア申請時は「ユーザー自身のデータの移行ツール」として申請
- 個人利用向けの EAS Build での配布も検討

---

## 8. エラーハンドリング戦略

| エラー種別 | 検出方法 | 対応 |
|---|---|---|
| 認証切れ (401) | `agent.resumeSession()` 失敗 | SecureStore クリア → ログイン画面にリダイレクト |
| レートリミット (429) | レスポンスヘッダー / エラーメッセージ | ユーザーに通知 + 指数バックオフで自動リトライ |
| ネットワーク接続断 | `NetInfo` (expo) | オフライン表示 + 再接続時に自動再開 |
| WebView 通信エラー | `postMessage` のタイムアウト | 3回リトライ後にユーザーに通知 |
| X WebView ブロック | ログイン画面から遷移しない / DOM セレクター不一致 | ユーザーに通知 + userAgent 変更のリトライ |
| Bluesky API サーバーエラー (5xx) | レスポンスステータス | リトライ (最大3回、指数バックオフ) |

---

## 9. 開発フェーズ

### Phase 1: 基盤構築
> 参照: Section 2 (技術スタック), Section 3.1 (ディレクトリ構成), Section 11 (ポリフィル・Expo設定)

- [ ] Expo プロジェクト初期化 (`npx create-expo-app@latest . --template blank-typescript`)
- [ ] 必要パッケージインストール (react-native-webview, @atproto/api, zustand, nativewind, expo-secure-store, expo-router, jaro-winkler)
- [ ] ポリフィル設定・動作検証 (`react-native-get-random-values`, `react-native-url-polyfill`, `fast-text-encoding`)
- [ ] `@atproto/api` が React Native で正常にインポート・動作するか検証
- [ ] プロジェクト構成・ナビゲーション設定 (Section 3.1 のディレクトリ構成に従う)
- [ ] 既存コードから流用ファイルをコピー・調整 (Section 6 の流用マップに従う。`chrome.i18n` 依存・`~` パスエイリアスを除去)

### Phase 2: Bluesky 認証
> 参照: Section 5.1 (BskyMobileClient 実装サンプル)
> 既存コード: `sky-follower-bridge/src/lib/bskyClient.ts`

- [ ] ログイン画面 UI (Section 4.1)
- [ ] `BskyMobileClient` 実装 (既存 `BskyClient` ベース、Section 5.1 のコードを参照)
- [ ] SecureStore でセッション永続化 (2048バイト制限のため3キー分割)
- [ ] 2FA 対応
- [ ] ログイン状態復元

### Phase 3: X 連携 ← 最もリスクが高いフェーズ
> 参照: Section 5.2 (WebView通信プロトコル), Section 5.3 (DOM抽出スクリプト), Section 5.4 (WebViewコンポーネント)
> 既存コード: `sky-follower-bridge/src/services/xService.ts`

**3a. WebView 検証 — Gate判定**
- [ ] **X がモバイル WebView でブロックされないか検証 (userAgent 調整)** ← 最優先
- [ ] X のモバイル版 DOM 構造で `data-testid="UserCell"` が利用可能か検証
- [ ] iOS / Android 両プラットフォームでの WebView 挙動差異テスト

**3b. WebView フロー実装**
- [ ] WebView 画面実装 (Section 5.4)
- [ ] X ログイン検出スクリプト (Section 5.3 の `CHECK_LOGIN_STATUS_SCRIPT`)
- [ ] DOM スクレイピング JS Injection スクリプト (Section 5.3 の `EXTRACT_USERS_SCRIPT`)
- [ ] postMessage 通信の実装 (Section 5.2 の型定義に従う)
- [ ] 自動スクロール・連続スキャン
- [ ] スキャン開始/停止 UI

### Phase 4: 検索・マッチング
> 参照: Section 5.5 (流用ファイル一覧), Section 6 (流用マップ)
> 既存コード: `sky-follower-bridge/src/lib/searchBskyUsers.ts`, `sky-follower-bridge/src/lib/bskyHelpers.ts`

- [ ] `searchBskyUsers` ロジック移植 (`BskyServiceWorkerClient` → `BskyMobileClient` に差し替え)
- [ ] `isSimilarUser` マッチング移植
- [ ] WebView 抽出データ → Bluesky 検索パイプライン

### Phase 5: 結果表示・フォロー
> 参照: Section 4.3 (画面設計), Section 5.6 (一括フォロー実装)
> 既存コード: `sky-follower-bridge/src/components/UserCard.tsx` (UI参考)

- [ ] 結果一覧 UI (FlatList)
- [ ] ユーザーカード コンポーネント
- [ ] 個別フォロー/アンフォロー
- [ ] 一括フォロー (Section 5.6 のレートリミット対策付き)
- [ ] フィルター機能 (マッチタイプ別)

### Phase 6: テスト・仕上げ
> 参照: Section 7 (リスク対策), Section 8 (エラーハンドリング戦略)

- [ ] 既存ユニットテストの移植 (`bskyHelpers.test.ts`, `searchBskyUsers.test.ts` 等)
- [ ] エラーハンドリング実装 (Section 8 の戦略に従う)
- [ ] ローディング状態・プログレス表示
- [ ] レートリミット対応 (指数バックオフ)
- [ ] セッション復元フロー (アプリ起動時の自動ログイン)
- [ ] EAS Build 設定
- [ ] 動作テスト (iOS / Android 実機)

> Phase 3 (X連携) が最もリスクが高く、X のWebView対策次第で大きく変動する。
> Phase 3a で早期にリスクを確認する。

---

## 10. 将来の拡張

- Threads / Instagram / TikTok / Facebook 対応
- ブロック / リストインポート機能
- アバター類似度比較
- Push 通知 (新しいフォロー候補検出)
- App Store / Google Play Store 公開
- **Monorepo 化**: 共有ロジック (`bskyHelpers`, `searchBskyUsers`, `types`) をパッケージ化し、ブラウザ拡張版とモバイル版で共有 (Turborepo 等)

---

## 11. 補足: 重要な技術的詳細

### WebView Cookie 管理

```typescript
// WebView の Cookie 設定
<WebView
  sharedCookiesEnabled={true}      // iOS: システムの Cookie を共有
  thirdPartyCookiesEnabled={true}  // Android: サードパーティ Cookie を許可
  incognito={false}                // Cookie を永続化
/>
```

### @atproto/api React Native ポリフィル

```typescript
// app/_layout.tsx の先頭で (順序重要)
import 'react-native-get-random-values'; // crypto.getRandomValues polyfill
import 'react-native-url-polyfill/auto'; // URL polyfill
import 'fast-text-encoding';              // TextEncoder/TextDecoder polyfill
```

> **注**: Bluesky 公式アプリの実装を参考に、Hermes エンジンで不足する API のポリフィルを追加。
> 詳細: https://github.com/bluesky-social/atproto/issues/743

### Expo 設定

```json
// app.json
{
  "expo": {
    "name": "Sky Follower Bridge",
    "slug": "sky-follower-bridge-mobile",
    "scheme": "sky-follower-bridge",
    "plugins": [
      "expo-router",
      "expo-secure-store"
    ],
    "extra": {
      "bskyDomain": "bsky.social"
    }
  }
}
```

---
