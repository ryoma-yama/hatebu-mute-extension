# はてぶみゅーと

はてなブックマークで、指定したドメイン・キーワードを含む記事を非表示にするFirefox拡張機能（Manifest V3）。

## 機能

- NGドメイン、NGキーワードの登録・削除（ドメインは記事リンクのホスト名で判定し、サブドメインも対象）
- 表示中ページの記事ドメインをワンクリックで追加
- ブロック自体のオン/オフ（再読み込みなしで即時反映）
- 非表示件数をアイコンのバッジに表示
- 設定のエクスポート／インポート（JSON）
- 設定は`browser.storage.sync`に保存され、Firefoxアカウントで端末間同期される
- 保存時に開いているタブへ即座に反映される

## ファイル

- `manifest.json` - 拡張機能の設定
- `content.js` - フィルタリング（コンテンツスクリプト）
- `background.js` - 非表示件数のバッジ表示
- `popup.html` / `popup.js` - 設定UI
- `build.ps1` - パッケージング用スクリプト

## インストール（開発用）

1. Firefoxで`about:debugging`を開く
2. 「This Firefox」→「Load Temporary Add-on...」
3. このフォルダの`manifest.json`を選択

一時インストールはFirefoxの再起動で削除される。恒常的に使う場合はAMOへの登録か自己署名が必要。

## 使い方

ツールバーのアイコンから設定を開き、ドメイン（例: `example.com`）またはキーワードを追加する。

## AMOへのアップデート手順

配布ページ: https://addons.mozilla.org/ja/firefox/addon/hatebu-mute-extension/

1. `manifest.json`の`version`を上げる（同じバージョンは再アップロードできない）。
2. `build.ps1`を実行して`hatebu-mute-extension.zip`を作る。
3. https://addons.mozilla.org/ja/developers/addons を開き、はてぶみゅーとの「新しいバージョンをアップロード」からzipをアップロードする。
4. 検証が通ったら、リリースノートを書いて送信する。審査が終わると自動で公開され、インストール済みのFirefoxにも自動更新される。
5. 名前や説明文の表示は、開発者ハブの「リストを編集」で直す（manifestの`name`/`description`とは別にAMO側にも登録されている）。

ソースコードの提出を求められた場合は、このリポジトリのzipをそのまま提出する（ビルド不要のため）。
