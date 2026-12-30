/* Scrollytelling SVG scenes: the exact same tiles rearrange across every step,
   so visitors can visually trace how data, agents, and documents move through
   each architecture. Layouts use a 600×430 grid (600×330 for Calsoft experience). */
(() => {
  const NS = 'http://www.w3.org/2000/svg';
  const TILE = 14;
  const grid = (k, cols, x, y, pitch) => ({
    x: x + (k % cols) * pitch,
    y: y + Math.floor(k / cols) * pitch,
    s: (pitch * 0.8) / TILE,
  });

  /* 1. Experience: Calsoft AI Intern — 24 tiles, 3 steps with 3 animated beats each */
  const lane = (k) => k % 3;
  const at = (k) => Math.floor(k / 3);
  const exp = {
    id: 'experience',
    tiles: Array.from({ length: 24 }, (_, k) => ({ k, tone: [0, 2, 1][lane(k)] })),
    steps: [
      /* Step 1: LangGraph HITL VMware -> OpenStack migration */
      [
        ({ k }) => grid(k, 4, 50, 114, 26),
        ({ k }) => {
          const paused = k % 5 === 0;
          return {
            ...grid(k, 4, 250, 114, 26),
            past: false,
            quarantined: paused,
          };
        },
        ({ k }) => grid(k, 4, 450, 114, 26),
      ],
      /* Step 2: Autonomous Multi-Agent Testing Platform */
      [
        ({ k }) => grid(at(k), 4, 42 + lane(k) * 193, 134, 33),
        ({ k }) => {
          if (lane(k) === 1 && at(k) < 4) {
            return { ...grid(at(k), 2, 266, 134, 36), quarantined: true };
          }
          return grid(at(k), 4, 42 + lane(k) * 193, 134, 33);
        },
        ({ k }) => ({ ...grid(at(k), 4, 42 + lane(k) * 193, 134, 33), quarantined: false }),
      ],
      /* Step 3: Job-Data Ingestion & Monitoring Platform */
      [
        ({ k }) => grid(k, 12, 168, 86, 26),
        ({ k }) => {
          const changed = k % 3 === 1;
          return {
            ...grid(k, 12, 168, changed ? 156 : 86, 26),
            past: !changed,
          };
        },
        ({ k }) => ({
          ...grid(k, 12, 168, 226, 26),
          past: false,
        }),
      ],
    ],
  };

  /* 2. FinSight — 36 tiles representing multi-tenant financial queries & audit chunks */
  const finsight = {
    id: 'project-finsight',
    tiles: Array.from({ length: 36 }, (_, k) => ({
      k,
      container: k % 6,
      slot: Math.floor(k / 6),
      tenant: k < 18 ? 0 : 1,
      group: k % 3,
      tone: [0, 1, 2, 3, 4, 'sky'][k % 6],
    })),
    steps: [
      /* Step 1: 6-container AWS EC2 stack */
      (t) => {
        const col = t.container % 3;
        const row = Math.floor(t.container / 3);
        return grid(t.slot, 3, 76 + col * 176, 134 + row * 140, 32);
      },
      /* Step 2: Bounded LangGraph workflows & SSE replay */
      (t) => {
        const stage = t.k < 12 ? 0 : t.k < 24 ? 1 : 2;
        return grid(t.k % 12, 3, 52 + stage * 196, 114, 38);
      },
      /* Step 3: LLM synthesis / typed judgment / Decimal engine */
      (t) => {
        const col = t.group;
        const idx = Math.floor(t.k / 3);
        return grid(idx, 3, 52 + col * 192, 160, 38);
      },
      /* Step 4: PostgreSQL RLS isolation + SHA-256 audit export */
      (t) => {
        if (t.k >= 24) {
          return grid(t.k - 24, 12, 54, 330, 30);
        }
        const tenantRow = t.k < 12 ? 0 : 1;
        return grid(t.k % 12, 12, 48, 108 + tenantRow * 108, 42);
      },
    ],
  };

  /* 3. RAGBench — 42 tiles (6 queries across 7 controlled retrieval strategies) */
  const strategyCounts = [4, 6, 5, 7, 8, 6, 6]; // sums to 42 for visual comparison
  const stratTiles = strategyCounts.flatMap((count, sIdx) =>
    Array.from({ length: count }, (_, rank) => ({ sIdx, rank }))
  );
  const ragbench = {
    id: 'project-ragbench',
    tiles: stratTiles.map((t, k) => ({
      ...t,
      k,
      worker: k % 3,
      wIdx: Math.floor(k / 3),
      tone: t.sIdx < 5 ? t.sIdx : (t.sIdx === 5 ? 'sky' : 0),
    })),
    steps: [
      /* Step 1: Constant locked control box */
      (t) => grid(t.k, 7, 198, 112, 30),
      /* Step 2: 7 retrieval strategies benchmarked */
      (t) => grid(t.rank, 8, 72, 82 + t.sIdx * 46, 44),
      /* Step 3: Concurrent workers with isolated failure + retry */
      (t) => {
        if (t.worker === 1 && t.wIdx < 4) {
          return { ...grid(t.wIdx, 2, 266, 116, 36), quarantined: true };
        }
        if (t.k >= 30) {
          return grid(t.k - 30, 6, 408, 302, 26);
        }
        return { ...grid(t.wIdx, 4, 42 + t.worker * 193, 108, 33), quarantined: false };
      },
      /* Step 4: RAGAS eval & Arize Phoenix / OTel span waterfall */
      (t) => {
        const span = t.k % 5;
        const idx = Math.floor(t.k / 5);
        const offsets = [152, 210, 266, 336, 404];
        return { ...grid(idx, 9, offsets[span], 80 + span * 58, 22), quarantined: false };
      },
    ],
  };

  /* 4. Adobe Hackathon Finale — 30 tiles across 3 PDFs */
  const adobe = {
    id: 'project-adobe',
    tiles: Array.from({ length: 30 }, (_, k) => ({
      k,
      doc: Math.floor(k / 10),
      local: k % 10,
      cluster: k % 3,
      cIdx: Math.floor(k / 3),
      tone: [0, 1, 'sky'][k % 3],
    })),
    steps: [
      /* Step 1: 3 PDF documents */
      (t) => grid(t.local, 2, 82 + t.doc * 180, 108, 42),
      /* Step 2: Semantic vector clusters in FAISS */
      (t) => {
        const centers = [[144, 186], [446, 166], [304, 306]];
        const [cx, cy] = centers[t.cluster];
        const angle = (t.cIdx / 10) * Math.PI * 2 + t.cluster * 0.6;
        const dist = t.cIdx < 3 ? 18 : 48;
        return {
          x: cx + Math.cos(angle) * dist - 10,
          y: cy + Math.sin(angle) * dist - 10,
          s: 1.35,
        };
      },
      /* Step 3: Baseline vs -30% optimized + synthesized insights */
      (t) => {
        if (t.k < 10) {
          return grid(t.k, 10, 162, 111, 38);
        }
        if (t.k < 17) {
          return grid(t.k - 10, 7, 162, 185, 38);
        }
        return grid(t.k - 17, 13, 44, 326, 40);
      },
    ],
  };

  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const narrow = matchMedia('(max-width: 860px)');

  for (const scene of [exp, finsight, ragbench, adobe]) {
    const rootEl = document.getElementById(scene.id);
    if (!rootEl) continue;
    const svg = rootEl.querySelector('svg');
    const steps = [...rootEl.querySelectorAll('.steps li, .work > div')];
    const jumpBtns = [...rootEl.querySelectorAll('.scene-controls button[data-jump]')];
    const layer = svg.querySelector('.tiles');

    const rects = scene.tiles.map((tile) => {
      const rect = document.createElementNS(NS, 'rect');
      rect.setAttribute('width', TILE);
      rect.setAttribute('height', TILE);
      rect.setAttribute('rx', 2.5);
      rect.setAttribute('class', `tone-${tile.tone}`);
      layer.append(rect);
      return rect;
    });

    let timer, shown = -1;
    const places = [];

    function play(beats, beat, more) {
      svg.dataset.beat = beat + 1;
      rects.forEach((rect, i) => {
        const p = beats[beat](scene.tiles[i]);
        const from = places[i] ?? p;
        const far = Math.hypot(p.x - from.x, p.y - from.y);
        rect.style.transitionDuration = `${Math.round(Math.min(780, 400 + far * 1.05))}ms, 300ms, 280ms`;
        rect.style.transitionDelay = `${Math.round(160 * Math.sqrt(Math.min(1, (p.x + p.y * 0.4) / 760)))}ms`;
        places[i] = p;
        rect.style.transform = `translate(${p.x}px, ${p.y}px) scale(${p.s})`;
        rect.classList.toggle('past', Boolean(p.past));
        rect.classList.toggle('quarantined', Boolean(p.quarantined));
      });
      if (more && beat < beats.length - 1) {
        timer = setTimeout(play, 1550, beats, beat + 1, true);
      }
    }

    function show(index, more = true, force = false) {
      if (!force && more && index === shown) return;
      if (more) shown = index;
      clearTimeout(timer);
      const beats = [scene.steps[index]].flat();
      svg.dataset.step = index + 1;
      steps.forEach((el, i) => el.classList.toggle('on', i === index));
      jumpBtns.forEach((btn, i) => btn.classList.toggle('active', i === index));
      play(beats, reduced.matches ? beats.length - 1 : 0, more);
    }

    jumpBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.dataset.jump);
        show(idx, true, true);
      });
    });

    let observer;
    function watch() {
      observer?.disconnect();
      observer = new IntersectionObserver(
        (entries) => {
          const hit = entries.find((entry) => entry.isIntersecting);
          if (hit) show(steps.indexOf(hit.target));
        },
        {
          rootMargin: narrow.matches
            ? '-70% 0px -29% 0px'
            : scene.id === 'experience'
            ? '-36% 0px -63% 0px'
            : '-48% 0px -50% 0px',
        }
      );
      steps.forEach((el) => observer.observe(el));
    }

    show(0, false);
    watch();
    narrow.addEventListener('change', watch);
  }
})();
