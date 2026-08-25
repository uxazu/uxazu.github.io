(() => {
  'use strict';

  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- Тема ---------- */
  const root = document.documentElement;
  const savedTheme = localStorage.getItem('uxazu-theme');
  if (savedTheme) root.dataset.theme = savedTheme;
  else if (window.matchMedia('(prefers-color-scheme: dark)').matches) root.dataset.theme = 'dark';

  document.querySelector('.theme-toggle').addEventListener('click', () => {
    root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
    localStorage.setItem('uxazu-theme', root.dataset.theme);
  });

  /* ---------- Появление при скролле ---------- */
  const io = new IntersectionObserver((entries) => {
    for (const e of entries) {
      if (e.isIntersecting) {
        e.target.classList.add('visible');
        io.unobserve(e.target);
        // когда вход отыгран (850ms + задержка ступени), снимаем классы —
        // иначе их transition с delay тормозит tilt и hover-анимации
        setTimeout(() => e.target.classList.remove('reveal', 'visible'), 1200);
      }
    }
  }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
  document.querySelectorAll('.reveal').forEach(el => io.observe(el));

  /* ---------- Прогресс скролла + активная ссылка ---------- */
  const progress = document.querySelector('.scroll-progress');
  const navLinks = document.querySelectorAll('.nav__links a');
  const sections = [...navLinks].map(a => document.querySelector(a.getAttribute('href'))).filter(Boolean);

  function onScroll() {
    const h = document.documentElement.scrollHeight - innerHeight;
    progress.style.transform = `scaleX(${h > 0 ? scrollY / h : 0})`;

    let current = null;
    for (const s of sections) {
      if (s.getBoundingClientRect().top <= innerHeight * 0.4) current = s;
    }
    navLinks.forEach(a => a.classList.toggle('active', current && a.getAttribute('href') === `#${current.id}`));
  }
  addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* ---------- Печатная машинка ---------- */
  const tw = document.querySelector('.typewriter');
  if (tw && !prefersReduced) {
    const words = JSON.parse(tw.dataset.words);
    let wi = 0, ci = 0, deleting = false;

    (function tick() {
      const word = words[wi];
      ci += deleting ? -1 : 1;
      tw.textContent = word.slice(0, ci);

      let delay = deleting ? 38 : 72;
      if (!deleting && ci === word.length) { delay = 1900; deleting = true; }
      else if (deleting && ci === 0) { deleting = false; wi = (wi + 1) % words.length; delay = 420; }
      setTimeout(tick, delay);
    })();
  } else if (tw) {
    tw.textContent = JSON.parse(tw.dataset.words)[0];
  }

  /* ---------- Счётчики ---------- */
  const counterIO = new IntersectionObserver((entries) => {
    for (const e of entries) {
      if (!e.isIntersecting) continue;
      counterIO.unobserve(e.target);
      const el = e.target;
      const target = parseInt(el.dataset.count, 10);
      if (Number.isNaN(target)) continue; // ∞ не анимируем
      if (prefersReduced) { el.textContent = target; continue; }
      const t0 = performance.now(), dur = 1400;
      (function step(t) {
        const p = Math.min((t - t0) / dur, 1);
        const eased = 1 - Math.pow(1 - p, 3);
        el.textContent = Math.round(target * eased);
        if (p < 1) requestAnimationFrame(step);
      })(t0);
    }
  }, { threshold: 0.6 });
  document.querySelectorAll('.stat__num[data-count]').forEach(el => counterIO.observe(el));

  /* ---------- Рябь на кнопках ---------- */
  document.querySelectorAll('.ripple').forEach(btn => {
    btn.addEventListener('pointerdown', (ev) => {
      const rect = btn.getBoundingClientRect();
      const size = Math.max(rect.width, rect.height);
      const ink = document.createElement('span');
      ink.className = 'ripple-ink';
      ink.style.width = ink.style.height = `${size}px`;
      ink.style.left = `${ev.clientX - rect.left - size / 2}px`;
      ink.style.top = `${ev.clientY - rect.top - size / 2}px`;
      btn.appendChild(ink);
      ink.addEventListener('animationend', () => ink.remove());
    });
  });

  /* ---------- 3D-наклон карточек и кнопок (плавный, через lerp) ---------- */
  if (!prefersReduced && matchMedia('(pointer: fine)').matches) {
    document.querySelectorAll('.tilt').forEach(card => {
      const s = { rx: 0, ry: 0, y: 0, sc: 1, trx: 0, tyr: 0, ty: 0, tsc: 1, raf: null };

      const step = () => {
        s.rx += (s.trx - s.rx) * 0.1;
        s.ry += (s.tyr - s.ry) * 0.1;
        s.y  += (s.ty  - s.y ) * 0.1;
        s.sc += (s.tsc - s.sc) * 0.18;
        card.style.transform =
          `perspective(900px) rotateX(${s.rx.toFixed(3)}deg) rotateY(${s.ry.toFixed(3)}deg) ` +
          `translateY(${s.y.toFixed(2)}px) scale(${s.sc.toFixed(3)})`;
        const settled =
          Math.abs(s.trx - s.rx) < 0.02 &&
          Math.abs(s.tyr - s.ry) < 0.02 &&
          Math.abs(s.ty - s.y) < 0.02 &&
          Math.abs(s.tsc - s.sc) < 0.002;
        if (settled && s.trx === 0 && s.tyr === 0 && s.ty === 0 && s.tsc === 1) {
          card.style.transform = '';
          s.raf = null;
        } else {
          s.raf = requestAnimationFrame(step);
        }
      };
      const kick = () => { if (!s.raf) s.raf = requestAnimationFrame(step); };

      card.addEventListener('pointermove', (ev) => {
        const r = card.getBoundingClientRect();
        const px = (ev.clientX - r.left) / r.width;
        const py = (ev.clientY - r.top) / r.height;
        s.trx = (0.5 - py) * 7;
        s.tyr = (px - 0.5) * 9;
        s.ty = -3;
        kick();
      });
      card.addEventListener('pointerdown', () => { s.tsc = 0.955; kick(); });
      card.addEventListener('pointerup', () => { s.tsc = 1; kick(); });
      card.addEventListener('pointercancel', () => { s.tsc = 1; kick(); });
      card.addEventListener('pointerleave', () => {
        s.trx = s.tyr = s.ty = 0;
        s.tsc = 1;
        kick();
      });
    });

    /* прожектор на карточках проектов и донатов */
    document.querySelectorAll('.project, .support-card').forEach(card => {
      card.addEventListener('pointermove', (ev) => {
        const r = card.getBoundingClientRect();
        card.style.setProperty('--mx', `${ev.clientX - r.left}px`);
        card.style.setProperty('--my', `${ev.clientY - r.top}px`);
      });
    });
  }

  /* ---------- Favicon: src/assets/favicon.ico, если есть ---------- */
  const favLink = document.querySelector('link[rel="icon"]');
  if (favLink) {
    const probe = new Image();
    probe.onload = () => { favLink.href = 'src/assets/favicon.ico'; };
    probe.src = 'src/assets/favicon.ico';
  }

  /* ---------- Лента: бесконечный цикл + мягкое перетаскивание ---------- */
  const marquee = document.querySelector('.marquee');
  if (marquee) {
    const track = marquee.querySelector('.marquee__track');
    const source = track.querySelector('.marquee__group');
    let gw = 0;

    // клонируем группу, пока контент не покроет экран с запасом — шва и пустот не видно
    const fill = () => {
      track.querySelectorAll('.marquee__group.clone').forEach(c => c.remove());
      gw = source.offsetWidth;
      if (gw <= 0) return;
      const need = Math.max(2, Math.ceil((innerWidth + gw) / gw) + 1);
      for (let i = 1; i < need; i++) {
        const c = source.cloneNode(true);
        c.classList.add('clone');
        track.appendChild(c);
      }
    };
    fill();
    addEventListener('resize', fill);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(fill);

    const SPEED = 42; // px/сек — авто-ход
    let auto = 0;          // накопленный авто-сдвиг
    let dragTarget = 0;    // куда тянем
    let dragCur = 0;       // где фактически (догоняет цель плавно)
    let inertia = 0;       // инерция после отпускания
    let down = false, startX = 0, startDrag = 0, lastX = 0, lastMoveT = 0, dragVel = 0;
    let lastT = performance.now();

    // держим смещение всегда в диапазоне (-gw, 0] — лента бесконечна
    const wrap = (v) => gw > 0 ? (((v % gw) + gw) % gw) - gw : v;

    marquee.addEventListener('pointerdown', (ev) => {
      down = true;
      startX = lastX = ev.clientX;
      startDrag = dragTarget;
      dragVel = 0;
      inertia = 0;
      lastMoveT = performance.now();
      marquee.classList.add('dragging');
      marquee.setPointerCapture(ev.pointerId);
    });
    marquee.addEventListener('pointermove', (ev) => {
      if (!down) return;
      dragTarget = startDrag + (ev.clientX - startX);
      const now = performance.now();
      const dt = now - lastMoveT;
      if (dt > 0) {
        dragVel = 0.8 * dragVel + 0.2 * ((ev.clientX - lastX) / dt);
        lastX = ev.clientX;
        lastMoveT = now;
      }
    });
    const release = () => {
      if (!down) return;
      down = false;
      inertia = dragVel * 16; // скорость в px/кадр
      marquee.classList.remove('dragging');
    };
    marquee.addEventListener('pointerup', release);
    marquee.addEventListener('pointercancel', release);

    const frame = (t) => {
      const dt = Math.min((t - lastT) / 1000, 0.05);
      lastT = t;
      if (!down) {
        if (!prefersReduced) auto -= SPEED * dt; // авто-ход
        if (inertia !== 0) {                     // выбегание после броска
          dragTarget += inertia;
          inertia *= 0.94;
          if (Math.abs(inertia) < 0.05) inertia = 0;
        }
      }
      dragCur += (dragTarget - dragCur) * 0.14;  // мягкое следование за курсором
      track.style.translate = `${wrap(auto + dragCur)}px`;
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  }

  /* ---------- TON-адрес: копирование по клику ---------- */
  document.querySelectorAll('.ton-addr').forEach(el => {
    el.addEventListener('click', () => {
      const btn = el.parentElement.querySelector('.copy-btn');
      if (btn) btn.click();
    });
  });

  /* ---------- Копирование ника в Telegram ---------- */
  document.querySelectorAll('.copy-btn').forEach(btn => {
    btn.addEventListener('click', async (ev) => {
      ev.preventDefault();
      ev.stopPropagation();
      try {
        await navigator.clipboard.writeText(btn.dataset.copy);
        btn.classList.add('copied');
        const icon = btn.querySelector('.material-symbols-rounded');
        icon.textContent = 'check';
        setTimeout(() => {
          btn.classList.remove('copied');
          icon.textContent = 'content_copy';
        }, 1600);
      } catch (_) { /* буфер недоступен — молча пропускаем */ }
    });
  });

  /* ---------- Аватар: пасхалка с морфингом ---------- */
  const avatar = document.querySelector('.avatar');
  if (avatar) avatar.addEventListener('click', () => {
    avatar.classList.remove('morphing');
    void avatar.offsetWidth; // перезапуск анимации
    avatar.classList.add('morphing');
  });

  /* ---------- Лёгкий параллакс блобов ---------- */
  if (!prefersReduced && matchMedia('(pointer: fine)').matches) {
    const blobs = document.querySelectorAll('.blob');
    let raf = null;
    addEventListener('pointermove', (ev) => {
      if (raf) return;
      raf = requestAnimationFrame(() => {
        const dx = ev.clientX / innerWidth - 0.5;
        const dy = ev.clientY / innerHeight - 0.5;
        blobs.forEach((b, i) => {
          const k = (i + 1) * 12;
          b.style.translate = `${dx * k}px ${dy * k}px`;
        });
        raf = null;
      });
    }, { passive: true });
  }
})();
