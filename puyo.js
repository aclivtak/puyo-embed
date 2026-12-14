/* puyo.js — 魔法氣泡場地的共用程式（field.html 與 index.html 都用它）
 *
 * 網址參數（field.html）：之後只新增參數、不改舊參數的意思，舊網址永遠可用。
 *   chain   盤面（Puyo Nexus 舊格式字元，與 Wiki 碼相同；由右下往左上填）
 *   ghost   半透明氣泡（同樣格式，只用 1~5 色）
 *   next    Next 與 Double Next，4 個數字：Next 上、Next 下、Double Next 上、Double Next 下
 *           （0 空、1 紅、2 綠、3 藍、4 黃、5 紫；省略 = 不顯示預覽框）
 *   w, h    寬、高（預設 6、12）       hr  隱藏列數（預設 1）
 *   skin    Puyo Nexus 造型名稱（省略 = 網站預設）
 *   skinurl 自訂造型圖檔網址（排列同 Puyo Nexus：16×11 格）
 *   frame=0 不畫木框   row13=0 不畫第 13 列   link=0 不畫相連
 *
 * 要改「網站預設樣式」只要改下面的 DEFAULTS，所有嵌入圖會一起更新。
 */
(function (global) {
"use strict";

const DEFAULTS = { skin: "puyo-style", frame: true, row13: true, link: true, ghostAlpha: 0.45 };

const OLD = "0475681BCA32";          // 舊格式字元 → 種類索引
const C = 32, B = 10;                // 格子大小、木框寬度
const NAMES = ["空白","紅","綠","藍","黃","紫","干擾","得分","太陽","硬","鐵","方塊"];
const SKIN_BASE = "https://puyonexus.com/chainsim/assets/images/puyo/32x32/";
const SKINS = ["classic","puyo4","fever","shiki","aqua","beta","block","board","box","capsule","chalk","chalk2","clear","cube","cube2","degi","fever2","gyakko","human","moji","moji2","moro","msx","real","shiki2","sonic"];
const ANIMATED = new Set(["chalk","chalk2"]);
/* 放在本儲存庫裡的自製造型（檔名 = 造型名稱.png，跟 puyo.js 同資料夾） */
const LOCAL_SKINS = ["puyo-style"];
const LOCAL_BASE = (() => {
  try { return new URL(".", document.currentScript.src).href; } catch (e) { return ""; }
})();
const skinSrc = id => (LOCAL_SKINS.includes(id) ? LOCAL_BASE : SKIN_BASE) + id + ".png";
// 純色（自繪簡易版與編輯器調色盤共用）
const FLAT = {1:"#e3262d",2:"#35b843",3:"#2f6fe0",4:"#f2c21c",5:"#9b45d1",6:"#c3cad2",7:"#fff3c4",8:"#ffb02e",9:"#6b7480",10:"#9aa3ad",11:"#8a5a2b"};

/* ---------- 盤面資料 ---------- */
// next：[Next 上, Next 下, Double Next 上, Double Next 下]，0 = 空，1~5 = 顏色
function makeField(w = 6, h = 12, hr = 1) {
  const rows = h + hr;
  return { w, h, hr, main: Array.from({length: rows}, () => Array(w).fill(0)), ghost: Array.from({length: rows}, () => Array(w).fill(0)), next: [0,0,0,0] };
}
const hasNext = f => !!(f.next && f.next.some(Boolean));
function fillFromLegacy(grid, w, s, maxType) {
  let pos = s.length - 1;
  for (let y = grid.length - 1; y >= 0; y--) for (let x = w - 1; x >= 0; x--) {
    if (pos < 0) return;
    const v = Math.max(0, OLD.indexOf(s[pos--]));
    grid[y][x] = v <= maxType ? v : 0;
  }
}
function toLegacy(grid) {
  let s = "", started = false;
  for (const row of grid) for (const v of row) { if (!v && !started) continue; started = true; s += OLD.charAt(v); }
  return s;
}
function base36ToLegacy(b36) { return [...b36].map(ch => OLD.charAt(parseInt(ch, 36)) || "0").join(""); }
const validLegacy = s => /^[0-9A-C]*$/.test(s);
const sizeOk = f => f.w >= 3 && f.w <= 16 && f.h >= 3 && f.h <= 26 && f.hr >= 0 && f.hr <= 3;

/* 合併：半透明氣泡換成實際氣泡（給 Puyo Nexus 連結用） */
function merged(f) { return f.main.map((row, y) => row.map((v, x) => v || f.ghost[y][x])); }
function count(grid) { return grid.flat().filter(Boolean).length; }

/* ---------- 網址 ---------- */
function puyoNexusUrl(f) {
  return `https://puyonexus.com/chainsim/?w=${f.w}&h=${f.h}&hr=${f.hr}&chain=${toLegacy(merged(f))}`;
}
function cleanUrl(u) {
  u = (u || "").trim();
  if (!/^https:\/\/[^\s"'<>]+$/i.test(u)) return null;
  try { return new URL(u).href; } catch (e) { return null; }
}
/* opts 只放「跟網站預設不同」的設定；skin 為 null 表示跟著網站預設 */
function fieldQuery(f, opts = {}) {
  const q = new URLSearchParams();
  q.set("chain", toLegacy(f.main));
  const g = toLegacy(f.ghost); if (g) q.set("ghost", g);
  if (f.w !== 6) q.set("w", f.w);
  if (f.h !== 12) q.set("h", f.h);
  if (f.hr !== 1) q.set("hr", f.hr);
  if (hasNext(f)) q.set("next", f.next.join(""));
  if (opts.skinurl) q.set("skinurl", opts.skinurl);
  else if (opts.skin) q.set("skin", opts.skin);
  if (opts.frame === false) q.set("frame", "0");
  if (opts.row13 === false) q.set("row13", "0");
  if (opts.link === false) q.set("link", "0");
  return q.toString();
}
function parseFieldQuery(search) {
  const q = new URLSearchParams(search);
  const f = makeField(+q.get("w") || 6, +q.get("h") || 12, q.has("hr") ? +q.get("hr") : 1);
  if (!sizeOk(f)) return null;
  const chain = (q.get("chain") || "").toUpperCase(), ghost = (q.get("ghost") || "").toUpperCase();
  if (!validLegacy(chain) || !validLegacy(ghost)) return null;
  fillFromLegacy(f.main, f.w, chain, 11);
  fillFromLegacy(f.ghost, f.w, ghost, 5);
  for (let y = 0; y < f.main.length; y++) for (let x = 0; x < f.w; x++) if (f.main[y][x]) f.ghost[y][x] = 0;
  const nx = q.get("next") || "";
  if (/^[0-5]{1,4}$/.test(nx)) f.next = [...nx.padEnd(4, "0")].map(Number);
  const opts = { skin: null, skinurl: null };
  const sk = q.get("skin");
  if (sk && (SKINS.includes(sk) || LOCAL_SKINS.includes(sk) || sk === "own")) opts.skin = sk;
  if (q.get("skinurl")) opts.skinurl = cleanUrl(q.get("skinurl"));
  if (q.get("frame") === "0") opts.frame = false;
  if (q.get("row13") === "0") opts.row13 = false;
  if (q.get("link") === "0") opts.link = false;
  return { field: f, opts };
}

/* 從使用者貼上的文字讀盤面：Wiki 碼、Puyo Nexus 長網址、本工具的 field.html 網址 */
function parseAny(text) {
  const out = { field: null, opts: null, short: null, imageLink: /puyonexus\.com\/chainsim\/image\/[A-Za-z0-9]+\.(gif|png)/i.test(text) };
  const sm = text.match(/https?:\/\/(?:www\.)?puyonexus\.com\/chainsim\/chain\/([A-Za-z0-9]+)/);
  if (sm) out.short = sm[1];
  const fm = text.match(/field\.html\?([^\s"'<>]+)/);
  if (fm) { const r = parseFieldQuery(fm[1].replace(/&amp;/g, "&")); if (r) { out.field = r.field; out.opts = r.opts; } return out; }
  let w = 6, h = 12, hr = 1, legacy = null;
  const wm = text.match(/<puyochain([^>]*)>\s*([0-9A-Ca-c]*)\s*<\/puyochain>/);
  const um = text.match(/puyonexus\.com\/chainsim\/(?:chainimage\.php)?\?([^\s"'<>]+)/);
  if (wm) {
    const gw = wm[1].match(/w\s*=\s*"?(\d+)/), gh = wm[1].match(/h\s*=\s*"?(\d+)/);
    if (gw) w = +gw[1]; if (gh) h = +gh[1];
    legacy = wm[2].toUpperCase();
  } else if (um) {
    const q = new URLSearchParams(um[1]);
    if (q.has("chain")) { legacy = q.get("chain").toUpperCase(); if (+q.get("w")) w = +q.get("w"); if (+q.get("h")) h = +q.get("h"); if (q.has("hr")) hr = +q.get("hr"); }
  } else {
    const raw = text.replace(/\s+/g, "");
    if (raw && /^[0-9A-Ca-c]+$/.test(raw)) legacy = raw.toUpperCase();
  }
  if (legacy !== null && validLegacy(legacy)) {
    const f = makeField(w, h, hr);
    if (sizeOk(f)) { fillFromLegacy(f.main, w, legacy, 11); out.field = f; }
  }
  return out;
}

/* ---------- 畫圖 ---------- */
function resolve(opts = {}) {
  const o = Object.assign({}, DEFAULTS);
  for (const k of ["frame", "row13", "link"]) if (opts[k] === false) o[k] = false;
  o.editor = !!opts.editor;   // 編輯器：一定顯示 Next 框，空格畫虛線
  if (opts.skinurl) { o.skin = "custom"; o.src = opts.skinurl; }
  else { if (opts.skin) o.skin = opts.skin; o.src = o.skin === "own" ? null : skinSrc(o.skin); }
  return o;
}
const esc = s => String(s).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");

/* 版面：盤面在左；有 Next 時，右上角多一個同樣木框的預覽框
 * slots：Next 上、Next 下（32px），Double Next 上、下（24px，往右下錯開，像遊戲畫面） */
function geometry(f, o) {
  const rows = f.h + f.hr, skip = o.row13 ? 0 : f.hr, b = o.frame ? B : 0;
  const fw = f.w * C + b * 2, fh = (rows - skip) * C + b * 2;
  const g = { rows, skip, b, fw, fh, W: fw, H: fh, at: (x, y) => [b + x * C, b + (y - skip) * C], panel: null, slots: [] };
  if (o.editor || hasNext(f)) {
    const iw = 56, ih = 132, px = fw + 4, ix = px + b, iy = b;
    g.panel = { x: px, w: iw + b * 2, h: ih + b * 2, ix, iy, iw, ih };
    g.slots = [[ix + 6, iy + 6, 32], [ix + 6, iy + 38, 32], [ix + 26, iy + 78, 24], [ix + 26, iy + 102, 24]];
    g.W = px + g.panel.w; g.H = Math.max(fh, g.panel.h);
  }
  return g;
}

function woodBox(x, w, h) {
  return `<rect x="${x+1.5}" y="1.5" width="${w-3}" height="${h-3}" rx="9" fill="#9a6534" stroke="#5a3615" stroke-width="3"/><rect x="${x+4}" y="4" width="${w-8}" height="${h-8}" rx="7" fill="none" stroke="#c99560" stroke-width="1.5"/>`;
}
function board(f, o, g) {
  let s = "";
  if (o.frame) s += woodBox(0, g.fw, g.fh);
  s += `<rect x="${g.b}" y="${g.b}" width="${f.w*C}" height="${(g.rows-g.skip)*C}" fill="#3e5236"/>`;
  if (o.row13 && f.hr) s += `<rect x="${g.b}" y="${g.b}" width="${f.w*C}" height="${f.hr*C}" fill="#2f3f29"/>`;
  if (g.panel) {
    const p = g.panel;
    if (o.frame) s += woodBox(p.x, p.w, p.h);
    s += `<rect x="${p.ix}" y="${p.iy}" width="${p.iw}" height="${p.ih}" fill="#3e5236"/>`;
  }
  return s;
}

/* Next 與 Double Next；編輯器裡空的格子畫虛線圓，提示可以點 */
function nextCells(f, o, g) {
  let s = "";
  g.slots.forEach(([x, y, sz], i) => {
    const p = f.next[i];
    if (!p) { if (o.editor) s += `<circle cx="${x+sz/2}" cy="${y+sz/2}" r="${sz/2-3}" fill="none" stroke="#ffffff" stroke-opacity=".45" stroke-width="1.5" stroke-dasharray="3 3"/>`; return; }
    s += o.src
      ? `<svg x="${x}" y="${y}" width="${sz}" height="${sz}" viewBox="0 ${(p-1)*C} 32 32"><use href="#s"/></svg>`
      : `<circle cx="${x+sz/2}" cy="${y+sz/2}" r="${sz*14/32}" fill="${FLAT[p]}"/>`;
  });
  return s;
}

/* 相連：實際氣泡只連實際氣泡；半透明氣泡連同色的實際或半透明氣泡 */
function linkBits(grid, f, x, y, p) {
  const rows = f.h + f.hr; let s = 0;
  if (x > 0 && grid[y][x-1] === p) s += 8;
  if (x < f.w-1 && grid[y][x+1] === p) s += 4;
  if (y > f.hr && grid[y-1][x] === p) s += 2;
  if (y < rows-1 && grid[y+1][x] === p) s += 1;
  return s;
}

function render(f, opts) {
  const o = resolve(opts), g = geometry(f, o), all = merged(f);
  let cells = "";
  const layers = [[f.main, f.main, 1], [f.ghost, all, o.ghostAlpha]];
  if (o.src) {
    const canLink = o.link && !ANIMATED.has(o.skin);
    for (const [grid, ref, alpha] of layers)
      for (let y = g.skip; y < g.rows; y++) for (let x = 0; x < f.w; x++) {
        const p = grid[y][x]; if (!p || p > 11) continue;
        let sx = 0, sy;
        if (p <= 8) { sy = p - 1; if (canLink && y >= f.hr && p <= 5) sx = linkBits(ref, f, x, y, p); }
        else { sy = 8; sx = p - 9; }
        const a = alpha * (y < f.hr ? 0.5 : 1), [px, py] = g.at(x, y);
        cells += `<svg x="${px}" y="${py}" width="32" height="32" viewBox="${sx*C} ${sy*C} 32 32"${a < 1 ? ` opacity="${+a.toFixed(3)}"` : ""}><use href="#s"/></svg>`;
      }
    return { W: g.W, H: g.H, markup: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${g.W} ${g.H}"><defs><image id="s" href="${esc(o.src)}" width="512" height="352" preserveAspectRatio="none"/></defs>${board(f, o, g)}${cells}${nextCells(f, o, g)}</svg>` };
  }
  return { W: g.W, H: g.H, markup: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${g.W} ${g.H}">${board(f, o, g)}${layers.map(([grid, , a]) => `<g${a < 1 ? ` opacity="${a}"` : ""}>${ownCells(grid, f, g)}</g>`).join("")}${nextCells(f, o, g)}</svg>` };
}

/* 自繪簡易版：跟編輯器調色盤一樣的純色圓點（不畫眼睛、反光、漸層、相連） */
function ownCells(grid, f, g) {
  let s = "";
  for (let y = g.skip; y < g.rows; y++) for (let x = 0; x < f.w; x++) {
    const p = grid[y][x]; if (!p) continue;
    const [px, py] = g.at(x, y);
    s += `<circle cx="${px+16}" cy="${py+16}" r="14" fill="${FLAT[p]}"${y < f.hr ? ' opacity=".5"' : ""}/>`;
  }
  return s;
}

global.Puyo = { DEFAULTS, NAMES, FLAT, SKINS, LOCAL_SKINS, ANIMATED, SKIN_BASE, CELL: C, makeField, hasNext, toLegacy, base36ToLegacy, merged, count, puyoNexusUrl, cleanUrl, fieldQuery, parseFieldQuery, parseAny, resolve, geometry, render };
})(window);
