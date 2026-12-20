"use strict";
const $ = (s) => document.querySelector(s),
  esc = (x) =>
    String(x ?? "").replace(/[&<>"']/g, (c) => "&#" + c.charCodeAt(0) + ";");
const subjects = {
  math: "数学",
  physics: "物理",
  chemistry: "化学",
  geography: "地理",
};
const subjectOf = (x) => x.id.split(".")[0];
const fresh = () => ({
  schema: 1,
  theme: 0,
  palette: 1,
  quality: 0,
  reduce: false,
  font: 17,
  layout: 1,
  collapsed: false,
  level: 0,
  current: "math.00.0",
  page: "home",
  progress: {},
  notes: {},
  favorites: {},
  tasks: [],
  attempts: [],
  drafts: {},
  experiments: {},
  assess: {},
  pending: {},
  pack: null,
  extras: {},
  training: null,
});
let db, state, items, byId, current, toastTimer;
function toast(message) {
  if ($("dialog[open]")) {
    let note = $("dialog .notice");
    if (!note) {
      note = document.createElement("aside");
      note.className = "notice";
      $("dialog").prepend(note);
    }
    note.textContent = message;
    return;
  }
  const e = $("output");
  e.textContent = message;
  e.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => e.classList.remove("show"), 3300);
}
const check = (ok, err = "格式或引用无效") => {
  if (!ok) throw Error(err);
};
const str = (v) => typeof v === "string";
const record = (v) => v && typeof v === "object" && !Array.isArray(v);
const validLevel = (x) => Number.isInteger(x) && x >= 0 && x <= 5;
function numeric(s) {
  const v = String(s).replaceAll("−", "-").trim();
  if (!/^[+-]?(?:\d+\.?\d*|\.\d+)(?:\/[+-]?\d+)?$/.test(v)) return NaN;
  const [a, b = 1] = v.split("/");
  return +b === 0 ? NaN : +a / b;
}
const grade = (s, q) => Math.abs(numeric(s) - numeric(q.a)) < 1e-7;
async function hash(s) {
  return Array.from(
    new Uint8Array(
      await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)),
    ),
    (n) => n.toString(16).padStart(2, "0"),
  ).join("");
}
async function parsePack(p, old = []) {
  check(
    p.schema === 1 &&
      p.minimum === 1 &&
      Object.hasOwn(subjects, p.subject) &&
      Number.isSafeInteger(p.version) &&
      p.version >= 1 &&
      str(p.data) &&
      p.data.length < 3000000,
    "不支持的内容版本或学科",
  );
  check((await hash(p.data)) === p.sha256, "内容校验值不符");
  const rows = JSON.parse(p.data),
    ids = new Set(),
    qid = new Set();
  check(Array.isArray(rows) && rows.length > 0 && rows.length <= 500);
  for (const x of rows) {
    check(
      /^[a-z]+\.\d\d\.\d+$/.test(x.id) &&
        subjectOf(x) === p.subject &&
        x.lesson === +x.id.split(".")[1] &&
        (p.subject !== "math" || !!labs[x.lesson]) &&
        !ids.has(x.id) &&
        str(x.parent) &&
        (!x.parent || ids.has(x.parent)),
    );
    ids.add(x.id);
    for (const k of "title name book exam intro formula why trap example step solution".split(
      " ",
    ))
      check(str(x[k]) && x[k].length > 0 && x[k].length < 3000);
    check(x.formula.length < 256);
    katex.renderToString(x.formula, {
      trust: false,
      maxExpand: 200,
      maxSize: 12,
    });
    check(
      Array.isArray(x.questions) &&
        x.questions.length >= 3 &&
        x.questions.length <= 100,
    );
    for (const [i, q] of x.questions.entries()) {
      check(
        q.id === x.id + ".q" + i &&
          str(q.q) &&
          q.q &&
          str(q.reason) &&
          q.reason &&
          str(q.a) &&
          Number.isFinite(numeric(q.a)),
      );
      if (i >= 3) check(str(q.label) && str(q.detail) && str(q.pages));
      qid.add(q.id);
    }
  }
  for (const x of old)
    check(
      ids.has(x.id) && x.questions.every((q) => qid.has(q.id)),
      "新版缺失原有知识或题目",
    );
  return rows;
}
function verifyAssessment(a, id, map) {
  check(
    a.knowledgeId === id &&
      str(a.diagnosis) &&
      a.diagnosis.trim() &&
      typeof a.insufficientEvidence === "boolean" &&
      (validLevel(a.suggestedLevel) ||
        (a.insufficientEvidence && a.suggestedLevel === null)),
  );
  check(
    Array.isArray(a.evidence) &&
      a.evidence.length &&
      a.evidence.every(str) &&
      Array.isArray(a.recommendations) &&
      a.recommendations.every((k) => Object.hasOwn(map, k)) &&
      Array.isArray(a.errorTags) &&
      a.errorTags.every((k) =>
        [
          "concept",
          "condition",
          "method",
          "logic",
          "calculation",
          "reading",
          "transfer",
        ].includes(k),
      ),
  );
}
async function validate(s) {
  check(
    record(s) &&
      s.schema === 1 &&
      Object.keys(s).every((k) => Object.hasOwn(fresh(), k)),
    "备份版本不兼容",
  );
  let base = JSON.parse(bundled.data);
  const rows = s.pack ? await parsePack(s.pack, base) : base;
  check(record(s.extras));
  for (const [k, p] of Object.entries(s.extras)) {
    check(k !== "math" && p.subject === k);
    rows.push(...(await parsePack(p)));
  }
  check(s.page !== "lab" || s.current.startsWith("math."));
  const map = Object.fromEntries(rows.map((x) => [x.id, x])),
    known = (k) => Object.hasOwn(map, k);
  if (s.training) {
    const { ids, index, q } = s.training;
    check(
      Array.isArray(ids) &&
        ids.every(known) &&
        Number.isInteger(index) &&
        known(ids[index]) &&
        Number.isInteger(q) &&
        map[ids[index]].questions[q],
    );
  }
  check(
    known(s.current) &&
      [
        "home",
        "learn",
        "read",
        "labs",
        "lab",
        "train",
        "quiz",
        "me",
        "settings",
      ].includes(s.page),
  );
  for (let [k, max] of Object.entries({
    layout: 2,
    theme: 3,
    palette: 2,
    quality: 1,
    level: 2,
    font: 28,
  }))
    check(Number.isInteger(s[k]) && s[k] >= 0 && s[k] <= max);
  check(s.font >= 14);
  for (let k of ["favorites", "notes", "progress", "pending", "assess"]) {
    check(record(s[k]));
    for (const [id, v] of Object.entries(s[k])) {
      check(known(id));
      if (k === "assess") {
        verifyAssessment(v, id, map);
        check(validLevel(v.level) && Number.isFinite(v.time));
      } else if (k === "progress")
        check(
          record(v) && Number.isFinite(v.scroll) && Number.isFinite(v.time),
        );
      else check(k === "notes" ? str(v) : typeof v === "boolean");
    }
  }
  check(
    Array.isArray(s.tasks) &&
      s.tasks.every((t) => known(t.id) && str(t.date) && str(t.title)),
  );
  const qids = new Set(rows.flatMap((x) => x.questions.map((q) => q.id)));
  check(
    Array.isArray(s.attempts) &&
      s.attempts.every(
        (a) =>
          known(a.id) &&
          qids.has(a.qid) &&
          a.qid.startsWith(a.id + ".") &&
          str(a.answer) &&
          str(a.steps) &&
          typeof a.ok === "boolean" &&
          Number.isFinite(a.time),
      ),
  );
  check(
    record(s.drafts) &&
      Object.entries(s.drafts).every(
        ([k, v]) => qids.has(k) && str(v.answer) && str(v.steps),
      ),
  );
  check(record(s.experiments));
  for (let [i, v] of Object.entries(s.experiments)) {
    check(/^([0-9]|1[0-5])$/.test(i));
    for (let p of [v.p, v.snapshot].filter((p) => p !== undefined))
      check(
        Array.isArray(p) &&
          p.length === defaults(i).length &&
          p.every(
            (x, j) =>
              Number.isFinite(x) &&
              x >= labs[i][j + 2][1] &&
              x <= labs[i][j + 2][2],
          ),
      );
    check(Array.isArray(v.p) && typeof v.free === "boolean");
  }
  return rows;
}
function activate(s, rows) {
  state = s;
  items = rows;
  byId = Object.fromEntries(rows.map((x) => [x.id, x]));
  current = byId[s.current];
}
function write(s = state) {
  return new Promise((resolve, reject) => {
    let tx = db.transaction("study", "readwrite");
    tx.oncomplete = resolve;
    tx.onabort = () => reject(Error("保存失败，请检查剩余空间"));
    tx.objectStore("study").put(s, "data");
  });
}
let timer;
function persist(now = false) {
  clearTimeout(timer);
  const run = () => write().catch((e) => toast(e.message));
  if (now) return run();
  timer = setTimeout(run, 300);
}
async function restore(s) {
  let rows = await validate(s);
  clearTimeout(timer);
  await write(s);
  activate(s, rows);
}
async function init() {
  db = await new Promise((resolve, reject) => {
    let r = indexedDB.open("study", 1);
    r.onupgradeneeded = () => r.result.createObjectStore("study");
    r.onsuccess = () => resolve(r.result);
    r.onerror = () => reject(r.error);
  });
  let s = await new Promise((resolve, reject) => {
    let r = db.transaction("study").objectStore("study").get("data");
    r.onsuccess = () => resolve(r.result || fresh());
    r.onerror = () => reject(r.error);
  });
  activate(s, await validate(s));
}
const nativeAndroid = !!window.Study,
  windows = window.chrome?.webview;
let sequence = 0;
const jobs = new Map();
function reply(id, ok, value) {
  let job = jobs.get(id);
  if (!job) return;
  jobs.delete(id);
  if (ok) job.resolve(value);
  else job.reject(Error(value));
}
windows?.addEventListener("message", (e) => reply(...e.data));
function bridge(op, p = {}) {
  return new Promise((resolve, reject) => {
    const id = ++sequence,
      data = JSON.stringify({ id, op, ...p });
    if (!nativeAndroid && !windows)
      return reject(Error("请在安装版中使用此功能"));
    jobs.set(id, { resolve, reject });
    if (nativeAndroid) Study.send(data);
    else windows.postMessage(data);
  });
}
const today = () => {
  let d = new Date();
  return new Date(+d - d.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 10);
};
const when = (t) => new Date(t).toLocaleString("zh-CN");
const pct = (a) =>
  a.length
    ? Math.round((100 * a.filter((x) => x.ok).length) / a.length) + "%"
    : "—";
const attempts = (id) => state.attempts.filter((a) => a.id === id);
async function encodeBackup() {
  let data = JSON.stringify(state);
  check(
    new TextEncoder().encode(data).length < 3600000,
    "记录超出单文件容量，请先导出较小的内容包",
  );
  return JSON.stringify({ type: "study", data, hash: await hash(data) });
}
async function decodeBackup(x) {
  check(
    x.type === "study" && str(x.data) && x.hash === (await hash(x.data)),
    "备份不完整或已损坏",
  );
  const s = JSON.parse(x.data);
  await validate(s);
  return s;
}
