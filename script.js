(() => {
  const $ = (id) => document.getElementById(id);
  const calm = matchMedia('(prefers-reduced-motion: reduce)');

  /* Hero headline arrives as scattered tokens and settles into order. */
  if (!calm.matches && $('hero-h')) {
    const scatter = [
      [-28, 68, -8], [38, -46, 6], [84, 54, 11], [-46, 38, -6],
      [66, -38, 8], [-26, 56, 7], [54, 36, -9], [28, 72, 5],
    ];
    [...$('hero-h').children].forEach((word, i, words) => {
      const [x, y, turn] = scatter[i % scatter.length].map((n) => n * (1 - i * 0.055));
      word.animate(
        [
          { transform: `translate(${x}px, ${y}px) rotate(${turn}deg)`, opacity: 0 },
          { opacity: 1, offset: 0.36 },
          { transform: 'none', opacity: 1 },
        ],
        {
          duration: 840,
          delay: 320 * (1 - (1 - i / words.length) ** 1.6),
          easing: 'cubic-bezier(.23, 1, .32, 1)',
          fill: 'backwards',
        }
      );
    });
  }

  /* Scroll progress rail across the sticky header */
  const progressBar = $('scroll-progress');
  if (progressBar) {
    let ticking = false;
    const updateProgress = () => {
      ticking = false;
      const max = document.documentElement.scrollHeight - innerHeight;
      const pct = max > 0 ? Math.max(0, Math.min(1, scrollY / max)) : 0;
      progressBar.style.transform = `scaleX(${pct})`;
    };
    addEventListener('scroll', () => {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(updateProgress);
      }
    }, { passive: true });
    addEventListener('resize', updateProgress, { passive: true });
    updateProgress();
  }

  /* Navigation scroll-spy and mobile popover close */
  const menu = $('menu');
  const links = new Map([...menu.querySelectorAll('a')].map((link) => [document.querySelector(link.hash), link]));
  const reading = new IntersectionObserver((entries) => {
    for (const { target, isIntersecting } of entries) {
      if (isIntersecting) links.get(target).setAttribute('aria-current', 'true');
      else links.get(target).removeAttribute('aria-current');
    }
  }, { rootMargin: '-40% 0px -59% 0px' });
  for (const section of links.keys()) if (section) reading.observe(section);
  menu.addEventListener('click', (e) => {
    if (e.target.closest('a') && CSS.supports('selector(:popover-open)') && menu.matches(':popover-open')) {
      menu.hidePopover();
    }
  });

  /* One-time reveal entrances (GPA meter & closing canyon bands) */
  const seen = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.add('seen');
      seen.unobserve(entry.target);
    }
  }, { threshold: 0.55 });
  document.querySelectorAll('.meter, .bands').forEach((el) => seen.observe(el));

  /* Skills cross-highlighter */
  const places = {
    internship: ['at Calsoft', '#experience'],
    finsight: ['in FinSight', '#project-finsight'],
    ragbench: ['in RAGBench', '#project-ragbench'],
    adobe: ['in the Adobe Hackathon Finale', '#project-adobe'],
  };
  const placeBtns = [...document.querySelectorAll('[data-place]')];
  const skillBtns = [...document.querySelectorAll('.skills [data-in]')].map((li) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = li.textContent;
    button.setAttribute('aria-pressed', 'false');
    li.replaceChildren(button);
    return { button, used: li.dataset.in.split(' ') };
  });

  let settle;
  function pick(chosen, litSkills, litPlaces) {
    clearTimeout(settle);
    const clear = chosen.getAttribute('aria-pressed') === 'true';
    document.querySelector('.skills').classList.toggle('picking', !clear);
    let lit = 0;
    for (const { button } of skillBtns) {
      const on = !clear && litSkills.includes(button);
      button.style.transitionDelay = on ? `${Math.round(220 * Math.sqrt(lit++ / Math.max(1, litSkills.length)))}ms` : '';
      button.classList.toggle('lit', on);
      button.setAttribute('aria-pressed', String(!clear && button === chosen));
    }
    for (const button of placeBtns) {
      button.classList.toggle('lit', !clear && litPlaces.includes(button.dataset.place));
      button.setAttribute('aria-pressed', String(!clear && button === chosen));
    }
    settle = setTimeout(() => skillBtns.forEach(({ button }) => { button.style.transitionDelay = ''; }), 420);
    const out = $('used');
    out.replaceChildren();
    if (clear) return;
    out.append(chosen.dataset.place ? `${litSkills.length} skills used ` : `${chosen.textContent}: used `);
    litPlaces.forEach((place, i) => {
      if (i) out.append(i === litPlaces.length - 1 ? ' and ' : ', ');
      const link = document.createElement('a');
      [link.textContent, link.href] = places[place];
      out.append(link);
    });
    out.append('.');
  }
  for (const { button, used } of skillBtns) {
    button.addEventListener('click', () => pick(button, [button], used));
  }
  for (const button of placeBtns) {
    const place = button.dataset.place;
    button.addEventListener('click', () =>
      pick(button, skillBtns.filter((s) => s.used.includes(place)).map((s) => s.button), [place])
    );
  }

  /* About me: checkpointed progression bands arrive sequentially */
  const list = $('versions');
  const versions = [...list.children];
  const until = (version) => version.querySelector('.until');
  let timer;
  function open(version) {
    for (const other of versions) {
      other.classList.toggle('open', other === version);
      other.querySelector('button').setAttribute('aria-expanded', String(other === version));
    }
  }
  function setUntil(version, text) {
    const label = until(version);
    if (!label || label.textContent === text) return;
    label.textContent = text;
    label.classList.remove('flip');
    void label.offsetWidth;
    label.classList.add('flip');
  }
  function finish() {
    clearTimeout(timer);
    for (const version of versions) {
      version.classList.remove('waiting');
      const label = until(version);
      if (label) setUntil(version, label.dataset.end);
    }
  }
  function arrive(i) {
    if (i) {
      const prev = until(versions[i - 1]);
      if (prev) setUntil(versions[i - 1], prev.dataset.end);
    }
    versions[i].classList.remove('waiting');
    open(versions[i]);
    timer = i < versions.length - 1 ? setTimeout(arrive, 1150, i + 1) : setTimeout(finish, 950);
  }
  versions.forEach((version) => version.querySelector('button').addEventListener('click', () => {
    finish();
    open(version.classList.contains('open') ? null : version);
  }));
  open(versions.at(-1));
  if (!calm.matches) {
    for (const version of versions) {
      version.classList.add('waiting');
      const label = until(version);
      if (label) label.textContent = 'now';
    }
    new IntersectionObserver((entries, observer) => {
      if (!entries[0].isIntersecting) return;
      observer.disconnect();
      arrive(0);
    }, { rootMargin: '0px 0px -28% 0px' }).observe(list);
  }
  list.classList.add('live');

  /* Theme toggle with circular View Transition spreading from the button */
  const root = document.documentElement;
  const isLight = () => root.dataset.theme === 'light';
  const labelTheme = () => {
    $('theme').textContent = isLight() ? 'Dark theme' : 'Light theme';
    document.querySelector('meta[name="theme-color"]').content = isLight() ? '#c6d6f3' : '#161333';
  };
  function switchTheme() {
    root.classList.add('switching');
    root.dataset.theme = isLight() ? 'dark' : 'light';
    requestAnimationFrame(() => requestAnimationFrame(() => root.classList.remove('switching')));
    try { localStorage.setItem('theme', root.dataset.theme); } catch {}
    labelTheme();
  }
  $('theme').addEventListener('click', () => {
    if (!document.startViewTransition || calm.matches) return switchTheme();
    const box = $('theme').getBoundingClientRect();
    const x = box.left + box.width / 2;
    const y = box.top + box.height / 2;
    const reach = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    document.startViewTransition(switchTheme).ready.then(() => {
      root.animate(
        { clipPath: [`circle(0 at ${x}px ${y}px)`, `circle(${reach}px at ${x}px ${y}px)`] },
        { duration: 460, easing: 'cubic-bezier(.77, 0, .175, 1)', pseudoElement: '::view-transition-new(root)' }
      );
    }, () => {});
  });
  labelTheme();

  /* Copy email with toast feedback */
  const toast = $('toast');
  let toastTimer;
  function showToast(msg) {
    clearTimeout(toastTimer);
    toast.textContent = msg;
    toast.hidden = false;
    toastTimer = setTimeout(() => { toast.hidden = true; }, 2200);
  }
  document.querySelectorAll('[data-copy]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const value = btn.dataset.copy;
      try {
        await navigator.clipboard.writeText(value);
        showToast(`Copied: ${value}`);
      } catch {
        const input = document.createElement('input');
        input.value = value;
        document.body.append(input);
        input.select();
        document.execCommand('copy');
        input.remove();
        showToast(`Copied: ${value}`);
      }
    });
  });

  /* Interactive ATS Resume modal */
  const dialog = $('resume-dialog');
  const openTriggers = [$('open-resume'), $('open-resume-footer')].filter(Boolean);
  openTriggers.forEach((btn) => btn.addEventListener('click', () => {
    if (typeof dialog.showModal === 'function') dialog.showModal();
    else dialog.setAttribute('open', '');
  }));
  $('close-resume')?.addEventListener('click', () => dialog.close());
  $('print-resume')?.addEventListener('click', () => window.print());
  dialog?.addEventListener('click', (e) => {
    if (e.target === dialog) dialog.close();
  });
})();
