/* =========================================================
   全屏像素特效：飞舞的像素暖墨蝴蝶 + 鼠标像素拖尾 + 点击像素烟花
   - 蝴蝶仅在 body[data-butterflies] 数量 > 0 的页面出现
   - 鼠标拖尾在所有页面生效（仅一小段，快速淡出）
   - 点击烟花仅在 body[data-click-burst] 开启的页面生效
   ========================================================= */
(function () {
  "use strict";

  const canvas = document.getElementById("fx");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");

  let W = 0, H = 0, DPR = 1;
  function resize() {
    DPR = Math.min(window.devicePixelRatio || 1, 2);
    W = window.innerWidth;
    H = window.innerHeight;
    canvas.width = Math.floor(W * DPR);
    canvas.height = Math.floor(H * DPR);
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  }
  resize();
  window.addEventListener("resize", resize);

  /* ---------- 像素蝴蝶位图（两帧：翅膀展开 / 收拢） ---------- */
  // 1 = 黑色像素块，0 = 透明
  const FRAME_OPEN = [
    "010000010",
    "111000111",
    "111101111",
    "011111110",
    "001111100",
    "010010010",
    "100000001"
  ];
  const FRAME_FOLD = [
    "010000010",
    "011000110",
    "011101110",
    "001111100",
    "000111000",
    "010010010",
    "100000001"
  ];
  const BM_W = 9, BM_H = 7;
  const PX = 4; // 每个像素块的边长（CSS px）

  function drawButterfly(b, frame, px) {
    const map = frame === 0 ? FRAME_OPEN : FRAME_FOLD;
    const w = BM_W * px, h = BM_H * px;
    ctx.save();
    ctx.translate(b.x, b.y);
    if (b.dir < 0) ctx.scale(-1, 1); // 朝向飞行方向
    ctx.fillStyle = "#2C2C2A";
    for (let r = 0; r < BM_H; r++) {
      const row = map[r];
      for (let c = 0; c < BM_W; c++) {
        if (row[c] === "1") {
          // 以蝴蝶中心为原点绘制
          ctx.fillRect(
            (c - (BM_W - 1) / 2) * px,
            (r - (BM_H - 1) / 2) * px,
            px, px
          );
        }
      }
    }
    ctx.restore();
  }

  /* ---------- 蝴蝶群 ---------- */
  const count = parseInt(
    (document.body && document.body.getAttribute("data-butterflies")) || "0",
    10
  ) || 0;

  const butterflies = [];
  function spawnButterfly() {
    const x = Math.random() * W;
    const y = Math.random() * H * 0.85 + H * 0.05;
    return {
      x, y,
      vx: (Math.random() - 0.5) * 0.28,
      vy: (Math.random() - 0.5) * 0.22,
      dir: 1,
      phase: Math.random() * Math.PI * 2,
      flapSpeed: 0.07 + Math.random() * 0.05,
      wob: Math.random() * Math.PI * 2,
      scale: 0.85 + Math.random() * 0.6
    };
  }
  for (let i = 0; i < count; i++) butterflies.push(spawnButterfly());

  function updateButterflies() {
    for (const b of butterflies) {
      // 缓慢游荡 + 正弦摆动，模拟飞舞
      b.wob += 0.01;
      b.vx += Math.sin(b.wob) * 0.012;
      b.vy += Math.cos(b.wob * 0.7) * 0.010;
      // 轻微重力回拉，避免飞出太多
      b.vy += (Math.sin(b.phase) * 0.01 - b.vy) * 0.01;
      // 限速（更慢、更飘逸）
      const sp = Math.hypot(b.vx, b.vy);
      const max = 0.65;
      if (sp > max) { b.vx = (b.vx / sp) * max; b.vy = (b.vy / sp) * max; }
      if (Math.abs(b.vx) > 0.02) b.dir = b.vx > 0 ? 1 : -1;
      b.x += b.vx * b.scale;
      b.y += b.vy * b.scale;
      b.phase += b.flapSpeed;
      // 环绕边界
      const m = 40;
      if (b.x < -m) b.x = W + m;
      if (b.x > W + m) b.x = -m;
      if (b.y < -m) b.y = H + m;
      if (b.y > H + m) b.y = -m;
    }
  }

  /* ---------- 鼠标像素拖尾（仅一小段） ---------- */
  const trail = [];
  const MAX_TRAIL = 14; // 限制长度 → 只留下一小段拖尾
  let lastSpawn = 0;

  function onMove(e) {
    const now = performance.now();
    if (now - lastSpawn < 16) return; // 节流
    lastSpawn = now;
    const x = e.clientX, y = e.clientY;
    trail.push({ x, y, life: 1, size: 5 + Math.random() * 3 });
    if (trail.length > MAX_TRAIL) trail.shift();
  }
  window.addEventListener("mousemove", onMove, { passive: true });
  // 触摸设备同样支持
  window.addEventListener("touchmove", function (e) {
    if (e.touches && e.touches[0]) onMove(e.touches[0]);
  }, { passive: true });

  function updateTrail() {
    for (let i = trail.length - 1; i >= 0; i--) {
      trail[i].life -= 0.07; // 快速淡出
      if (trail[i].life <= 0) trail.splice(i, 1);
    }
  }

  /* ---------- 点击像素烟花（data-click-burst） ---------- */
  const bursts = [];
  const BURST_COUNT = 28;
  const BURST_SPEED = 3.6;
  const BURST_SIZE = 5;
  const enableBurst = document.body.hasAttribute("data-click-burst") &&
                      document.body.getAttribute("data-click-burst") !== "0";

  function spawnBurst(x, y) {
    for (let i = 0; i < BURST_COUNT; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = Math.random() * BURST_SPEED + 0.8;
      bursts.push({
        x, y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 1,
        size: BURST_SIZE + Math.random() * 3
      });
    }
  }

  if (enableBurst) {
    window.addEventListener("click", function (e) {
      // 点击可放大的图片或灯箱打开时，不放烟花（交给灯箱处理）
      if (e.target.closest && e.target.closest(".zoomable")) return;
      if (document.querySelector(".lightbox.open")) return;
      spawnBurst(e.clientX, e.clientY);
    });
  }

  /* ---------- 作品详情图片灯箱（点击放大查看） ---------- */
  const galleryImgs = document.querySelectorAll(".detail-gallery .shot img");
  if (galleryImgs.length) {
    const lb = document.createElement("div");
    lb.className = "lightbox";
    const lbImg = document.createElement("img");
    lb.appendChild(lbImg);
    document.body.appendChild(lb);
    galleryImgs.forEach(function (img) {
      img.classList.add("zoomable");
      img.addEventListener("click", function (e) {
        e.stopPropagation();
        lbImg.src = img.src;
        lb.classList.add("open");
      });
    });
    lb.addEventListener("click", function () {
      lb.classList.remove("open");
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape") lb.classList.remove("open");
    });
  }

  function updateBursts() {
    for (let i = bursts.length - 1; i >= 0; i--) {
      const p = bursts[i];
      p.x += p.vx;
      p.y += p.vy;
      p.vx *= 0.92; // 空气阻力
      p.vy *= 0.92;
      p.life -= 0.028;
      if (p.life <= 0) bursts.splice(i, 1);
    }
  }

  function drawBursts() {
    for (const p of bursts) {
      ctx.globalAlpha = Math.max(0, p.life);
      ctx.fillStyle = "#2C2C2A";
      const s = p.size;
      const gx = Math.round(p.x / s) * s;
      const gy = Math.round(p.y / s) * s;
      ctx.fillRect(gx, gy, s, s);
    }
    ctx.globalAlpha = 1;
  }

  /* ---------- 只在首页 section 显示时飞舞 ---------- */
  let homeVisible = true;
  const homeEl = document.getElementById("home");
  if (homeEl && "IntersectionObserver" in window) {
    new IntersectionObserver((entries) => {
      homeVisible = entries[0].isIntersecting;
    }, { threshold: 0.05 }).observe(homeEl);
  }

  /* ---------- 主循环 ---------- */
  function frame() {
    ctx.clearRect(0, 0, W, H);

    // 蝴蝶：仅在首页可见且有配置时绘制
    if (butterflies.length && homeVisible) {
      updateButterflies();
      for (const b of butterflies) {
        const f = Math.sin(b.phase) > 0 ? 0 : 1; // 两帧切换 → 振翅
        const px = PX * b.scale;
        drawButterfly(b, f, px);
      }
    }

    // 拖尾：全站生效
    updateTrail();
    for (const p of trail) {
      ctx.globalAlpha = Math.max(0, p.life);
      ctx.fillStyle = "#2C2C2A";
      const s = p.size;
      // 对齐到像素网格，强化像素感
      const gx = Math.round(p.x / s) * s;
      const gy = Math.round(p.y / s) * s;
      ctx.fillRect(gx, gy, s, s);
    }

    // 点击烟花
    updateBursts();
    drawBursts();

    ctx.globalAlpha = 1;

    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  // 页面隐藏时暂停动画，省电
  document.addEventListener("visibilitychange", function () {
    if (document.hidden) {
      // 简单丢弃拖尾，避免回到页面时一片残影
      trail.length = 0;
    }
  });
})();
