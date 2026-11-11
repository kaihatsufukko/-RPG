// 動作確認: サーバーを起動し、MCP クライアントから各ツールを呼ぶ
import { spawn } from "node:child_process";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import assert from "node:assert/strict";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";

const PORT = 18787;
const TOKEN = "testtoken";
const out = await fs.mkdtemp(path.join(os.tmpdir(), "rpg-mcp-"));
const proc = spawn(process.execPath, ["server.js"], {
  env: { ...process.env, PORT: String(PORT), MCP_TOKEN: TOKEN, OUTPUT_DIR: out },
  stdio: ["ignore", "pipe", "inherit"],
});
await new Promise((r) => proc.stdout.once("data", r));

try {
  const client = new Client({ name: "test", version: "0" });
  await client.connect(new StreamableHTTPClientTransport(new URL(`http://127.0.0.1:${PORT}/mcp/${TOKEN}`)));

  const tools = (await client.listTools()).tools.map((t) => t.name).sort();
  assert.deepEqual(tools, ["build_image_prompt", "fetch", "list_settings", "save_image", "search"]);

  const list = await client.callTool({ name: "list_settings", arguments: {} });
  const ids = list.structuredContent.items.map((i) => i.id);
  assert.ok(ids.includes("characters/sample_hero"));
  assert.ok(!ids.some((id) => id.includes("_template")), "テンプレートは一覧に出ない");

  const s = await client.callTool({ name: "search", arguments: { query: "風車" } });
  assert.equal(s.structuredContent.results[0].id, "locations/sample_village");

  const bad = await client.callTool({ name: "fetch", arguments: { id: "../mcp-server/package" } });
  assert.equal(bad.isError, true, "設定フォルダ外は読めない");

  const p = await client.callTool({
    name: "build_image_prompt",
    arguments: { ids: ["characters/sample_hero", "locations/sample_village"], kind: "scene", aspect: "landscape", scene: "村を旅立つ朝" },
  });
  const prompt = p.structuredContent.prompt;
  assert.match(prompt, /セル塗り/); // 画風ガイド
  assert.match(prompt, /赤茶色の髪/); // キャラの「画像生成用」
  assert.doesNotMatch(prompt, /負けず嫌い/); // プロフィールは入らない
  assert.match(prompt, /風車/);
  console.log("--- prompt ---\n" + prompt + "\n--------------");

  // 1x1 PNG
  const png = "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==";
  const saved = await client.callTool({ name: "save_image", arguments: { name: "../evil/テスト", image_base64: png, prompt } });
  assert.ok(!saved.isError, saved.content[0].text);
  const files = await fs.readdir(out);
  assert.ok(files.some((f) => f.endsWith(".png") && !f.includes("/")));
  assert.ok(files.some((f) => f.endsWith(".prompt.txt")));

  const notImg = await client.callTool({ name: "save_image", arguments: { name: "x", image_base64: Buffer.from("hello").toString("base64") } });
  assert.equal(notImg.isError, true);

  const noToken = await fetch(`http://127.0.0.1:${PORT}/mcp`, { method: "POST" });
  assert.equal(noToken.status, 404, "トークン無しの URL は拒否");

  await client.close();
  console.log("OK: all checks passed");
} finally {
  proc.kill();
  await fs.rm(out, { recursive: true, force: true });
}
