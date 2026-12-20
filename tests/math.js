// Recalculate numeric keys independently of pack.py, run pure models without a WebView.
const fs = require("node:fs"),
  vm = require("node:vm"),
  assert = require("node:assert/strict");
const ctx = vm.createContext({
  window: {},
  document: {},
  katex: require("../shared/vendor/katex.min.js"),
  crypto: globalThis.crypto,
  TextEncoder,
});
const load = (file) =>
  vm.runInContext(fs.readFileSync("shared/" + file + ".js", "utf8"), ctx);
for (let f of ["labs", "course", "model"]) load(f);
const grade = vm.runInContext("grade", ctx);
let rows = vm.runInContext("JSON.parse(bundled.data)", ctx);
const { sqrt, hypot, cos, PI } = Math;
const count = (a, b, test) =>
  Array.from({ length: b - a + 1 }, (_, i) => a + i).filter(test).length;
const factorial = (n) => (n <= 1 ? 1 : n * factorial(n - 1));
const expected = [
  [81 - 16, 98 * 102, 56 / 8, 7 - 2 * (3 - 5)],
  [12 / 4, (25 - 4) / 3, 8 - 1, 1 + 2 / 4],
  [sqrt(49), sqrt(50 / 2), 9 - 25],
  [-4, 1 + 3, 2, 2],
  [-1, 2 * 3 + 1, (4 + 2) / 2, -1],
  [5, hypot(6, 8), 2 + 1, 3],
  [1, 20 - 7, 18 + 17 - 25, 2],
  [2 ** 2, 3, 6 - 2, 1],
  [1, count(1, 5, (x) => x * x < 10), 2 ** 2],
  [6 / -3, -3, 2 + 4, count(-10, 10, (x) => Math.abs(x - 2) < 3)],
  [
    count(1, 5, (x) => (x - 1) * (x - 5) < 0),
    7,
    2,
    -3 / 2,
    count(-10, 10, (x) => (x - 4) / (x - 1) <= 0 && x !== 1),
  ],
  [2 * sqrt(16), 2 * sqrt(16), 1 + 2 * sqrt(4), 6 * 6],
  [5 ** 0, 2 ** -2 * 2 ** 5, 8 * 2, 1 + 3],
  [
    Math.log(81) / Math.log(3),
    Math.log2(8) / -1,
    sqrt(1 + 2 ** 3),
    Math.log10(100),
  ],
  [sqrt(9), Math.cbrt(8) ** 2, sqrt(1 / 0.04), 0.5 ** 2],
  [4, 2 + 1, count(-4, 4, (x) => 9 - x * x >= 0 && x !== 1), (7 - 1) / 2],
  [2, 7 - 4, 3 ** 2 + 1, (-3) ** 2, 2],
  [-3, 7 + 1, 0, 4 * (-1) ** 3],
  [1, cos(PI), -0.6 / 0.8, 4 / 5],
  [1, 0.5, 1 - 4 + 1, 4 / 5, 1],
  [3, 2 / 4, 2, 8 / 2, 0.5],
  [4 / 0.5, 7, 2, 6 / 6],
  [hypot(6, 8), 5, (9 + 25 - 49) / 30, 90 - 40 + 1],
  [(8 * 5) / 2, 9, (6 / 15) * 10, sqrt(25 - 9)],
  [2, 15 / 3, 16 - 4 * 8, 2],
  [3 * 2 ** 2, 1 / 2, 3 * (2 + 1) ** 2 * 2],
  [0, 1 - 3, 27 - 9, 0],
  [1 + 3, (6 * 3) / 2, 2 + (6 * 2) / 3, 0.5],
  [3 + 8, -4 / 2, 2 + 2 * cos(PI / 3), (1 - 2) / 2],
  [2, (-12 + 12) / 5, (3 * 3) / 5],
  [4 - 1, 2 * 2, 12 - 1 - 3 - 4, 6 - 4],
  [6 * 2 ** 2, (9 * 4) / 3, 27 ** (2 / 3), 3 * hypot(3, 4)],
  [4, 5 - 1, 10 / hypot(3, 4), 4 / 5],
  [2 + 2 * 4, (17 - 5) / 4, (4 + 16) / 2, 25 - 16, 4 * 2 ** 3 - 3],
  [2 ** 4, 16 / 8, Math.cbrt(81 / 3), sqrt(36)],
  [(10 * 11) / 2, 2 + 6 + 18 + 54, sqrt(144), 1 - 1 / 5],
  [4, 5 - 2 * 2, 1 + 4 / 2, 15 / hypot(3, 4)],
  [sqrt(25), -3, hypot(3, 4)],
  [6, 2 * sqrt(169 - 25), 5 * hypot(3, 4), sqrt(169 - 25)],
  [10, sqrt(169 - 25), 3 / sqrt(1 - 0.8 ** 2), 8 / 4],
  [4, 2 * hypot(6, 8), 100 - 25, 1 + 4],
  [4 / 4, -12 / 4, 16 / 8 + 2, 2 * 3],
  [2 + 3, 4 * 3, 4 * 4],
  [factorial(3), (6 * 5) / 2, factorial(4), 2 * factorial(3)],
  [4, (5 * 4) / 2, 6 * 2 ** 2, 2 ** 5 / 2],
  [15 / 3, (4 + 4) / 2, 3 ** 2 * 2, 0.03 * 10 * 200, (3 + 5) / 2, 9 - 2 * 3],
  [1 / 2, 1 / 4, ((3 / 5) * 2) / 4, (0.9 + 1) / 2],
  [10 * 0.2, 4 * 0.5 * 0.5, 1 - 0.5 ** 3, 0.7 * 2 - 0.3, (2 * 3) / 10, 1 / 2],
];
assert.equal(rows.length, 48);
for (const [i, x] of rows.entries()) {
  assert.equal(x.questions.length, expected[i].length);
  x.questions.forEach((q, j) => assert(grade(expected[i][j], q), q.id));
}
for (let i = 0; i < 16; i++) {
  let params = vm.runInContext("labs[" + i + "].slice(2)", ctx);
  for (let mask = 0; mask < 2 ** params.length; mask++) {
    const v = params.map((p, j) => p[1 + ((mask >> j) & 1)]);
    let g = ctx.model(i, v);
    assert(g.text && !/NaN|Infinity/.test(g.text), i);
    for (let p of g.dots) assert(Number.isFinite(p[0] + p[1]));
  }
}
assert.equal(ctx.model(8, [1.5, 0.01]).value, 3.01);
assert.equal(ctx.model(8, [1, 0]).value, null);
assert.equal(ctx.model(12, [5, 0, 5]).value, 5);
assert(Number.isNaN(ctx.model(4, [2, 1]).paths[0][0](-1)));
assert.equal(ctx.model(11, [5, 2, 1]).value, 31);
assert.equal(ctx.model(15, [500, 100, 10]).value, 1);
assert.equal(ctx.model(14, [10, 5]).value, 252);
assert(!grade("1/0", { a: "0" }));
vm.runInContext("parsePack(bundled)", ctx).then(() =>
  console.log("195 个答案、16 个实验、公式和引用校验通过"),
);
