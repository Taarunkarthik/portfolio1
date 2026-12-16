/* ============================================================
   TAARUN KARTHIK · PORTFOLIO
   Vanilla JS. No dependencies, no build step.
   ============================================================ */

(() => {
  'use strict';

  document.documentElement.classList.add('js');

  /* ---------- helpers ---------- */

  const $ = (sel, ctx = document) => ctx.querySelector(sel);
  const $$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));
  const clamp = (v, min, max) => Math.min(max, Math.max(min, v));
  const lerp = (a, b, t) => a + (b - a) * t;

  const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  let reduceMotion = motionQuery.matches;
  motionQuery.addEventListener?.('change', (e) => { reduceMotion = e.matches; });

  const desktopQuery = window.matchMedia('(min-width: 981px)');
  const finePointer = window.matchMedia('(pointer: fine)').matches;
  let isDesktop = desktopQuery.matches;

  const P = {
    ink: '#211f18',
    clay: '#c34a2f',
    olive: '#566b49',
    saffron: '#e3b23c',
    sage: '#c8d4b8',
    paper: '#fbf5e6',
    muted: '#7c7565',
    text: '#4a4638',
  };

  /* ---------- local time ---------- */

  const timeEl = $('#localTime');
  const renderTime = () => {
    if (!timeEl) return;
    try {
      const time = new Intl.DateTimeFormat('en-IN', {
        hour: '2-digit', minute: '2-digit', hour12: false, timeZone: 'Asia/Kolkata',
      }).format(new Date());
      timeEl.textContent = `· ${time} IST`;
    } catch {
      timeEl.textContent = '';
    }
  };
  renderTime();
  window.setInterval(renderTime, 30000);

  /* ---------- opening sequence ---------- */

  const intro = $('#intro');
  let introDone = false;

  const revealHero = () => document.body.classList.add('is-loaded');

  const closeIntro = () => {
    if (introDone) return;
    introDone = true;
    document.body.classList.remove('intro-visible', 'intro-lock');
    revealHero();
    if (!intro) return;
    intro.classList.add('leaving');
    window.setTimeout(() => intro.remove(), 1200);
  };

  const initIntro = () => {
    let seen = false;
    try { seen = sessionStorage.getItem('tk-intro') === '1'; } catch { /* private mode */ }
    if (!intro || reduceMotion || seen || location.hash) {
      if (intro) intro.remove();
      revealHero();
      return;
    }

    document.body.classList.add('intro-visible', 'intro-lock');

    const bar = $('#introBar');
    const count = $('#introCount');
    const started = performance.now();
    const DURATION = 3400;

    const step = (now) => {
      if (introDone) return;
      const p = clamp((now - started) / DURATION, 0, 1);
      if (bar) bar.style.transform = `scaleX(${p})`;
      if (count) count.textContent = String(Math.round(p * 100)).padStart(3, '0');
      if (p < 1) requestAnimationFrame(step);
      else closeIntro();
    };
    requestAnimationFrame(step);

    try { sessionStorage.setItem('tk-intro', '1'); } catch { /* private mode */ }
    ['click', 'keydown', 'wheel', 'touchstart'].forEach((type) => {
      window.addEventListener(type, closeIntro, { once: true, passive: true });
    });
  };
  initIntro();

  /* ---------- header, nav, progress ---------- */

  const header = $('#siteHeader');
  const progress = $('#readingProgress');
  const menuButton = $('.menu-toggle');
  const nav = $('#mainNav');

  const updateProgress = () => {
    const range = document.documentElement.scrollHeight - window.innerHeight;
    const amount = range > 0 ? window.scrollY / range : 0;
    if (progress) progress.style.transform = `scaleX(${clamp(amount, 0, 1)})`;
    if (header) header.classList.toggle('scrolled', window.scrollY > 24);
  };
  window.addEventListener('scroll', updateProgress, { passive: true });
  updateProgress();

  if (menuButton && nav) {
    const closeMenu = () => {
      menuButton.setAttribute('aria-expanded', 'false');
      menuButton.setAttribute('aria-label', 'Open navigation');
      nav.classList.remove('open');
    };
    menuButton.addEventListener('click', () => {
      const willOpen = menuButton.getAttribute('aria-expanded') !== 'true';
      menuButton.setAttribute('aria-expanded', String(willOpen));
      menuButton.setAttribute('aria-label', willOpen ? 'Close navigation' : 'Open navigation');
      nav.classList.toggle('open', willOpen);
    });
    nav.querySelectorAll('a[href^="#"]').forEach((link) => link.addEventListener('click', closeMenu));
    document.addEventListener('click', (event) => {
      if (nav.classList.contains('open') && !nav.contains(event.target) && !menuButton.contains(event.target)) closeMenu();
    });
    document.addEventListener('keydown', (event) => { if (event.key === 'Escape') closeMenu(); });
  }

  const navLinks = $$('.main-nav a[href^="#"]');
  const navSections = navLinks.map((link) => $(link.getAttribute('href'))).filter(Boolean);
  if ('IntersectionObserver' in window && navSections.length) {
    const navObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        navLinks.forEach((link) => {
          if (link.getAttribute('href') === `#${entry.target.id}`) link.setAttribute('aria-current', 'location');
          else link.removeAttribute('aria-current');
        });
      });
    }, { rootMargin: '-28% 0px -62% 0px', threshold: 0 });
    navSections.forEach((section) => navObserver.observe(section));
  }

  /* ---------- reveal on scroll ---------- */

  const revealEls = $$('[data-reveal]');
  if ('IntersectionObserver' in window && !reduceMotion) {
    const revealObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('in-view');
        revealObserver.unobserve(entry.target);
      });
    }, { rootMargin: '0px 0px -10% 0px', threshold: 0.05 });
    revealEls.forEach((el) => revealObserver.observe(el));
  } else {
    revealEls.forEach((el) => el.classList.add('in-view'));
  }

  /* ---------- custom cursor ---------- */

  let updateCursor = () => {};
  const cursor = $('#cursor');
  if (cursor && finePointer && !reduceMotion) {
    document.documentElement.classList.add('has-cursor');
    const dot = $('.cursor-dot', cursor);
    const ring = $('.cursor-ring', cursor);
    let mx = window.innerWidth / 2;
    let my = window.innerHeight / 2;
    let rx = mx;
    let ry = my;
    let hovering = false;

    window.addEventListener('pointermove', (event) => {
      mx = event.clientX;
      my = event.clientY;
      if (dot) dot.style.transform = `translate(${mx}px, ${my}px)`;
    }, { passive: true });

    document.addEventListener('pointerover', (event) => {
      hovering = Boolean(event.target.closest('a, button, .panel, .recent-row, .journey-entry'));
      cursor.classList.toggle('is-hover', hovering);
    });

    updateCursor = () => {
      rx = lerp(rx, mx, 0.16);
      ry = lerp(ry, my, 0.16);
      if (ring) ring.style.transform = `translate(${rx}px, ${ry}px) scale(${hovering ? 1.9 : 1})`;
    };
  }

  /* ---------- canvas engine ---------- */

  const canvases = [];

  const registerCanvas = (canvas, draw) => {
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const item = { canvas, ctx, draw, visible: false, w: 0, h: 0, drawn: false };

    const size = () => {
      const rect = canvas.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(rect.width * dpr);
      canvas.height = Math.round(rect.height * dpr);
      item.w = rect.width;
      item.h = rect.height;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      item.drawn = false;
    };
    size();

    if ('ResizeObserver' in window) new ResizeObserver(size).observe(canvas);

    if ('IntersectionObserver' in window) {
      new IntersectionObserver((entries) => {
        item.visible = entries[0].isIntersecting;
      }, { rootMargin: '120px' }).observe(canvas);
    } else {
      item.visible = true;
    }

    canvases.push(item);
  };

  /* ---------- drawing primitives ---------- */

  const roundRect = (ctx, x, y, w, h, r) => {
    const radius = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + radius, y);
    ctx.arcTo(x + w, y, x + w, y + h, radius);
    ctx.arcTo(x + w, y + h, x, y + h, radius);
    ctx.arcTo(x, y + h, x, y, radius);
    ctx.arcTo(x, y, x + w, y, radius);
    ctx.closePath();
  };

  const setFont = (ctx, size, family = 'mono', weight = 500) => {
    const stack = family === 'serif'
      ? '"DM Serif Display", Georgia, serif'
      : family === 'sans'
        ? '"DM Sans", Arial, sans-serif'
        : '"IBM Plex Mono", monospace';
    ctx.font = `${weight} ${size}px ${stack}`;
  };

  const label = (ctx, text, x, y, opts = {}) => {
    const { size = 9, color = P.muted, align = 'left', family = 'mono', weight = 500 } = opts;
    ctx.save();
    setFont(ctx, size, family, weight);
    ctx.fillStyle = color;
    ctx.textAlign = align;
    ctx.textBaseline = 'middle';
    ctx.fillText(text, x, y);
    ctx.restore();
  };

  const bar = (ctx, x, y, w, h, color) => {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, Math.max(0, w), h);
  };

  const brackets = (ctx, w, h, m = 13, len = 16, color = 'rgba(33,31,24,.4)') => {
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = 1;
    [[m, m, 1, 1], [w - m, m, -1, 1], [m, h - m, 1, -1], [w - m, h - m, -1, -1]].forEach(([x, y, dx, dy]) => {
      ctx.beginPath();
      ctx.moveTo(x, y + dy * len);
      ctx.lineTo(x, y);
      ctx.lineTo(x + dx * len, y);
      ctx.stroke();
    });
    ctx.restore();
  };

  const dotGrid = (ctx, w, h, gap = 26, color = 'rgba(33,31,24,.09)') => {
    ctx.save();
    ctx.fillStyle = color;
    for (let y = gap; y < h; y += gap) {
      for (let x = gap; x < w; x += gap) ctx.fillRect(x, y, 1.1, 1.1);
    }
    ctx.restore();
  };

  const paperCard = (ctx, x, y, w, h, fill = P.paper, shadow = 'rgba(33,31,24,.14)') => {
    ctx.save();
    ctx.fillStyle = shadow;
    ctx.fillRect(x + 4, y + 4, w, h);
    ctx.fillStyle = fill;
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = P.ink;
    ctx.lineWidth = 1.2;
    ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
    ctx.restore();
  };

  const mulberry32 = (seed) => () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let r = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r;
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };

  /* ============================================================
     SCENE 01 · JARVIS RECRUIT AI
     ============================================================ */

  const drawJarvis = (ctx, w, h, t) => {
    dotGrid(ctx, w, h);
    const ct = t % 10;
    const pad = 14;

    /* resume document */
    const dx = w * 0.07;
    const dy = h * 0.13;
    const dw = w * 0.31;
    const dh = h * 0.74;
    paperCard(ctx, dx, dy, dw, dh);
    label(ctx, 'CANDIDATE_042.PDF', dx + 10, dy + 14, { size: 8 });

    ctx.strokeStyle = P.ink;
    ctx.lineWidth = 1;
    ctx.strokeRect(dx + 10.5, dy + 26.5, 20, 20);
    ctx.fillStyle = P.sage;
    ctx.fillRect(dx + 11, dy + 27, 19, 19);
    bar(ctx, dx + 37, dy + 31, dw - 52, 3.5, 'rgba(33,31,24,.5)');
    bar(ctx, dx + 37, dy + 39, dw * 0.45, 3, 'rgba(33,31,24,.25)');

    for (let i = 0; i < 9; i += 1) {
      const y = dy + 60 + i * ((dh - 76) / 9);
      const len = (0.4 + 0.55 * Math.abs(Math.sin(i * 12.9898))) * (dw - 24);
      bar(ctx, dx + 12, y, len, 3, 'rgba(33,31,24,.18)');
    }

    /* scan beam */
    const scan = (ct / 3.2) % 1;
    const scanY = dy + 24 + scan * (dh - 46);
    const beam = ctx.createLinearGradient(0, scanY - 24, 0, scanY + 6);
    beam.addColorStop(0, 'rgba(227,178,60,0)');
    beam.addColorStop(0.8, 'rgba(227,178,60,.2)');
    beam.addColorStop(1, 'rgba(227,178,60,.34)');
    ctx.fillStyle = beam;
    ctx.fillRect(dx, scanY - 24, dw, 30);
    bar(ctx, dx, scanY, dw, 1.2, P.clay);

    /* keyword chips */
    ['PYTHON', 'FASTAPI', 'REACT'].forEach((word, i) => {
      const y = dy + 70 + i * 26;
      const on = scanY > y - 4 && scanY < y + 30;
      ctx.save();
      ctx.globalAlpha = on ? 1 : 0.35;
      ctx.strokeStyle = on ? P.clay : P.ink;
      ctx.lineWidth = 1;
      roundRect(ctx, dx + dw - 66, y - 7, 54, 14, 7);
      ctx.stroke();
      label(ctx, word, dx + dw - 39, y + 0.5, { size: 6.5, color: on ? P.clay : P.muted, align: 'center' });
      ctx.restore();
    });

    /* interview bubbles */
    const bx = w * 0.5;
    const bw = w * 0.41;
    const bubbles = [
      { y: h * 0.14, hh: h * 0.13, fill: P.paper, tag: 'INTERVIEWER', lines: 2 },
      { y: h * 0.33, hh: h * 0.15, fill: P.sage, tag: 'CANDIDATE', lines: 3 },
      { y: h * 0.54, hh: h * 0.12, fill: P.paper, tag: 'INTERVIEWER', lines: 2 },
    ];
    bubbles.forEach((bubble, i) => {
      const inA = clamp((ct - (0.8 + i * 1.15)) / 0.5, 0, 1);
      const outA = 1 - clamp((ct - 7.6) / 0.6, 0, 1);
      const alpha = inA * outA;
      if (alpha <= 0) return;
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(0, (1 - inA) * 12);
      roundRect(ctx, bx, bubble.y, bw, bubble.hh, 7);
      ctx.fillStyle = bubble.fill;
      ctx.fill();
      ctx.strokeStyle = P.ink;
      ctx.lineWidth = 1.1;
      ctx.stroke();
      label(ctx, bubble.tag, bx + 10, bubble.y + 13, { size: 6.5, color: P.clay });
      for (let l = 0; l < bubble.lines; l += 1) {
        bar(ctx, bx + 10, bubble.y + 25 + l * 9, bw * (0.62 - l * 0.14), 3, 'rgba(33,31,24,.28)');
      }
      ctx.restore();
    });

    /* match gauge */
    const cx = w * 0.8;
    const cy = h * 0.8;
    const r = Math.min(w, h) * 0.075;
    ctx.save();
    ctx.lineWidth = 3;
    ctx.strokeStyle = 'rgba(33,31,24,.14)';
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = P.clay;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(cx, cy, r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * 0.86 * clamp(ct / 5, 0, 1));
    ctx.stroke();
    ctx.restore();
    label(ctx, '86', cx, cy - 2, { size: 17, color: P.ink, align: 'center', family: 'serif' });
    label(ctx, 'MATCH', cx, cy + 13, { size: 6.5, align: 'center' });

    /* HUD */
    brackets(ctx, w, h);
    label(ctx, 'FIG. 01 / CANDIDATE REVIEW', pad, h - 20, { size: 7.5 });
    if (Math.floor(t * 1.6) % 2 === 0) {
      ctx.fillStyle = P.clay;
      ctx.beginPath();
      ctx.arc(w - pad - 26, 20, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
    label(ctx, 'REC', w - pad, 20, { size: 7.5, color: P.clay, align: 'right' });
  };

  /* ============================================================
     SCENE 02 · BLASTRADIUS
     ============================================================ */

  const drawBlast = (ctx, w, h, t) => {
    dotGrid(ctx, w, h, 24, 'rgba(33,31,24,.07)');

    const nodes = [
      [0.12, 0.52], [0.3, 0.28], [0.28, 0.52], [0.3, 0.76],
      [0.48, 0.16], [0.47, 0.4], [0.49, 0.6], [0.46, 0.84],
      [0.66, 0.26], [0.68, 0.48], [0.66, 0.72],
      [0.84, 0.36], [0.86, 0.6],
    ];
    const edges = [[0, 1], [0, 2], [0, 3], [1, 4], [1, 5], [2, 5], [2, 6], [3, 6], [3, 7], [5, 8], [6, 9], [7, 10], [8, 11], [9, 12], [8, 9], [9, 10]];

    const dist = nodes.map(() => Infinity);
    dist[0] = 0;
    for (let pass = 0; pass < nodes.length; pass += 1) {
      edges.forEach(([a, b]) => {
        if (dist[a] + 1 < dist[b]) dist[b] = dist[a] + 1;
        if (dist[b] + 1 < dist[a]) dist[a] = dist[b] + 1;
      });
    }
    const maxDepth = Math.max(...dist.filter(Number.isFinite));
    const cycle = t % 7;
    const wave = clamp(cycle / 4.2, 0, 1) * (maxDepth + 1.6);

    const px = (n) => n[0] * w;
    const py = (n) => n[1] * h;

    if (cycle < 5.2) {
      const rp = cycle / 5.2;
      ctx.save();
      ctx.strokeStyle = `rgba(195,74,47,${0.32 * (1 - rp)})`;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(px(nodes[0]), py(nodes[0]), rp * w * 0.85, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    edges.forEach(([a, b]) => {
      const depth = Math.max(dist[a], dist[b]);
      const on = clamp(wave - depth, 0, 1);
      if (on <= 0) return;
      const x1 = px(nodes[a]);
      const y1 = py(nodes[a]);
      const x2 = px(nodes[b]);
      const y2 = py(nodes[b]);
      ctx.save();
      ctx.strokeStyle = on >= 1 ? 'rgba(195,74,47,.48)' : 'rgba(33,31,24,.28)';
      ctx.lineWidth = on >= 1 ? 1.4 : 1;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.quadraticCurveTo((x1 + x2) / 2 + Math.sin(a * 3 + b) * 10, (y1 + y2) / 2 + Math.cos(a + b * 2) * 8, x2, y2);
      ctx.stroke();
      ctx.restore();
    });

    nodes.forEach((node, i) => {
      const depth = dist[i];
      const since = wave - depth;
      const pop = since >= 0 ? Math.exp(-since * 1.8) : 0;
      const root = i === 0;
      const base = root ? 7 : 4.6;
      const radius = base * (1 + 0.7 * pop);
      ctx.save();
      ctx.beginPath();
      ctx.arc(px(node), py(node), radius, 0, Math.PI * 2);
      ctx.fillStyle = root ? P.clay : since >= 0 ? P.saffron : P.paper;
      ctx.fill();
      ctx.strokeStyle = root ? P.ink : 'rgba(33,31,24,.55)';
      ctx.lineWidth = 1.2;
      ctx.stroke();
      if (root) {
        ctx.strokeStyle = 'rgba(195,74,47,.5)';
        ctx.beginPath();
        ctx.arc(px(node), py(node), radius + 5 + Math.sin(t * 3) * 1.5, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    });

    label(ctx, 'app.ts', px(nodes[0]) - 8, py(nodes[0]) + 20, { size: 7, color: P.clay });
    label(ctx, 'auth.ts', px(nodes[5]) + 8, py(nodes[5]) - 10, { size: 7 });
    label(ctx, 'db.ts', px(nodes[9]) + 8, py(nodes[9]) - 10, { size: 7 });

    brackets(ctx, w, h);
    label(ctx, 'FIG. 02 / DEPENDENCY BLAST', 14, h - 20, { size: 7.5 });
    label(ctx, `DEPTH ${maxDepth}`, w - 14, 20, { size: 7.5, align: 'right' });
  };

  /* ============================================================
     SCENE 03 · PRIVACYSHIELD
     ============================================================ */

  const drawPrivacy = (ctx, w, h, t) => {
    dotGrid(ctx, w, h);
    const ct = t % 9;

    const cardX = w * 0.09;
    const cardY = h * 0.14;
    const cardW = w * 0.82;
    const cardH = h * 0.68;
    paperCard(ctx, cardX, cardY, cardW, cardH);
    label(ctx, 'PUBLIC.PATIENTS / SECURITY BARRIER VIEW', cardX + 14, cardY + 16, { size: 7.5 });

    const cols = ['NAME', 'EMAIL', 'IDENTIFIER'];
    const colX = cols.map((_, i) => cardX + 16 + (i * (cardW - 32)) / 3);
    cols.forEach((col, i) => label(ctx, col, colX[i], cardY + 38, { size: 7, color: P.clay }));

    const rows = 5;
    const rowH = (cardH - 60) / rows;
    const sensitive = [1, 3, 4];
    const scanX = cardX + 10 + ((ct / 5) % 1) * (cardW - 20);

    for (let r = 0; r < rows; r += 1) {
      const y = cardY + 56 + r * rowH;
      ctx.strokeStyle = 'rgba(33,31,24,.14)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(cardX + 12, y);
      ctx.lineTo(cardX + cardW - 12, y);
      ctx.stroke();

      for (let c = 0; c < 3; c += 1) {
        const cellX = colX[c];
        const valW = (cardW - 32) / 3 - 18;
        const isSensitive = sensitive.includes(r) && c !== 0;
        const detected = isSensitive && scanX > cellX + 8;
        const maskProgress = detected ? clamp((scanX - (cellX + 8)) / 34, 0, 1) : 0;

        bar(ctx, cellX, y + rowH / 2 - 3, valW, 6, isSensitive ? 'rgba(195,74,47,.45)' : 'rgba(33,31,24,.3)');

        if (maskProgress > 0) {
          ctx.save();
          ctx.beginPath();
          ctx.rect(cellX, y + rowH / 2 - 6, valW * maskProgress, 12);
          ctx.clip();
          bar(ctx, cellX, y + rowH / 2 - 4, valW, 8, P.ink);
          ctx.strokeStyle = 'rgba(251,245,230,.28)';
          for (let sx = cellX - 10; sx < cellX + valW; sx += 7) {
            ctx.beginPath();
            ctx.moveTo(sx, y + rowH / 2 + 4);
            ctx.lineTo(sx + 8, y + rowH / 2 - 4);
            ctx.stroke();
          }
          if (maskProgress > 0.6) label(ctx, 'MASKED', cellX + 6, y + rowH / 2, { size: 6, color: P.paper });
          ctx.restore();
        }
      }
    }

    ctx.fillStyle = 'rgba(227,178,60,.14)';
    ctx.fillRect(scanX - 12, cardY + 24, 24, cardH - 40);
    bar(ctx, scanX, cardY + 24, 1.4, cardH - 40, P.clay);

    const stampAlpha = clamp((ct - 6.2) / 0.4, 0, 1) * (1 - clamp((ct - 8.2) / 0.5, 0, 1));
    if (stampAlpha > 0) {
      ctx.save();
      ctx.globalAlpha = stampAlpha;
      ctx.translate(w * 0.7, h * 0.78);
      ctx.rotate(-0.12);
      ctx.strokeStyle = P.olive;
      ctx.lineWidth = 2;
      roundRect(ctx, -64, -20, 128, 40, 3);
      ctx.stroke();
      label(ctx, 'HUMAN APPROVED', 0, 0, { size: 11, color: P.olive, align: 'center', weight: 600 });
      ctx.restore();
    }

    brackets(ctx, w, h);
    label(ctx, 'FIG. 03 / MASKING VIEW', 14, h - 20, { size: 7.5 });
    label(ctx, '3 FIELDS', w - 14, 20, { size: 7.5, align: 'right' });
  };

  /* ============================================================
     SCENE 04 · DERGSQL
     ============================================================ */

  const drawDerg = (ctx, w, h, t) => {
    dotGrid(ctx, w, h, 22, 'rgba(33,31,24,.07)');

    /* map blocks */
    const rand = mulberry32(11);
    for (let i = 0; i < 9; i += 1) {
      const bw = w * (0.06 + rand() * 0.1);
      const bh = h * (0.06 + rand() * 0.12);
      const bx = w * (0.08 + rand() * 0.76);
      const by = h * (0.12 + rand() * 0.66);
      ctx.fillStyle = 'rgba(33,31,24,.045)';
      ctx.fillRect(bx, by, bw, bh);
      ctx.strokeStyle = 'rgba(33,31,24,.12)';
      ctx.strokeRect(bx + 0.5, by + 0.5, bw, bh);
    }

    /* roads */
    const roads = [
      [[0.04, 0.7], [0.28, 0.56], [0.5, 0.62], [0.74, 0.46], [0.96, 0.52]],
      [[0.08, 0.24], [0.34, 0.3], [0.56, 0.27], [0.8, 0.36], [0.93, 0.3]],
      [[0.2, 0.04], [0.27, 0.3], [0.3, 0.56], [0.25, 0.94]],
      [[0.62, 0.04], [0.58, 0.3], [0.56, 0.62], [0.62, 0.94]],
    ];
    roads.forEach((road) => {
      ctx.save();
      ctx.strokeStyle = 'rgba(33,31,24,.1)';
      ctx.lineWidth = 14;
      ctx.lineJoin = 'round';
      ctx.beginPath();
      road.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x * w, y * h) : ctx.lineTo(x * w, y * h)));
      ctx.stroke();
      ctx.strokeStyle = 'rgba(33,31,24,.28)';
      ctx.lineWidth = 1;
      ctx.setLineDash([5, 6]);
      ctx.stroke();
      ctx.restore();
    });

    /* incidents */
    [[0.56, 0.27], [0.3, 0.56]].forEach(([ix, iy], i) => {
      const phase = (t * 0.8 + i * 0.5) % 1;
      ctx.save();
      ctx.strokeStyle = `rgba(195,74,47,${0.45 * (1 - phase)})`;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(ix * w, iy * h, 8 + phase * 22, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
      ctx.fillStyle = P.clay;
      ctx.beginPath();
      ctx.moveTo(ix * w, iy * h - 6);
      ctx.lineTo(ix * w + 5.5, iy * h + 4);
      ctx.lineTo(ix * w - 5.5, iy * h + 4);
      ctx.closePath();
      ctx.fill();
      label(ctx, 'INCIDENT', ix * w + 10, iy * h - 2, { size: 6.5, color: P.clay });
    });

    /* route */
    const route = [[0.08, 0.76], [0.24, 0.6], [0.4, 0.66], [0.52, 0.52], [0.68, 0.4], [0.82, 0.44], [0.92, 0.36]];
    const segs = [];
    let total = 0;
    for (let i = 0; i < route.length - 1; i += 1) {
      const a = route[i];
      const b = route[i + 1];
      const len = Math.hypot((b[0] - a[0]) * w, (b[1] - a[1]) * h);
      segs.push({ a, b, len });
      total += len;
    }
    const cycle = t % 7;
    const drawP = clamp(cycle / 4.5, 0, 1);
    const eased = 1 - Math.pow(1 - drawP, 3);

    ctx.save();
    ctx.strokeStyle = P.olive;
    ctx.lineWidth = 2.4;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.beginPath();
    let remaining = total * eased;
    route.forEach(([x, y], i) => {
      if (i === 0) { ctx.moveTo(x * w, y * h); return; }
      const seg = segs[i - 1];
      if (remaining <= 0) return;
      const part = Math.min(1, remaining / seg.len);
      ctx.lineTo((seg.a[0] + (seg.b[0] - seg.a[0]) * part) * w, (seg.a[1] + (seg.b[1] - seg.a[1]) * part) * h);
      remaining -= seg.len;
    });
    ctx.stroke();
    ctx.restore();

    /* vehicle */
    const target = total * eased;
    let walked = 0;
    for (const seg of segs) {
      if (target <= walked + seg.len) {
        const p = (target - walked) / seg.len;
        const vx = (seg.a[0] + (seg.b[0] - seg.a[0]) * p) * w;
        const vy = (seg.a[1] + (seg.b[1] - seg.a[1]) * p) * h;
        ctx.fillStyle = P.saffron;
        ctx.strokeStyle = P.ink;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(vx, vy, 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        break;
      }
      walked += seg.len;
    }

    label(ctx, 'A', route[0][0] * w - 4, route[0][1] * h + 16, { size: 9, color: P.olive, weight: 600 });
    label(ctx, 'B', route[route.length - 1][0] * w - 2, route[route.length - 1][1] * h - 12, { size: 9, color: P.olive, weight: 600 });
    label(ctx, 'REROUTED', w * 0.66, h * 0.66, { size: 7, color: P.olive });

    brackets(ctx, w, h);
    label(ctx, 'FIG. 04 / EMERGENCY ROUTE', 14, h - 20, { size: 7.5 });
    label(ctx, 'DIJKSTRA', w - 14, 20, { size: 7.5, align: 'right' });
  };

  /* ============================================================
     SCENE 05 · CLOUD REMOVAL
     ============================================================ */

  const drawCloud = (ctx, w, h, t) => {
    const ct = t % 8;
    const gx = w * 0.08;
    const gy = h * 0.16;
    const gw = w * 0.84;
    const gh = h * 0.64;
    const rand = mulberry32(5);

    ctx.save();
    ctx.beginPath();
    ctx.rect(gx, gy, gw, gh);
    ctx.clip();

    /* restored landscape */
    const sky = ctx.createLinearGradient(0, gy, 0, gy + gh);
    sky.addColorStop(0, '#ece4cf');
    sky.addColorStop(1, '#ddd2b8');
    ctx.fillStyle = sky;
    ctx.fillRect(gx, gy, gw, gh);
    ctx.fillStyle = 'rgba(227,178,60,.75)';
    ctx.beginPath();
    ctx.arc(gx + gw * 0.74, gy + gh * 0.24, Math.min(w, h) * 0.06, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = 'rgba(86,107,73,.55)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(gx, gy + gh * 0.62);
    ctx.lineTo(gx + gw * 0.22, gy + gh * 0.4);
    ctx.lineTo(gx + gw * 0.4, gy + gh * 0.6);
    ctx.lineTo(gx + gw * 0.6, gy + gh * 0.36);
    ctx.lineTo(gx + gw * 0.82, gy + gh * 0.58);
    ctx.lineTo(gx + gw, gy + gh * 0.42);
    ctx.stroke();
    ctx.fillStyle = 'rgba(86,107,73,.28)';
    ctx.fillRect(gx, gy + gh * 0.62, gw, gh * 0.38);

    /* grid */
    ctx.strokeStyle = 'rgba(251,245,230,.35)';
    ctx.lineWidth = 1;
    for (let x = gx; x < gx + gw; x += 34) {
      ctx.beginPath();
      ctx.moveTo(x, gy);
      ctx.lineTo(x, gy + gh);
      ctx.stroke();
    }
    for (let y = gy; y < gy + gh; y += 34) {
      ctx.beginPath();
      ctx.moveTo(gx, y);
      ctx.lineTo(gx + gw, y);
      ctx.stroke();
    }

    /* clouds on the left of the divider */
    const divider = gx + gw * (0.2 + 0.55 * clamp(ct / 5, 0, 1));
    ctx.save();
    ctx.beginPath();
    ctx.rect(gx, gy, divider - gx, gh);
    ctx.clip();
    for (let i = 0; i < 12; i += 1) {
      const cx = gx + rand() * gw + Math.sin(t * 0.3 + i) * 6;
      const cy = gy + rand() * gh;
      const size = 18 + rand() * 38;
      for (let p = 0; p < 4; p += 1) {
        ctx.fillStyle = `rgba(120,112,96,${0.16 + rand() * 0.14})`;
        ctx.beginPath();
        ctx.arc(cx + (rand() - 0.5) * size, cy + (rand() - 0.5) * size * 0.5, size * (0.4 + rand() * 0.4), 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();

    /* divider */
    bar(ctx, divider, gy, 1.6, gh, P.clay);
    ctx.fillStyle = P.clay;
    ctx.beginPath();
    ctx.moveTo(divider, gy + gh / 2 - 8);
    ctx.lineTo(divider - 6, gy + gh / 2);
    ctx.lineTo(divider, gy + gh / 2 + 8);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(divider, gy + gh / 2 - 8);
    ctx.lineTo(divider + 6, gy + gh / 2);
    ctx.lineTo(divider, gy + gh / 2 + 8);
    ctx.closePath();
    ctx.fill();

    ctx.restore();

    ctx.strokeStyle = P.ink;
    ctx.lineWidth = 1.2;
    ctx.strokeRect(gx + 0.5, gy + 0.5, gw, gh);

    label(ctx, 'INPUT / CLOUDED', gx, gy + gh + 20, { size: 7.5 });
    label(ctx, 'OUTPUT / RESTORED', gx + gw, gy + gh + 20, { size: 7.5, color: P.olive, align: 'right' });
    brackets(ctx, w, h);
    label(ctx, 'FIG. 05 / U-NET', 14, h - 20, { size: 7.5 });
  };

  /* ============================================================
     SCENE 06 · EXIT CODE 0
     ============================================================ */

  const drawExit = (ctx, w, h, t) => {
    const ct = t % 12;
    dotGrid(ctx, w, h);

    const tx = w * 0.07;
    const ty = h * 0.1;
    const tw = w * 0.86;
    const th = h * 0.8;

    ctx.save();
    ctx.fillStyle = P.ink;
    roundRect(ctx, tx, ty, tw, th, 8);
    ctx.fill();

    ctx.save();
    roundRect(ctx, tx, ty, tw, th, 8);
    ctx.clip();

    bar(ctx, tx, ty, tw, 26, 'rgba(251,245,230,.08)');
    ['#c34a2f', '#e3b23c', '#c8d4b8'].forEach((color, i) => {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(tx + 14 + i * 12, ty + 13, 3.4, 0, Math.PI * 2);
      ctx.fill();
    });
    label(ctx, 'challenge_07.py', tx + tw / 2, ty + 13, { size: 8, color: 'rgba(251,245,230,.55)', align: 'center' });

    const lines = [
      'def score(team):',
      '    total = 0',
      '    for member in team:',
      '        total += member.points',
      '    return total / len(team)',
    ];
    const code = lines.join('\n');
    const typed = clamp(Math.floor(ct * 46), 0, code.length);
    const shown = code.slice(0, typed);
    const lineH = 16;
    let lineY = ty + 48;

    ctx.save();
    setFont(ctx, 9.5, 'mono');
    shown.split('\n').forEach((line, i) => {
      label(ctx, String(i + 1).padStart(2, '0'), tx + 18, lineY, { size: 8, color: 'rgba(227,178,60,.55)' });
      ctx.fillStyle = i === 4 && ct > 6 ? P.saffron : 'rgba(251,245,230,.82)';
      ctx.font = '400 9.5px "IBM Plex Mono", monospace';
      ctx.textBaseline = 'middle';
      ctx.fillText(line, tx + 42, lineY);
      if (typed < code.length && i === shown.split('\n').length - 1) {
        ctx.fillStyle = P.saffron;
        ctx.fillRect(tx + 42 + ctx.measureText(line).width + 2, lineY - 5, 5, 11);
      }
      lineY += lineH;
    });
    ctx.restore();

    /* test output */
    lineY += 8;
    const output = [];
    if (ct > 4.2) output.push({ text: '$ pytest test_score.py', color: 'rgba(251,245,230,.5)' });
    if (ct > 5.2) output.push({ text: 'FAILED test_score_empty', color: P.clay });
    if (ct > 6.4) output.push({ text: 'PATCH  return total / max(len(team), 1)', color: P.saffron });
    if (ct > 8) output.push({ text: 'PASSED test_score', color: P.olive });
    if (ct > 8.8) output.push({ text: 'PASSED test_score_empty', color: P.olive });

    output.forEach((row) => {
      label(ctx, row.text, tx + 42, lineY, { size: 8.5, color: row.color });
      lineY += lineH;
    });

    if (ct > 9.8) {
      const a = clamp((ct - 9.8) / 0.4, 0, 1);
      ctx.globalAlpha = a;
      label(ctx, '✓', tx + 46, lineY + 4, { size: 12, color: P.olive });
      label(ctx, 'exit code 0', tx + 62, lineY + 4, { size: 12, color: P.olive, weight: 600 });
      ctx.globalAlpha = 1;
    }

    ctx.restore();
    ctx.restore();

    brackets(ctx, w, h);
    label(ctx, 'FIG. 06 / DEBUG ARENA', 14, h - 20, { size: 7.5 });
    label(ctx, 'IEEE CS', w - 14, 20, { size: 7.5, align: 'right' });
  };

  /* ============================================================
     HERO FIELD + FINALE EMBERS
     ============================================================ */

  const heroStars = (() => {
    const rand = mulberry32(7);
    return Array.from({ length: 62 }, () => ({
      x: rand(), y: rand(), r: rand() * 1.5 + 0.6, d: rand() * 0.7 + 0.3, phase: rand() * Math.PI * 2,
    }));
  })();

  const heroPointer = { x: 0, y: 0 };
  const heroEl = $('.hero');
  if (heroEl && finePointer) {
    heroEl.addEventListener('pointermove', (event) => {
      const rect = heroEl.getBoundingClientRect();
      heroPointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
      heroPointer.y = ((event.clientY - rect.top) / rect.height) * 2 - 1;
    }, { passive: true });
  }

  const drawHeroField = (ctx, w, h, t) => {
    const pts = heroStars.map((s) => ({
      x: s.x * w + Math.sin(t * 0.12 + s.phase) * 8 + heroPointer.x * 18 * s.d,
      y: s.y * h + Math.cos(t * 0.1 + s.phase) * 6 + heroPointer.y * 12 * s.d,
      r: s.r,
      d: s.d,
    }));

    ctx.save();
    ctx.strokeStyle = 'rgba(33,31,24,.055)';
    ctx.lineWidth = 1;
    for (let i = 0; i < pts.length; i += 1) {
      for (let j = i + 1; j < pts.length; j += 1) {
        const dx = pts[i].x - pts[j].x;
        const dy = pts[i].y - pts[j].y;
        if (dx * dx + dy * dy < 110 * 110) {
          ctx.beginPath();
          ctx.moveTo(pts[i].x, pts[i].y);
          ctx.lineTo(pts[j].x, pts[j].y);
          ctx.stroke();
        }
      }
    }
    pts.forEach((p) => {
      ctx.fillStyle = p.d > 0.85 ? 'rgba(195,74,47,.5)' : 'rgba(33,31,24,.22)';
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.restore();
  };

  const embers = (() => {
    const rand = mulberry32(21);
    return Array.from({ length: 44 }, () => ({
      x: rand(), y: rand(), s: rand() * 1.8 + 0.7, v: rand() * 0.05 + 0.02, sway: rand() * Math.PI * 2, gold: rand() > 0.7,
    }));
  })();

  const drawEmbers = (ctx, w, h, t) => {
    const glow = ctx.createRadialGradient(w * 0.5, h, 0, w * 0.5, h, h * 0.9);
    glow.addColorStop(0, 'rgba(195,74,47,.15)');
    glow.addColorStop(1, 'rgba(195,74,47,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, w, h);

    embers.forEach((e) => {
      const y = h - ((e.y * h + t * e.v * h) % (h + 60));
      const x = e.x * w + Math.sin(t * 0.5 + e.sway) * 16;
      const alpha = clamp(1 - y / h, 0, 1) * 0.5;
      ctx.fillStyle = e.gold ? `rgba(227,178,60,${alpha})` : `rgba(195,74,47,${alpha * 0.9})`;
      ctx.beginPath();
      ctx.arc(x, y, e.s, 0, Math.PI * 2);
      ctx.fill();
    });
  };

  /* ============================================================
     REGISTER CANVASES
     ============================================================ */

  const sceneDrawers = { jarvis: drawJarvis, blast: drawBlast, privacy: drawPrivacy, derg: drawDerg, cloud: drawCloud, exit: drawExit };

  registerCanvas($('#heroCanvas'), drawHeroField);
  registerCanvas($('#finaleCanvas'), drawEmbers);
  $$('.scene-canvas').forEach((canvas) => {
    const drawer = sceneDrawers[canvas.dataset.scene];
    if (drawer) registerCanvas(canvas, drawer);
  });

  /* ============================================================
     PORTRAIT · animated halftone
     ============================================================ */

  const portraitCanvas = $('#portraitCanvas');
  const portraitSource = $('#portraitSource');
  const portraitStage = portraitSource ? portraitSource.closest('.portrait-stage') : null;
  const portraitPointer = { x: 0, y: 0, active: false };

  if (portraitStage && finePointer) {
    portraitStage.addEventListener('pointermove', (event) => {
      const rect = portraitStage.getBoundingClientRect();
      portraitPointer.x = event.clientX - rect.left;
      portraitPointer.y = event.clientY - rect.top;
      portraitPointer.active = true;
      portraitStage.style.setProperty('--mx', `${portraitPointer.x}px`);
      portraitStage.style.setProperty('--my', `${portraitPointer.y}px`);
    }, { passive: true });
    portraitStage.addEventListener('pointerleave', () => { portraitPointer.active = false; });
  }

  const portraitCard = portraitSource ? portraitSource.closest('.portrait-card') : null;
  if (portraitCard && finePointer && !reduceMotion) {
    portraitCard.addEventListener('pointermove', (event) => {
      const rect = portraitCard.getBoundingClientRect();
      const px = (event.clientX - rect.left) / rect.width - 0.5;
      const py = (event.clientY - rect.top) / rect.height - 0.5;
      portraitCard.style.transition = 'transform .18s ease-out';
      portraitCard.style.transform = `perspective(900px) rotateX(${(-py * 7).toFixed(2)}deg) rotateY(${(px * 9).toFixed(2)}deg) rotate(1.6deg)`;
    }, { passive: true });
    portraitCard.addEventListener('pointerleave', () => { portraitCard.style.transform = ''; });
  }

  const portraitState = { img: null, ready: false, failed: false, w: 0, h: 0, cols: 0, rows: 0, pixels: null, sample: null };

  const samplePortrait = (w, h) => {
    if (portraitState.failed) return;
    if (!portraitState.sample) portraitState.sample = document.createElement('canvas');
    const sample = portraitState.sample;
    const cell = 6;
    const cols = Math.max(10, Math.round(w / cell));
    const rows = Math.max(10, Math.round(h / cell));
    sample.width = cols;
    sample.height = rows;
    const sctx = sample.getContext('2d', { willReadFrequently: true });
    const img = portraitState.img;
    let sw = img.width;
    let sh = img.height;
    let sx = 0;
    let sy = 0;
    if (img.width / img.height > w / h) {
      sw = img.height * (w / h);
      sx = (img.width - sw) / 2;
    } else {
      sh = img.width * (h / w);
      sy = (img.height - sh) / 2;
    }
    sctx.drawImage(img, sx, sy, sw, sh, 0, 0, cols, rows);
    try {
      portraitState.pixels = sctx.getImageData(0, 0, cols, rows).data;
    } catch {
      portraitState.failed = true;
      return;
    }
    portraitState.cols = cols;
    portraitState.rows = rows;
    portraitState.w = w;
    portraitState.h = h;
  };

  const drawPortrait = (ctx, w, h, t) => {
    if (!portraitState.ready || portraitState.failed) return;
    if (w !== portraitState.w || h !== portraitState.h) samplePortrait(w, h);
    if (!portraitState.pixels) return;
    const { cols, rows, pixels } = portraitState;
    const stepX = w / cols;
    const stepY = h / rows;
    const scanY = (((t * 0.09) % 1.4) - 0.2) * h;
    for (let y = 0; y < rows; y += 1) {
      for (let x = 0; x < cols; x += 1) {
        const i = (y * cols + x) * 4;
        const lum = (0.299 * pixels[i] + 0.587 * pixels[i + 1] + 0.114 * pixels[i + 2]) / 255;
        const dark = 1 - lum;
        if (dark < 0.08) continue;
        const cx = x * stepX + stepX / 2;
        const cy = y * stepY + stepY / 2;
        const shimmer = 0.5 + 0.5 * Math.sin(t * 1.6 + x * 0.55 + y * 0.35);
        let radius = Math.min(stepX, stepY) * 0.62 * Math.pow(dark, 0.9) * (0.8 + 0.35 * shimmer);
        let ox = 0;
        let oy = 0;
        if (portraitPointer.active && !reduceMotion) {
          const dx = cx - portraitPointer.x;
          const dy = cy - portraitPointer.y;
          const dist = Math.hypot(dx, dy);
          if (dist < 120) {
            const force = 1 - dist / 120;
            ox = (dx / (dist || 1)) * force * 9;
            oy = (dy / (dist || 1)) * force * 9;
            radius *= 1 + force * 0.5;
          }
        }
        const scan = Math.max(0, 1 - Math.abs(cy - scanY) / 46);
        ctx.fillStyle = scan > 0.05
          ? `rgba(195,74,47,${0.35 + 0.55 * scan})`
          : `rgba(33,31,24,${0.2 + 0.5 * dark})`;
        ctx.beginPath();
        ctx.arc(cx + ox, cy + oy, Math.max(0.4, radius), 0, Math.PI * 2);
        ctx.fill();
      }
    }
    const sweep = ctx.createLinearGradient(0, scanY - 30, 0, scanY + 30);
    sweep.addColorStop(0, 'rgba(227,178,60,0)');
    sweep.addColorStop(0.5, 'rgba(227,178,60,.14)');
    sweep.addColorStop(1, 'rgba(227,178,60,0)');
    ctx.fillStyle = sweep;
    ctx.fillRect(0, scanY - 30, w, 60);
    ctx.fillStyle = 'rgba(195,74,47,.45)';
    ctx.fillRect(0, scanY, w, 1);
  };

  if (portraitCanvas && portraitSource) {
    const activatePortrait = () => {
      if (!portraitSource.naturalWidth) return;
      portraitState.img = portraitSource;
      portraitState.ready = true;
      registerCanvas(portraitCanvas, drawPortrait);
    };
    if (portraitSource.complete && portraitSource.naturalWidth) {
      activatePortrait();
    } else {
      portraitSource.addEventListener('load', activatePortrait, { once: true });
      portraitSource.addEventListener('error', () => {
        if (portraitStage) portraitStage.classList.add('portrait-missing');
      }, { once: true });
    }
  }

  /* ============================================================
     PROJECT UNIVERSE · horizontal travel
     ============================================================ */

  const universe = $('#work');
  const uniTrack = $('#universeTrack');
  const uniPanels = uniTrack ? $$('.panel', uniTrack) : [];
  const uniRailFill = $('#universeRailFill');
  const uniCount = $('#universeCount');
  const uniTicksWrap = $('#universeTicks');
  if (uniTicksWrap) uniPanels.forEach(() => uniTicksWrap.append(document.createElement('i')));
  const uniTicks = $$('#universeTicks i');

  uniPanels.forEach((panel) => {
    const links = panel.querySelector('.panel-links');
    if (!panel.dataset.scene || !links) return;
    const kind = panel.querySelector('.panel-kind')?.textContent?.trim() || '';
    const stack = [...panel.querySelectorAll('.tag-list li')].map((li) => li.textContent.trim()).join(' · ');
    const glance = document.createElement('dl');
    glance.className = 'panel-glance';
    [['CASE', `${panel.dataset.index} / 06`], ['KIND', kind], ['STACK', stack]].forEach(([term, value]) => {
      const row = document.createElement('div');
      const dt = document.createElement('dt');
      dt.textContent = term;
      const dd = document.createElement('dd');
      dd.textContent = value;
      row.append(dt, dd);
      glance.append(row);
    });
    links.after(glance);
  });
  const UNIVERSE_PACING = 0.8;
  let uniMax = 0;

  const layoutUniverse = () => {
    if (!universe || !uniTrack) return;
    isDesktop = desktopQuery.matches;
    if (!isDesktop) {
      universe.style.height = '';
      uniTrack.style.transform = '';
      if (uniRailFill) uniRailFill.style.transform = '';
      return;
    }
    uniMax = Math.max(0, uniTrack.scrollWidth - window.innerWidth);
    universe.style.height = `${window.innerHeight + uniMax * UNIVERSE_PACING}px`;
  };

  const updateUniverse = () => {
    if (!universe || !uniTrack || !isDesktop || !uniMax) return;
    const travel = universe.offsetHeight - window.innerHeight;
    if (travel <= 0) return;
    const p = clamp(-universe.getBoundingClientRect().top / travel, 0, 1);
    uniTrack.style.transform = `translate3d(${-p * uniMax}px, 0, 0)`;
    if (uniRailFill) uniRailFill.style.transform = `scaleX(${p})`;

    const center = window.innerWidth / 2;
    let nearest = null;
    let nearestScene = null;
    let bestAll = Infinity;
    let bestScene = Infinity;
    uniPanels.forEach((panel) => {
      const rect = panel.getBoundingClientRect();
      const distance = Math.abs((rect.left + rect.right) / 2 - center);
      if (distance < bestAll) {
        bestAll = distance;
        nearest = panel;
      }
      if (panel.dataset.scene && distance < bestScene) {
        bestScene = distance;
        nearestScene = panel;
      }
    });
    uniPanels.forEach((panel) => panel.classList.toggle('is-active', panel === nearest));
    if (uniTicks.length) {
      const nearestIndex = uniPanels.indexOf(nearest);
      uniTicks.forEach((tick, i) => tick.classList.toggle('on', i === nearestIndex));
    }
    if (uniCount && nearestScene) uniCount.textContent = `${nearestScene.dataset.index} / 06`;
  };

  /* deep links into the horizontal deck */
  $$('a[href^="#project-"]').forEach((link) => {
    link.addEventListener('click', (event) => {
      if (!isDesktop || !universe || !uniMax) return;
      const target = $(link.getAttribute('href'));
      if (!target) return;
      event.preventDefault();
      const center = target.offsetLeft + target.offsetWidth / 2 - window.innerWidth / 2;
      const p = clamp(center / uniMax, 0, 1);
      const top = universe.getBoundingClientRect().top + window.scrollY + p * (universe.offsetHeight - window.innerHeight);
      window.scrollTo({ top, behavior: reduceMotion ? 'auto' : 'smooth' });
    });
  });

  /* ============================================================
     JOURNEY · orbiting milestones
     ============================================================ */

  const journeyEntries = $$('.journey-entry');
  const orbitDots = $$('.orbit-dot');
  const journeyCount = $('#journeyCount');

  if ('IntersectionObserver' in window && journeyEntries.length) {
    const journeyObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        const index = journeyEntries.indexOf(entry.target);
        journeyEntries.forEach((el, i) => el.classList.toggle('is-active', i === index));
        orbitDots.forEach((dot, i) => dot.classList.toggle('is-active', i === index));
        if (journeyCount) journeyCount.textContent = `${String(index + 1).padStart(2, '0')} / ${String(journeyEntries.length).padStart(2, '0')}`;
      });
    }, { rootMargin: '-42% 0px -42% 0px', threshold: 0 });
    journeyEntries.forEach((entry) => journeyObserver.observe(entry));
  }

  /* ============================================================
     FINALE WORDMARK · per-letter illumination
     ============================================================ */

  const finaleMark = $('.finale-mark');
  const finaleLetters = finaleMark ? $$('span', finaleMark) : [];
  if (finaleMark && finaleLetters.length && finePointer && !reduceMotion) {
    let lightFrame = 0;
    finaleMark.addEventListener('pointermove', (event) => {
      cancelAnimationFrame(lightFrame);
      lightFrame = requestAnimationFrame(() => {
        finaleLetters.forEach((letter) => {
          const rect = letter.getBoundingClientRect();
          const distance = Math.hypot(
            event.clientX - (rect.left + rect.width / 2),
            event.clientY - (rect.top + rect.height / 2),
          );
          const lit = Math.pow(clamp(1 - distance / 340, 0, 1), 1.4);
          letter.style.setProperty('--lit', lit.toFixed(3));
        });
      });
    }, { passive: true });
    finaleMark.addEventListener('pointerleave', () => {
      finaleLetters.forEach((letter) => letter.style.setProperty('--lit', '0'));
    });
  }

  /* ============================================================
     PROJECT CASE FILES
     ============================================================ */

  const projectDialog = $('#projectDialog');
  if (projectDialog) {
    const dialogIndex = $('#dialogIndex');
    const dialogMeta = $('#dialogMeta');
    const dialogTitle = $('#dialogTitle');
    const dialogCopy = $('#dialogCopy');
    const dialogTags = $('#dialogTags');
    const dialogLinks = $('#dialogLinks');
    const dialogFlow = $('#dialogFlow');
    const dialogPoints = $('#dialogPoints');

    const PROJECT_NOTES = {
      'project-jarvis': {
        flow: ['Resume PDF', 'Parser + scorer', 'Candidate profile', 'Interview engine', 'Review sheet'],
        points: ['Resume analysis and scoring', 'Structured interview rounds', 'Human review before decisions'],
      },
      'project-blast-radius': {
        flow: ['Repository', 'Import graph', 'BFS trace', 'Impact report'],
        points: ['Maps JS/TS module dependencies', 'Traces failure spread by depth', 'Local-first CLI workflow'],
      },
      'project-privacy-shield': {
        flow: ['Schema', 'Sensitive scan', 'Human approval', 'Barrier view', 'Safe queries'],
        points: ['Finds sensitive columns', 'Nothing is masked without approval', 'Enforced in PostgreSQL, not app code'],
      },
      'project-dergsql': {
        flow: ['Incident reports', 'Review queue', 'Road graph', 'Dijkstra', 'Vehicle route'],
        points: ['Incidents count only after review', 'Road impacts applied transactionally', 'Routes differ per vehicle type'],
      },
      'project-cloud-removal': {
        flow: ['Cloudy image', 'U-Net', 'Reconstruction', 'PSNR / SSIM'],
        points: ['Synthetic cloudy and clear pairs', 'Measured with PSNR and SSIM', 'Research prototype'],
      },
      'project-exit-code': {
        flow: ['Challenge', 'Code edit', 'Server scoring', 'Leaderboard'],
        points: ['30 debugging challenges', 'Server-controlled scoring and timers', 'Leaderboard for the competitive edge'],
      },
    };

    const openProject = (panel) => {
      if (projectDialog.open) return;
      if (dialogIndex) dialogIndex.textContent = panel.dataset.index || '';
      if (dialogMeta) dialogMeta.textContent = panel.querySelector('.panel-kind')?.textContent || '';
      if (dialogTitle) dialogTitle.textContent = panel.querySelector('.panel-title')?.textContent || '';
      if (dialogCopy) dialogCopy.textContent = panel.dataset.story || panel.querySelector('.panel-desc')?.textContent || '';
      const notes = PROJECT_NOTES[panel.id] || { flow: [], points: [] };
      if (dialogFlow) {
        dialogFlow.innerHTML = '';
        notes.flow.forEach((step, i) => {
          if (i > 0) {
            const arrow = document.createElement('span');
            arrow.className = 'flow-arrow';
            arrow.textContent = '→';
            dialogFlow.append(arrow);
          }
          const node = document.createElement('span');
          node.className = 'flow-node';
          node.textContent = step;
          dialogFlow.append(node);
        });
      }
      if (dialogPoints) {
        dialogPoints.innerHTML = '';
        notes.points.forEach((point) => {
          const li = document.createElement('li');
          li.textContent = point;
          dialogPoints.append(li);
        });
      }
      if (dialogTags) {
        dialogTags.innerHTML = '';
        panel.querySelectorAll('.tag-list li').forEach((li) => dialogTags.append(li.cloneNode(true)));
      }
      if (dialogLinks) {
        dialogLinks.innerHTML = '';
        panel.querySelectorAll('.panel-links a').forEach((a) => dialogLinks.append(a.cloneNode(true)));
      }
      if (typeof projectDialog.showModal === 'function') projectDialog.showModal();
      else projectDialog.setAttribute('open', '');
      document.documentElement.classList.add('dialog-open');
    };

    $$('.panel[data-scene]').forEach((panel) => {
      panel.querySelectorAll('[data-open-project]').forEach((trigger) => {
        trigger.addEventListener('click', () => openProject(panel));
      });
    });

    const closeProject = () => {
      projectDialog.close();
      document.documentElement.classList.remove('dialog-open');
    };
    $('.dialog-close', projectDialog)?.addEventListener('click', closeProject);
    projectDialog.addEventListener('click', (event) => {
      if (event.target === projectDialog) closeProject();
    });
    projectDialog.addEventListener('close', () => {
      document.documentElement.classList.remove('dialog-open');
    });
  }

  /* ============================================================
     TOAST / COPY EMAIL
     ============================================================ */

  const toast = $('#toast');
  let toastTimer;
  const showToast = (message) => {
    if (!toast) return;
    toast.textContent = message;
    toast.classList.add('visible');
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => toast.classList.remove('visible'), 2400);
  };

  const copyFallback = (value) => {
    const field = document.createElement('textarea');
    field.value = value;
    field.setAttribute('readonly', '');
    field.style.position = 'fixed';
    field.style.top = '0';
    field.style.left = '-9999px';
    document.body.append(field);
    field.select();
    const copied = document.execCommand('copy');
    field.remove();
    return copied;
  };

  $$('[data-copy-email]').forEach((button) => {
    button.addEventListener('click', async () => {
      const email = button.getAttribute('data-copy-email');
      try {
        await navigator.clipboard.writeText(email);
        showToast('Email copied');
      } catch {
        showToast(copyFallback(email) ? 'Email copied' : email);
      }
    });
  });

  /* ============================================================
     RESIZE + MAIN LOOP
     ============================================================ */

  window.addEventListener('resize', layoutUniverse, { passive: true });
  desktopQuery.addEventListener?.('change', layoutUniverse);
  if (document.fonts?.ready) document.fonts.ready.then(layoutUniverse).catch(() => {});
  layoutUniverse();

  const started = performance.now();
  const frame = (now) => {
    const t = (now - started) / 1000;

    canvases.forEach((item) => {
      if (!item.visible || !item.w || !item.h) return;
      if (reduceMotion && item.drawn) return;
      item.ctx.clearRect(0, 0, item.w, item.h);
      item.draw(item.ctx, item.w, item.h, t);
      if (reduceMotion) item.drawn = true;
    });

    updateCursor();
    updateUniverse();

    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
})();
