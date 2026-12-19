/* ============================================================
   TAARUN KARTHIK · THE INK PORTFOLIO
   One pen, one continuous line. Vanilla JS, no dependencies.
   ============================================================ */

(() => {
  'use strict';

  /* ---------- helpers ---------- */

  const $ = (sel, ctx = document) => ctx.querySelector(sel);
  const $$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));
  const clamp = (v, min, max) => Math.min(max, Math.max(min, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const smooth = (t) => t * t * (3 - 2 * t);
  const SVGNS = 'http://www.w3.org/2000/svg';

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = window.matchMedia('(pointer: fine)').matches;

  /* ---------- ink palette ---------- */

  const INKS = ['#1b2560', '#2343c4', '#ff5a36', '#1f6f54'];
  let INK = INKS[0];
  try {
    const saved = localStorage.getItem('tk-ink');
    if (saved && INKS.includes(saved)) INK = saved;
  } catch { /* private mode */ }
  document.documentElement.style.setProperty('--ink', INK);

  /* small debug hook used by automated checks */
  window.__inkDebug = () => ({
    pen: { x: pen.x, y: pen.y, lift: pen.lift },
    tip: lastTip ? { ratio: +((lastTip.y - window.scrollY) / window.innerHeight).toFixed(3), kind: lastTip.kind } : null,
    ink: INK,
    active: pieces.find((p) => p.progress > 0 && p.progress < 1)?.kind || null,
    pieces: pieces.map((p) => ({ kind: p.kind, progress: +p.progress.toFixed(3) })),
  });

  /* ---------- pen ---------- */

  const penEl = $('#pen');
  const penSvg = $('#penSvg');
  const pen = { x: window.innerWidth + 200, y: window.innerHeight * 0.55, tx: 0, ty: 0, lift: 1, liftTarget: 1, tilt: 0, w: 0, h: 0, lastTransform: '', lastLift: -1 };

  const measurePen = () => {
    if (!penSvg) return;
    const r = penSvg.getBoundingClientRect();
    pen.w = r.width;
    pen.h = r.height;
  };

  const placePen = () => {
    if (!penEl || !pen.w) return;
    const x = Math.round((pen.x - pen.w / 2) * 10) / 10;
    const y = Math.round((pen.y - pen.h) * 10) / 10;
    const rot = Math.round((32 + pen.tilt) * 100) / 100;
    const transform = `translate(${x}px, ${y}px) rotate(${rot}deg)`;
    if (transform !== pen.lastTransform) {
      penEl.style.transform = transform;
      pen.lastTransform = transform;
    }
    const lift = Math.round(pen.lift * 10) / 10;
    if (lift !== pen.lastLift) {
      pen.lastLift = lift;
      const alpha = (0.26 - lift * 0.12).toFixed(2);
      penSvg.style.filter = `drop-shadow(${2 + lift * 14}px ${3 + lift * 16}px ${3 + lift * 12}px rgba(22,22,26,${alpha}))`;
    }
  };

  const setPen = (x, y, pressed, exact = false) => {
    pen.tx = x;
    pen.ty = y;
    pen.liftTarget = pressed ? 0 : 1;
    if (exact) {
      pen.x = x;
      pen.y = y;
    }
  };

  const stepPen = (dt = 1 / 60) => {
    const px = pen.x;
    const posK = 1 - Math.pow(1 - 0.55, dt * 60);
    const softK = 1 - Math.pow(1 - 0.18, dt * 60);
    pen.x = Math.abs(pen.x - pen.tx) < 0.05 ? pen.tx : lerp(pen.x, pen.tx, posK);
    pen.y = Math.abs(pen.y - pen.ty) < 0.05 ? pen.ty : lerp(pen.y, pen.ty, posK);
    pen.lift = Math.abs(pen.lift - pen.liftTarget) < 0.01 ? pen.liftTarget : lerp(pen.lift, pen.liftTarget, softK);
    pen.tilt = lerp(pen.tilt, clamp((pen.x - px) * 2.4, -9, 9), softK);
    placePen();
  };

  /* ============================================================
     THE WORD "portfolio" · nib handwriting on canvas
     ============================================================ */

  const wordCanvas = $('#wordCanvas');
  const wordCtx = wordCanvas ? wordCanvas.getContext('2d') : null;

  const NAME = 'taarun karthik';
  const NAME_FONT = '700 118px Caveat, cursive';
  const NAME_BASELINE = 196;

  const catmull = (points, step = 1.3) => {
    if (points.length < 2) return points.slice();
    const pts = [points[0], ...points, points[points.length - 1]];
    const out = [];
    for (let i = 1; i < pts.length - 2; i += 1) {
      const p0 = pts[i - 1], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2];
      const dist = Math.hypot(p2[0] - p1[0], p2[1] - p1[1]);
      const steps = Math.max(2, Math.ceil(dist / step));
      for (let s = 0; s < steps; s += 1) {
        const t = s / steps;
        const t2 = t * t;
        const t3 = t2 * t;
        out.push([
          0.5 * (2 * p1[0] + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3),
          0.5 * (2 * p1[1] + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3),
        ]);
      }
    }
    out.push(points[points.length - 1]);
    return out;
  };

  const buildStroke = (points, nibWidth) => {
    const samples = catmull(points);
    const segs = [];
    let total = 0;
    for (let i = 0; i < samples.length - 1; i += 1) {
      const a = samples[i];
      const b = samples[i + 1];
      const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (len < 0.0001) continue;
      let turn = 0;
      if (i > 0) {
        const p = samples[i - 1];
        const a1 = Math.atan2(a[1] - p[1], a[0] - p[0]);
        const a2 = Math.atan2(b[1] - a[1], b[0] - a[0]);
        let diff = a2 - a1;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        turn = Math.abs(diff);
      }
      const cost = len * (1 + turn * 9);
      segs.push({ a, b, len, cost, start: total });
      total += cost;
    }
    return { segs, total, nib: nibWidth / 2 };
  };

  const swooshStroke = buildStroke([[64, 236], [150, 254], [300, 260], [460, 258], [600, 248], [690, 228], [716, 204]], 5);

  const wordProgress = { name: 0, swoosh: 0 };

  const nameGeom = () => {
    if (!wordCtx) return { x0: 0, width: 0 };
    wordCtx.save();
    wordCtx.font = NAME_FONT;
    const width = wordCtx.measureText(NAME).width;
    wordCtx.restore();
    return { x0: (760 - width) / 2, width };
  };

  const strokePoint = (stroke, p) => {
    const target = stroke.total * clamp(p, 0, 1);
    for (const seg of stroke.segs) {
      if (seg.start + seg.cost >= target) {
        const f = seg.cost ? (target - seg.start) / seg.cost : 0;
        return [lerp(seg.a[0], seg.b[0], f), lerp(seg.a[1], seg.b[1], f)];
      }
    }
    const last = stroke.segs[stroke.segs.length - 1];
    return last ? last.b : [0, 0];
  };

  const drawStroke = (ctx, stroke, p) => {
    if (p <= 0) return;
    const target = stroke.total * clamp(p, 0, 1);
    const nib = stroke.nib;
    const nx = nib * Math.cos(-Math.PI / 4);
    const ny = nib * Math.sin(-Math.PI / 4);

    ctx.save();
    ctx.fillStyle = INK;
    ctx.strokeStyle = INK;

    for (const seg of stroke.segs) {
      if (seg.start >= target) break;
      const f = clamp((target - seg.start) / seg.cost, 0, 1);
      const bx = lerp(seg.a[0], seg.b[0], f);
      const by = lerp(seg.a[1], seg.b[1], f);
      ctx.beginPath();
      ctx.moveTo(seg.a[0] + nx, seg.a[1] + ny);
      ctx.lineTo(bx + nx, by + ny);
      ctx.lineTo(bx - nx, by - ny);
      ctx.lineTo(seg.a[0] - nx, seg.a[1] - ny);
      ctx.closePath();
      ctx.fill();
    }

    /* hairline so thin strokes never vanish */
    ctx.lineWidth = 1.6;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    let first = true;
    for (const seg of stroke.segs) {
      if (seg.start >= target) break;
      const f = clamp((target - seg.start) / seg.cost, 0, 1);
      if (first) { ctx.moveTo(seg.a[0], seg.a[1]); first = false; }
      ctx.lineTo(lerp(seg.a[0], seg.b[0], f), lerp(seg.a[1], seg.b[1], f));
    }
    ctx.stroke();

    /* ink pools at the start and (once finished) the end */
    const start = stroke.segs[0];
    if (start) {
      ctx.beginPath();
      ctx.arc(start.a[0], start.a[1], nib * 0.64, 0, Math.PI * 2);
      ctx.fill();
    }
    if (p >= 1 && stroke.segs.length) {
      const end = stroke.segs[stroke.segs.length - 1].b;
      ctx.beginPath();
      ctx.arc(end[0], end[1], nib * 0.4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  };

  const sizeWordCanvas = () => {
    if (!wordCanvas) return;
    const rect = wordCanvas.getBoundingClientRect();
    if (!rect.width) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    wordCanvas.width = Math.round(rect.width * dpr);
    wordCanvas.height = Math.round(rect.width * (300 / 760) * dpr);
    const scale = (rect.width / 760) * dpr;
    wordCtx.setTransform(scale, 0, 0, scale, 0, 0);
  };

  const drawWord = () => {
    if (!wordCtx) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const cssW = wordCanvas.width / dpr;
    wordCtx.clearRect(0, 0, cssW, wordCanvas.height / dpr);
    if (wordProgress.name > 0) {
      const { x0, width } = nameGeom();
      wordCtx.save();
      wordCtx.beginPath();
      wordCtx.rect(x0 - 8, 0, width * wordProgress.name + 8, 300);
      wordCtx.clip();
      wordCtx.font = NAME_FONT;
      wordCtx.fillStyle = INK;
      wordCtx.textBaseline = 'alphabetic';
      wordCtx.fillText(NAME, x0, NAME_BASELINE);
      wordCtx.restore();
    }
    drawStroke(wordCtx, swooshStroke, wordProgress.swoosh);
  };

  /* ============================================================
     CHARACTER SPLITTING + MEASURING
     ============================================================ */

  const splitChars = (el) => {
    if (el.dataset.split === '1') return $$('.ch', el);
    const text = el.textContent;
    el.textContent = '';
    for (const char of text) {
      if (char === ' ') {
        el.append(document.createTextNode(' '));
      } else {
        const span = document.createElement('span');
        span.className = 'ch';
        span.textContent = char;
        el.append(span);
      }
    }
    el.dataset.split = '1';
    return $$('.ch', el);
  };

  const pageRect = (el) => {
    const r = el.getBoundingClientRect();
    return { left: r.left, top: r.top + window.scrollY, width: r.width, height: r.height, right: r.right, bottom: r.bottom + window.scrollY, cy: r.top + window.scrollY + r.height / 2 };
  };

  /* ============================================================
     INTRO · the pen writes "hi, i'm taarun" then "portfolio"
     ============================================================ */

  const heroHello = $('#heroHello');
  let helloChars = [];
  let helloLine = null;

  const measureHello = () => {
    if (!heroHello) return;
    helloChars = $$('.ch', heroHello).map((el) => {
      const r = el.getBoundingClientRect();
      return { el, cx: r.left + r.width / 2, cy: r.top + r.height / 2 };
    });
    if (!helloChars.length) return;
    const first = helloChars[0];
    const last = helloChars[helloChars.length - 1];
    const r = heroHello.getBoundingClientRect();
    helloLine = { left: r.left, right: r.right, cy: r.top + r.height / 2, width: r.width, height: r.height };
  };

  let introActive = false;
  let introToken = 0;
  let penMode = 'idle';
  let wordsReady = false;

  const tweenIntro = (dur, update) => new Promise((resolve) => {
    const token = introToken;
    const t0 = performance.now();
    const tick = (now) => {
      if (token !== introToken) return resolve();
      const p = clamp((now - t0) / (dur * 1000), 0, 1);
      update(p);
      if (p < 1) requestAnimationFrame(tick);
      else resolve();
    };
    requestAnimationFrame(tick);
  });

  const movePenTo = (x, y, dur) => {
    const fromX = pen.x;
    const fromY = pen.y;
    return tweenIntro(dur, (p) => {
      const e = smooth(p);
      setPen(lerp(fromX, x, e), lerp(fromY, y, e) - Math.sin(Math.PI * p) * 28);
    });
  };

  const writeHello = (dur) => tweenIntro(dur, (p) => {
    if (!helloLine) return;
    const d = p * helloLine.width;
    const r = helloLine.height * 0.13;
    const theta = d / (1.15 * r);
    setPen(helloLine.left + d - 0.45 * r * Math.sin(theta), helloLine.cy + r * Math.cos(theta) - 0.3 * r, true, true);
    helloChars.forEach((c) => c.el.classList.toggle('on', c.cx <= helloLine.left + d + 2));
  });

  const drawNameAnim = (dur) => tweenIntro(dur, (p) => {
    wordProgress.name = p;
    drawWord();
    const rect = wordCanvas.getBoundingClientRect();
    const scale = rect.width / 760;
    const { x0, width } = nameGeom();
    const x = x0 + width * p;
    setPen(rect.left + x * scale, rect.top + (NAME_BASELINE - 36 + Math.cos(x / 22) * 12) * scale, true, true);
  });

  const drawSwooshAnim = (dur) => tweenIntro(dur, (p) => {
    wordProgress.swoosh = p;
    drawWord();
    const tip = strokePoint(swooshStroke, p);
    const rect = wordCanvas.getBoundingClientRect();
    const scale = rect.width / 760;
    setPen(rect.left + tip[0] * scale, rect.top + tip[1] * scale, true, true);
  });

  const finishIntro = () => {
    introToken += 1;
    introActive = false;
    penMode = 'scroll';
    wordProgress.name = 1;
    wordProgress.swoosh = 1;
    drawWord();
    helloChars.forEach((c) => c.el.classList.add('on'));
    document.body.classList.add('loaded');
  };

  const startIntro = async () => {
    if (!wordsReady || !wordCanvas) return;
    if (window.scrollY > 4) { finishIntro(); return; }
    introActive = true;
    penMode = 'intro';
    document.body.classList.add('pen-ready');
    measureHello();
    sizeWordCanvas();

    const rect = wordCanvas.getBoundingClientRect();
    const scale = rect.width / 760;
    const startHello = helloLine ? { x: helloLine.left, y: helloLine.cy } : { x: rect.left, y: rect.top };
    const geom = nameGeom();

    await movePenTo(window.innerWidth + 120, startHello.y - 60, 0.45);
    await movePenTo(startHello.x, startHello.y, 0.25);
    await writeHello(1.1);
    await movePenTo(rect.left + geom.x0 * scale, rect.top + NAME_BASELINE * scale, 0.45);
    await drawNameAnim(3.2);

    await movePenTo(rect.left + 64 * scale, rect.top + 236 * scale, 0.2);
    await drawSwooshAnim(0.9);

    if (introActive) finishIntro();
  };

  ['wheel', 'touchmove'].forEach((type) => window.addEventListener(type, () => { if (introActive) finishIntro(); }, { passive: true }));
  window.addEventListener('keydown', () => { if (introActive) finishIntro(); });
  window.addEventListener('scroll', () => { if (introActive) finishIntro(); }, { passive: true });

  /* ============================================================
     SCROLL INK · the one continuous line
     ============================================================ */

  const inkLayer = $('#inkLayer');
  const inkGroup = $('#inkGroup');
  let pieces = [];
  let inkCurrent = 0;
  let totalEnd = 0;
  let lastTip = null;

  const smoothPath = (pts) => {
    if (!pts.length) return '';
    let d = `M ${pts[0][0].toFixed(1)} ${pts[0][1].toFixed(1)}`;
    for (let i = 1; i < pts.length; i += 1) {
      const prev = pts[i - 1];
      const p = pts[i];
      if (i === 1) d += ` L ${p[0].toFixed(1)} ${p[1].toFixed(1)}`;
      else d += ` Q ${prev[0].toFixed(1)} ${prev[1].toFixed(1)} ${((prev[0] + p[0]) / 2).toFixed(1)} ${((prev[1] + p[1]) / 2).toFixed(1)}`;
    }
    return d;
  };

  const inkPathEl = (d, width = 2.6) => {
    const path = document.createElementNS(SVGNS, 'path');
    path.setAttribute('d', d);
    path.setAttribute('class', 'ink-piece');
    path.setAttribute('stroke-width', width);
    path.setAttribute('stroke', INK);
    inkGroup.append(path);
    return path;
  };

  const threadPath = (from, to) => {
    const dx = to.x - from.x;
    const dy = to.y - from.y;
    const len = Math.hypot(dx, dy) || 1;
    const nx = -dy / len;
    const ny = dx / len;
    const steps = clamp(Math.round(len / 90), 3, 8);
    const sway = Math.min(70, len * 0.16);
    const pts = [];
    for (let i = 0; i <= steps; i += 1) {
      const t = i / steps;
      const envelope = Math.sin(t * Math.PI);
      const wobble = Math.sin(t * Math.PI * 2.4) * sway * envelope;
      pts.push([lerp(from.x, to.x, t) + nx * wobble, lerp(from.y, to.y, t) + ny * wobble]);
    }
    if (len > 280) {
      const mid = pts[Math.floor(pts.length / 2)];
      const loop = [];
      for (let a = 0; a < Math.PI * 2.2; a += 0.35) {
        loop.push([mid[0] + Math.cos(a) * 16 + nx * 10, mid[1] + Math.sin(a) * 16 + ny * 10]);
      }
      pts.splice(Math.floor(pts.length / 2), 0, ...loop);
    }
    return smoothPath(pts);
  };

  const ellipsePts = (cx, cy, rx, ry, seed) => {
    const pts = [];
    const turns = 1.12;
    const steps = 90;
    for (let i = 0; i <= steps; i += 1) {
      const a = (i / steps) * turns * Math.PI * 2 - 0.6;
      const wob = 1 + 0.055 * Math.sin(i * 0.55 + seed);
      pts.push([cx + Math.cos(a) * rx * wob, cy + Math.sin(a) * ry * wob]);
    }
    return pts;
  };

  const makeWritePiece = (el) => {
    const lines = [];
    $$('.ch', el).forEach((ch) => {
      if (!ch.textContent.trim()) return;
      const r = pageRect(ch);
      let line = lines.find((l) => Math.abs(l.cy - (r.top + r.height / 2)) < r.height * 0.6);
      if (!line) {
        line = { chars: [], left: Infinity, right: -Infinity, top: Infinity, bottom: -Infinity };
        lines.push(line);
      }
      line.chars.push({ el: ch, cx: r.left + r.width / 2 });
      line.left = Math.min(line.left, r.left);
      line.right = Math.max(line.right, r.right);
      line.top = Math.min(line.top, r.top);
      line.bottom = Math.max(line.bottom, r.bottom);
    });
    lines.forEach((l) => {
      l.cy = (l.top + l.bottom) / 2;
      l.height = l.bottom - l.top;
      l.chars.sort((a, b) => a.cx - b.cx);
    });
    lines.sort((a, b) => a.cy - b.cy);
    const length = lines.reduce((sum, l) => sum + (l.right - l.left), 0);
    return { kind: 'write', lines, length };
  };

  const writeTip = (piece, p) => {
    let d = p * piece.length;
    for (const line of piece.lines) {
      const width = line.right - line.left;
      if (d <= width || line === piece.lines[piece.lines.length - 1]) {
        const r = line.height * 0.13;
        const theta = d / (1.15 * r);
        return [line.left + d - 0.45 * r * Math.sin(theta), line.cy + r * Math.cos(theta) - 0.3 * r, line];
      }
      d -= width;
    }
    const last = piece.lines[piece.lines.length - 1];
    return [last.right, last.cy, last];
  };

  const buildPieces = () => {
    if (!inkGroup) return;
    inkGroup.innerHTML = '';
    pieces = [];
    let seed = 3;

    const seq = [];
    const push = (piece, startPoint, budgetFn) => {
      piece.startY = startPoint.y;
      piece.budgetFn = budgetFn;
      seq.push(piece);
    };

    const lastPoint = { x: 0, y: 0 };

    const addThread = (to) => {
      const from = { ...lastPoint };
      const target = { x: to.x - 24, y: to.y };
      const d = threadPath(from, to);
      const path = inkPathEl(d);
      const len = path.getTotalLength();
      const down = Math.max(0, target.y - from.y);
      const budget = down > len * 0.5 ? down * 0.55 + 10 : len * 0.08 + down * 0.6;
      const piece = { kind: 'path', path, len, tip: (p) => { const pt = path.getPointAtLength(p * len); return [pt.x, pt.y]; } };
      push(piece, from, () => budget);
      lastPoint.x = target.x;
      lastPoint.y = target.y;
      piece.endPoint = target;
    };

    const addMove = (to) => {
      const from = { ...lastPoint };
      const piece = { kind: 'move', from, to, tip: (p) => [lerp(from.x, to.x, p), lerp(from.y, to.y, p)] };
      push(piece, from, () => Math.min(12, Math.hypot(to.x - from.x, to.y - from.y) * 0.06));
      lastPoint.x = to.x;
      lastPoint.y = to.y;
    };

    const addWrite = (el) => {
      if (!el) return;
      const data = makeWritePiece(el);
      if (!data.lines.length) return;
      const piece = { kind: 'write', ...data, tip: (p) => writeTip({ ...data }, p) };
      push(piece, { x: data.lines[0].left, y: data.lines[0].cy }, () => data.length * 0.17);
      const lastTip = writeTip(data, 1);
      lastPoint.x = lastTip[0];
      lastPoint.y = lastTip[1];
    };

    const addPath = (d, width = 2.6) => {
      const path = inkPathEl(d, width);
      const len = path.getTotalLength();
      const start = path.getPointAtLength(0);
      const end = path.getPointAtLength(len);
      const down = Math.max(0, end.y - start.y);
      const piece = { kind: 'path', path, len, tip: (p) => { const pt = path.getPointAtLength(p * len); return [pt.x, pt.y]; } };
      push(piece, { x: start.x, y: start.y }, () => len * 0.08 + down * 0.6);
      lastPoint.x = end.x;
      lastPoint.y = end.y;
    };

    const addCircle = (el) => {
      if (!el) return;
      const r = pageRect(el);
      const pts = ellipsePts(r.left + r.width / 2, r.top + r.height / 2, r.width / 2 + 16, r.height / 2 + 12, seed++);
      addPath(smoothPath(pts));
    };

    const addIcon = (svg) => {
      if (!svg) return;
      const box = svg.getBoundingClientRect();
      if (!box.width) return;
      const scale = box.width / 70;
      const paths = $$('path', svg);
      paths.forEach((path, i) => {
        const local = path.getTotalLength();
        const d = path.getAttribute('d');
        const g = document.createElementNS(SVGNS, 'g');
        g.setAttribute('transform', `translate(${box.left + window.scrollX} ${box.top + window.scrollY}) scale(${scale})`);
        const clone = document.createElementNS(SVGNS, 'path');
        clone.setAttribute('d', d);
        clone.setAttribute('class', 'ink-piece');
        clone.setAttribute('stroke-width', 1.8);
        clone.setAttribute('stroke', INK);
        g.append(clone);
        inkGroup.append(g);
        if (i > 0) {
          const s = path.getPointAtLength(0);
          addMove({ x: box.left + s.x * scale, y: box.top + s.y * scale });
        }
        const piece = {
          kind: 'path',
          path: clone,
          len: local,
          mapped: (pt) => [box.left + pt.x * scale, box.top + pt.y * scale],
        };
        piece.tip = (p) => piece.mapped(clone.getPointAtLength(p * local));
        const startLocal = path.getPointAtLength(0);
        push(piece, { x: box.left + startLocal.x * scale, y: box.top + startLocal.y * scale }, () => local * 0.08 + 6);
        const endPt = piece.tip(1);
        lastPoint.x = endPt[0];
        lastPoint.y = endPt[1];
      });
    };

    const addTick = (card) => {
      const r = pageRect(card);
      const x = r.right - 10;
      const y = r.top - 6;
      const d = `M ${x - 34} ${y + 12} l 10 12 l 24 -30`;
      addPath(d, 2.4);
      const piece = seq[seq.length - 1];
      if (piece) piece.cardEl = card;
    };

    const addSeal = (el) => {
      if (!el) return;
      const r = pageRect(el);
      const piece = { kind: 'seal', el, tip: () => [r.left + r.width / 2, r.top] };
      push(piece, { x: r.left, y: r.top }, () => 12);
    };

    /* --- the journey begins under the hero --- */
    const heroRect = wordCanvas ? wordCanvas.getBoundingClientRect() : null;
    lastPoint.x = heroRect ? heroRect.left + heroRect.width * 0.09 : window.innerWidth / 2;
    lastPoint.y = heroRect ? heroRect.top + heroRect.height * 0.81 + window.scrollY : window.innerHeight;

    const aboutHead = $('#about .section-title');
    addThread({ x: pageRect(aboutHead).left, y: pageRect(aboutHead).cy });
    addWrite(aboutHead);

    const processHead = $('#process .section-title');
    addThread({ x: pageRect(processHead).left, y: pageRect(processHead).cy });
    addWrite(processHead);

    $$('.step').forEach((step) => {
      const num = $('.step-num', step);
      const name = $('.step-name', step);
      const icon = $('.step-icon', step);
      const nr = pageRect(num);
      addThread({ x: nr.left + nr.width / 2, y: nr.top + nr.height / 2 });
      addCircle(num);
      addMove({ x: pageRect(name).left, y: pageRect(name).cy });
      addWrite(name);
      const ir = pageRect(icon);
      addMove({ x: ir.left, y: ir.top + ir.height / 2 });
      addIcon(icon);
    });

    const workHead = $('#work .section-title');
    addThread({ x: pageRect(workHead).left, y: pageRect(workHead).cy });
    addWrite(workHead);
    const wr = pageRect(workHead);
    addPath(smoothPath([[wr.left, wr.bottom + 12], [wr.left + wr.width * 0.4, wr.bottom + 18], [wr.left + wr.width * 0.8, wr.bottom + 10], [wr.right, wr.bottom + 16]]), 2.2);

    $$('.work-item').forEach((card) => {
      addMove({ x: pageRect(card).right - 24, y: pageRect(card).top + 4 });
      addTick(card);
    });

    const contactHead = $('#contact .section-title');
    addThread({ x: pageRect(contactHead).left, y: pageRect(contactHead).cy });
    addWrite(contactHead);

    const btn = $('#contactButton');
    if (btn) {
      const br = pageRect(btn);
      const from = { x: lastPoint.x + 16, y: lastPoint.y + 22 };
      addPath(smoothPath([[from.x, from.y], [from.x + 70, from.y + 46], [br.right + 36, br.top - 34], [br.left + br.width * 0.78, br.top - 8]]), 2.2);
      const ax = br.left + br.width * 0.78;
      const ay = br.top - 8;
      addPath(`M ${ax} ${ay} l -13 -1 m 13 1 l -6 10`, 2.2);
      addCircle(btn);
      const hr = pageRect(btn);
      const hx = hr.right + 26;
      const hy = hr.top + hr.height / 2;
      addPath(`M ${hx} ${hy + 10} C ${hx - 16} ${hy - 4} ${hx - 6} ${hy - 18} ${hx} ${hy - 8} C ${hx + 6} ${hy - 18} ${hx + 16} ${hy - 4} ${hx} ${hy + 10} Z`, 2.2);
      addSeal($('#waxSeal'));
    }

    /* lay the pieces on the virtual line */
    let linePos = 0;
    seq.forEach((piece) => {
      piece.start = Math.max(linePos, piece.startY - 60);
      piece.budget = Math.max(6, piece.budgetFn());
      piece.end = piece.start + piece.budget;
      piece.progress = 0;
      piece.color = null;
      linePos = piece.end;
    });
    pieces = seq;
    totalEnd = linePos;
  };

  const renderPiece = (piece) => {
    const p = piece.progress;
    if (p > 0 && !piece.color) piece.color = INK;
    if (piece.cardEl) piece.cardEl.classList.toggle('inked', p > 0.45);

    if (piece.kind === 'path') {
      if (piece.color && piece.path.getAttribute('stroke') !== piece.color) piece.path.setAttribute('stroke', piece.color);
      piece.path.style.strokeDasharray = `${piece.len} ${piece.len}`;
      piece.path.style.strokeDashoffset = piece.len * (1 - p);
    } else if (piece.kind === 'write') {
      let d = p * piece.length;
      piece.lines.forEach((line) => {
        const width = line.right - line.left;
        const local = clamp(d, 0, width);
        line.chars.forEach((ch) => {
          const on = local >= ch.cx - line.left;
          if (on !== ch.el.classList.contains('on')) ch.el.classList.toggle('on', on);
          if (on && piece.color) ch.el.style.color = piece.color;
        });
        d -= width;
      });
    } else if (piece.kind === 'seal') {
      piece.el.classList.toggle('pressed', p > 0.5);
    }
  };

  const updateScrollInk = (dt = 1 / 60) => {
    if (penMode === 'intro' || !pieces.length) return;
    const vh = window.innerHeight;
    const maxScroll = document.documentElement.scrollHeight - vh;
    let target;
    if (window.scrollY < 2) {
      target = 0;
    } else {
      const tail = totalEnd - (maxScroll - 20 - window.scrollY) * 2.5;
      target = clamp(Math.max(window.scrollY + vh * 0.62, tail), 0, totalEnd);
      /* keep the pen on screen: nudge the line if its tip drifts out of the band */
      if (lastTip) {
        const ratio = (lastTip.y - window.scrollY) / vh;
        if (ratio < 0.36) target = clamp(target + (0.36 - ratio) * vh * 1.2, 0, totalEnd);
        else if (ratio > 0.78) target = clamp(target - (ratio - 0.78) * vh * 1.2, 0, totalEnd);
      }
    }
    inkCurrent = lerp(inkCurrent, target, 1 - Math.pow(1 - 0.22, dt * 60));

    let active = null;
    let lastDone = null;
    pieces.forEach((piece) => {
      const next = clamp((inkCurrent - piece.start) / piece.budget, 0, 1);
      if (next !== piece.progress) {
        piece.progress = next;
        renderPiece(piece);
      }
      if (piece.progress > 0 && piece.progress < 1) active = piece;
      if (piece.progress >= 1) lastDone = piece;
    });

    if (active) {
      const tip = active.tip(active.progress);
      lastTip = { x: tip[0], y: tip[1], kind: active.kind };
      setPen(tip[0], tip[1] - window.scrollY, active.kind !== 'move', active.kind !== 'move');
    } else if (lastDone) {
      const tip = lastDone.tip(1);
      lastTip = { x: tip[0], y: tip[1], kind: lastDone.kind };
      const ratio = (tip[1] - window.scrollY) / vh;
      if (ratio > 0.2 && ratio < 0.9) setPen(tip[0], tip[1] - window.scrollY, false);
    }
  };

  const resetInk = () => {
    inkCurrent = 0;
    pieces.forEach((piece) => { piece.progress = 0; renderPiece(piece); });
  };

  /* ============================================================
     DOODLE ON THE HERO
     ============================================================ */

  const doodleCanvas = $('#doodleCanvas');
  const doodleCtx = doodleCanvas ? doodleCanvas.getContext('2d') : null;
  const doodleStrokes = [];
  let doodleCurrent = null;
  let clearButton = null;

  const sizeDoodle = () => {
    if (!doodleCanvas) return;
    const r = doodleCanvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    doodleCanvas.width = Math.round(r.width * dpr);
    doodleCanvas.height = Math.round(r.height * dpr);
    doodleCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    drawDoodle();
  };

  const drawDoodle = () => {
    if (!doodleCtx) return;
    const r = doodleCanvas.getBoundingClientRect();
    doodleCtx.clearRect(0, 0, r.width, r.height);
    const all = doodleCurrent ? [...doodleStrokes, doodleCurrent] : doodleStrokes;
    all.forEach((stroke) => {
      if (stroke.points.length < 2) return;
      doodleCtx.save();
      doodleCtx.fillStyle = stroke.color;
      const nib = 4;
      const nx = nib * Math.cos(-Math.PI / 4);
      const ny = nib * Math.sin(-Math.PI / 4);
      for (let i = 0; i < stroke.points.length - 1; i += 1) {
        const a = stroke.points[i];
        const b = stroke.points[i + 1];
        const ax = a.x * r.width;
        const ay = a.y * r.height;
        const bx = b.x * r.width;
        const by = b.y * r.height;
        doodleCtx.beginPath();
        doodleCtx.moveTo(ax + nx, ay + ny);
        doodleCtx.lineTo(bx + nx, by + ny);
        doodleCtx.lineTo(bx - nx, by - ny);
        doodleCtx.lineTo(ax - nx, ay - ny);
        doodleCtx.closePath();
        doodleCtx.fill();
      }
      doodleCtx.restore();
    });
  };

  const updateClearButton = () => {
    if (doodleStrokes.length && !clearButton) {
      clearButton = document.createElement('button');
      clearButton.type = 'button';
      clearButton.className = 'doodle-clear';
      clearButton.textContent = 'clear ✕';
      clearButton.addEventListener('click', () => {
        doodleStrokes.length = 0;
        drawDoodle();
        clearButton.remove();
        clearButton = null;
      });
      $('.hero')?.append(clearButton);
    }
  };

  const hero = $('.hero');
  if (hero && doodleCanvas && doodleCtx && finePointer && !reduceMotion) {
    const pointOf = (event) => {
      const r = doodleCanvas.getBoundingClientRect();
      return { x: (event.clientX - r.left) / r.width, y: (event.clientY - r.top) / r.height };
    };

    hero.addEventListener('pointerdown', (event) => {
      if (event.target.closest('a, button')) return;
      if (penMode !== 'scroll' || window.scrollY > 140) return;
      doodleCurrent = { points: [pointOf(event)], color: INK };
      hero.setPointerCapture?.(event.pointerId);
    });
    window.addEventListener('pointermove', (event) => {
      if (doodleCurrent) {
        doodleCurrent.points.push(pointOf(event));
        drawDoodle();
        setPen(event.clientX, event.clientY, true, true);
      } else if (hero.matches(':hover') && window.scrollY < 140 && penMode === 'scroll') {
        setPen(event.clientX, event.clientY, false);
      }
    }, { passive: true });
    window.addEventListener('pointerup', () => {
      if (!doodleCurrent) return;
      if (doodleCurrent.points.length > 1) doodleStrokes.push(doodleCurrent);
      doodleCurrent = null;
      drawDoodle();
      updateClearButton();
    });
  }

  /* ============================================================
     INK BOTTLE · dip to change colour
     ============================================================ */

  const bottle = $('#inkBottle');
  const bottleInk = $('#bottleInk');
  const bottleRipple = $('#bottleRipple');
  const inkDrop = $('#inkDrop');
  let dipping = false;
  let dipToken = 0;

  const setInk = (color) => {
    INK = color;
    document.documentElement.style.setProperty('--ink', color);
    try { localStorage.setItem('tk-ink', color); } catch { /* ignore */ }
    /* the whole page follows the new ink */
    pieces.forEach((piece) => {
      if (!piece.color) return;
      piece.color = color;
      if (piece.path) piece.path.setAttribute('stroke', color);
      if (piece.lines) {
        piece.lines.forEach((line) => line.chars.forEach((ch) => {
          if (ch.el.classList.contains('on')) ch.el.style.color = color;
        }));
      }
    });
    $$('.hero-hello .ch.on').forEach((ch) => { ch.style.color = color; });
    doodleStrokes.forEach((stroke) => { stroke.color = color; });
    drawDoodle();
    drawWord();
  };

  const dipPen = async () => {
    if (dipping || !bottle) return;
    dipping = true;
    const token = ++dipToken;
    const alive = () => token === dipToken;
    const r = bottle.getBoundingClientRect();
    const mx = r.left + r.width / 2;
    const my = r.top + r.height * 0.3;

    const tween = (dur, update) => new Promise((resolve) => {
      const t0 = performance.now();
      const tick = (now) => {
        if (!alive()) return resolve();
        const p = clamp((now - t0) / (dur * 1000), 0, 1);
        update(p);
        if (p < 1) requestAnimationFrame(tick);
        else resolve();
      };
      requestAnimationFrame(tick);
    });

    await tween(0.55, (p) => {
      const e = smooth(p);
      setPen(lerp(pen.x, mx, e), lerp(pen.y, my - 40, e), false);
    });
    await tween(0.35, (p) => setPen(mx, lerp(my - 40, my + 6, smooth(p)), false));
    if (!alive()) return;
    bottleRipple?.classList.remove('go');
    void bottleRipple?.getBoundingClientRect();
    bottleRipple?.classList.add('go');
    inkDrop?.classList.remove('falling');
    void inkDrop?.getBoundingClientRect();
    inkDrop?.classList.add('falling');
    setInk(INKS[(INKS.indexOf(INK) + 1) % INKS.length]);
    if (bottleInk) bottleInk.style.fill = INK;
    await tween(0.45, (p) => setPen(mx, lerp(my + 6, my - 50, smooth(p)), false));
    dipping = false;
  };

  bottle?.addEventListener('click', dipPen);
  if (bottleInk) bottleInk.style.fill = INK;

  /* ============================================================
     FINALE WORDMARK · a light that follows the cursor
     ============================================================ */

  const finaleMark = $('.finale-mark');
  if (finaleMark && finePointer && !reduceMotion) {
    finaleMark.addEventListener('pointermove', (event) => {
      const rect = finaleMark.getBoundingClientRect();
      finaleMark.style.setProperty('--mx', `${Math.round(event.clientX - rect.left)}px`);
      finaleMark.style.setProperty('--my', `${Math.round(event.clientY - rect.top)}px`);
    }, { passive: true });
  }

  /* ============================================================
     PROJECT NOTES · click a project for the full story
     ============================================================ */

  const PROJECT_NOTES = {
    '01': {
      story: 'A team-built AI recruiting workspace from MS Spectra 2026, where it placed 2nd. Candidate resumes are parsed and scored, interviews are structured around the parsed profile, and every answer lands in one review sheet before a human signs off. React front end, FastAPI services, Supabase for auth and data.',
      flow: ['Resume PDF', 'Parser + scorer', 'Candidate profile', 'Interview engine', 'Review sheet'],
      points: ['Resume analysis and scoring', 'Structured interview rounds', 'Human review before decisions'],
    },
    '02': {
      story: 'A local-first CLI for JavaScript and TypeScript codebases. It builds the module dependency graph, then answers the question that matters during a refactor: if this file breaks, what else breaks? Failures are traced outward through the graph so you see the blast radius before you touch anything.',
      flow: ['Repository', 'Import graph', 'BFS trace', 'Impact report'],
      points: ['Maps JS/TS module dependencies', 'Traces failure spread by depth', 'Local-first CLI workflow'],
    },
    '03': {
      story: 'A database privacy tool for PostgreSQL. It finds sensitive columns, proposes what to mask, and waits for human approval. Masking is enforced by security-barrier views, so downstream queries never see raw values - the protection lives in the database, not in application code.',
      flow: ['Schema', 'Sensitive scan', 'Human approval', 'Barrier view', 'Safe queries'],
      points: ['Finds sensitive columns', 'Nothing is masked without approval', 'Enforced in PostgreSQL, not app code'],
    },
    '04': {
      story: 'An emergency-routing MVP on a graph database. Incident reports are reviewed before they count, road impacts are applied transactionally, and routes are computed per vehicle with Dijkstra over Neo4j - so an ambulance route can differ from a car route.',
      flow: ['Incident reports', 'Review queue', 'Road graph', 'Dijkstra', 'Vehicle route'],
      points: ['Incidents count only after review', 'Road impacts applied transactionally', 'Routes differ per vehicle type'],
    },
    '05': {
      story: 'A computer-vision study: a U-Net trained to reconstruct satellite imagery from synthetic cloudy and clear pairs, measured with PSNR and SSIM. The interesting part is the evaluation loop - generating realistic cloud cover and checking how much signal survives.',
      flow: ['Cloudy image', 'U-Net', 'Reconstruction', 'PSNR / SSIM'],
      points: ['Synthetic cloudy and clear pairs', 'Measured with PSNR and SSIM', 'Research prototype'],
    },
    '06': {
      story: 'An IEEE CS learning platform with 30 debugging challenges. Scoring is server controlled, challenges run against timers, and a leaderboard keeps the competitive edge - built so students practice reading code and fixing what is broken.',
      flow: ['Challenge', 'Code edit', 'Server scoring', 'Leaderboard'],
      points: ['30 debugging challenges', 'Server-controlled scoring and timers', 'Leaderboard for the competitive edge'],
    },
  };

  const projectDialog = $('#projectDialog');

  const openProjectNotes = (item) => {
    if (!projectDialog || !item) return;
    const index = item.querySelector('.work-index')?.textContent.trim() || '';
    const notes = PROJECT_NOTES[index] || { story: item.querySelector('.work-line')?.textContent || '', flow: [], points: [] };
    const set = (sel, value) => { const el = $(sel); if (el) el.textContent = value; };
    set('#dialogIndex', index);
    set('#dialogMeta', `SELECTED WORK · ${item.querySelector('.work-year')?.textContent.trim() || ''}`);
    set('#dialogTitle', item.querySelector('.work-name')?.textContent.trim() || 'Project');
    set('#dialogCopy', notes.story);

    const flow = $('#dialogFlow');
    if (flow) {
      flow.innerHTML = '';
      notes.flow.forEach((step, i) => {
        if (i > 0) {
          const arrow = document.createElement('span');
          arrow.className = 'flow-arrow';
          arrow.textContent = '→';
          flow.append(arrow);
        }
        const node = document.createElement('span');
        node.className = 'flow-node';
        node.textContent = step;
        flow.append(node);
      });
    }

    const points = $('#dialogPoints');
    if (points) {
      points.innerHTML = '';
      notes.points.forEach((point) => {
        const li = document.createElement('li');
        li.textContent = point;
        points.append(li);
      });
    }

    const tags = $('#dialogTags');
    if (tags) {
      tags.innerHTML = '';
      item.querySelectorAll('.work-tags li').forEach((li) => tags.append(li.cloneNode(true)));
    }

    const links = $('#dialogLinks');
    if (links) {
      links.innerHTML = '';
      item.querySelectorAll('.work-links a').forEach((a) => links.append(a.cloneNode(true)));
    }

    if (typeof projectDialog.showModal === 'function') projectDialog.showModal();
    else projectDialog.setAttribute('open', '');
  };

  $$('.work-item').forEach((item) => {
    const links = item.querySelector('.work-links');
    if (links) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'work-notes';
      btn.innerHTML = 'project notes <span aria-hidden="true">+</span>';
      btn.addEventListener('click', () => openProjectNotes(item));
      links.after(btn);
    }
    item.querySelector('.work-media')?.addEventListener('click', () => openProjectNotes(item));
  });

  if (projectDialog) {
    $('.dialog-close', projectDialog)?.addEventListener('click', () => projectDialog.close());
    projectDialog.addEventListener('click', (event) => {
      if (event.target === projectDialog) projectDialog.close();
    });
  }

  /* ============================================================
     RESIZE + MAIN LOOP
     ============================================================ */

  const onResize = () => {
    measurePen();
    sizeWordCanvas();
    drawWord();
    sizeDoodle();
    window.clearTimeout(onResize._timer);
    onResize._timer = window.setTimeout(() => {
      buildPieces();
    }, 150);
  };

  const updateHeader = () => {
    $('#siteHeader')?.classList.toggle('scrolled', window.scrollY > 30);
    const progress = $('#readingProgress');
    if (progress) {
      const range = document.documentElement.scrollHeight - window.innerHeight;
      progress.style.transform = `scaleX(${clamp(range > 0 ? window.scrollY / range : 0, 0, 1)})`;
    }
  };

  const start = () => {
    measurePen();
    pen.tx = pen.x;
    pen.ty = pen.y;
    stepPen();
    sizeWordCanvas();
    sizeDoodle();
    updateHeader();
    window.addEventListener('scroll', updateHeader, { passive: true });
    window.addEventListener('resize', onResize, { passive: true });

    if (reduceMotion) {
      wordProgress.name = 1;
      wordProgress.swoosh = 1;
      drawWord();
      document.body.classList.add('loaded');
      penMode = 'off';
      return;
    }

    if (heroHello) splitChars(heroHello);
    $$('.writeable').forEach((el) => splitChars(el));

    wordsReady = true;
    const begin = () => {
      document.body.classList.add('pen-ready');
      buildPieces();
      startIntro();
    };
    if (document.fonts?.ready) document.fonts.ready.then(() => window.setTimeout(begin, 250)).catch(() => begin());
    else window.setTimeout(begin, 400);

    let last = performance.now();
    const loop = (now) => {
      const dt = clamp((now - last) / 1000, 0.001, 0.1);
      last = now;
      if (!dipping) updateScrollInk(dt);
      stepPen(dt);
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, { once: true });
  else start();
})();
