# はてぶみゅーと

はてなブックマークで、指定したドメイン・キーワードを含む記事を非表示にするFirefox拡張機能（Manifest V3）。

## 機能

- NGドメイン、NGキーワードの登録・削除
- ブロック自体のオン/オフ
- 設定は`browser.storage.sync`に保存され、Firefoxアカウントで端末間同期される
- 保存時に開いているタブへ即座に反映される（リストを減らした場合と無効化した場合は再読み込みが必要）

## ファイル

- `manifest.json` - 拡張機能の設定
- `content.js` - フィルタリング（コンテンツスクリプト）
- `popup.html` / `popup.js` - 設定UI
- `build.ps1` - パッケージング用スクリプト

## インストール（開発用）

1. Firefoxで`about:debugging`を開く
2. 「This Firefox」→「Load Temporary Add-on...」
3. このフォルダの`manifest.json`を選択

一時インストールはFirefoxの再起動で削除される。恒常的に使う場合はAMOへの登録か自己署名が必要。

## 使い方

ツールバーのアイコンから設定を開き、ドメイン（例: `example.com`）またはキーワードを追加する。
