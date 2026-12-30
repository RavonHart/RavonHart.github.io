/* Hero canvas: unstructured signal streams pass through an interactive routing
   field and sort cleanly into five verified AI system bands: Retrieval, Reasoning,
   Guardrails, Evaluation, and Observability. Hover/click any legend chip to isolate
   a band live inside the WebGL2 shader. Falls back gracefully to 2D canvas. */
(() => {
  const hero = document.querySelector('.hero');
  const canvas = document.getElementById('streams');
  const text = document.querySelector('.hero-text');
  const button = document.getElementById('motion');
  const chips = [...document.querySelectorAll('.band-chip')];
  const gl = canvas.getContext('webgl2', { antialias: false });
  const pen = gl ? null : canvas.getContext('2d');
  const root = document.documentElement;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const isStill = () => !gl || reduced.matches;

  const BANDS = 5;
  const DARK = ['#ffd58a', '#fab268', '#ef7f55', '#d64a52', '#a8508c'];
  const LIGHT = ['#6b1d40', '#a82c46', '#d6573c', '#e58a2e', '#4a63b8'];
  const smooth = (a, b, x) => {
    const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
    return t * t * (3 - 2 * t);
  };

  /* Deterministic seed for balanced visual rhythm across visits. */
  let seed = 13;
  const random = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };

  let w = 0, h = 0, lines = [], step = 14, width = 2, top = 0;
  let time = 6, drawn = 0, last = 0, running = false, onScreen = true, paused = false;
  let push = 0, goal = 0, flow = 1;
  let pinnedBand = -1, hoveredBand = -1;
  const focus = new Float32Array(BANDS).fill(1);
  const pointer = { x: 0, y: 0 };
  const mouse = { x: 0, y: 0 };

  const activeTarget = () => (hoveredBand >= 0 ? hoveredBand : pinnedBand);

  const POINTS = 168;
  let upload, paint;
  if (gl) {
    const vertex = `#version 300 es
      in vec2 strip;              // u along line, edge (-1 / +1)
      in vec4 a, b;               // from, lane, p, q  /  f, shift, at, speed
      in float band;
      uniform vec4 box;           // width, height, top of tangle, line width
      uniform vec4 now;           // time, drawn, push, mode (0=band, 1=pulse)
      uniform vec2 pointer, turn; // pointer, sorting start/end
      uniform vec3 colours[5];
      uniform float focus[5];
      out vec3 colour;
      out float edge, half_, alphaBoost, pulseShape;

      float curve(float x) {
        float u = x / box.x;
        float wave = sin(u * 8.5 * b.x + a.z + now.x * .22) * .29
                   + sin(u * 16.5 * b.x + a.w - now.x * .16) * .13
                   + sin(u * 4.2 * b.x - a.z * .5 + now.x * .11) * .08;
        float tangle = box.z + (box.y - box.z - 28.) * clamp(.5 + (a.x - .5) * .56 + wave * .64, 0., 1.);
        float at = mix(tangle, a.y, smoothstep(turn.x + b.y, turn.y + b.y, u));
        vec2 d = vec2(x, at) - pointer;
        float field = exp(-d.x * d.x / 11000. - d.y * d.y / 6400.);
        return at + d.y * now.z * 1.15 * field;
      }

      void main() {
        float reach = box.x * now.y;
        float x = strip.x * min(box.x + 2., reach * (.84 + b.z * .32));
        pulseShape = 1.;
        if (now.w > .5) {
          float head = fract((b.z + now.x * b.w) / 1.08) * 1.08 * box.x;
          float segLen = 22.;
          x = (head > reach * .86 ? -120. : head - segLen * .5) + strip.x * segLen;
          pulseShape = sin(strip.x * 3.14159265);
        }
        float y = curve(x);
        vec2 along = normalize(vec2(2., curve(x + 1.) - curve(x - 1.)));
        int idx = int(band);
        float f = focus[idx];
        alphaBoost = f;
        half_ = box.w * .5 * mix(.82, 1.18, clamp((f - .22) / .78, 0., 1.));
        edge = strip.y * (half_ + 1.15);
        vec2 p = vec2(x, y) + vec2(-along.y, along.x) * edge;
        vec2 dp = p - pointer;
        float prox = now.z * exp(-dp.x * dp.x / 14000. - dp.y * dp.y / 9000.);
        vec3 baseCol = colours[idx];
        colour = now.w > .5
          ? mix(vec3(1., .98, .92), baseCol, .18)
          : mix(baseCol, vec3(1., .97, .92), prox * .34);
        gl_Position = vec4(p.x / box.x * 2. - 1., 1. - p.y / box.y * 2., 0., 1.);
      }`;

    const fragment = `#version 300 es
      precision highp float;
      in vec3 colour;
      in float edge, half_, alphaBoost, pulseShape;
      out vec4 result;
      void main() {
        float a = clamp(half_ + .55 - abs(edge), 0., 1.) * alphaBoost * pulseShape;
        result = vec4(colour * a, a);
      }`;

    const program = gl.createProgram();
    for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]]) {
      const shader = gl.createShader(type);
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      gl.attachShader(program, shader);
    }
    gl.linkProgram(program);
    gl.useProgram(program);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

    const u = (name) => gl.getUniformLocation(program, name);
    const at = {
      box: u('box'),
      now: u('now'),
      pointer: u('pointer'),
      turn: u('turn'),
      colours: u('colours'),
      focus: u('focus'),
    };

    const strip = [];
    for (let i = 0; i < POINTS; i++) strip.push(i / (POINTS - 1), -1, i / (POINTS - 1), 1);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(strip), gl.STATIC_DRAW);

    const attribute = (name, size, stride, offset, divisor) => {
      const slot = gl.getAttribLocation(program, name);
      gl.enableVertexAttribArray(slot);
      gl.vertexAttribPointer(slot, size, gl.FLOAT, false, stride, offset);
      gl.vertexAttribDivisor(slot, divisor);
    };
    attribute('strip', 2, 0, 0, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    attribute('a', 4, 36, 0, 1);
    attribute('b', 4, 36, 16, 1);
    attribute('band', 1, 36, 32, 1);

    upload = (all) => {
      gl.bufferData(
        gl.ARRAY_BUFFER,
        new Float32Array(all.flatMap((l) => [l.from, l.lane, l.p, l.q, l.f, l.shift, l.at, l.speed, l.b])),
        gl.STATIC_DRAW
      );
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform4f(at.box, w, h, top, width);
      gl.uniform2f(at.turn, all[0].start, all[0].end);
    };

    paint = (colours) => {
      gl.uniform3fv(at.colours, colours.flatMap((hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)));
      gl.uniform1fv(at.focus, focus);
      gl.uniform2f(at.pointer, pointer.x, pointer.y);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      for (const records of [0, 1]) {
        gl.uniform4f(at.now, time, drawn, push, records);
        gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, POINTS * 2, lines.length);
      }
    };
  }

  function measure() {
    const box = canvas.getBoundingClientRect();
    if (!box.width || !box.height) return;
    const dpr = Math.min(devicePixelRatio, 2);
    w = box.width;
    h = box.height;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    if (pen) pen.setTransform(dpr, 0, 0, dpr, 0, 0);

    const beside = getComputedStyle(canvas).position === 'absolute';
    const textBottom = text.getBoundingClientRect().bottom - box.top;
    top = beside ? Math.min(h * 0.62, Math.max(h * 0.42, textBottom - 160)) : 14;
    const bandTop = beside ? h * 0.08 : 14;
    const bandArea = h - bandTop - (beside ? h * 0.08 : 14);
    const gap = bandArea * 0.048;
    const bandHeight = (bandArea - gap * (BANDS - 1)) / BANDS;
    const each = Math.max(9, Math.min(22, Math.round(bandHeight / 5.2)));
    const pitch = bandHeight / each;
    width = pitch * 0.6;
    step = w < 700 ? 8 : 14;
    seed = 13;
    lines = [];
    for (let i = 0; i < each; i++) {
      for (let b = 0; b < BANDS; b++) {
        lines.push({
          b,
          from: random(),
          lane: bandTop + b * (bandHeight + gap) + (i + 0.5) * pitch,
          p: random() * 6.28,
          q: random() * 6.28,
          f: 0.72 + random() * 1.05,
          shift: (random() - 0.5) * 0.09,
          at: random(),
          speed: 0.045 + random() * 0.055,
          start: beside ? 0.44 : 0.22,
          end: beside ? 0.8 : 0.74,
        });
      }
    }
    if (gl) upload(lines);
    draw();
  }

  function y(line, x) {
    const u = x / w;
    const room = h - top - 28;
    const wave = Math.sin(u * 8.5 * line.f + line.p + time * 0.22) * 0.29
               + Math.sin(u * 16.5 * line.f + line.q - time * 0.16) * 0.13
               + Math.sin(u * 4.2 * line.f - line.p * 0.5 + time * 0.11) * 0.08;
    const tangle = top + room * Math.max(0, Math.min(1, 0.5 + (line.from - 0.5) * 0.56 + wave * 0.64));
    const s = smooth(line.start + line.shift, line.end + line.shift, u);
    return tangle + (line.lane - tangle) * s;
  }

  function draw() {
    const colours = root.dataset.theme === 'light' ? LIGHT : DARK;
    if (gl) return paint(colours);
    if (!lines.length) return;
    const reach = w * drawn;
    pen.clearRect(0, 0, w, h);
    pen.lineWidth = width;
    for (const line of lines) {
      const end = Math.min(w, reach * (0.84 + line.at * 0.32));
      if (end <= 0) continue;
      pen.globalAlpha = focus[line.b];
      pen.beginPath();
      pen.moveTo(0, y(line, 0));
      for (let x = step; x < end; x += step) pen.lineTo(x, y(line, x));
      pen.lineTo(end + 1, y(line, end + 1));
      pen.strokeStyle = colours[line.b];
      pen.stroke();
    }
    pen.globalAlpha = 1;
  }

  function frame(now) {
    const passed = (now - last) / 1000;
    const dt = Math.min(0.05, passed);
    last = now;
    flow += ((paused ? 0 : 1) - flow) * (1 - Math.exp(-dt * 7));
    time += dt * flow;
    drawn = Math.min(1.2, drawn + Math.min(0.25, passed) * 0.85);
    push += ((paused ? 0 : goal) - push) * (1 - Math.exp(-dt * 6));

    const target = activeTarget();
    let focusSettled = true;
    const easeFocus = 1 - Math.exp(-dt * 11);
    for (let i = 0; i < BANDS; i++) {
      const want = target < 0 ? 1 : (i === target ? 1.0 : 0.16);
      focus[i] += (want - focus[i]) * easeFocus;
      if (Math.abs(want - focus[i]) > 0.008) focusSettled = false;
    }

    const follow = 1 - Math.exp(-dt * 9);
    pointer.x += (mouse.x - pointer.x) * follow;
    pointer.y += (mouse.y - pointer.y) * follow;
    draw();
    const stopped = paused && flow < 0.01 && push < 0.01 && drawn >= 1.2 && focusSettled;
    running = onScreen && !stopped && !isStill();
    if (running) requestAnimationFrame(frame);
  }

  function wake() {
    if (running || !onScreen || isStill()) return;
    running = true;
    last = performance.now();
    requestAnimationFrame(frame);
  }

  function still() {
    button.hidden = isStill();
    if (isStill()) {
      drawn = 1.2;
      const target = activeTarget();
      for (let i = 0; i < BANDS; i++) focus[i] = target < 0 ? 1 : (i === target ? 1 : 0.16);
      draw();
    }
  }

  /* Interactive band legend chips */
  function syncChips() {
    chips.forEach((chip) => {
      const b = Number(chip.dataset.band);
      chip.classList.toggle('active', b === pinnedBand || b === hoveredBand);
      chip.setAttribute('aria-pressed', String(b === pinnedBand));
    });
  }
  chips.forEach((chip) => {
    const b = Number(chip.dataset.band);
    chip.addEventListener('pointerenter', () => { hoveredBand = b; syncChips(); isStill() ? still() : wake(); });
    chip.addEventListener('pointerleave', () => { hoveredBand = -1; syncChips(); isStill() ? still() : wake(); });
    chip.addEventListener('click', () => {
      pinnedBand = pinnedBand === b ? -1 : b;
      syncChips();
      isStill() ? still() : wake();
    });
  });

  if (isStill()) drawn = 1.2;
  measure();
  still();
  wake();
  new ResizeObserver(measure).observe(canvas);
  new ResizeObserver(measure).observe(text);
  new IntersectionObserver(([entry]) => { onScreen = entry.isIntersecting; wake(); }).observe(canvas);
  new MutationObserver(draw).observe(root, { attributeFilter: ['data-theme'] });
  reduced.addEventListener('change', () => { paused = false; still(); wake(); });
  button.addEventListener('click', () => {
    paused = !paused;
    button.textContent = paused ? 'Play motion' : 'Pause motion';
    wake();
  });

  if (matchMedia('(hover: hover) and (pointer: fine)').matches) {
    hero.addEventListener('pointermove', (e) => {
      const box = canvas.getBoundingClientRect();
      mouse.x = e.clientX - box.left;
      mouse.y = e.clientY - box.top;
      if (push < 0.02) Object.assign(pointer, mouse);
      goal = 1;
      wake();
    });
    hero.addEventListener('pointerleave', () => { goal = 0; });
  }
})();
