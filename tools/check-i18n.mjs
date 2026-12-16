#!/usr/bin/env node
// check-i18n.mjs — Wedding 3D 三语本地化防回归校验
//
// 用法: node tools/check-i18n.mjs [index.html 路径]
// 默认读取脚本同级目录上一层的 index.html。
// 改任何文案（词典 / labels / 材料 / 样品 / 属性）后必须先跑本脚本，全绿（退出码 0）才可推送。
//
// 校验项:
// 1. 三语词典键集完全一致（T 字面量 + labels 运行时注入合并后，含嵌套键 typeName.*）；
// labels 每条必须是 [de, zh, en] 三元非空字符串；词典叶子不得为空字符串。
// 2. 页面引用覆盖: data-t / data-t-html / data-ph / data-aria 属性键、JS 中 T[lang].x 与
// 别名 d.x 引用、动态键（modelState、typeName）在三语词典中全部存在；
// MATERIALS / SAMPLES 内联 {zh,de,en} 对象三语齐全且非空。
// 3. 死键报告（词典有、页面未引用）——只报告，不失败。
// 4. 渲染残留扫描: de/en 渲染文本不得含中文字符（白名单除外）；
// zh 渲染文本不得含德/英整句（≥5 个连续拉丁词，或含 äöüß 的非白名单词）。
// 有 jsdom 时做真实渲染扫描；无 jsdom 时退化为词典语料扫描并打印警告。
// 5. 属性文案覆盖: placeholder / aria-label / title / alt 静态属性必须有键覆盖
// （data-ph / data-aria / JS 中 T[lang] 绑定）或在显式白名单内；document.title 键存在。
// 6. 防漂移: 同一键三语的 {占位符} 集合一致；数字集合一致（德语小数逗号归一化）；
// 全文不得出现 U+FFFD 替换字符。
import { readFileSync, existsSync} from "node:fs";
import { dirname, resolve} from "node:path";
import { fileURLToPath} from "node:url";
import vm from "node:vm";

const scriptDir = dirname(fileURLToPath(import.meta.url));
const htmlPath = process.argv[2]
? resolve(process.argv[2])
: [resolve(scriptDir, "../index.html"), resolve(process.cwd(), "index.html")].find(existsSync);
if (!htmlPath) { console.error("找不到 index.html，请传入路径"); process.exit(2);}
const html = readFileSync(htmlPath, "utf8");

const LANGS = ["zh", "de", "en"];
const failures = [];
const warnings = [];
const fail = (check, msg) => failures.push(`[${check}] ${msg}`);
const warn = (check, msg) => warnings.push(`[${check}] ${msg}`);

// ---------- 提取主脚本与数据字面量 ----------
function mainScript(src) {
const blocks = [...src.matchAll(/<script(?![^>]*\bsrc=)(?![^>]*ld\+json)[^>]*>([\s\S]*?)<\/script>/g)];
if (!blocks.length) throw new Error("未找到主脚本块");
return blocks.sort((a, b) => b[1].length - a[1].length)[0][1];
}
const script = mainScript(html);

// 从 `name=` 之后做括号配平提取字面量（跳过字符串与注释）
function extractLiteral(src, name) {
const m = new RegExp(`\\b${name}\\s*=`).exec(src);
if (!m) throw new Error(`未找到 ${name}=`);
let i = m.index + m[0].length;
while (/\s/.test(src[i])) i++;
const open = src[i];
const close = open === "{"? "}": open === "["? "]": null;
if (!close) throw new Error(`${name} 不是对象/数组字面量`);
let depth = 0, str = null, esc = false, lineComment = false, blockComment = false;
for (let j = i; j < src.length; j++) {
const c = src[j], n = src[j + 1];
if (lineComment) { if (c === "\n") lineComment = false; continue;}
if (blockComment) { if (c === "*" && n === "/") { blockComment = false; j++;} continue;}
if (str) {
if (esc) esc = false;
else if (c === "\\") esc = true;
else if (c === str) str = null;
continue;
}
if (c === "/" && n === "/") { lineComment = true; j++; continue;}
if (c === "/" && n === "*") { blockComment = true; j++; continue;}
if (c === '"' || c === "'" || c === "`") { str = c; continue;}
if (c === open) depth++;
else if (c === close) { depth--; if (depth === 0) return src.slice(i, j + 1);}
}
throw new Error(`${name} 字面量未闭合`);
}
function evalLiteral(name) {
const code = extractLiteral(script, name);
return vm.runInNewContext(`(${code})`, Object.create(null), { timeout: 5000});
}

let T, labels, MATERIALS, SAMPLES;
try {
T = evalLiteral("T");
labels = evalLiteral("labels");
MATERIALS = evalLiteral("MATERIALS");
SAMPLES = evalLiteral("SAMPLES");
} catch (e) {
console.error(`数据提取失败: ${e.message}`);
process.exit(2);
}

// ---------- 1. 键集一致 ----------
function flatten(obj, prefix = "", out = new Map()) {
for (const [k, v] of Object.entries(obj)) {
const path = prefix? `${prefix}.${k}`: k;
if (v && typeof v === "object" &&!Array.isArray(v)) flatten(v, path, out);
else out.set(path, v);
}
return out;
}
// labels 校验与合并（运行时语义: ['de','zh','en'] 顺序注入，覆盖同名键）
const labelOverlaps = [];
for (const [k, v] of Object.entries(labels)) {
if (!Array.isArray(v) || v.length!== 3 || v.some((s) => typeof s!== "string" ||!s.trim())) {
fail("1-键集", `labels.${k} 必须是 [de, zh, en] 三元非空字符串，实际: ${JSON.stringify(v)}`);
continue;
}
if (LANGS.some((l) => T[l] && k in T[l])) labelOverlaps.push(k);
["de", "zh", "en"].forEach((l, i) => { T[l][k] = v[i];});
}
if (labelOverlaps.length) warn("1-键集", `labels 覆盖了 T 字面量同名键（运行时以 labels 为准）: ${labelOverlaps.join(", ")}`);

const flat = {};
for (const l of LANGS) flat[l] = flatten(T[l] || {});
const allPaths = new Set(LANGS.flatMap((l) => [...flat[l].keys()]));
for (const p of allPaths) {
for (const l of LANGS) {
if (!flat[l].has(p)) fail("1-键集", `键 ${p} 缺少 ${l} 译文`);
else if (typeof flat[l].get(p)!== "string" ||!flat[l].get(p).trim())
fail("1-键集", `键 ${p} 的 ${l} 译文为空或非字符串`);
}
}
const topKeys = new Set([...allPaths].map((p) => p.split(".")[0]));
console.log(`词典: ${topKeys.size} 个顶层键 / ${allPaths.size} 个叶子路径（zh/de/en）`);

// ---------- 2. 引用覆盖 ----------
const htmlNoScript = html.replace(/<script[\s\S]*?<\/script>/g, "").replace(/<style[\s\S]*?<\/style>/g, "");
const referenced = new Set();
for (const attr of ["data-t", "data-t-html", "data-ph", "data-aria"]) {
for (const m of htmlNoScript.matchAll(new RegExp(`${attr}="([^"]+)"`, "g"))) referenced.add(m[1]);
}
// JS 直接引用 T[lang].x 与嵌套 T[lang].x.y

function addRef(x, y) { if (y && T.zh && T.zh[x] && typeof T.zh[x] === "object") referenced.add(`${x}.${y}`); else referenced.add(x); }
for (const m of script.matchAll(/\bT\[lang\]\.([A-Za-z_$][\w$]*)(?:\.([A-Za-z_$][\w$]*))?/g)) addRef(m[1], m[2]);
// 别名引用: var/const/let x = T[lang] 或 x = T[lang]
const aliases = new Set();
for (const m of script.matchAll(/\b([A-Za-z_$][\w$]*)\s*=\s*T\[lang\](?=[,;)\s])/g)) aliases.add(m[1]);
for (const a of aliases) {
const re = new RegExp(`\\b${a}\\.([A-Za-z_$][\\w$]*)(?:\\.([A-Za-z_$][\\w$]*))?`, "g");
const NON_I18N_PROPS = new Set(["id", "ok", "result", "error", "status", "name", "value", "data", "type", "message", "size", "length"]); // 别名 d 在 Worker/fetch 代码中另指数据对象，其属性非词典键；新增误报在此登记来源
for (const m of script.matchAll(re)) { if (!topKeys.has(m[1]) && NON_I18N_PROPS.has(m[1])) continue; addRef(m[1], m[2]); }
}
// 动态键: modelState 赋值
for (const m of script.matchAll(/\bmodelState\s*=\s*"(\w+)"/g)) referenced.add(m[1]);
// 动态键: typeName 子键（JS 引用与表单 option 值）
for (const m of script.matchAll(/\btypeName\.(\w+)/g)) referenced.add(`typeName.${m[1]}`);
if (/\btypeName\[/.test(script)) {
for (const m of htmlNoScript.matchAll(/<option value="(file|rescue|batch)"/g)) referenced.add(`typeName.${m[1]}`);
}
// 引用存在性（嵌套路径按叶子查，顶层键按顶层查）
for (const r of referenced) {
const ok = r.includes(".")? allPaths.has(r): topKeys.has(r);
if (!ok) fail("2-引用", `页面引用了不存在的键: ${r}`);
}
// 内联三语对象（MATERIALS / SAMPLES 任意深度）
function checkInline(node, path) {
if (!node || typeof node!== "object") return;
const keys = Object.keys(node);
if (keys.some((k) => LANGS.includes(k))) {
for (const l of LANGS)
if (typeof node[l]!== "string" ||!node[l].trim()) fail("2-内联", `${path} 缺少 ${l} 文案`);
return;
}
for (const [k, v] of Object.entries(node)) checkInline(v, `${path}.${k}`);
}
checkInline(MATERIALS, "MATERIALS");
checkInline(SAMPLES, "SAMPLES");

// ---------- 3. 死键报告 ----------
const referencedTop = new Set([...referenced].map((r) => r.split(".")[0]));
const dead = [...topKeys].filter((k) =>!referencedTop.has(k)).sort();
if (dead.length) warn("3-死键", `词典中未被页面引用的键（${dead.length}）: ${dead.join(", ")}`);

// ---------- 5. 属性文案覆盖 ----------
const ATTR_WHITELIST = new Set(["https://"]); // 语言中立属性值
// JS 中以 T[lang] 绑定的 aria-label 元素 id
const ariaBoundIds = new Set();
for (const m of script.matchAll(/\$\("(\w+)"\)\.setAttribute\("aria-label"/g)) ariaBoundIds.add(m[1]);
const varToId = new Map();
for (const m of script.matchAll(/\b(\w+)\s*=\s*\$\("(\w+)"\)/g)) varToId.set(m[1], m[2]);
for (const m of script.matchAll(/\b(\w+)\.setAttribute\("aria-label",[^;]*T\[lang\]/g))
if (varToId.has(m[1])) ariaBoundIds.add(varToId.get(m[1]));
for (const m of htmlNoScript.matchAll(/<([a-zA-Z][\w-]*)([^>]*)>/g)) {
const attrs = m[2];
const get = (n) => (new RegExp(`\\b${n}="([^"]*)"`).exec(attrs) || [])[1];
const id = get("id") || "(无 id)";
const ph = get("placeholder");
if (ph!== undefined &&!get("data-ph") &&!ATTR_WHITELIST.has(ph))
fail("5-属性", `<${m[1]} id=${id}> placeholder="${ph}" 无 data-ph 键覆盖`);
const aria = get("aria-label");
if (aria!== undefined &&!get("data-aria") &&!ariaBoundIds.has(id) &&!ATTR_WHITELIST.has(aria))
fail("5-属性", `<${m[1]} id=${id}> aria-label="${aria}" 无 data-aria 键或 JS 绑定覆盖`);
const title = get("title");
if (title!== undefined &&!get("data-title") &&!ATTR_WHITELIST.has(title))
fail("5-属性", `<${m[1]} id=${id}> title="${title}" 无键覆盖`);
const alt = get("alt");
if (alt!== undefined && alt.trim() &&!ATTR_WHITELIST.has(alt))
fail("5-属性", `<${m[1]} id=${id}> 静态 alt="${alt}" 无键覆盖（样品图 alt 由 SAMPLES 内联三语生成，不应写死）`);
}
// Guard the real route binding, not merely the presence of a title assignment.
// The browser's chosen UI language may differ from the URL's canonical locale.
const routeBinding = script.match(/function syncRouteMetadata\(\)\s*\{[\s\S]*?\n\}/)?.[0];
if (!routeBinding || !/function renderStatic\(\)\s*\{[^]*?\bsyncRouteMetadata\(\);/.test(script)) {
  fail("5-属性", "renderStatic 未绑定 syncRouteMetadata");
} else {
  const base = "https://www.chenshunweng.com/wedding-3d-print/";
  for (const [search, expected] of [["", "de"], ["?lang=de", "de"], ["?utm_source=test&lang=en", "en"], ["?lang=zh", "zh"], ["?lang=unknown", "de"]]) {
    const nodes = new Map();
    const select = k => { if (!nodes.has(k)) nodes.set(k, {}); return nodes.get(k); };
    const document = { querySelector: select, querySelectorAll: s => s.split(",").map(k => select(k.trim())) };
    try {
      vm.runInNewContext(routeBinding + "\nsyncRouteMetadata();", { T, URLSearchParams, document, location: { search }, lang: expected === "de" ? "zh" : "de" }, { timeout: 500 });
      const url = base + (expected === "de" ? "" : "?lang=" + expected);
      if (document.title !== T[expected].title || select('link[rel="canonical"]').href !== url ||
          select('meta[property="og:url"]').content !== url || select('meta[property="og:title"]').content !== T[expected].title ||
          select('meta[name="twitter:title"]').content !== T[expected].title || select('meta[name="description"]').content !== T[expected].metaDesc)
        fail("5-属性", (search || "/") + " 页面标题、描述、分享卡片或规范地址与 URL 语言不符");
    } catch (e) { fail("5-属性", (search || "/") + " 语言元数据校验异常: " + e.message); }
  }
}

// ---------- 6. 防漂移 ----------
const placeholders = (s) => [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort().join(",");
const numbers = (s) => [...s.replace(/(\d),(\d)/g, "$1.$2").matchAll(/(?<![A-Za-z0-9])\d+(?:\.\d+)?(?![A-Za-z0-9])/g)].map((x) => x[0]).sort().join(",");
const eurAmounts = (s) => [...s.replace(/(\d),(\d)/g, "$1.$2").matchAll(/€\s*(\d+(?:\.\d+)?)|(\d+(?:\.\d+)?)\s*€/g)].map((x) => x[1] || x[2]).sort().join(",");

for (const p of allPaths) {
const ph = LANGS.map((l) => placeholders(flat[l].get(p) || ""));
if (new Set(ph).size > 1) fail("6-漂移", `键 ${p} 三语占位符不一致: zh{${ph[0]}} de{${ph[1]}} en{${ph[2]}}`);
const eur = LANGS.map((l) => eurAmounts(flat[l].get(p) || ""));
if (new Set(eur).size > 1) fail("6-漂移", `键 ${p} 三语欧元金额不一致: zh[${eur[0]}] de[${eur[1]}] en[${eur[2]}]`);
const nums = LANGS.map((l) => numbers(flat[l].get(p) || ""));
if (new Set(nums).size > 1) warn("6-漂移", `键 ${p} 三语数字不一致（多为措辞差异，请人工确认）: zh[${nums[0]}] de[${nums[1]}] en[${nums[2]}]`);
}
if (html.includes("\uFFFD")) fail("6-漂移", "文件含 U+FFFD 替换字符（疑似编码损坏）");

// ---------- 4. 渲染残留扫描 ----------
const CJK_WHITELIST = ["中文"]; // 语言切换按钮的语言名
const CJK_RE = /[\u3400-\u4dbf\u4e00-\u9fff]/;
const LATIN_TOKEN_WHITELIST = new Set([
"Bambu", "Lab", "X2D", "AMS", "HT", "Wedding", "Berlin", "Café", "Müller",
"STL", "STEP", "STP", "3MF", "QR", "CAD", "ZIP", "MB", "mm", "PETG", "PLA",
"PA6-CF", "PET-CF", "ASA", "ABS", "TPU", "Wedding·3D", "3D", "GoatCounter",
]);
function scanCJK(lang, text) {
let t = text;
for (const w of CJK_WHITELIST) t = t.split(w).join(" ");
const m = CJK_RE.exec(t);
if (m) fail("4-残留", `${lang} 渲染含中文残留: …${t.slice(Math.max(0, m.index - 25), m.index + 25).replace(/\s+/g, " ")}…`);
}
function scanLatinSentences(text) {
// 德语特有字符（白名单词除外）直接报警
for (const tok of text.split(/[\s，。：；、！？「」『』（）()\[\]<>·—–\-/\\|]+/)) {
if (/[äöüßÄÖÜ]/.test(tok) &&!LATIN_TOKEN_WHITELIST.has(tok))
fail("4-残留", `zh 渲染含德语词残留: "${tok}"`);
}
const tokens = text.split(/[\s，。：；、！？「」『』（）()\[\]<>·—–/\\|]+/).filter(Boolean);
let run = [];
const flush = () => {
if (run.length >= 5) fail("4-残留", `zh 渲染含拉丁整句残留: "${run.join(" ")}"`);
run = [];
};
for (const tok of tokens) {
const isLatinWord = /[A-Za-zÄÖÜäöüß]/.test(tok) &&!CJK_RE.test(tok) &&!LATIN_TOKEN_WHITELIST.has(tok);
if (isLatinWord) run.push(tok); else flush();
}
flush();
}

async function renderScan() {
let JSDOM;
try {
({ JSDOM} = await import("jsdom"));
} catch {
warn("4-残留", "未找到 jsdom，退化为词典语料扫描（建议 npm i -D jsdom 后重跑真实渲染扫描）");
for (const l of ["de", "en"]) scanCJK(l, [...flat[l].values()].join("\n"));
scanLatinSentences([...flat.zh.values()].join("\n"));
// 内联对象语料
const corpus = (node, l, out = []) => {
if (!node || typeof node!== "object") return out;
if (typeof node[l] === "string" && LANGS.some((k) => k in node)) out.push(node[l]);
for (const v of Object.values(node)) corpus(v, l, out);
return out;
};
for (const l of ["de", "en"]) scanCJK(l, [...corpus(MATERIALS, l),...corpus(SAMPLES, l)].join("\n"));
scanLatinSentences([...corpus(MATERIALS, "zh"),...corpus(SAMPLES, "zh")].join("\n"));
return;
}
const dom = new JSDOM(html, {
url: "https://www.chenshunweng.com/wedding-3d-print/",
runScripts: "dangerously",
pretendToBeVisual: true,
beforeParse(window) {
try { window.localStorage.setItem("w3d-lang", "zh");} catch {}
window.matchMedia = window.matchMedia || (() => ({ matches: true, addEventListener() {}, removeEventListener() {}}));
window.IntersectionObserver = window.IntersectionObserver || class { observe() {} unobserve() {} disconnect() {}};
window.ResizeObserver = window.ResizeObserver || class { observe() {} unobserve() {} disconnect() {}};
window.scrollTo = window.scrollTo || (() => {});
if (window.HTMLElement) window.HTMLElement.prototype.scrollIntoView = () => {};
},
});
const { window} = dom;
await new Promise((r) => setTimeout(r, 300));
for (const l of LANGS) {
const btn = window.document.querySelector(`[data-lang="${l}"]`);
if (btn) btn.click();
await new Promise((r) => setTimeout(r, 120));
const clone = window.document.body.cloneNode(true);
clone.querySelectorAll("script,style").forEach((n) => n.remove());
let text = clone.textContent + "\n" + window.document.title;
for (const el of window.document.querySelectorAll("[placeholder],[aria-label],[title],[alt]")) {
for (const a of ["placeholder", "aria-label", "title", "alt"]) {
const v = el.getAttribute(a);
if (v) text += "\n" + v;
}
}
if (l === "zh") scanLatinSentences(text); else scanCJK(l, text);
}
window.close();
}
await renderScan();

// ---------- 汇总 ----------
for (const w of warnings) console.log(`WARN ${w}`);
if (failures.length) {
console.error(`\n✗ i18n 校验失败（${failures.length} 项）:`);
for (const f of failures) console.error(` ${f}`);
process.exit(1);
}
console.log("\n✓ i18n 校验全绿：键集一致、引用全覆盖、属性有键、渲染无残留、无漂移。");
