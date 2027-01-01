# 更新履歴: 真実か挑戦か パーティーゲーム

このプロジェクトの主な変更点を記録します。

---


## [2.1.59] - 2027-01-01

### 改善・修正
- **DE / EN / NL / JA の翻訳・文言を修正 (`js/lang-ja.js`, `js/app.js`, `index.html`, `regelwerk.html`, `datenschutz.html`, `server.js`):** 表現の統一や日本語の自然な言い回しへの改善、オランダ語の誤字修正（`iemand wilt` → `iemand wil`）、ルーレットやライブ翻訳の説明更新、言語選択表示の **`🇯🇵 Japanese`** 統一を実施しました。
- **日本語フォールバック文言を補完 (`js/app.js`, `index.html`):** スタート画面のライブ統計・ツールチップ、フッターの `Cookie設定`、ランキング、オンラインプレイヤー、フレンド・検索、バッジ、月間／年間ふりかえり、メール確認、誕生日・クリスマスイブ表示、評価アンケート、エモート、テーマ解放、通知、チャット・スタンプ、キッズ待機・翻訳エラーなどの未対応箇所を日本語化しました。
- **言語切替処理の整理 (`js/app.js`):** `changeLanguage()` 内の未使用の `getElementById` 参照5件（`ui-badges-head`, `ui-mini-title`, `ui-mini-desc`, `ui-btn-players`, `ui-btn-players-label`）を削除しました。

### その他
- バージョン **2.1.59** (`package.json`, `server.js`, `index.html`, `changelog.html`, `docs/CHANGELOG*.md`); `?v=2.1.59`; SW **`wop-party-v138`**。

---


## [2.1.58] - 2026-12-31

### 新機能
- **日本語（🇯🇵 Japanese）を追加 (`js/lang-ja.js`, `js/app.js`, `index.html`):** DE・EN・NLに続く第4の公式言語として日本語を追加しました。ログイン画面・ゲームUI・プロフィール・ショップ・設定・ルーレット・全モード・キッズ向けのお題（100%安心・ノンアルコール）・各種メッセージまで日本語で利用できます。
- **キッズライブ翻訳＆音声対応 (`lib/kids-translate.mjs`, `index.html`, `js/app.js`):** 音声入力・読み上げ（`ja-JP`）およびライブ翻訳が日本語にも対応しました。
- **サブページ＆Cookie同意対応 (`js/cookie-consent.js`, `changelog.html`, `durchschnitt.html`, `regelwerk.html`, `impressum.html`, `datenschutz.html`, `server.js`):** 各種ページに日本語切替（`🇯🇵 Japanese`）・`ja-JP` 日付/数値フォーマット・日本語のパスワードリセットメール文面を追加しました。

### その他
- バージョン **2.1.58** (`package.json`, `server.js`, `index.html`, `changelog.html`, `docs/CHANGELOG*.md`); `?v=2.1.58`; SW **`wop-party-v137`**。

---


## [2.1.57] - 2026-12-31

### 改善・修正
- **ラウンド統計のクリアガラス背景 (`css/style.css`):** `#round-stats-modal` の背景が他のパネルと統一され、既存の背景がそのまま透けて見えるようになりました。
- **全モードのルーレットお題を追加 (`js/app.js`):** 全モードで新しく盛り上がるチャレンジを追加しました（通常 **+4**、パーティー・エクストリーム18+ **+6**）。

### その他
- バージョン **2.1.57**; `?v=2.1.57`; SW **`wop-party-v136`**。
