(() => {
  'use strict';

  const header = document.getElementById('siteHeader');
  const burger = document.getElementById('burger');
  const nav = document.getElementById('nav');

  /* Шапка: состояние при прокрутке */
  const onScroll = () => header.classList.toggle('is-stuck', window.scrollY > 40);
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });

  /* Логотип возвращает наверх — плавно и без якоря в адресной строке */
  document.getElementById('brandLink').addEventListener('click', (e) => {
    e.preventDefault();
    const smooth = !matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({ top: 0, behavior: smooth ? 'smooth' : 'auto' });
  });

  /* Мобильное меню */
  const closeNav = () => {
    nav.classList.remove('is-open');
    burger.setAttribute('aria-expanded', 'false');
    burger.setAttribute('aria-label', 'Открыть меню');
  };

  burger.addEventListener('click', () => {
    const open = nav.classList.toggle('is-open');
    burger.setAttribute('aria-expanded', String(open));
    burger.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню');
  });

  nav.addEventListener('click', (e) => {
    if (e.target.closest('a')) closeNav();
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeNav();
  });

  /* Слайд-шоу на первом экране */
  const slides = [...document.querySelectorAll('.slide')];
  const dots = [...document.querySelectorAll('.dot')];
  let current = 0;
  let timer;

  const show = (i) => {
    current = (i + slides.length) % slides.length;
    slides.forEach((s, n) => s.classList.toggle('is-active', n === current));
    dots.forEach((d, n) => d.classList.toggle('is-active', n === current));
  };

  const play = () => {
    clearInterval(timer);
    timer = setInterval(() => show(current + 1), 4000);
  };

  dots.forEach((dot, i) => dot.addEventListener('click', () => { show(i); play(); }));

  if (slides.length > 1 && !matchMedia('(prefers-reduced-motion: reduce)').matches) play();

  document.addEventListener('visibilitychange', () => {
    document.hidden ? clearInterval(timer) : play();
  });

  /* На телефоне кнопка брони сразу звонит, на десктопе ведёт в контакты */
  const PHONE = 'tel:+375291234567';
  const bookLinks = [...document.querySelectorAll('[data-book]')];
  const mobile = matchMedia('(max-width: 900px), (pointer: coarse)');

  const syncBookLinks = () => {
    bookLinks.forEach((link) => {
      if (mobile.matches) {
        link.href = PHONE;
        link.title = 'Позвонить: +375 (29) 123-45-67';
      } else {
        link.href = '#contacts';
        link.removeAttribute('title');
      }
    });
  };

  syncBookLinks();
  mobile.addEventListener('change', syncBookLinks);

  /* Управление файлами cookie */
  const CONSENT_KEY = 'prospekt-cookie-consent';
  const bar = document.getElementById('cookieBar');
  const fab = document.getElementById('fab');

  const readConsent = () => {
    try {
      return localStorage.getItem(CONSENT_KEY);
    } catch {
      return null;
    }
  };

  /* пока панель открыта, быстрые кнопки поднимаются над ней */
  const liftFab = () => {
    const lift = bar.hidden ? 0 : bar.getBoundingClientRect().height + 16;
    fab.style.setProperty('--fab-lift', `${Math.round(lift)}px`);
  };

  const openBar = () => {
    bar.hidden = false;
    requestAnimationFrame(() => {
      bar.classList.add('is-open');
      liftFab();
    });
  };

  const closeBar = () => {
    bar.classList.remove('is-open');
    fab.style.setProperty('--fab-lift', '0px');
    setTimeout(() => { bar.hidden = true; }, 450);
  };

  const saveConsent = (value) => {
    try {
      localStorage.setItem(CONSENT_KEY, value);
    } catch {
      /* приватный режим — просто закрываем панель */
    }
    closeBar();
  };

  document.getElementById('ckAccept').addEventListener('click', () => saveConsent('accepted'));
  document.getElementById('ckReject').addEventListener('click', () => saveConsent('rejected'));
  document.getElementById('cookieSettings').addEventListener('click', openBar);

  window.addEventListener('resize', () => { if (!bar.hidden) liftFab(); }, { passive: true });

  if (!readConsent()) setTimeout(openBar, 900);

  /* Плавное появление секций */
  const revealables = document.querySelectorAll('.reveal');

  if (!('IntersectionObserver' in window)) {
    revealables.forEach((el) => el.classList.add('is-visible'));
    return;
  }

  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add('is-visible');
      observer.unobserve(entry.target);
    });
  }, { rootMargin: '0px 0px -12% 0px', threshold: 0.08 });

  revealables.forEach((el) => observer.observe(el));
})();
