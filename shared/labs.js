// One deterministic model per lesson. Parameter tuples: label, min, max, default, step.
const labs = [
  [
    "数轴上的位移",
    "从 a 出发，改变 b 的符号，观察终点在起点哪侧。",
    ["起点 a", -4, 4, 1],
    ["位移 b", -4, 4, 3],
  ],
  [
    "复平面上的加法",
    "蓝色为 z，第二段为 w。让 w 的纵坐标变号，比较和的模。",
    ["实部", -4, 4, 2],
    ["虚部", -4, 4, 1],
    ["w 实部", -3, 3, -1],
    ["w 虚部", -3, 3, 2],
  ],
  [
    "集合与重叠",
    "移动圆心，观察交集。切换操作，比较阴影。",
    ["圆心距", 0, 6, 2, 0.1],
    ["交 0 · 并 1 · 差 2", 0, 2, 0],
  ],
  [
    "二次式的符号",
    "移动两个根，观察曲线低于横轴的区间。让两根重合。",
    ["根 a", -4, 4, -2],
    ["根 b", -4, 4, 2],
  ],
  [
    "指数、对数与幂",
    "比较底数大于1与小于1的曲线。幂模型只画正半轴。",
    ["底数或幂指数", 0.2, 3, 2, 0.1],
    ["指数 0 · 对数 1 · 幂 2", 0, 2, 0],
  ],
  [
    "抛物线的平移",
    "先改 h，再改 k。观察顶点和输入点是否一起移动。",
    ["水平 h", -4, 4, 1],
    ["竖直 k", -4, 4, -2],
    ["输入 x", -5, 5, 2, 0.1],
  ],
  [
    "单位圆与正弦波",
    "让角 θ 走过一圈。横轴以弧度计，圆上高度对应波形值除以振幅。",
    ["θ / °", 0, 360, 45],
    ["振幅", 1, 3, 2],
    ["角速度", 1, 3, 1],
  ],
  [
    "三角形的边与角",
    "固定两边并增大夹角，观察对边和面积。绿色线段为中线。",
    ["底边", 1, 5, 4],
    ["邻边", 1, 5, 3],
    ["夹角 / °", 5, 175, 60],
  ],
  [
    "割线趋近切线",
    "让 h 靠近 0。比较 y=x² 的割线斜率与切线斜率。",
    ["切点 x", -2, 2, 1, 0.1],
    ["增量 h", -2, 2, 1, 0.01],
  ],
  [
    "向量与投影",
    "固定向量 (3,1)，移动另一个向量。当数量积为零时观察投影。",
    ["横分量", -4, 4, 1],
    ["纵分量", -4, 4, 3],
    ["加 0 · 减 1", 0, 1, 0],
  ],
  [
    "旋转长方体",
    "旋转视角，观察竖棱与底面，区分真实直角与投影。",
    ["方位 / °", 0, 360, 35],
    ["仰角 / °", -90, 90, 22],
    ["高", 1, 5, 3],
  ],
  [
    "数列点图",
    "切换等差与等比，观察负公比的符号交替。",
    ["项数", 2, 12, 7],
    ["公差或公比", -2, 2, 1.5, 0.1],
    ["等差 0 · 等比 1", 0, 1, 0],
  ],
  [
    "直线与圆",
    "将截距调到半径，再改变斜率，观察相切条件。",
    ["半径", 1, 5, 3],
    ["斜率", -3, 3, 0, 0.1],
    ["截距", -6, 6, 2, 0.1],
  ],
  [
    "圆锥曲线与焦点",
    "改变半轴，关注标记的焦点。抛物线用 p，忽略 b。",
    ["a 或 p", 1, 5, 4, 0.5],
    ["b", 0.5, 4, 2, 0.5],
    ["椭圆 0 · 双曲线 1 · 抛物线 2", 0, 2, 0],
  ],
  [
    "二项式系数",
    "横轴是选中次数 k。将 k 与 n−k 对照，观察对称性。",
    ["次数 n", 1, 10, 6],
    ["选取 k", 0, 10, 2],
  ],
  [
    "重复试验与频率",
    "每轮独立模拟，比较相同种子下的累计频率与理论概率横线。",
    ["试验次数", 1, 500, 100],
    ["成功率 / %", 0, 100, 50],
    ["随机种子", 1, 100, 17],
  ],
];
const guided = [
  [[2, -3], "终点 −1，在起点左侧。负位移表示向左。"],
  [[2, 1, -2, -1], "实部和虚部分别抵消，和为原点。"],
  [[4, 0], "闭圆盘相切，交集只剩切点，面积为零。"],
  [[2, 2], "两根合并，平方项非负，曲线只接触横轴。"],
  [[0.5, 1], "底数介于 0 与 1 之间，对数随正输入增大而减小。"],
  [[2, -1, 2], "输入等于 h 时平方项消失，取得最小值 k。"],
  [[90, 2, 2], "圆上纵坐标达到 1，函数值为振幅 2。"],
  [[4, 3, 90], "两邻边垂直，面积达到最大值 6。"],
  [[1, 0.01], "割线斜率 2.01 已很接近切线斜率 2，但两点还没重合。"],
  [[1, -3, 0], "3×1+1×(−3)=0，两向量垂直，投影为零。"],
  [[0, 90, 3], "从正上方看，竖棱两端重合，高度没有消失。"],
  [[6, -1, 1], "正负交替，相邻两项之和为零。"],
  [[3, 0, 3], "直线到原点的距离恰好等于半径，只有一个交点。"],
  [[5, 3, 0], "焦点横坐标为正负 4，离心率为 0.8。"],
  [[6, 3], "从 6 个位置选 3 个共有 20 种，位于本行中央。"],
  [[500, 50, 17], "多次重复后，频率可能接近理论值，单次结果仍不确定。"],
];
const rnd = (x) => +x.toFixed(4);
const defaults = (i) => labs[i].slice(2).map((a) => a[3]);
function model(i, [a, b, c, d]) {
  const { sqrt, sin, cos, PI, abs, hypot, max, min } = Math,
    t = (a * PI) / 180,
    u = (b * PI) / 180,
    v = (c * PI) / 180;
  const g = { lines: [], dots: [], paths: [], circles: [], span: 6 };
  function line(x, y, X, Y, color = 0, arrow = false) {
    g.lines.push([x, y, X, Y, color, arrow]);
  }
  function point(x, y, label = "", color = 1) {
    g.dots.push([x, y, label, color]);
  }
  function curve(f, color = 0) {
    g.paths.push([f, color]);
  }
  function circle(x, y, r) {
    g.circles.push([x, y, r]);
  }
  const vec = (x, y, X, Y, k = 0) => line(x, y, X, Y, k, true);
  const end = (text, value) => ({ ...g, text, value });
  switch (i) {
    case 0:
      g.span = 9;
      vec(0, 0, a, 0);
      vec(a, 0.25, a + b, 0.25, 1);
      point(a + b, 0, "终点");
      return end(a + " + (" + b + ") = " + (a + b), a + b);
    case 1:
      g.span = 8;
      vec(0, 0, a, b);
      vec(a, b, a + c, b + d, 1);
      vec(0, 0, a + c, b + d, 2);
      point(a + c, b + d, "和");
      return end(
        "和的坐标 (" +
          (a + c) +
          ", " +
          (b + d) +
          ") · 模 " +
          rnd(hypot(a + c, b + d)),
        hypot(a + c, b + d),
      );
    case 2:
      circle(-a / 2, 0, 2);
      circle(a / 2, 0, 2);
      g.venn = b;
      return end(
        ["A ∩ B", "A ∪ B", "A ∖ B"][b] +
          " · " +
          (a === 0 ? "两集合相等" : a <= 4 ? "有公共点" : "两集合不相交"),
        a <= 4,
      );
    case 3:
      curve((x) => (x - a) * (x - b));
      point(a, 0);
      point(b, 0);
      line(min(a, b), 0, max(a, b), 0, 1);
      return end(
        "y = (x−(" +
          a +
          "))(x−(" +
          b +
          ")) · " +
          (a === b
            ? "无负值"
            : "负值区间 (" + min(a, b) + ", " + max(a, b) + ")"),
        -((a - b) ** 2) / 4,
      );
    case 4:
      if (b === 1 && a === 1) return end("底数不能为 1，请调整参数。", null);
      curve(
        [
          (x) => a ** x,
          (x) => (x > 0 ? Math.log(x) / Math.log(a) : NaN),
          (x) => (x > 0 ? x ** a : NaN),
        ][b],
      );
      return end(
        [
          "y = " + a + "ˣ，定义域 R",
          "y = log 底 " + a + "，x > 0",
          "y = x^" + a + "，显示 x > 0",
        ][b],
        a,
      );
    case 5: {
      let y = (c - a) ** 2 + b;
      curve((x) => (x - a) ** 2 + b);
      point(a, b, "顶点");
      point(c, y, "P", 2);
      return end("顶点 (" + a + ", " + b + ") · f(" + c + ") = " + rnd(y), y);
    }
    case 6: {
      g.span = 8;
      circle(-5, 0, 1);
      vec(-5, 0, -5 + cos(t), sin(t), 1);
      curve((x) => (x >= 0 ? b * sin(c * x) : NaN));
      point(t / c, b * sin(t), "P");
      return end(
        "θ = " +
          rnd(t) +
          " rad · y = " +
          rnd(b * sin(t)) +
          " · 周期 " +
          rnd((2 * PI) / c),
        b * sin(t),
      );
    }
    case 7: {
      const x = b * cos(v),
        y = b * sin(v);
      line(0, 0, a, 0);
      line(0, 0, x, y);
      line(x, y, a, 0);
      line(x, y, a / 2, 0, 1);
      point(x, y, "C");
      return end(
        "对边 " + rnd(hypot(a - x, y)) + " · 面积 " + rnd((a * y) / 2),
        (a * y) / 2,
      );
    }
    case 8:
      curve((x) => x * x);
      curve((x) => 2 * a * (x - a) + a * a, 1);
      if (b) curve((x) => (2 * a + b) * (x - a) + a * a, 2);
      point(a, a * a, "P");
      point(a + b, (a + b) ** 2);
      return end(
        "切线 " +
          rnd(2 * a) +
          " · " +
          (b ? "割线 " + rnd(2 * a + b) : "两点重合，割线未定义"),
        b ? 2 * a + b : null,
      );
    case 9: {
      let s = c ? -1 : 1,
        p = (3 * a + b) / 10;
      g.span = 8;
      vec(0, 0, 3, 1);
      vec(0, 0, a, b, 1);
      vec(0, 0, 3 + s * a, 1 + s * b, 2);
      line(a, b, 3 * p, p, 1);
      point(3 * p, p, "投影");
      return end(
        "数量积 " +
          (3 * a + b) +
          " · " +
          (c ? "差" : "和") +
          " (" +
          (3 + s * a) +
          ", " +
          (1 + s * b) +
          ")",
        3 * a + b,
      );
    }
    case 10: {
      const vertices = [];
      for (let j = 0; j < 8; j++) {
        let x = j & 1 ? 2 : -2,
          y = j & 2 ? 1.5 : -1.5,
          z = j & 4 ? c / 2 : -c / 2;
        let pos = [
          x * cos(t) - y * sin(t),
          z * cos(u) - (x * sin(t) + y * cos(t)) * sin(u),
        ];
        vertices.push(pos);
        point(...pos, "ABDC"[j] || "EFHG"[j - 4]);
        for (let bit of [1, 2, 4])
          if (j & bit) line(...vertices[j - bit], ...pos, bit === 4 ? 1 : 0);
      }
      return end("AE ⟂ 底面 ABCD · AE ∥ BF · 体积 " + 12 * c, 12 * c);
    }
    case 11: {
      if (c && !b) return end("等比数列公比不能为 0", null);
      let sum = 0,
        y;
      g.span = a + 1;
      for (let n = 1; n <= a; n++) {
        y = c ? b ** (n - 1) : 1 + (n - 1) * b;
        sum += y;
        point(n, y);
        g.span = max(g.span, abs(y) * 1.1);
      }
      g.xspan = a * 1.2;
      return end("首项 1 · 末项 " + rnd(y) + " · 前项和 " + rnd(sum), sum);
    }
    case 12: {
      circle(0, 0, a);
      curve((x) => b * x + c, 1);
      let dist = abs(c) / hypot(b, 1),
        h = sqrt(max(0, a * a - dist * dist));
      if (dist <= a + 1e-8)
        for (let sign of [-1, 1]) {
          let x = (-b * c) / (1 + b * b) + (sign * h) / hypot(1, b);
          point(x, b * x + c);
        }
      return end(
        "圆心距直线 " +
          rnd(dist) +
          " · " +
          (abs(dist - a) < 1e-8
            ? "相切"
            : dist < a
              ? "相交，弦长 " + rnd(2 * h)
              : "相离"),
        dist,
      );
    }
    case 13: {
      g.span = 8;
      if (!c && a <= b) return end("横轴为长轴时需要 a > b", null);
      let f = c === 2 ? a / 2 : sqrt(c ? a * a + b * b : a * a - b * b);
      point(f, 0, "F");
      if (c !== 2) point(-f, 0);
      for (let s of [-1, 1])
        curve(
          (x) =>
            s *
            sqrt(
              c === 2
                ? 2 * a * x
                : b * b * (c ? (x * x) / a / a - 1 : 1 - (x * x) / a / a),
            ),
        );
      return end(
        ["椭圆", "双曲线", "抛物线"][c] +
          " · 离心率 " +
          rnd(c === 2 ? 1 : f / a),
        c === 2 ? 1 : f / a,
      );
    }
    case 14: {
      let n = 1,
        result = 0;
      g.bars = [];
      for (let j = 0; j <= a; j++) {
        g.bars.push(Math.round(n));
        if (j === b) result = Math.round(n);
        n *= (a - j) / (j + 1);
      }
      g.active = b;
      return end(
        b > a
          ? "k 不能超过 n"
          : "C(" + a + ", " + b + ") = " + result + " · 系数和 " + 2 ** a,
        result,
      );
    }
    case 15: {
      let seed = c,
        hits = 0;
      g.freq = [];
      g.p = b / 100;
      for (let j = 1; j <= a; j++) {
        seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
        hits += Number(seed / 4294967296 < g.p);
        g.freq.push(hits / j);
      }
      return end(
        "成功 " + hits + " 次 · 频率 " + rnd(hits / a) + " · 理论 " + g.p,
        hits / a,
      );
    }
  }
}

function plot(canvas, g, zoom = 1, dx = 0, dy = 0) {
  const w = canvas.clientWidth,
    h = canvas.clientHeight,
    r = devicePixelRatio;
  canvas.width = w * r;
  canvas.height = h * r;
  const ctx = canvas.getContext("2d"),
    css = getComputedStyle(document.body);
  ctx.scale(r, r);
  const palette = ["--a", "--b", "--c", "--muted", "--line"].map((k) =>
    css.getPropertyValue(k).trim(),
  );
  ctx.lineJoin = "round";
  ctx.font = "12px system-ui";
  function label(s, x, y, k = 3) {
    ctx.fillStyle = palette[k];
    ctx.fillText(s, x, y);
  }
  function path(pts, k = 0, l = 2) {
    ctx.strokeStyle = palette[k];
    ctx.lineWidth = l;
    ctx.beginPath();
    let gap = true;
    for (const [x, y] of pts) {
      if (!Number.isFinite(x + y) || Math.abs(y) > 1e5) {
        gap = true;
        continue;
      }
      if (gap) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
      gap = false;
    }
    ctx.stroke();
  }
  if (g.bars) {
    let step = w / g.bars.length;
    g.bars.forEach((n, i) => {
      ctx.fillStyle = palette[i === g.active ? 1 : 0];
      let y = ((h - 64) * n) / Math.max(...g.bars);
      ctx.fillRect(step * (i + 0.16), h - 30 - y, step * 0.68, y);
      label(i, step * (i + 0.35), h - 10);
      label(n, step * (i + 0.23), h - 38 - y);
    });
    return;
  }
  if (g.freq) {
    let Y = (v) => h - 28 - v * (h - 60);
    path(
      [
        [20, Y(g.p)],
        [w, Y(g.p)],
      ],
      1,
    );
    path(
      g.freq.flatMap((v, i) => [
        [20 + (i * (w - 30)) / g.freq.length, Y(v)],
        [20 + ((i + 1) * (w - 30)) / g.freq.length, Y(v)],
      ]),
    );
    label("1", 3, Y(1));
    label("0", 3, Y(0));
    label("次数 → " + g.freq.length, w - 95, h - 6);
    return;
  }
  let scale = (Math.min(w, h) * zoom) / (2 * g.span),
    sx = g.xspan ? (w / g.xspan) * zoom : scale,
    X = (x) => (g.xspan ? w * 0.06 : w / 2) + dx + x * sx,
    Y = (y) => h / 2 + dy - y * scale;
  let step = 2 ** Math.ceil(Math.log2(27 / scale));
  for (
    let i = -Math.ceil((w + h) / scale / step);
    i <= (w + h) / scale / step;
    i++
  ) {
    let n = i * step,
      x = X(g.xspan ? i : n),
      y = Y(n);
    path(
      [
        [x, 0],
        [x, h],
      ],
      n ? 4 : 3,
      1,
    );
    path(
      [
        [0, y],
        [w, y],
      ],
      n ? 4 : 3,
      1,
    );
    if (n) {
      if (x > 9 && x < w - 8) label(g.xspan ? i : n, x - 5, Y(0) + 16);
      if (y > 12 && y < h - 3) label(n, X(0) + 6, y + 3);
    }
  }
  for (const [x, y, r] of g.circles) {
    ctx.strokeStyle = palette[0];
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(X(x), Y(y), scale * r, 0, 7);
    ctx.stroke();
  }
  if (g.venn !== undefined) {
    const disks = g.circles.map(([x, y, r]) => {
      let p = new Path2D();
      p.arc(X(x), Y(y), scale * r, 0, 7);
      return p;
    });
    ctx.save();
    ctx.fillStyle = palette[1];
    ctx.globalAlpha = 0.45;
    if (!g.venn) {
      ctx.clip(disks[0]);
      ctx.fill(disks[1]);
    } else if (g.venn === 1) disks.forEach((p) => ctx.fill(p));
    else {
      ctx.clip(disks[0]);
      disks[1].rect(0, 0, w, h);
      ctx.fill(disks[1], "evenodd");
    }
    ctx.restore();
    label("A", X(g.circles[0][0]) - 15, Y(0));
    label("B", X(g.circles[1][0]) + 5, Y(0));
  }
  if (g.xspan) g.dots.forEach(([x, y]) => label(rnd(y), X(x) - 4, Y(y) - 8, 1));
  for (let [f, k] of g.paths)
    path(
      Array.from({ length: Math.ceil(w) + 1 }, (_, x) => [
        x,
        Y(f((x - X(0)) / scale)),
      ]),
      k,
      2.5,
    );
  for (let [x, y, m, n, k, arrow] of g.lines) {
    path(
      [
        [X(x), Y(y)],
        [X(m), Y(n)],
      ],
      k,
      2.5,
    );
    let angle = Math.atan2(n - y, m - x);
    if (arrow && (m !== x || n !== y))
      for (let a of [angle + 0.45, angle - 0.45])
        path(
          [
            [X(m), Y(n)],
            [X(m) - 10 * Math.cos(a), Y(n) + 10 * Math.sin(a)],
          ],
          k,
          2.5,
        );
  }
  for (let [x, y, s, k] of g.dots) {
    ctx.fillStyle = palette[k];
    ctx.beginPath();
    ctx.arc(X(x), Y(y), 4, 0, 7);
    ctx.fill();
    if (s) label(s, X(x) + 7, Y(y) - 7, k);
  }
  canvas.setAttribute("aria-label", g.text);
}
