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

  /* ---------- 3D-наклон карточек ---------- */
  if (!prefersReduced && matchMedia('(pointer: fine)').matches) {
    document.querySelectorAll('.tilt').forEach(card => {
      card.addEventListener('pointermove', (ev) => {
        const r = card.getBoundingClientRect();
        const px = (ev.clientX - r.left) / r.width;
        const py = (ev.clientY - r.top) / r.height;
        card.style.transition = 'box-shadow 350ms cubic-bezier(0.2,0,0,1)';
        card.style.transform = `perspective(900px) rotateX(${(0.5 - py) * 7}deg) rotateY(${(px - 0.5) * 9}deg) translateY(-3px)`;
      });
      card.addEventListener('pointerleave', () => {
        card.style.transition = 'transform 600ms cubic-bezier(0.34,1.56,0.64,1)';
        card.style.transform = '';
      });
    });

    /* прожектор на карточках проектов */
    document.querySelectorAll('.project').forEach(card => {
      card.addEventListener('pointermove', (ev) => {
        const r = card.getBoundingClientRect();
        card.style.setProperty('--mx', `${ev.clientX - r.left}px`);
        card.style.setProperty('--my', `${ev.clientY - r.top}px`);
      });
    });
  }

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
