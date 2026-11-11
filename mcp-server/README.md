# ChatGPT 連携 MCP サーバー（サブスク内で画像生成）

ChatGPT に **このリポジトリの RPG 設定資料** を MCP 経由で読ませ、
**ChatGPT 自身の画像生成機能（サブスクの範囲内）** でキャラ・場所の画像を作るための仕組みです。

- OpenAI API キーは使いません（API の従量課金は発生しません）
- 画像を生成するのは ChatGPT 側です。このサーバーは「設定資料を渡す」「プロンプトを組み立てる」「画像を保存する」役です

```
 ChatGPT（サブスク）                     このPC
 ┌──────────────────┐   MCP (HTTPS)   ┌─────────────────────────┐
 │ 会話 + 画像生成   │ ─────────────▶ │ mcp-server (server.js)  │
 │                  │ ◀───────────── │  settings/*.md を読む     │
 └──────────────────┘                 │  assets/generated/ に保存 │
                                      └─────────────────────────┘
```

## ツール一覧

| ツール | 内容 |
|---|---|
| `list_settings` | 設定資料の一覧（id とタイトル） |
| `search` / `fetch` | 設定資料の検索 / 本文の取得 |
| `build_image_prompt` | 画風ガイド＋指定キャラ・場所の「画像生成用」セクションからプロンプトを作成。ChatGPT はそれで画像を生成 |
| `save_image` | 画像を `assets/generated/` に保存（プロンプトも `.prompt.txt` で保存） |

## セットアップ

必要なもの: Node.js 18 以上、ChatGPT の有料プラン（開発者モードでカスタムコネクタを追加できるプラン）

### 1. サーバーを起動

```bash
cd mcp-server
npm install
MCP_TOKEN=$(openssl rand -hex 16) npm start
# → 表示された MCP_TOKEN の値を控えておく（例: echo $MCP_TOKEN）
```

`MCP_TOKEN` は URL に入れる合言葉です。インターネットに公開するので **必ず設定** してください。

### 2. HTTPS で公開する（トンネル）

ChatGPT はクラウドから接続してくるので、ローカルのサーバーを HTTPS の URL で公開します。
例（Cloudflare Tunnel、アカウント不要のお試し版）:

```bash
cloudflared tunnel --url http://localhost:8787
# → https://xxxx.trycloudflare.com が表示される
```

ngrok なら `ngrok http 8787` でも同じです。

### 3. ChatGPT に登録

1. ChatGPT（Web 版）の **設定 → アプリとコネクタ（Apps & Connectors）→ 詳細設定** で **開発者モード** をオンにする
2. **作成（Create）** から新しいコネクタを追加
   - 名前: `RPG設定資料` など
   - MCP サーバー URL: `https://xxxx.trycloudflare.com/mcp/<MCP_TOKEN>`
   - 認証: なし（No authentication）
3. 新しいチャットで、入力欄の「＋」→ 開発者モード → 作成したコネクタを有効にする

> ChatGPT の画面名・対応プランは変更されることがあります。見当たらない場合は OpenAI のヘルプで
> 「Developer mode」「custom connectors」を確認してください。

### 4. 使ってみる

ChatGPT にこう話しかけます:

> RPG設定資料のコネクタで、主人公レオンが風見の村を旅立つ場面を横長で描いて。

ChatGPT が `list_settings` → `build_image_prompt` を呼び、返ってきたプロンプトで画像を生成します。

> 気に入ったので save_image で保存して。

保存されたら、リポジトリに追加します:

```bash
git add assets/generated && git commit -m "画像を追加"
```

**保存がうまくいかない場合**: ChatGPT が生成した画像をツールに渡せるかどうかは ChatGPT 側の仕様次第です
（`save_image` は `openai/fileParams` で画像ファイルを受け取れるように宣言していますが、
生成画像が渡されない場合があります）。その場合は画像を右クリックで保存し、
`assets/generated/` に置いてください。

## 設定資料の書き方

- `settings/style.md` … 画風ガイド。全画像のプロンプトに入ります
- `settings/characters/*.md`、`settings/locations/*.md` … キャラ・場所。テンプレートは `_template.md`
- ファイル名（拡張子なし）が id になります（例: `characters/sample_hero`）
- `## 画像生成用` 見出しの中身 **だけ** がプロンプトに入ります。ストーリー上の秘密などは他の見出しに書けば画像生成には使われません
  （ただし `fetch` で ChatGPT は全文を読めます）
- `_` で始まるファイルは一覧に出ません
- フォルダは自由に増やせます（例: `settings/items/`）

## 環境変数

| 変数 | 既定値 | 説明 |
|---|---|---|
| `MCP_TOKEN` | なし | URL の合言葉。`/mcp/<MCP_TOKEN>` で待ち受け |
| `PORT` | `8787` | 待ち受けポート |
| `HOST` | `127.0.0.1` | 待ち受けアドレス（トンネル経由なら変更不要） |
| `SETTINGS_DIR` | `../settings` | 設定資料フォルダ |
| `OUTPUT_DIR` | `../assets/generated` | 画像の保存先 |

## 動作確認

```bash
npm test
```
