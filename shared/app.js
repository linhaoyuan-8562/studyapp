"use strict";
const icon = (k) => (icons[k] ? icons[k] + "</svg>" : "");
const sections = ["首页", "学习", "实验", "训练", "我的"],
  routes = ["home", "learn", "labs", "train", "me"],
  symbols = ["house", "book-open", "flask-conical", "pen-line", "user-round"];
const levels = ["基础", "标准", "进阶"],
  modes = ["跟随系统", "深色", "浅色", "阅读"];
const paints = [
  ["#101114", "#1C1E23", "#D5DBE5", "#929BAA", "#384458", "#425e67"],
  ["#0B121C", "#182534", "#69ADFF", "#65D8CC", "#195fbd", "#08746e"],
  ["#13111C", "#242032", "#AB98FF", "#83B1FF", "#6546bc", "#285ba5"],
];
let actions = [],
  historyStack = [],
  labCleanup,
  indexMode = 0,
  sub = 0,
  qindex = 0,
  answerShown = false,
  graded = false,
  hints = 0,
  subject = "数学",
  session = [],
  cursor = 0;
const sys = matchMedia("(prefers-color-scheme:dark)");
function act(fn) {
  return actions.push(fn) - 1;
}
const btn = (s, fn, cls = "", ic = "", label = s) =>
  '<button class="' +
  cls +
  '" aria-label="' +
  esc(label) +
  '" data-click="' +
  act(fn) +
  '">' +
  icon(ic) +
  s +
  "</button>";
const field = (s, value, fn, type = "text", extra = "") =>
  "<label>" +
  esc(s) +
  '<input type="' +
  type +
  '" value="' +
  esc(value) +
  '" data-edit="' +
  act(fn) +
  '" ' +
  extra +
  "></label>";
const area = (s, value, fn) =>
  "<label>" +
  s +
  '<textarea rows="3" data-edit="' +
  act(fn) +
  '">' +
  esc(value) +
  "</textarea></label>";
const row = (...s) => '<div class="row">' + s.join("") + "</div>";
const card = (h, s, c = "") =>
  '<section class="' +
  c +
  '">' +
  (h ? "<h2>" + h + "</h2>" : "") +
  s +
  "</section>";
const tabs = (names, n, f) =>
  '<div class="tabs">' +
  names.map((x, i) => btn(x, () => f(i), i === n ? "on" : "")).join("") +
  "</div>";
const hint = (s) => '<p class="hint">' + esc(s) + "</p>";
const tag = (s) => "<small>" + esc(s) + "</small>";
const number = (x) => String(x).padStart(2, "0");
const lesson = (x) => "第 " + number(x.lesson) + " 课 · " + esc(x.name);
const math = (x) =>
  '<div class="formula">' +
  katex.renderToString(x.formula, {
    trust: false,
    maxSize: 12,
    maxExpand: 200,
  }) +
  "</div>";
const toggle = (k, v) => {
  state[k] = v;
  persist();
  render();
};
const selectLevel = () =>
  tabs(levels, state.level, (i) => {
    qindex = i;
    resetAnswer();
    toggle("level", i);
  });
const related = (x, extra = "") =>
  btn(
    "<span>" + esc(x.title) + tag(extra || x.name) + "</span> →",
    () => go("read", x.id),
    "entry",
  );
const dialog = $("dialog");
function closeDialog() {
  if (dialog.open) dialog.close();
}
function modal(title, body) {
  dialog.innerHTML =
    row(
      "<h2>" + esc(title) + "</h2>",
      btn("", closeDialog, "push", "x", "关闭"),
    ) + body;
  if (!dialog.open) dialog.showModal();
}
function confirmDo(message, fn) {
  modal(
    "请确认",
    hint(message) +
      row(
        btn("取消", closeDialog),
        btn(
          "确定",
          () => {
            closeDialog();
            return fn();
          },
          "primary",
        ),
      ),
  );
}
document.addEventListener("click", async (e) => {
  const el = e.target.closest("[data-click]");
  if (!el) return;
  try {
    await actions[el.dataset.click](el);
  } catch (err) {
    toast(err.message);
  }
});
document.addEventListener("input", (e) => {
  if (e.target.dataset.edit)
    actions[e.target.dataset.edit](e.target.value, e.target);
});
function go(page, id = state.current, back = false) {
  if (state.page === "read" && state.progress[state.current])
    state.progress[state.current].scroll = scrollY;
  if (!back && (state.page !== page || state.current !== id))
    historyStack.push([state.page, state.current, qindex]);
  closeDialog();
  current = byId[id];
  subject = subjects[subjectOf(current)];
  state.current = id;
  state.page = page;
  if (page === "read")
    state.progress[id] = {
      time: Date.now(),
      scroll: state.progress[id]?.scroll || 0,
    };
  persist(true);
  render(false);
}
function backPage() {
  if (dialog.open) return closeDialog();
  let t = historyStack.pop();
  if (t) {
    if (t[0] === "quiz") {
      cursor = 0;
      session = [t[1]];
    }
    qindex = t[2];
    resetAnswer();
    go(t[0], t[1], true);
  } else if (state.page !== "home") go("home", state.current, true);
  else return false;
  return true;
}
const setTitle = () =>
  sections[routes.indexOf(state.page)] ||
  { lab: "交互实验", quiz: "答题", settings: "设置", read: "知识学习" }[
    state.page
  ];
function theme() {
  let p = paints[state.palette],
    dark = state.theme === 1 || (state.theme === 0 && sys.matches),
    reading = state.theme === 3;
  let [bg, panel, a, b] = dark
    ? p
    : [
        reading ? "#f6f1e6" : "#edf3fb",
        reading ? "#fffaf1" : "#ffffff",
        p[4],
        p[5],
      ];
  const fg = dark ? "#f1f6ff" : "#182335";
  for (let [k, v] of Object.entries({
    bg,
    panel,
    a,
    b,
    fg,
    c: dark ? "#ffba78" : "#b34817",
    muted: dark ? "#b3bfd1" : "#516279",
    line: dark ? "#ffffff21" : "#152b501f",
  }))
    document.documentElement.style.setProperty("--" + k, v);
  document.documentElement.style.fontSize = state.font + "px";
  document.body.className = [
    nativeAndroid ? "android" : "",
    state.collapsed ? "mini" : "",
    state.reduce ? "reduce" : "",
    state.quality ? "liquid" : "",
    dark ? "dark" : "",
    reading ? "paper" : "",
  ].join(" ");
  if (nativeAndroid)
    bridge("theme", {
      bg,
      fg,
      tint: a,
      title: setTitle(),
      high: !!state.quality,
    }).then((mode) => {
      if (state.quality && mode === "soft" && $("#fx"))
        $("#fx").textContent = "原生标题栏未启用透镜，使用兼容材质。";
    });
}
function render(keep = true) {
  if (!state) return;
  closeDialog();
  labCleanup?.();
  labCleanup = null;
  const prev = window.scrollY;
  actions = [];
  theme();
  let r = state.page,
    active =
      { read: "learn", lab: "labs", quiz: "train", settings: "me" }[r] || r;
  $("nav").innerHTML =
    btn(
      "学习",
      () => toggle("collapsed", !state.collapsed),
      "brand",
      "panel-left",
      "展开或折叠导航",
    ) +
    sections
      .map((s, i) =>
        btn(
          "<span>" + s + "</span>",
          () => go(routes[i]),
          active === routes[i] ? "on" : "",
          symbols[i],
          s,
        ),
      )
      .join("") +
    btn("<span>设置</span>", () => go("settings"), "gear", "settings", "设置");
  $("header").innerHTML =
    (historyStack.length ? btn("", backPage, "", "chevron-left", "返回") : "") +
    "<strong>" +
    setTitle() +
    "</strong>" +
    btn("搜索", () => searchDialog(), "push", "search") +
    btn("", () => go("settings"), "", "settings", "设置") +
    (nativeAndroid ? "" : btn("AI 助手", assistant, "accent", "sparkles"));
  $("main").innerHTML = {
    home,
    learn,
    read,
    labs: gallery,
    lab: () => laboratory(false),
    train,
    quiz: () => exercise(false),
    me,
    settings,
  }[r]();
  if ($("#graph")) bindLab();
  window.scrollTo(
    0,
    keep ? prev : r === "read" ? state.progress[current.id]?.scroll || 0 : 0,
  );
}
window.addEventListener(
  "scroll",
  () => {
    if (state?.page === "read" && state.progress[current.id]) {
      state.progress[current.id].scroll = scrollY;
      persist();
    }
  },
  { passive: true },
);
document.addEventListener("visibilitychange", () => {
  if (document.hidden && state) persist(true);
});
sys.addEventListener("change", () => render());
const heroArt =
  '<svg class="orbit" viewBox="0 0 300 240" aria-hidden="true"><defs><radialGradient id="ball" cx=".32" cy=".2" r=".8"><stop stop-color="white"/><stop offset=".34" stop-color="var(--b)" stop-opacity=".8"/><stop offset=".7" stop-color="var(--a)" stop-opacity=".35"/><stop offset="1" stop-color="var(--a)"/></radialGradient></defs><g transform="rotate(-28 150 120)"><circle cx="150" cy="118" r="73" fill="url(#ball)"/><g fill="none" stroke="currentColor" opacity=".62"><ellipse cx="150" cy="118" rx="138" ry="42"/><ellipse cx="150" cy="118" rx="121" ry="30"/><ellipse cx="150" cy="118" rx="73" ry="25" transform="rotate(80 150 118)"/></g><circle cx="40" cy="143" r="9" fill="url(#ball)"/><circle cx="246" cy="86" r="6" fill="currentColor"/></g></svg>';
function home() {
  let all = state.attempts,
    opened = Object.keys(state.progress).sort(
      (a, b) => state.progress[b].time - state.progress[a].time,
    ),
    last = byId[opened[0]] || items[0],
    bad = [...new Set(all.filter((a) => !a.ok && !a.review).map((a) => a.id))],
    due = state.tasks.filter((t) => t.date <= today() && !t.done);
  return (
    '<div class="grid">' +
    card(
      "",
      heroArt +
        tag(
          opened.length
            ? "继续学习  /  " + subjects[subjectOf(last)]
            : "从这里开始  /  数学",
        ) +
        "<h1>" +
        esc(last.title) +
        "</h1><p>" +
        lesson(last) +
        "</p>" +
        btn(
          opened.length ? "回到课程" : "开始学习",
          () => go("read", last.id),
          "primary",
          "arrow-right",
        ),
      "hero",
    ) +
    card(
      "学习概览",
      '<div class="stats">' +
        [
          [opened.length, "已读知识点"],
          [all.length, "已作答"],
          [pct(all), "正确率"],
        ]
          .map(([v, t]) => "<div><b>" + v + "</b>" + tag(t) + "</div>")
          .join("") +
        '</div><progress max="' +
        items.length +
        '" value="' +
        opened.length +
        '"></progress>' +
        hint("已打开 " + opened.length + " / " + items.length + " 个知识点") +
        btn("查看学习记录", () => go("me"), "", "chart-no-axes-column"),
    ) +
    card(
      "今日计划  ·  " + due.length,
      (due.map((t) => related(byId[t.id], t.title)).join("") ||
        hint("今天还没有待办安排。")) +
        btn("添加计划", plan, "", "calendar-days"),
    ) +
    card(
      "待复习  ·  " + bad.length,
      bad
        .slice(0, 4)
        .map((id) => related(byId[id], "有未复习的错题"))
        .join("") || hint("错题和薄弱知识会在这里汇总。"),
    ) +
    card(
      "最近学习",
      opened
        .slice(0, 4)
        .map((k) => related(byId[k], when(state.progress[k].time)))
        .join("") || hint("打开课程后自动保存阅读位置。"),
    ) +
    card(
      "收藏与常用实验",
      favorites() +
        Object.entries(state.experiments)
          .sort((a, b) => b[1].time - a[1].time)
          .slice(0, 3)
          .map(([i]) =>
            btn(
              labs[i][0],
              () => go("lab", items.find((x) => x.lesson === +i).id),
              "entry",
              "flask-conical",
            ),
          )
          .join(""),
    ) +
    "</div>"
  );
}
function favorites() {
  return (
    items
      .filter((x) => state.favorites[x.id])
      .map((x) => related(x))
      .join("") || hint("在知识点页面点收藏即可添加。")
  );
}
function results(s) {
  return items.filter((x) =>
    [
      x.title,
      x.name,
      x.exam,
      x.book,
      x.pages,
      x.formula,
      x.id,
      x.intro,
      x.why,
      x.example,
      state.notes[x.id],
      state.favorites[x.id] ? "收藏" : "",
      ...x.questions.flatMap((q) => [q.q, q.label, q.detail, q.id, q.pages]),
    ]
      .join(" ")
      .toLowerCase()
      .includes(s.trim().toLowerCase()),
  );
}
function searchDialog() {
  const update = (s) => {
    $("#matches").innerHTML =
      results(s)
        .map((x) => related(x))
        .join("") || hint("没有匹配到内容");
  };
  modal(
    "全局搜索",
    field("课程、公式、题目、收藏或笔记", "", update, "search") +
      '<div id="matches"></div>',
  );
  update("");
  $("dialog input").focus();
}
function learn() {
  const groups = new Map();
  for (let x of items.filter((t) => subjects[subjectOf(t)] === subject)) {
    let key = [
      lesson(x),
      esc(x.book),
      esc(x.exam),
      x.parent ? "前置 · " + esc(byId[x.parent].title) : "起点",
    ][indexMode];
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(x);
  }
  return (
    row(
      tabs(
        ["数学", "物理", "化学", "地理"],
        ["数学", "物理", "化学", "地理"].indexOf(subject),
        (i) => {
          subject = ["数学", "物理", "化学", "地理"][i];
          let first = items.find((t) => subjects[subjectOf(t)] === subject);
          if (first) {
            current = first;
            state.current = first.id;
            persist();
          }
          render();
        },
      ),
      selectLevel(),
    ) +
    (!groups.size
      ? card(subject, hint("该学科内容待建设。"))
      : tabs(["主课程", "教材", "考点", "知识地图"], indexMode, (i) => {
          indexMode = i;
          render();
        }) +
        '<div class="catalog"><div>' +
        [...groups]
          .map(
            ([k, list]) =>
              "<details " +
              (list.includes(current) ? "open" : "") +
              "><summary>" +
              k +
              "</summary>" +
              list
                .map((x) =>
                  btn(
                    esc(x.title),
                    () => {
                      current = x;
                      state.current = x.id;
                      persist();
                      render();
                    },
                    "entry " + (current === x ? "on" : ""),
                  ),
                )
                .join("") +
              "</details>",
          )
          .join("") +
        "</div>" +
        card(
          esc(current.title),
          hint(current.book) +
            "<p>" +
            esc(current.intro) +
            "</p>" +
            math(current) +
            row(
              btn("进入学习", () => go("read"), "primary", "arrow-right"),
              btn("练习", () => start([current.id]), "", "pen-line"),
            ),
          "sticky",
        ) +
        "</div>")
  );
}
function note() {
  let id = current.id;
  modal(
    current.title,
    area("知识笔记 · 自动保存", state.notes[id], (v) => {
      state.notes[id] = v;
      persist();
    }) + btn("完成", () => render(), "primary"),
  );
}
function read() {
  let x = current,
    i = items.indexOf(x),
    l = state.layout;
  const text = card(
    "",
    tag(lesson(x)) +
      "<h1>" +
      esc(x.title) +
      "</h1>" +
      hint(x.book + " · " + x.exam + (x.pages ? " · PDF 页 " + x.pages : "")) +
      row(
        selectLevel(),
        btn(
          state.favorites[x.id] ? "已收藏" : "收藏",
          () => {
            state.favorites[x.id] = !state.favorites[x.id];
            persist();
            render();
          },
          "",
          "bookmark",
        ),
        btn("笔记", note, "", "notebook-pen"),
      ) +
      (x.parent ? related(byId[x.parent], "前置知识") : "") +
      "<p>" +
      esc(x.intro) +
      "</p>" +
      math(x) +
      "<h3>原理探究</h3><p>" +
      esc(x.why) +
      "</p><aside>注意 · " +
      esc(x.trap) +
      "</aside>" +
      "<h3>分步例题</h3>" +
      esc(x.example) +
      "<details " +
      (!state.level ? "open" : "") +
      "><summary>第一步 · 思路</summary>" +
      esc(x.step) +
      "<details><summary>第二步 · 计算与结论</summary>" +
      esc(x.solution) +
      "</details></details>" +
      "<h3>考点拓展</h3>" +
      x.questions
        .slice(3)
        .map(
          (q, j) =>
            "<details " +
            (state.level === 2 ? "open" : "") +
            "><summary>" +
            esc(q.label) +
            "</summary>" +
            tag("原笔记 PDF 页 " + q.pages) +
            "<p>" +
            esc(q.detail) +
            "</p>" +
            btn("专项练习", () => start([x.id], j + 3)) +
            "</details>",
        )
        .join("") +
      "<h3>复习卡</h3>" +
      math(x) +
      hint(x.trap) +
      row(
        btn("加入计划", plan),
        btn("随堂检测", () => start([x.id]), "primary"),
      ) +
      row(
        i ? related(items[i - 1], "上一节") : "",
        i < items.length - 1 ? related(items[i + 1], "下一节") : "",
      ),
  );
  return (
    tabs(["阅读", "双栏", "工作台"], l, (v) => toggle("layout", v)) +
    '<div class="lesson mode' +
    (subjectOf(x) === "math" ? l : 0) +
    '">' +
    (l === 2
      ? card(
          "本课目录",
          items
            .filter(
              (y) => subjectOf(y) === subjectOf(x) && y.lesson === x.lesson,
            )
            .map((y) => related(y))
            .join(""),
          "toc",
        )
      : "") +
    text +
    (subjectOf(x) === "math" ? laboratory(true) : "") +
    "</div>"
  );
}
function gallery() {
  return (
    '<h1>交互实验室</h1><div class="grid tiles">' +
    labs
      .map(([title, desc], i) =>
        card(
          "",
          tag("实验 " + number(i)) +
            "<h2>" +
            title +
            "</h2>" +
            hint(desc) +
            btn(
              "进入实验",
              () => go("lab", items.find((x) => x.lesson === i).id),
              "accent",
              "flask-conical",
            ),
        ),
      )
      .join("") +
    "</div>"
  );
}
function laboratory(embedded) {
  const i = current.lesson,
    L = labs[i],
    v = state.experiments[i] || { p: defaults(i), free: false };
  const draw = () => {
    let g = model(i, v.p);
    plot($("#graph"), g, z, dx, dy);
    $("#value").textContent = g.text;
  };
  let z = 1,
    dx = 0,
    dy = 0;
  const save = () => {
    v.time = Date.now();
    state.experiments[i] = v;
    persist();
  };
  const change = (j, n) => {
    if ($("#guideResult")) $("#guideResult").textContent = "";
    v.p[j] = +n;
    $("#val" + j).textContent = n;
    draw();
    save();
  };
  const controls = L.slice(2)
    .map(
      ([t, min, max, init, step = 1], j) =>
        "<label>" +
        t +
        ' <b id="val' +
        j +
        '">' +
        v.p[j] +
        '</b><input type="range" min="' +
        min +
        '" max="' +
        max +
        '" step="' +
        step +
        '" value="' +
        v.p[j] +
        '" data-edit="' +
        act((n) => change(j, n)) +
        '">' +
        tag(min + " 至 " + max + " · 步长 " + step) +
        "</label>",
    )
    .join("");
  let animation;
  const stop = () => {
    clearInterval(animation);
    animation = null;
  };
  const animate = (el) => {
    if (animation) {
      stop();
      el.textContent = "播放";
      return;
    }
    el.textContent = "暂停";
    let slider = $("main input[type=range]");
    animation = setInterval(() => {
      let n = v.p[0] + 1;
      if (n > +slider.max) n = +slider.min;
      slider.value = n;
      change(0, n);
    }, 50);
  };
  bindLab = () => {
    const c = $("#graph");
    let pos;
    c.onpointerdown = (e) => {
      pos = [e.clientX - dx, e.clientY - dy];
      c.setPointerCapture(e.pointerId);
    };
    c.onpointermove = (e) => {
      if (pos) {
        dx = Math.max(
          -c.clientWidth,
          Math.min(c.clientWidth, e.clientX - pos[0]),
        );
        dy = Math.max(
          -c.clientHeight,
          Math.min(c.clientHeight, e.clientY - pos[1]),
        );
        draw();
      }
    };
    c.onlostpointercapture = () => (pos = null);
    const ro = new ResizeObserver(draw);
    ro.observe(c);
    draw();
    labCleanup = () => {
      stop();
      ro.disconnect();
    };
  };
  return card(
    L[0],
    '<div class="lab ' +
      (embedded ? "embed" : "") +
      '"><div><canvas id="graph" role="img"></canvas><strong id="value"></strong>' +
      row(
        ...(i < 14
          ? [
              btn("−", () => {
                z = Math.max(0.25, z / 1.3);
                draw();
              }),
              btn("+", () => {
                z = Math.min(8, z * 1.3);
                draw();
              }),
            ]
          : []),
        btn(
          "复位",
          () => {
            v.p = defaults(i);
            save();
            render();
          },
          "",
          "rotate-ccw",
        ),
        [6, 10, 15].includes(i) ? btn("播放", animate) : "",
      ) +
      "</div><div>" +
      tabs(["引导", "自由探索"], +v.free, (j) => {
        v.free = !!j;
        save();
        render();
      }) +
      (!v.free
        ? hint("① " + L[1]) +
          btn("② 带入示例观察", () => {
            stop();
            v.p = [...guided[i][0]];
            save();
            render();
            $("#guideResult").textContent = "③ " + guided[i][1];
          }) +
          '<aside id="guideResult"></aside>'
        : "") +
      controls +
      row(
        btn("记录对照", () => {
          v.snapshot = [...v.p];
          save();
          render();
        }),
        v.snapshot
          ? btn("恢复参数", () => {
              v.p = [...v.snapshot];
              save();
              render();
            })
          : "",
      ) +
      (v.snapshot
        ? hint(
            "对照 [" +
              v.snapshot.join(", ") +
              "] · " +
              model(i, v.snapshot).text,
          )
        : "") +
      btn(
        embedded ? "全屏实验" : "回到知识点",
        () => go(embedded ? "lab" : "read"),
        "accent",
      ) +
      "</div></div>",
    embedded ? "sticky" : "",
  );
}
let bindLab;
function train() {
  return (
    "<h1>训练中心</h1>" +
    row(
      selectLevel(),
      btn(
        "综合训练 · 16 题",
        () =>
          start(
            labs.map(
              (_, i) =>
                items.filter((x) => x.lesson === i && subjectOf(x) === "math")[
                  Math.floor(Math.random() * 3)
                ].id,
            ),
          ),
        "primary",
        "play",
      ),
    ) +
    hint(
      "累计 " +
        state.attempts.length +
        " 次作答 · 正确率 " +
        pct(state.attempts),
    ) +
    '<div class="grid tiles">' +
    items
      .map((x) =>
        card(
          esc(x.title),
          tag(lesson(x)) +
            hint(
              "正确率 " +
                pct(attempts(x.id)) +
                " · " +
                x.questions.length +
                " 题",
            ) +
            row(
              btn("专项练习", () => start([x.id]), "accent"),
              btn("知识点", () => go("read", x.id)),
            ),
        ),
      )
      .join("") +
    "</div>"
  );
}
function removeAttempt(t) {
  confirmDo("删除本次作答及关联错题？该知识点的 AI 评估将一起清除。", () => {
    state.attempts.splice(state.attempts.indexOf(t), 1);
    delete state.assess[t.id];
    state.pending[t.id] = attempts(t.id).length > 0;
    persist(true);
    render();
  });
}
function resetAnswer() {
  hints = 0;
  answerShown = graded = false;
}
function start(ids, q = state.level) {
  session = ids;
  cursor = 0;
  qindex = q;
  resetAnswer();
  go("quiz", ids[0]);
}
function exercise() {
  const x = current,
    qs = x.questions;
  if (qindex >= qs.length) qindex = state.level;
  if (session[cursor] !== current.id) {
    session = [current.id];
    cursor = 0;
  }
  state.training = { ids: session, index: cursor, q: qindex };
  persist();
  let q = qs[qindex],
    draft = (state.drafts[q.id] ??= { answer: "", steps: "" });
  const submit = () => {
    check(
      Number.isFinite(numeric(draft.answer)),
      "请输入数值、小数或分数，如 3/4",
    );
    let ok = grade(draft.answer, q);
    state.attempts.push({
      id: x.id,
      qid: q.id,
      ...draft,
      time: Date.now(),
      ok,
      review: false,
      tag: "待归因",
      question: q.q,
      correct: q.a,
    });
    state.pending[x.id] = true;
    answerShown = graded = true;
    persist(true);
    render();
  };
  return (
    row(
      btn("知识点", () => go("read"), "", "book-open"),
      tag("第 " + (cursor + 1) + " / " + (session.length || 1) + " 组"),
    ) +
    '<div class="grid">' +
    card(
      esc(x.title),
      tag((levels[qindex] || q.label) + " · " + q.id) +
        "<h2>" +
        esc(q.q) +
        "</h2>" +
        (!answerShown
          ? btn(
              "提示 " + hints + "/2",
              () => {
                hints = Math.min(hints + 1, 2);
                render();
              },
              "",
              "circle-help",
            )
          : "") +
        (hints ? hint(q.detail || x.trap) : "") +
        (hints > 1 ? math(x) + hint(x.why) : ""),
    ) +
    card(
      "独立作答",
      answerShown
        ? "<h2>" +
            (graded
              ? grade(draft.answer, q)
                ? "回答正确"
                : "再想一想"
              : "已查看解析") +
            "</h2>" +
            hint("你的答案 · " + (draft.answer || "未作答")) +
            "<aside>答案 " +
            esc(q.a) +
            "<p>" +
            esc(q.reason) +
            "</p></aside>" +
            row(
              btn("重做", () => {
                delete state.drafts[q.id];
                resetAnswer();
                render();
              }),
              btn("变式练习", () => {
                qindex = (qindex + 1) % qs.length;
                resetAnswer();
                render();
              }),
              cursor + 1 < session.length
                ? btn(
                    "下一题",
                    () => {
                      qindex = state.level;
                      resetAnswer();
                      go("quiz", session[++cursor]);
                    },
                    "primary",
                  )
                : btn("结束练习", () => go("me"), "primary"),
              graded ? btn("AI 评估", () => assistant(x.id)) : "",
            )
        : field("最终答案 · 支持小数或分数", draft.answer, (v) => {
            draft.answer = v;
            persist();
          }) +
            area("推导步骤（选填）", draft.steps, (v) => {
              draft.steps = v;
              persist();
            }) +
            row(
              btn("提交答案", submit, "primary", "check"),
              btn("查看答案", () => {
                answerShown = true;
                render();
              }),
            ),
    ) +
    "</div>"
  );
}
function plan() {
  let title = "",
    date = today(),
    id = current.id;
  modal(
    "添加计划",
    '<label>关联知识点<select id="target">' +
      items
        .map(
          (x) =>
            '<option value="' +
            x.id +
            '" ' +
            (id === x.id ? "selected" : "") +
            ">" +
            esc(x.title) +
            "</option>",
        )
        .join("") +
      "</select></label>" +
      field("计划内容", title, (v) => (title = v)) +
      field("计划日期", date, (v) => (date = v), "date") +
      btn(
        "保存",
        () => {
          check(date, "请选择日期");
          state.tasks.push({
            title: title || "复习",
            date,
            id: $("#target").value,
            done: false,
          });
          persist();
          render();
        },
        "primary",
      ),
  );
}
function me() {
  let a = state.attempts;
  return (
    row(
      btn("设置与数据", () => go("settings"), "", "settings"),
      btn("添加计划", plan, "", "calendar-days"),
    ) +
    tabs(["概览", "错题本", "笔记", "收藏", "计划", "学情评估"], sub, (i) => {
      sub = i;
      render(false);
    }) +
    '<div class="grid">' +
    [
      () =>
        card(
          "近期练习",
          hint("共 " + a.length + " 次 · 正确率 " + pct(a)) +
            a
              .slice(-12)
              .reverse()
              .map((t) =>
                related(
                  byId[t.id],
                  when(t.time) + (t.ok ? " · 正确" : " · 错误"),
                ),
              )
              .join(""),
        ) +
        card(
          "知识掌握",
          items
            .filter((x) => state.progress[x.id] || attempts(x.id).length)
            .map((x) =>
              related(
                x,
                "正确率 " +
                  pct(attempts(x.id)) +
                  " · " +
                  (state.assess[x.id]
                    ? "Lv." + state.assess[x.id].level
                    : "暂无评级") +
                  (state.pending[x.id] ? " · 待评估" : ""),
              ),
            )
            .join("") || hint("学习后在这里查看进度。"),
        ),
      () =>
        a
          .filter((t) => !t.ok)
          .reverse()
          .map((t) => {
            let x = byId[t.id],
              j = x.questions.findIndex((q) => q.id === t.qid),
              q = x.questions[j];
            return card(
              esc(x.title),
              tag(when(t.time)) +
                "<p>" +
                esc(t.question || q.q) +
                "</p>" +
                hint("作答 " + t.answer + " · " + t.steps) +
                hint("答案 " + (t.correct || q.a) + " · " + q.reason) +
                field("错因", t.tag, (v) => {
                  t.tag = v;
                  persist();
                }) +
                row(
                  btn(t.review ? "已复习" : "标记复习完成", () => {
                    t.review = !t.review;
                    persist();
                    render();
                  }),
                  btn("重练", () => start([t.id], j)),
                  btn("回看", () => go("read", t.id)),
                  btn("删除", () => removeAttempt(t)),
                ),
            );
          })
          .join("") || hint("暂无错题。"),
      () =>
        items
          .filter((x) => state.notes[x.id])
          .map((x) =>
            card(
              esc(x.title),
              hint(state.notes[x.id]) +
                btn("编辑笔记", () => {
                  current = x;
                  state.current = x.id;
                  subject = subjects[subjectOf(x)];
                  note();
                }),
            ),
          )
          .join("") || hint("暂无笔记。"),
      () => card("收藏", favorites()),
      () =>
        state.tasks
          .map((t, j) =>
            card(
              esc(t.title),
              tag(t.date) +
                related(byId[t.id]) +
                row(
                  btn(t.done ? "已完成" : "完成", () => {
                    t.done = !t.done;
                    persist();
                    render();
                  }),
                  btn("删除", () => {
                    state.tasks.splice(j, 1);
                    persist();
                    render();
                  }),
                ),
            ),
          )
          .join("") || hint("暂无计划。"),
      () =>
        items
          .filter((x) => state.assess[x.id] || state.pending[x.id])
          .map((x) => assessment(x))
          .join("") || hint("作答后可申请 AI 评估。"),
    ][sub]() +
    "</div>"
  );
}
let requestId = 0,
  busy = false;
function assessment(x) {
  let a = state.assess[x.id];
  return card(
    esc(x.title),
    tag(state.pending[x.id] ? "待评估" : "AI 生成 · 可能有误") +
      (a
        ? hint(
            when(a.time) +
              " · " +
              (a.insufficientEvidence
                ? "证据不足"
                : "建议 Lv." + a.suggestedLevel),
          ) +
          "<p>" +
          esc(a.diagnosis) +
          "</p>" +
          hint("依据 · " + a.evidence.join("；")) +
          a.recommendations
            .map((id) => related(byId[id], "建议复习"))
            .join("") +
          area("纠正归因", a.correction || "", (v) => {
            a.correction = v;
            persist();
          }) +
          tag(
            "我的等级 · 0 未学 / 1 认识 / 2 理解 / 3 应用 / 4 熟练 / 5 稳定",
          ) +
          tabs(["0", "1", "2", "3", "4", "5"], a.level, (i) => {
            a.level = i;
            persist();
            render();
          }) +
          btn("删除评估", () => {
            delete state.assess[x.id];
            persist();
            render();
          })
        : "") +
      btn("AI 评估", () => assistant(x.id), "accent"),
  );
}
function assistant(id) {
  if (typeof id !== "string") id = null;
  let x = id ? byId[id] : current;
  let records = id ? attempts(id).slice(-5) : [];
  let context = { knowledgeId: x.id, 知识: x.title, 说明: x.why };
  if (state.page === "lab")
    context.实验 = {
      名称: labs[x.lesson][0],
      参数: state.experiments[x.lesson]?.p || defaults(x.lesson),
    };
  if (state.page === "quiz") {
    const q = x.questions[qindex];
    context.题目 = q?.q;
    if (graded) context.作答 = state.drafts[q.id];
  }
  if (id)
    context.记录 = records.map((a) => ({
      题: a.question,
      答案: a.correct,
      解法: x.questions.find((q) => q.id === a.qid)?.reason,
      作答: a.answer,
      步骤: a.steps,
      时间: a.time,
    }));
  let question = "";
  modal(
    id ? "AI 学情评估" : "AI 助手",
    hint(
      "仅主动发送下方内容至自选服务，可能计费。AI 可能出错，请核对重要结论。",
    ) +
      "<details open><summary>发送上下文</summary><pre>" +
      esc(JSON.stringify(context, null, 2)) +
      "</pre></details>" +
      (id
        ? ""
        : area("提问 · 可要求分步解答或学习路线", "", (v) => (question = v))) +
      row(
        btn(
          "发送 / 重试",
          () => ask(question, context, records, id),
          "primary",
        ),
        btn("取消请求", cancelAI),
        btn("配置", () => go("settings")),
      ) +
      '<pre id="aiResult"></pre>',
  );
}
function cancelAI() {
  if (!busy) return;
  requestId++;
  busy = false;
  bridge("cancel").catch(() => {});
  if ($("#aiResult")) $("#aiResult").textContent = "已取消";
}
dialog.addEventListener("close", cancelAI);
async function ask(question, context = {}, records = [], id = null) {
  const out = $("#aiResult");
  if (busy) return;
  let token = ++requestId;
  busy = true;
  try {
    if (id) {
      state.pending[id] = true;
      persist(true);
    }
    let url = await bridge("status"),
      model = localStorage.getItem("model");
    check(model && url, "请先在设置中保存 API 配置。");
    if (token !== requestId) return;
    let prompt = id
      ? "从概念、条件、方法、逻辑、计算、审题、迁移分析，只返回 JSON 对象，字段 knowledgeId 同输入，suggestedLevel 为0至5的整数，diagnosis 中文分析与学习建议，evidence 非空中文字符串数组，errorTags 从 concept condition method logic calculation reading transfer 中选的数组，recommendations 为知识ID数组（只用本ID或空），insufficientEvidence 布尔。缺推导时指出证据不足。"
      : "用中文解答数学学习问题。";
    check(id || question.trim(), "请输入问题");
    out.textContent = "正在请求…";
    let body = JSON.stringify({
      model,
      messages: [
        { role: "system", content: prompt },
        { role: "user", content: JSON.stringify({ context, question }) },
      ],
    });
    let raw = await bridge("request", { url, body });
    if (token !== requestId) return;
    let result = JSON.parse(raw).choices[0].message.content;
    check(str(result) && result.trim(), "响应内容为空");
    if (!id) {
      out.textContent = "AI 生成 · 请核实\n" + result;
      return;
    }
    const a = JSON.parse(result);
    verifyAssessment(a, id, byId);
    const insufficient =
      a.insufficientEvidence ||
      (a.suggestedLevel === 5 && records.length < 3) ||
      records.length < 2 ||
      records.filter((a) => a.steps.trim()).length < 2;
    const prev = state.assess[id];
    state.assess[id] = {
      knowledgeId: id,
      diagnosis: a.diagnosis,
      suggestedLevel: a.suggestedLevel,
      evidence: a.evidence,
      recommendations: a.recommendations,
      errorTags: a.errorTags,
      insufficientEvidence: insufficient,
      time: Date.now(),
      level: prev?.level || 0,
      correction: prev?.correction || "",
    };
    state.pending[id] = insufficient;
    persist(true);
    out.textContent =
      (insufficient
        ? "证据不足，请补充多次作答步骤。"
        : "请在我的 → 学情评估确认建议等级 " + a.suggestedLevel) +
      "\n" +
      a.diagnosis +
      "\n依据 · " +
      a.evidence.join("；");
  } catch (e) {
    if (token === requestId)
      out.textContent =
        e instanceof SyntaxError || e instanceof TypeError
          ? "响应格式异常，请检查协议或重试"
          : e.message + " · 可检查配置后重试";
  } finally {
    if (token === requestId) busy = false;
  }
}
async function importFile(pack) {
  const raw = await bridge("import");
  let obj;
  try {
    obj = JSON.parse(raw);
  } catch {
    throw Error("文件不是有效的 JSON");
  }
  let s;
  if (pack) {
    const k = obj.subject;
    check(Object.hasOwn(subjects, k), "未知学科");
    check(
      obj.version >
        (k === "math"
          ? (state.pack || bundled).version
          : state.extras[k]?.version || 0),
      "需要更新的版本",
    );
    await parsePack(
      obj,
      items.filter((x) => subjectOf(x) === k),
    );
    s =
      k === "math"
        ? { ...state, pack: obj }
        : { ...state, extras: { ...state.extras, [k]: obj } };
  } else s = await decodeBackup(obj);
  confirmDo(
    pack
      ? "切换至" +
          subjects[obj.subject] +
          "包 v" +
          obj.version +
          "，保留学习记录。"
      : "将覆盖本机记录、内容包与偏好，恢复 " +
          s.attempts.length +
          " 次作答。请先导出当前备份。",
    async () => {
      await restore(s);
      historyStack = [];
      qindex = state.level;
      resetAnswer();
      render(false);
      toast("导入成功");
    },
  );
}
function settings() {
  let modelName = localStorage.getItem("model") || "",
    base = "",
    key = "";
  bridge("status")
    .then((v) => {
      base = v;
      if ($("#url")) $("#url").value = v;
    })
    .catch(() => {});
  const setting = (title, k, names) =>
    "<h3>" + title + "</h3>" + tabs(names, state[k], (i) => toggle(k, i));
  return (
    '<div class="grid">' +
    card(
      "外观与阅读",
      setting("主题", "theme", modes) +
        setting("配色", "palette", ["极简灰", "深海蓝", "星夜紫"]) +
        setting("材质", "quality", ["Soft Glass", "Liquid Glass"]) +
        '<p class="hint" id="fx">' +
        (nativeAndroid
          ? "原生透镜需要 Android 13 及以上。"
          : "桌面使用 WebView2 实时模糊与高光。") +
        "</p>" +
        row(
          btn(state.reduce ? "已减少动效" : "减少动效", () =>
            toggle("reduce", !state.reduce),
          ),
          btn("字号 −", () => toggle("font", Math.max(14, state.font - 1))),
          tag(state.font + " px"),
          btn("字号 +", () => toggle("font", Math.min(28, state.font + 1))),
        ),
    ) +
    card(
      "AI 服务",
      hint(
        "OpenAI 兼容 Chat Completions · 使用 HTTPS，填写含 /v1 的基础地址。保存后密钥仅存系统保护区。测试也可能计费。",
      ) +
        field("服务地址", base, (v) => (base = v), "url", 'id="url"') +
        field("模型名称", modelName, (v) => (modelName = v)) +
        field(
          "密钥 · 修改时重新输入",
          "",
          (v) => (key = v),
          "password",
          'autocomplete="off"',
        ) +
        row(
          btn(
            "加密保存",
            async () => {
              const u = new URL(base.trim());
              check(
                u.protocol === "https:" &&
                  !u.username &&
                  !u.password &&
                  !u.search &&
                  !u.hash &&
                  key.trim() &&
                  modelName.trim(),
                "请检查 HTTPS 地址、模型和密钥",
              );
              toast(
                await bridge("configure", {
                  url: u.href.replace(/\/+$/, ""),
                  key: key.trim(),
                }),
              );
              localStorage.setItem("model", modelName.trim());
              key = "";
              render();
            },
            "primary",
          ),
          btn("测试连接", () => ask("只回复连接成功")),
          btn("取消", cancelAI),
          btn("清除密钥", async () => {
            await bridge("configure", { key: "" });
            localStorage.removeItem("model");
            render();
          }),
        ) +
        '<pre id="aiResult"></pre>',
    ) +
    card(
      "本地数据",
      hint(
        "备份包括课程升级、学习记录和偏好，不包含密钥。卸载前请导出并妥善保管。",
      ) +
        row(
          btn("导出备份", async () =>
            toast(await bridge("export", { data: await encodeBackup() })),
          ),
          btn("恢复备份", () => importFile(false)),
          btn("清空记录", () =>
            confirmDo(
              "清空学习进度、计划、收藏、草稿、评估及作答记录？",
              async () => {
                await restore({
                  ...fresh(),
                  pack: state.pack,
                  extras: state.extras,
                  page: "settings",
                });
                historyStack = [];
                render();
              },
            ),
          ),
        ),
    ) +
    card(
      "课程与许可",
      hint(
        "学习 1.0 · 数学包 v" +
          (state.pack || bundled).version +
          " · " +
          items.length +
          " 个知识点。个人离线学习，原页映射见仓库。",
      ) +
        btn("导入学科内容包", () => importFile(true)) +
        hint(
          "KaTeX · MIT，Lucide · ISC / MIT，AndroidX 与 Kyant Backdrop · Apache 2.0。第三方声明见仓库。",
        ),
    ) +
    "</div>"
  );
}
init()
  .then(() => {
    qindex = state.level;
    subject = subjects[subjectOf(current)];
    if (state.page === "quiz" && state.training) {
      session = state.training.ids;
      cursor = state.training.index;
      qindex = state.training.q;
    }
    render(false);
  })
  .catch((e) => {
    $("main").textContent = "学习数据未成功打开。" + e.message;
  });
