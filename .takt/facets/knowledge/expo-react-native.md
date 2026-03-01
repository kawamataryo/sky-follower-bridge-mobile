# Expo / React Native 開発知識

## Expo Managed Workflow

- `npx expo start` で開発サーバー起動
- `npx expo prebuild` でネイティブプロジェクト生成（通常不要）
- EAS Build でクラウドビルド

## expo-router (ファイルベースルーティング)

```
app/
├── _layout.tsx      # Root Layout (必須)
├── index.tsx        # / (ホーム画面)
├── webview.tsx      # /webview
└── results.tsx      # /results
```

ナビゲーション:
```tsx
import { router } from 'expo-router';
router.push('/webview');
router.replace('/results');
router.back();
```

## react-native-webview パターン

### JS Injection
```tsx
const webViewRef = useRef<WebView>(null);

// ページ読み込み完了時に自動実行
<WebView
  injectedJavaScript={SCRIPT}
  // または明示的に実行
/>

// 任意のタイミングで実行
webViewRef.current?.injectJavaScript(SCRIPT);
```

重要ルール:
- スクリプト末尾に `true;` を付与（Android で undefined エラー回避）
- スクリプトは完全自己完結（外部変数・import 参照不可）
- `window.ReactNativeWebView.postMessage(JSON.stringify(data))` で RN に送信

### メッセージ受信
```tsx
<WebView
  onMessage={(event) => {
    const data = JSON.parse(event.nativeEvent.data);
  }}
/>
```

### Cookie 設定
```tsx
<WebView
  sharedCookiesEnabled={true}      // iOS
  thirdPartyCookiesEnabled={true}  // Android
  incognito={false}                // Cookie 永続化
/>
```

## Zustand (状態管理)

```tsx
import { create } from 'zustand';

interface AuthState {
  client: BskyMobileClient | null;
  isLoggedIn: boolean;
  login: (params: LoginParams) => Promise<void>;
  logout: () => Promise<void>;
}

export const useAuthStore = create<AuthState>((set, get) => ({
  client: null,
  isLoggedIn: false,
  login: async (params) => { /* ... */ },
  logout: async () => { /* ... */ },
}));
```

## NativeWind (TailwindCSS for RN)

```tsx
import { View, Text } from 'react-native';

// className prop でスタイリング
<View className="flex-1 bg-white p-4">
  <Text className="text-lg font-bold text-gray-900">Title</Text>
</View>
```

注意:
- Web の全クラスが使えるわけではない（`grid` 等は非対応）
- `StyleSheet.create` と併用可能

## expo-secure-store

```tsx
import * as SecureStore from 'expo-secure-store';

await SecureStore.setItemAsync('key', 'value');
const value = await SecureStore.getItemAsync('key');
await SecureStore.deleteItemAsync('key');
```

制約: 値の上限 2048 バイト

## FlatList (大量データ表示)

```tsx
<FlatList
  data={users}
  keyExtractor={(item) => item.did}
  renderItem={({ item }) => <UserCard user={item} />}
  ListEmptyComponent={<EmptyState />}
  onEndReached={loadMore}
  onEndReachedThreshold={0.5}
/>
```

ScrollView + map() は大量データで NG。必ず FlatList を使う。

## ポリフィル (Hermes エンジン)

`app/_layout.tsx` の先頭で順序通りにインポート:
```tsx
import 'react-native-get-random-values';  // 1. crypto
import 'react-native-url-polyfill/auto';  // 2. URL
import 'fast-text-encoding';               // 3. TextEncoder
```

## @atproto/api (React Native)

- Bluesky 公式アプリが RN で使用しているため基本互換
- 型は公開 API を使用: `AppBskyActorDefs.ProfileView`
- `searchActors` は `q` パラメータ（`term` は非推奨）
- `persistSession` コールバックでセッション自動更新に対応
