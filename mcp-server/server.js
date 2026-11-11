// RPG設定資料 MCP サーバー（ChatGPT の「開発者モード」コネクタ用）
//
// 役割:
//   - ChatGPT に RPG の設定資料（キャラ・場所・画風ガイド）を読ませる
//   - 設定資料から画像生成用プロンプトを組み立てて ChatGPT に渡す
//     → 画像生成そのものは ChatGPT 側（サブスク内の画像生成機能）が行う
//   - 生成した画像をリポジトリの assets/generated/ に保存する（任意）
//
// OpenAI API キーは使いません。課金はサブスク（ChatGPT Plus/Pro 等）の範囲内です。

import express from "express";
import { randomUUID } from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { z } from "zod";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const SETTINGS_DIR = path.resolve(process.env.SETTINGS_DIR ?? path.join(ROOT, "settings"));
const OUTPUT_DIR = path.resolve(process.env.OUTPUT_DIR ?? path.join(ROOT, "assets", "generated"));
const PORT = Number(process.env.PORT ?? 8787);
const HOST = process.env.HOST ?? "127.0.0.1";
// URL に含める秘密のトークン。トンネルで公開する際に第三者のアクセスを防ぐ。
const TOKEN = process.env.MCP_TOKEN ?? "";
const MAX_IMAGE_BYTES = 20 * 1024 * 1024;

// ---------- 設定資料の読み込み ----------

async function walk(dir) {
  let entries;
  try {
    entries = await fs.readdir(dir, { withFileTypes: true });
  } catch {
    return [];
  }
  const out = [];
  for (const e of entries) {
    const full = path.join(dir, e.name);
    if (e.isDirectory()) out.push(...(await walk(full)));
    else if (/\.(md|txt)$/i.test(e.name) && !e.name.startsWith("_")) out.push(full); // _ で始まるファイル(テンプレート)は除外
  }
  return out.sort();
}

function toId(file) {
  return path.relative(SETTINGS_DIR, file).split(path.sep).join("/").replace(/\.(md|txt)$/i, "");
}

function titleOf(text, fallback) {
  const m = text.match(/^#\s+(.+)$/m);
  return m ? m[1].trim() : fallback;
}

async function loadAll() {
  const files = await walk(SETTINGS_DIR);
  return Promise.all(
    files.map(async (file) => {
      const text = await fs.readFile(file, "utf8");
      const id = toId(file);
      return { id, title: titleOf(text, id), category: id.includes("/") ? id.split("/")[0] : "general", text };
    }),
  );
}

async function loadOne(id) {
  // パス・トラバーサル防止
  const clean = String(id).replace(/\\/g, "/").replace(/^\/+/, "");
  for (const ext of [".md", ".txt"]) {
    const file = path.resolve(SETTINGS_DIR, clean + ext);
    if (!file.startsWith(SETTINGS_DIR + path.sep)) return null;
    try {
      const text = await fs.readFile(file, "utf8");
      return { id: toId(file), title: titleOf(text, clean), text };
    } catch {}
  }
  return null;
}

// 「## 画像生成用」セクションがあればそこを優先して抜き出す
function extractVisual(text) {
  const m = text.match(/^##\s*(画像生成用|ビジュアル|外見|Visual)[^\n]*\n([\s\S]*?)(?=^##\s|(?![\s\S]))/m);
  return (m ? m[2] : text).trim();
}

const ASPECTS = { square: "1:1 正方形", portrait: "2:3 縦長", landscape: "3:2 横長" };

function textResult(text, structuredContent) {
  return { content: [{ type: "text", text }], ...(structuredContent ? { structuredContent } : {}) };
}

// ---------- 画像の保存 ----------

const EXT_BY_MIME = { "image/png": "png", "image/jpeg": "jpg", "image/webp": "webp", "image/gif": "gif" };

function sniffMime(buf) {
  if (buf.length > 8 && buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) return "image/png";
  if (buf.length > 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return "image/jpeg";
  if (buf.length > 12 && buf.toString("ascii", 0, 4) === "RIFF" && buf.toString("ascii", 8, 12) === "WEBP") return "image/webp";
  if (buf.length > 6 && buf.toString("ascii", 0, 3) === "GIF") return "image/gif";
  return null;
}

async function fetchImage(url) {
  if (!/^https:\/\//i.test(url)) throw new Error("画像URLは https:// で始まる必要があります");
  const res = await fetch(url, { redirect: "follow" });
  if (!res.ok) throw new Error(`画像のダウンロードに失敗しました (HTTP ${res.status})`);
  const buf = Buffer.from(await res.arrayBuffer());
  if (buf.length > MAX_IMAGE_BYTES) throw new Error("画像が大きすぎます (20MB 上限)");
  return buf;
}

function safeName(name) {
  const base = String(name || "image")
    .normalize("NFKC")
    .replace(/[\\/:*?"<>|\s]+/g, "_")
    .replace(/^\.+/, "")
    .slice(0, 80);
  return base || "image";
}

// ---------- MCP サーバー定義 ----------

function buildServer() {
  const server = new McpServer({ name: "rpg-settings", version: "1.0.0" });

  server.registerTool(
    "list_settings",
    {
      title: "設定資料の一覧",
      description:
        "RPGの設定資料（キャラクター・場所・画風ガイドなど）の一覧を返す。画像を作る前にまずこれで対象の id を確認する。",
      inputSchema: { category: z.string().optional().describe("絞り込むカテゴリ (例: characters, locations)") },
      annotations: { readOnlyHint: true },
    },
    async ({ category }) => {
      const all = await loadAll();
      const items = all
        .filter((d) => !category || d.category === category)
        .map(({ id, title, category }) => ({ id, title, category }));
      const lines = items.map((d) => `- ${d.id} : ${d.title}`).join("\n") || "(設定資料がありません)";
      return textResult(lines, { items });
    },
  );

  server.registerTool(
    "search",
    {
      title: "設定資料の検索",
      description: "設定資料を全文検索する。キーワードに一致する資料の id とタイトルを返す。",
      inputSchema: { query: z.string().describe("検索語") },
      annotations: { readOnlyHint: true },
    },
    async ({ query }) => {
      const words = query.toLowerCase().split(/\s+/).filter(Boolean);
      const results = (await loadAll())
        .filter((d) => words.every((w) => d.text.toLowerCase().includes(w) || d.id.toLowerCase().includes(w)))
        .map((d) => ({ id: d.id, title: d.title, url: `rpg-settings://${d.id}` }));
      return textResult(JSON.stringify({ results }), { results });
    },
  );

  server.registerTool(
    "fetch",
    {
      title: "設定資料を読む",
      description: "id を指定して設定資料の本文を返す。",
      inputSchema: { id: z.string().describe("list_settings / search で得た id") },
      annotations: { readOnlyHint: true },
    },
    async ({ id }) => {
      const doc = await loadOne(id);
      if (!doc) return { ...textResult(`見つかりません: ${id}`), isError: true };
      const data = { id: doc.id, title: doc.title, text: doc.text, url: `rpg-settings://${doc.id}` };
      return textResult(JSON.stringify(data), data);
    },
  );

  server.registerTool(
    "build_image_prompt",
    {
      title: "画像生成プロンプトを作る",
      description:
        "設定資料と画風ガイド(settings/style.md)から画像生成用のプロンプトを組み立てる。" +
        "返ってきたプロンプトを使い、あなた(ChatGPT)自身の画像生成機能でそのまま画像を生成すること。外部APIは不要。",
      inputSchema: {
        ids: z.array(z.string()).min(1).describe("描きたい設定資料の id (キャラと場所を組み合わせても良い)"),
        scene: z.string().optional().describe("場面・ポーズ・表情などの追加指示"),
        kind: z
          .enum(["character_sheet", "portrait", "scene", "item", "map"])
          .default("portrait")
          .describe("画像の種類"),
        aspect: z.enum(["square", "portrait", "landscape"]).default("square").describe("縦横比"),
      },
      annotations: { readOnlyHint: true },
    },
    async ({ ids, scene, kind, aspect }) => {
      const docs = [];
      for (const id of ids) {
        const d = await loadOne(id);
        if (!d) return { ...textResult(`見つかりません: ${id}`), isError: true };
        docs.push(d);
      }
      const style = await loadOne("style");
      const kindText = {
        character_sheet: "キャラクター設定画（正面・横・背面の三面図、白背景）",
        portrait: "キャラクターの立ち絵／バストアップ",
        scene: "ゲーム内の一場面のイラスト",
        item: "アイテムのアイコン風イラスト（単体、シンプルな背景）",
        map: "俯瞰のフィールドマップ",
      }[kind];

      const prompt = [
        `【種類】${kindText}`,
        `【縦横比】${ASPECTS[aspect]}`,
        style ? `【画風】\n${extractVisual(style.text)}` : null,
        ...docs.map((d) => `【${d.title}】\n${extractVisual(d.text)}`),
        scene ? `【場面・追加指示】\n${scene}` : null,
        "【禁止】画像内に文字・ロゴ・透かしを入れない。",
      ]
        .filter(Boolean)
        .join("\n\n");

      const suggestedName = `${kind}_${docs.map((d) => d.id.split("/").pop()).join("_")}`;
      return textResult(
        `次のプロンプトで、あなた自身の画像生成機能を使って画像を1枚生成してください。\n` +
          `生成後、ユーザーが保存を望んだら save_image ツールを name="${suggestedName}" で呼んでください。\n\n` +
          prompt,
        { prompt, suggestedName },
      );
    },
  );

  server.registerTool(
    "save_image",
    {
      title: "画像をリポジトリに保存",
      description:
        "画像を assets/generated/ に保存する。会話内の画像ファイル(image)、https の画像URL(image_url)、" +
        "base64 文字列(image_base64) のいずれか1つを渡す。",
      inputSchema: {
        name: z.string().describe("保存ファイル名（拡張子不要）"),
        image: z
          .object({ download_url: z.string(), file_id: z.string().optional() })
          .optional()
          .describe("会話内の画像ファイル"),
        image_url: z.string().optional().describe("https の画像URL"),
        image_base64: z.string().optional().describe("base64 エンコードした画像（data URL 可）"),
        prompt: z.string().optional().describe("生成に使ったプロンプト（メモとして一緒に保存）"),
      },
      annotations: { readOnlyHint: false, destructiveHint: false, openWorldHint: false },
      // ChatGPT に「image 引数はファイル」と伝える（会話内の画像を download_url 付きで渡してもらう）
      _meta: { "openai/fileParams": ["image"] },
    },
    async ({ name, image, image_url, image_base64, prompt }) => {
      try {
        let buf;
        if (image?.download_url) buf = await fetchImage(image.download_url);
        else if (image_url) buf = await fetchImage(image_url);
        else if (image_base64) buf = Buffer.from(image_base64.replace(/^data:[^,]*,/, ""), "base64");
        else throw new Error("image / image_url / image_base64 のいずれかが必要です");

        if (buf.length > MAX_IMAGE_BYTES) throw new Error("画像が大きすぎます (20MB 上限)");
        const mime = sniffMime(buf);
        if (!mime) throw new Error("画像形式を判別できません (png/jpg/webp/gif のみ対応)");

        await fs.mkdir(OUTPUT_DIR, { recursive: true });
        const stamp = new Date().toISOString().replace(/[-:]/g, "").replace(/\..+/, "");
        const file = `${safeName(name)}_${stamp}.${EXT_BY_MIME[mime]}`;
        await fs.writeFile(path.join(OUTPUT_DIR, file), buf);
        if (prompt) await fs.writeFile(path.join(OUTPUT_DIR, file.replace(/\.\w+$/, ".prompt.txt")), prompt);

        const rel = path.relative(ROOT, path.join(OUTPUT_DIR, file)).split(path.sep).join("/");
        return textResult(`保存しました: ${rel} (${Math.round(buf.length / 1024)} KB)`, { path: rel, bytes: buf.length });
      } catch (err) {
        return { ...textResult(`保存できませんでした: ${err.message}`), isError: true };
      }
    },
  );

  return server;
}

// ---------- HTTP (Streamable HTTP, ステートレス) ----------

const app = express();
app.use(express.json({ limit: "30mb" }));

const MCP_PATH = TOKEN ? `/mcp/${TOKEN}` : "/mcp";

app.post(MCP_PATH, async (req, res) => {
  const server = buildServer();
  const transport = new StreamableHTTPServerTransport({ sessionIdGenerator: undefined });
  res.on("close", () => {
    transport.close();
    server.close();
  });
  try {
    await server.connect(transport);
    await transport.handleRequest(req, res, req.body);
  } catch (err) {
    console.error(err);
    if (!res.headersSent) {
      res.status(500).json({ jsonrpc: "2.0", error: { code: -32603, message: "Internal server error" }, id: null });
    }
  }
});

// ステートレス構成なので GET(SSE) / DELETE は未対応
for (const method of ["get", "delete"]) {
  app[method](MCP_PATH, (_req, res) =>
    res.status(405).json({ jsonrpc: "2.0", error: { code: -32000, message: "Method not allowed." }, id: null }),
  );
}

app.get("/healthz", (_req, res) => res.json({ ok: true, id: randomUUID() }));

app.listen(PORT, HOST, () => {
  console.log(`RPG settings MCP server: http://${HOST}:${PORT}${TOKEN ? "/mcp/<MCP_TOKEN>" : "/mcp"}`);
  console.log(`  settings: ${SETTINGS_DIR}`);
  console.log(`  output  : ${OUTPUT_DIR}`);
  if (!TOKEN) console.warn("  ⚠ MCP_TOKEN が未設定です。インターネットに公開する前に必ず設定してください。");
});
