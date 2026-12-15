(() => {
  const root = document.documentElement;
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const progress = document.querySelector('#scrollProgress');
  const menuButton = document.querySelector('.menu-toggle');
  const nav = document.querySelector('#mainNav');
  const toast = document.querySelector('#toast');

  root.classList.add('js-ready');

  const revealItems = [...document.querySelectorAll('[data-reveal]')];
  const shatterItems = [...document.querySelectorAll('[data-shatter]')];
  if ('IntersectionObserver' in window && !reduceMotion) {
    const revealObserver = new IntersectionObserver((entries, observer) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-visible');
        observer.unobserve(entry.target);
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
    revealItems.forEach((item) => revealObserver.observe(item));

    const shatterObserver = new IntersectionObserver((entries, observer) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('glass-break');
        observer.unobserve(entry.target);
      });
    }, { threshold: 0.22 });
    shatterItems.forEach((item) => shatterObserver.observe(item));
  } else {
    revealItems.forEach((item) => item.classList.add('is-visible'));
    shatterItems.forEach((item) => item.classList.add('glass-break'));
  }

  let scrollQueued = false;
  const updateScrollProgress = () => {
    const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
    const amount = maxScroll > 0 ? window.scrollY / maxScroll : 0;
    if (progress) progress.style.transform = `scaleX(${Math.min(1, Math.max(0, amount))})`;
    scrollQueued = false;
  };
  window.addEventListener('scroll', () => {
    if (scrollQueued) return;
    scrollQueued = true;
    window.requestAnimationFrame(updateScrollProgress);
  }, { passive: true });
  updateScrollProgress();

  if (menuButton && nav) {
    const closeMenu = () => {
      menuButton.setAttribute('aria-expanded', 'false');
      nav.classList.remove('open');
    };
    menuButton.addEventListener('click', () => {
      const expanded = menuButton.getAttribute('aria-expanded') === 'true';
      menuButton.setAttribute('aria-expanded', String(!expanded));
      nav.classList.toggle('open', !expanded);
    });
    nav.querySelectorAll('a').forEach((link) => link.addEventListener('click', closeMenu));
    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') closeMenu();
    });
  }

  const navLinks = [...document.querySelectorAll('.main-nav a[href^="#"]')];
  const sections = navLinks.map((link) => document.querySelector(link.getAttribute('href'))).filter(Boolean);
  if ('IntersectionObserver' in window && sections.length) {
    const sectionObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        navLinks.forEach((link) => {
          const active = link.getAttribute('href') === `#${entry.target.id}`;
          link.classList.toggle('active', active);
          if (active) link.setAttribute('aria-current', 'location');
          else link.removeAttribute('aria-current');
        });
      });
    }, { rootMargin: '-30% 0px -55% 0px', threshold: 0 });
    sections.forEach((section) => sectionObserver.observe(section));
  }

  if (!reduceMotion) {
    const hero = document.querySelector('.hero');
    const heroArt = document.querySelector('.hero-art');
    if (hero && heroArt && window.matchMedia('(pointer: fine)').matches) {
      hero.addEventListener('pointermove', (event) => {
        const box = hero.getBoundingClientRect();
        const x = (event.clientX - box.left) / box.width - 0.5;
        const y = (event.clientY - box.top) / box.height - 0.5;
        heroArt.style.setProperty('--pointer-x', `${x * 18}`);
        heroArt.style.setProperty('--pointer-y', `${y * 18}`);
      });
      hero.addEventListener('pointerleave', () => {
        heroArt.style.setProperty('--pointer-x', '0');
        heroArt.style.setProperty('--pointer-y', '0');
      });
    }

    const rotatingWord = document.querySelector('#rotatingWord');
    if (rotatingWord) {
      const words = ['AI APPLICATIONS', 'FULL-STACK APPS', 'DEVELOPER TOOLS', 'PRODUCT PROTOTYPES'];
      let wordIndex = 0;
      window.setInterval(() => {
        wordIndex = (wordIndex + 1) % words.length;
        rotatingWord.classList.add('word-out');
        window.setTimeout(() => {
          rotatingWord.textContent = words[wordIndex];
          rotatingWord.classList.remove('word-out');
        }, 180);
      }, 2600);
    }
  }

  let toastTimer;
  const showToast = (message) => {
    if (!toast) return;
    toast.textContent = message;
    toast.classList.add('visible');
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => toast.classList.remove('visible'), 1900);
  };
  document.querySelectorAll('[data-copy-email]').forEach((button) => {
    button.addEventListener('click', async () => {
      const email = button.getAttribute('data-copy-email');
      try {
        await navigator.clipboard.writeText(email);
        showToast('EMAIL COPIED TO CLIPBOARD');
      } catch {
        window.location.href = `mailto:${email}`;
        showToast('OPENING YOUR EMAIL APP');
      }
    });
  });
})();
