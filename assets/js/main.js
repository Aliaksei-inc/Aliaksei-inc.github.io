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

  /* Просмотр фотографий: залы и галерея */
  const lb = document.getElementById('lightbox');
  const lbStage = document.getElementById('lbStage');
  const lbImg = document.getElementById('lbImg');
  const lbCaption = document.getElementById('lbCaption');
  const lbCount = document.getElementById('lbCount');
  const lbZoom = document.getElementById('lbZoom');
  const lbPrev = document.getElementById('lbPrev');
  const lbNext = document.getElementById('lbNext');

  const MIN_SCALE = 1;
  const MAX_SCALE = 5;

  let group = [];
  let index = 0;
  let scale = 1;
  let tx = 0;
  let ty = 0;
  let opener = null;

  const pointers = new Map();
  let dragFrom = null;
  let pinchFrom = null;

  const applyTransform = () => {
    lbImg.style.transform = `translate(${tx}px, ${ty}px) scale(${scale})`;
    lbImg.classList.toggle('is-zoomed', scale > 1);
    lbZoom.textContent = `${Math.round(scale * 100)}%`;
  };

  /* дальше картинки не уводим, чтобы не терялась из вида */
  const clampOffset = () => {
    const limitX = Math.max(0, (lbImg.clientWidth * scale - lbStage.clientWidth) / 2);
    const limitY = Math.max(0, (lbImg.clientHeight * scale - lbStage.clientHeight) / 2);
    tx = Math.min(limitX, Math.max(-limitX, tx));
    ty = Math.min(limitY, Math.max(-limitY, ty));
  };

  const resetView = () => {
    scale = 1;
    tx = 0;
    ty = 0;
    applyTransform();
  };

  const zoomTo = (next, originX = 0, originY = 0) => {
    const target = Math.min(MAX_SCALE, Math.max(MIN_SCALE, next));
    if (target === scale) return;
    /* тянем картинку так, чтобы точка под курсором осталась на месте */
    const k = target / scale;
    tx = originX - (originX - tx) * k;
    ty = originY - (originY - ty) * k;
    scale = target;
    if (scale === MIN_SCALE) { tx = 0; ty = 0; }
    clampOffset();
    applyTransform();
  };

  const lbShow = (next, animate = true) => {
    index = (next + group.length) % group.length;
    const source = group[index];

    const swap = () => {
      lbImg.src = source.currentSrc || source.src;
      lbImg.alt = source.alt || '';
      lbCaption.textContent = source.alt || '';
      lbCount.textContent = group.length > 1 ? `${index + 1} / ${group.length}` : '';
      resetView();
      lbImg.classList.remove('is-swapping');
    };

    if (!animate) { swap(); return; }
    lbImg.classList.add('is-swapping');
    setTimeout(swap, 160);

    /* подгружаем соседние кадры заранее */
    [index + 1, index - 1].forEach((i) => {
      const near = group[(i + group.length) % group.length];
      if (near) new Image().src = near.currentSrc || near.src;
    });
  };

  const openLightbox = (images, start, trigger) => {
    group = images;
    opener = trigger;
    lb.hidden = false;
    document.body.classList.add('lb-open');
    requestAnimationFrame(() => lb.classList.add('is-open'));

    const single = group.length < 2;
    lbPrev.disabled = single;
    lbNext.disabled = single;

    lbShow(start, false);
    document.getElementById('lbClose').focus({ preventScroll: true });
  };

  const closeLightbox = () => {
    lb.classList.remove('is-open');
    document.body.classList.remove('lb-open');
    setTimeout(() => {
      lb.hidden = true;
      lbImg.removeAttribute('src');
    }, 320);
    if (opener) opener.focus({ preventScroll: true });
  };

  /* клик по фото в залах и галерее */
  document.querySelectorAll('.hall__grid, .gallery').forEach((container) => {
    const images = [...container.querySelectorAll('img')];
    images.forEach((image, i) => {
      image.addEventListener('click', () => openLightbox(images, i, image));
    });
  });

  lbPrev.addEventListener('click', () => lbShow(index - 1));
  lbNext.addEventListener('click', () => lbShow(index + 1));
  document.getElementById('lbClose').addEventListener('click', closeLightbox);
  document.getElementById('lbIn').addEventListener('click', () => zoomTo(scale * 1.4));
  document.getElementById('lbOut').addEventListener('click', () => zoomTo(scale / 1.4));

  lb.querySelector('[data-lb-close]').addEventListener('click', closeLightbox);
  lbStage.addEventListener('click', (e) => { if (e.target === lbStage) closeLightbox(); });

  lbImg.addEventListener('dblclick', (e) => {
    const rect = lbStage.getBoundingClientRect();
    const ox = e.clientX - rect.left - rect.width / 2;
    const oy = e.clientY - rect.top - rect.height / 2;
    scale > 1 ? resetView() : zoomTo(2.5, ox, oy);
  });

  lbStage.addEventListener('wheel', (e) => {
    e.preventDefault();
    const rect = lbStage.getBoundingClientRect();
    const ox = e.clientX - rect.left - rect.width / 2;
    const oy = e.clientY - rect.top - rect.height / 2;
    zoomTo(scale * (e.deltaY < 0 ? 1.18 : 1 / 1.18), ox, oy);
  }, { passive: false });

  /* перетаскивание, свайпы и щипок */
  lbStage.addEventListener('pointerdown', (e) => {
    if (e.target !== lbImg && pointers.size === 0) return;
    lbStage.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

    if (pointers.size === 1) {
      dragFrom = { x: e.clientX, y: e.clientY, tx, ty, moved: 0 };
      lbImg.classList.add('is-grabbing');
    } else if (pointers.size === 2) {
      const [a, b] = [...pointers.values()];
      pinchFrom = { dist: Math.hypot(a.x - b.x, a.y - b.y), scale };
      dragFrom = null;
    }
  });

  lbStage.addEventListener('pointermove', (e) => {
    if (!pointers.has(e.pointerId)) return;
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

    if (pinchFrom && pointers.size === 2) {
      const [a, b] = [...pointers.values()];
      const dist = Math.hypot(a.x - b.x, a.y - b.y);
      zoomTo(pinchFrom.scale * (dist / pinchFrom.dist));
      return;
    }

    if (!dragFrom) return;
    const dx = e.clientX - dragFrom.x;
    const dy = e.clientY - dragFrom.y;
    dragFrom.moved = Math.max(dragFrom.moved, Math.hypot(dx, dy));

    if (scale > 1) {
      tx = dragFrom.tx + dx;
      ty = dragFrom.ty + dy;
      clampOffset();
      applyTransform();
    } else if (group.length > 1) {
      /* при обычном масштабе тянем кадр за пальцем — это листание */
      lbImg.style.transform = `translate(${dx * 0.35}px, 0) scale(1)`;
    }
  });

  const endPointer = (e) => {
    if (!pointers.has(e.pointerId)) return;
    pointers.delete(e.pointerId);
    lbImg.classList.remove('is-grabbing');

    if (pointers.size < 2) pinchFrom = null;

    if (dragFrom && scale === 1) {
      const dx = e.clientX - dragFrom.x;
      if (group.length > 1 && Math.abs(dx) > 55) {
        lbShow(dx < 0 ? index + 1 : index - 1);
      } else {
        applyTransform();
      }
    }
    if (pointers.size === 0) dragFrom = null;
  };

  lbStage.addEventListener('pointerup', endPointer);
  lbStage.addEventListener('pointercancel', endPointer);

  document.addEventListener('keydown', (e) => {
    if (lb.hidden) return;
    if (e.key === 'Escape') closeLightbox();
    else if (e.key === 'ArrowRight') lbShow(index + 1);
    else if (e.key === 'ArrowLeft') lbShow(index - 1);
    else if (e.key === '+' || e.key === '=') zoomTo(scale * 1.4);
    else if (e.key === '-') zoomTo(scale / 1.4);
    else if (e.key === '0') resetView();
  });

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
