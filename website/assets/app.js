/* 惯导 · 从零开始 —— 页面行为 */
(function () {
  "use strict";

  const CHAPTERS = [
    { id: "home", no: "00", href: "index.html", label: "总览 / 学习路径" },
    { id: "basics", no: "01", href: "basics.html", label: "预备知识 · 坐标系与姿态" },
    { id: "mechanization", no: "02", href: "mechanization.html", label: "捷联惯导解算" },
    { id: "errors", no: "03", href: "errors.html", label: "IMU 误差建模" },
    { id: "kalman", no: "04", href: "kalman.html", label: "卡尔曼滤波" },
    { id: "gnss-ins", no: "05", href: "gnss-ins.html", label: "GNSS/INS 组合导航" },
    { id: "practice", no: "06", href: "practice.html", label: "动手实现 KF-GINS" },
    { id: "glossary", no: "07", href: "glossary.html", label: "术语表 · 速查" }
  ];

  const page = document.body.getAttribute("data-page") || "home";

  /* ---------- 构建左侧导轨 ---------- */
  const rail = document.querySelector(".rail");
  if (rail) {
    const current = CHAPTERS.find(function (c) { return c.id === page; });
    rail.innerHTML =
      '<a class="rail__brand" href="index.html" aria-label="首页">' +
        gyroMark() +
      "</a>" +
      '<nav class="rail__items" aria-label="章节导航">' +
      CHAPTERS.map(function (c) {
        return (
          '<a class="rail__link' + (c.id === page ? " is-active" : "") + '" href="' + c.href + '">' +
            c.no +
            '<span class="tip">' + c.label + "</span>" +
          "</a>"
        );
      }).join("") +
      "</nav>" +
      '<div class="rail__spacer"></div>' +
      '<div class="rail__sig">INS · FROM ZERO</div>';

    if (current) {
      document.querySelectorAll(".topbar__crumb").forEach(function (el) {
        el.innerHTML = '惯导 / 从零 <b>' + current.no + "</b>";
      });
      document.title = current.label + " · 惯导从零";
    }
  }

  function gyroMark() {
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.2" aria-hidden="true">' +
      '<circle cx="12" cy="12" r="9"/>' +
      '<ellipse cx="12" cy="12" rx="9" ry="3.6"/>' +
      '<ellipse cx="12" cy="12" rx="3.6" ry="9"/>' +
      '<circle cx="12" cy="12" r="1.6" fill="currentColor" stroke="none"/>' +
      "</svg>";
  }

  /* ---------- 滚动进度 ---------- */
  const prog = document.querySelector(".scroll-prog i");
  const topProg = document.querySelector(".topbar__prog");
  function onScroll() {
    const h = document.documentElement;
    const max = h.scrollHeight - h.clientHeight;
    const p = max > 0 ? (h.scrollTop / max) * 100 : 0;
    if (prog) prog.style.width = p + "%";
    if (topProg) topProg.style.width = p + "%";
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  /* ---------- 揭示动画 ---------- */
  const revealEls = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window) {
    const io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -40px 0px" });
    revealEls.forEach(function (el) { io.observe(el); });
  } else {
    revealEls.forEach(function (el) { el.classList.add("in"); });
  }

  /* ---------- 首页：惯性轨迹示波 ---------- */
  const heroCanvas = document.getElementById("heroCanvas");
  if (heroCanvas) drawHero(heroCanvas);

  function drawHero(canvas) {
    const ctx = canvas.getContext("2d");
    let w = 0, h = 0, dpr = Math.min(window.devicePixelRatio || 1, 2);
    const pts = [];
    const N = 220;
    // 预生成一条"轨迹"：螺旋 + 机动
    for (let i = 0; i < N; i++) {
      const t = i / (N - 1);
      const ang = t * Math.PI * 5.2;
      const r = 0.16 + 0.3 * Math.sin(t * Math.PI * 0.92);
      pts.push({
        x: 0.5 + r * Math.cos(ang) * 1.02,
        y: 0.5 + r * Math.sin(ang) * 0.92 + 0.02 * Math.sin(ang * 3)
      });
    }

    function resize() {
      const rect = canvas.getBoundingClientRect();
      w = rect.width; h = rect.height;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    resize();
    window.addEventListener("resize", resize);

    let t0 = performance.now();
    const DUR = 9000;

    function frame(now) {
      const k = ((now - t0) % DUR) / DUR;
      ctx.clearRect(0, 0, w, h);

      const cx = w / 2, cy = h / 2;
      const R = Math.min(w, h) * 0.42;

      // 极坐标环
      ctx.strokeStyle = "rgba(90,169,255,0.13)";
      ctx.lineWidth = 1;
      for (let i = 1; i <= 4; i++) {
        ctx.beginPath();
        ctx.arc(cx, cy, (R * i) / 4, 0, Math.PI * 2);
        ctx.stroke();
      }
      // 十字刻度
      ctx.strokeStyle = "rgba(90,169,255,0.10)";
      for (let a = 0; a < 360; a += 15) {
        const rad = (a * Math.PI) / 180;
        const r1 = R * (a % 90 === 0 ? 0.9 : 0.95);
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(rad) * r1, cy + Math.sin(rad) * r1);
        ctx.lineTo(cx + Math.cos(rad) * R, cy + Math.sin(rad) * R);
        ctx.stroke();
      }
      ctx.strokeStyle = "rgba(90,169,255,0.16)";
      ctx.beginPath();
      ctx.moveTo(cx - R, cy); ctx.lineTo(cx + R, cy);
      ctx.moveTo(cx, cy - R); ctx.lineTo(cx, cy + R);
      ctx.stroke();

      // 轨迹
      const head = Math.floor(k * N);
      ctx.lineWidth = 1.6;
      for (let i = 1; i <= head; i++) {
        const p0 = pts[i - 1], p1 = pts[i];
        const a = i / N;
        ctx.strokeStyle = "rgba(67,217,180," + (0.05 + a * 0.6) + ")";
        ctx.beginPath();
        ctx.moveTo(cx + (p0.x - 0.5) * 2 * R, cy + (p0.y - 0.5) * 2 * R);
        ctx.lineTo(cx + (p1.x - 0.5) * 2 * R, cy + (p1.y - 0.5) * 2 * R);
        ctx.stroke();
      }
      // 弹头光点
      if (head > 0 && head < N) {
        const p = pts[head];
        const px = cx + (p.x - 0.5) * 2 * R;
        const py = cy + (p.y - 0.5) * 2 * R;
        const g = ctx.createRadialGradient(px, py, 0, px, py, 22);
        g.addColorStop(0, "rgba(255,180,84,0.9)");
        g.addColorStop(1, "rgba(255,180,84,0)");
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(px, py, 22, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#ffb454";
        ctx.beginPath(); ctx.arc(px, py, 3, 0, Math.PI * 2); ctx.fill();

        // 光点连到圆心
        ctx.strokeStyle = "rgba(255,180,84,0.18)";
        ctx.setLineDash([3, 5]);
        ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(px, py); ctx.stroke();
        ctx.setLineDash([]);
      }
      // 中心陀螺
      ctx.strokeStyle = "rgba(255,180,84,0.55)";
      ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.arc(cx, cy, 6, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = "#ffb454";
      ctx.beginPath(); ctx.arc(cx, cy, 2, 0, Math.PI * 2); ctx.fill();

      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }

  /* ---------- 姿态仪演示 ---------- */
  const attDemo = document.getElementById("attDemo");
  if (attDemo) initAttitude(attDemo);

  function initAttitude(root) {
    const svg = root.querySelector("svg");
    const horizon = svg.querySelector("#attHorizon");
    const rollMark = svg.querySelector("#attRollPointer");
    const heading = svg.querySelector("#attHeading");
    const sliders = {
      roll: root.querySelector("#slRoll"),
      pitch: root.querySelector("#slPitch"),
      yaw: root.querySelector("#slYaw")
    };
    const out = {
      roll: root.querySelector("#outRoll"),
      pitch: root.querySelector("#outPitch"),
      yaw: root.querySelector("#outYaw"),
      q: root.querySelector("#outQ"),
      c: root.querySelector("#outC")
    };

    function eulerToQuat(r, p, y) {
      const cr = Math.cos(r / 2), sr = Math.sin(r / 2);
      const cp = Math.cos(p / 2), sp = Math.sin(p / 2);
      const cy = Math.cos(y / 2), sy = Math.sin(y / 2);
      return [
        cr * cp * cy + sr * sp * sy,
        sr * cp * cy - cr * sp * sy,
        cr * sp * cy + sr * cp * sy,
        cr * cp * sy - sr * sp * cy
      ];
    }

    function update() {
      const roll = +sliders.roll.value;
      const pitch = +sliders.pitch.value;
      const yaw = +sliders.yaw.value;

      // 姿态球：地平线平移 + 旋转
      const px = (pitch / 90) * 62;
      horizon.setAttribute("transform", "rotate(" + (-roll) + " 100 100) translate(0 " + px + ")");
      rollMark.setAttribute("transform", "rotate(" + (-roll) + " 100 100)");
      if (heading) heading.setAttribute("transform", "rotate(" + (-yaw) + " 100 100)");

      out.roll.textContent = roll.toFixed(1) + "°";
      out.pitch.textContent = pitch.toFixed(1) + "°";
      out.yaw.textContent = yaw.toFixed(1) + "°";

      Object.keys(sliders).forEach(function (k) {
        const b = sliders[k].parentElement.querySelector("b");
        if (b) b.textContent = (+sliders[k].value) + "°";
      });

      const q = eulerToQuat(roll * Math.PI / 180, pitch * Math.PI / 180, yaw * Math.PI / 180);
      out.q.textContent = "[" + q.map(function (v) { return v.toFixed(2); }).join(", ") + "]";

      // 方向余弦矩阵（ZYX）
      const r = roll * Math.PI / 180, p = pitch * Math.PI / 180, y = yaw * Math.PI / 180;
      const cY = Math.cos(y), sY = Math.sin(y);
      const cP = Math.cos(p), sP = Math.sin(p);
      const cR = Math.cos(r), sR = Math.sin(r);
      const C = [
        [cY * cP, cY * sP * sR - sY * cR, cY * sP * cR + sY * sR],
        [sY * cP, sY * sP * sR + cY * cR, sY * sP * cR - cY * sR],
        [-sP, cP * sR, cP * cR]
      ];
      out.c.textContent = C.map(function (row) {
        return "[" + row.map(function (v) { return v.toFixed(2); }).join(" ") + "]";
      }).join("\n");
    }

    Object.keys(sliders).forEach(function (k) {
      sliders[k].addEventListener("input", update);
    });
    update();
  }

  /* ---------- 卡尔曼滤波演示 ---------- */
  const kfCanvas = document.getElementById("kfCanvas");
  if (kfCanvas) initKF(kfCanvas);

  function initKF(canvas) {
    const ctx = canvas.getContext("2d");
    const qSlider = document.getElementById("slQ");
    const rSlider = document.getElementById("slR");
    const rmseKf = document.getElementById("kfRmse");
    const rmseRaw = document.getElementById("kfRmseRaw");
    const nEl = document.getElementById("kfN");
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    // 生成"真值"与噪声量测
    const N = 120;
    const truth = [];
    const meas = [];
    let seed = 20261126;
    function rnd() { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296; }
    function gauss() {
      let u = 0, v = 0;
      while (u === 0) u = rnd();
      while (v === 0) v = rnd();
      return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
    }
    for (let i = 0; i < N; i++) {
      const t = i / (N - 1);
      const val = 50 + 18 * Math.sin(t * Math.PI * 2.2) + 22 * t;
      truth.push(val);
      meas.push(val + gauss() * 6);
    }

    function resize() {
      const rect = canvas.getBoundingClientRect();
      canvas.width = Math.round(rect.width * dpr);
      canvas.height = Math.round(260 * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    resize();
    window.addEventListener("resize", function () { resize(); draw(); });

    function draw() {
      const rect = canvas.getBoundingClientRect();
      const W = rect.width, H = 260;
      const padL = 16, padR = 16, padT = 22, padB = 26;
      ctx.clearRect(0, 0, W, H);

      // 网格
      ctx.strokeStyle = "rgba(90,169,255,0.09)";
      ctx.lineWidth = 1;
      for (let i = 0; i <= 4; i++) {
        const y = padT + ((H - padT - padB) * i) / 4;
        ctx.beginPath(); ctx.moveTo(padL, y); ctx.lineTo(W - padR, y); ctx.stroke();
      }

      const vmin = 20, vmax = 100;
      function X(i) { return padL + ((W - padL - padR) * i) / (N - 1); }
      function Y(v) { return padT + (H - padT - padB) * (1 - (v - vmin) / (vmax - vmin)); }

      // 纯量测散点
      ctx.fillStyle = "rgba(255,107,107,0.55)";
      for (let i = 0; i < N; i++) {
        ctx.beginPath();
        ctx.arc(X(i), Y(meas[i]), 2.1, 0, Math.PI * 2);
        ctx.fill();
      }

      // 卡尔曼
      const q = Math.pow(10, +qSlider.value / 10);
      const r = Math.pow(10, +rSlider.value / 10);
      let x = meas[0], P = 1;
      const est = [];
      for (let i = 0; i < N; i++) {
        // 预测（随机游走模型）
        P += q;
        // 更新
        const K = P / (P + r);
        x = x + K * (meas[i] - x);
        P = (1 - K) * P;
        est.push(x);
      }

      // 真值
      ctx.strokeStyle = "rgba(230,238,245,0.42)";
      ctx.lineWidth = 1.4;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      truth.forEach(function (v, i) { i ? ctx.lineTo(X(i), Y(v)) : ctx.moveTo(X(i), Y(v)); });
      ctx.stroke();
      ctx.setLineDash([]);

      // 滤波输出
      ctx.strokeStyle = "rgba(67,217,180,0.95)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      est.forEach(function (v, i) { i ? ctx.lineTo(X(i), Y(v)) : ctx.moveTo(X(i), Y(v)); });
      ctx.stroke();

      // 图例
      ctx.font = "10px ui-monospace, monospace";
      ctx.fillStyle = "rgba(255,107,107,0.8)";
      ctx.fillText("MEAS", padL + 2, padT - 8);
      ctx.fillStyle = "rgba(67,217,180,0.9)";
      ctx.fillText("KF", padL + 58, padT - 8);
      ctx.fillStyle = "rgba(230,238,245,0.5)";
      ctx.fillText("TRUTH", padL + 90, padT - 8);

      // RMSE
      let seKf = 0, seRaw = 0;
      for (let i = 0; i < N; i++) {
        seKf += Math.pow(est[i] - truth[i], 2);
        seRaw += Math.pow(meas[i] - truth[i], 2);
      }
      rmseKf.textContent = Math.sqrt(seKf / N).toFixed(2);
      rmseRaw.textContent = Math.sqrt(seRaw / N).toFixed(2);
      nEl.textContent = N;
    }

    qSlider.addEventListener("input", draw);
    rSlider.addEventListener("input", draw);
    draw();
  }

  /* ---------- 自测 ---------- */
  document.querySelectorAll(".quiz").forEach(function (quiz) {
    const items = quiz.querySelectorAll(".quiz__item");
    let answered = 0, correct = 0;
    const scoreEl = quiz.querySelector(".quiz__score b");

    items.forEach(function (item) {
      const opts = item.querySelectorAll(".quiz__opt");
      const exp = item.querySelector(".quiz__exp");
      opts.forEach(function (opt) {
        opt.addEventListener("click", function () {
          if (item.dataset.done === "1") return;
          item.dataset.done = "1";
          const isRight = opt.dataset.correct === "1";
          opts.forEach(function (o) {
            o.classList.add("disabled");
            if (o.dataset.correct === "1") o.classList.add("right");
          });
          if (!isRight) opt.classList.add("wrong");
          if (exp) exp.classList.add("show");
          answered++;
          if (isRight) correct++;
          if (scoreEl) scoreEl.textContent = correct + " / " + items.length;
        });
      });
    });
  });
})();
