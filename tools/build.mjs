// ビルド：文字セットの生成と、1ファイル版（dist/）の書き出し
//   node tools/build.mjs
import fs from 'node:fs';
import path from 'node:path';
import url from 'node:url';

const root = path.resolve(path.dirname(url.fileURLToPath(import.meta.url)), '..');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const scripts = [...html.matchAll(/<script src="([^"]+)"><\/script>/g)].map(m => m[1]);

// 1) ゲーム内で使う全角文字をあつめて js/charset.js に
const src = scripts.filter(s => !s.endsWith('charset.js')).map(s => fs.readFileSync(path.join(root, s), 'utf8')).join('\n');
const set = new Set();
for (const ch of src) if (ch.codePointAt(0) > 0x7f) set.add(ch);
const charset = [...set].sort().join('');
fs.writeFileSync(path.join(root, 'js/charset.js'), `'use strict';\n// 自動生成（tools/build.mjs）：フォントを先読みする文字\nconst CHARSET = ${JSON.stringify(charset)};\n`);

// 2) 1ファイル版
const inline = (h) => h.replace(/<script src="([^"]+)"><\/script>\n?/g, (_, s) => `<script>\n${fs.readFileSync(path.join(root, s), 'utf8')}\n</script>\n`);
fs.mkdirSync(path.join(root, 'dist'), { recursive: true });
const single = inline(html);
fs.writeFileSync(path.join(root, 'dist/index.html'), single);

// 3) Artifact 用（<!doctype>/<html>/<head>/<body> をのぞいた中身）
const page = single.match(/<!--PAGE-->([\s\S]*?)<!--\/PAGE-->/)[1];
const body = single.match(/<!--BODY-->([\s\S]*?)<!--\/BODY-->/)[1];
fs.writeFileSync(path.join(root, 'dist/artifact.html'), page.trim() + '\n' + body.trim() + '\n');
console.log(`charset ${charset.length} chars, dist/index.html ${(single.length / 1024).toFixed(1)} KB`);
