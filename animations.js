// animations.js — все анимации лендинга СвежоКлин (ваниль JS, WAAPI + IntersectionObserver)
// Принципы: только transform/opacity, ease-out (expo-out), reveal один раз, без scale(0).
// Hover/press для карточек, кнопок и ссылок уже живут в styles.css — здесь не дублируются.

(function () {
  'use strict';

  var prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var hasIO = 'IntersectionObserver' in window;
  var hasWAAPI = typeof Element !== 'undefined' && typeof Element.prototype.animate === 'function';

  var EASE_OUT = 'cubic-bezier(0.23, 1, 0.32, 1)'; // совпадает с --ease в styles.css
  var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };

  // ------------------------------------------------------------------
  // 0. Scroll-синхронизация липкого сайдбара (функциональная часть:
  //    работает и при prefers-reduced-motion; плавность даёт CSS-transition панелей)
  // ------------------------------------------------------------------
  function initScrolly() {
    var targets = $$('[data-step-target]');
    var panels = $$('.scrolly__panel[data-step]');
    if (!hasIO || !targets.length || !panels.length) return;

    var desktop = window.matchMedia('(min-width: 1024px)');
    var current = null;

    // начальное состояние — services (если в HTML уже стоит is-active, не трогаем)
    var initial = panels.filter(function (p) { return p.classList.contains('is-active'); })[0];
    current = initial ? initial.getAttribute('data-step') : null;

    function activate(step) {
      if (!step || step === current) return;
      current = step;
      panels.forEach(function (p) {
        p.classList.toggle('is-active', p.getAttribute('data-step') === step);
      });
    }

    var io = new IntersectionObserver(function (entries) {
      if (!desktop.matches) return; // на мобиле панели не липкие — не вмешиваемся
      // при нескольких пересечениях берём последнюю вошедшую в зону секцию
      var entering = entries.filter(function (e) { return e.isIntersecting; });
      if (entering.length) {
        activate(entering[entering.length - 1].target.getAttribute('data-step-target'));
      }
      // если ничего не пересекается (зазор между блоками) — остаётся прежняя панель, без мигания
    }, { rootMargin: '-45% 0px -45% 0px', threshold: 0 });

    targets.forEach(function (t) { io.observe(t); });

    // при смене брейкпоинта на десктоп показываем панель, соответствующую экрану
    var onBp = function () {
      if (!desktop.matches) return;
      var mid = window.innerHeight / 2;
      targets.forEach(function (t) {
        var r = t.getBoundingClientRect();
        if (r.top <= mid && r.bottom >= mid) activate(t.getAttribute('data-step-target'));
      });
    };
    if (desktop.addEventListener) desktop.addEventListener('change', onBp);
  }

  initScrolly();

  // Дальше — только декоративное движение. Reduced motion: контент виден сразу.
  if (prefersReduced || !hasWAAPI) return;

  // ------------------------------------------------------------------
  // Утилиты
  // ------------------------------------------------------------------
  // Скрываем элемент до reveal inline-opacity (transform не трогаем —
  // у карточек на нём висит hover-transition). Само движение — через WAAPI.
  function hide(el) { el.style.opacity = '0'; }

  function reveal(el, delay, opts) {
    opts = opts || {};
    var y = opts.y == null ? 18 : opts.y;
    var anim = el.animate(
      [
        { opacity: 0, transform: 'translateY(' + y + 'px)' },
        { opacity: 1, transform: 'translateY(0)' }
      ],
      { duration: opts.duration || 560, delay: delay || 0, easing: EASE_OUT, fill: 'backwards' }
    );
    el.style.opacity = ''; // fill:backwards держит скрытым на время delay
    return anim;
  }

  // ------------------------------------------------------------------
  // 1. Hero: каскад на загрузке (eyebrow -> заголовок -> лид -> CTA -> trust -> визуал)
  // ------------------------------------------------------------------
  var hero = document.querySelector('[data-animate="hero"]');
  var heroFade = hero ? $$('[data-animate="fade-up"]', hero) : [];
  var heroTitle = hero ? hero.querySelector('[data-animate="split-text"]') : null;
  var heroVisual = hero ? hero.querySelector('[data-animate="parallax"]') : null;

  // ------------------------------------------------------------------
  // 2. split-text: заголовок раскрывается по словам (translateY + opacity)
  // ------------------------------------------------------------------
  function splitWords(el) {
    if (el.__split) return el.__split;
    var text = el.textContent.replace(/\s+/g, ' ').trim();
    el.setAttribute('aria-label', text);
    el.textContent = '';
    var words = text.split(' ').map(function (w, i, arr) {
      var s = document.createElement('span');
      s.setAttribute('aria-hidden', 'true');
      s.style.display = 'inline-block';
      s.style.opacity = '0';
      s.textContent = w;
      el.appendChild(s);
      if (i < arr.length - 1) el.appendChild(document.createTextNode(' '));
      return s;
    });
    el.__split = words;
    return words;
  }

  function playSplit(el, baseDelay) {
    var words = splitWords(el);
    words.forEach(function (w, i) {
      w.animate(
        [
          { opacity: 0, transform: 'translateY(0.45em)' },
          { opacity: 1, transform: 'translateY(0)' }
        ],
        { duration: 600, delay: baseDelay + Math.min(i, 10) * 45, easing: EASE_OUT, fill: 'backwards' }
      );
      w.style.opacity = '';
    });
  }

  // Подготовка hero (скрыть сразу, чтобы не мигало), запуск после загрузки шрифтов/кадра
  if (hero) {
    heroFade.forEach(hide);
    if (heroTitle) splitWords(heroTitle);
    if (heroVisual) hide(heroVisual);

    var startHero = function () {
      var d = 0;
      var eyebrow = heroFade[0];
      if (eyebrow) { reveal(eyebrow, d, { duration: 500 }); }
      d += 80;
      if (heroTitle) { playSplit(heroTitle, d); d += 260; }
      heroFade.slice(1).forEach(function (el) {
        reveal(el, d, { duration: 560 });
        d += 90;
      });
      if (heroVisual) {
        heroVisual.animate(
          [
            { opacity: 0, transform: 'translateY(28px)' },
            { opacity: 1, transform: 'translateY(0)' }
          ],
          { duration: 800, delay: 200, easing: EASE_OUT, fill: 'backwards' }
        );
        heroVisual.style.opacity = '';
      }
    };
    var go = function () { requestAnimationFrame(startHero); };
    if (document.fonts && document.fonts.ready) {
      // не ждём шрифты дольше 600ms, чтобы hero не задерживался
      var fired = false;
      var once = function () { if (!fired) { fired = true; go(); } };
      document.fonts.ready.then(once);
      setTimeout(once, 600);
    } else {
      go();
    }
  }

  // ------------------------------------------------------------------
  // 3. Scroll-reveal остальных data-animate (один раз, со stagger в пачке)
  // ------------------------------------------------------------------
  var inHero = function (el) { return hero && hero.contains(el); };

  var revealables = $$('[data-animate]').filter(function (el) {
    var type = el.getAttribute('data-animate');
    if (inHero(el)) return false;
    return type === 'fade-up' || type === 'card' || type === 'step' || type === 'stat' || type === 'split-text';
  });

  // Подготовка: скрыть заранее
  revealables.forEach(function (el) {
    if (el.getAttribute('data-animate') === 'split-text') splitWords(el);
    else hide(el);
  });

  function playReveal(el, delay) {
    var type = el.getAttribute('data-animate');
    if (type === 'split-text') return playSplit(el, delay);
    if (type === 'step') return reveal(el, delay, { y: 20, duration: 560 });
    if (type === 'stat') return reveal(el, delay, { y: 14, duration: 480 });
    if (type === 'card') return reveal(el, delay, { y: 24, duration: 600 });
    return reveal(el, delay, { y: 18, duration: 560 }); // fade-up
  }

  if (hasIO) {
    var revealIO = new IntersectionObserver(function (entries) {
      var batch = entries.filter(function (e) { return e.isIntersecting; });
      // порядок в DOM = порядок появления
      batch.sort(function (a, b) {
        return (a.target.compareDocumentPosition(b.target) & Node.DOCUMENT_POSITION_FOLLOWING) ? -1 : 1;
      });
      batch.forEach(function (entry, i) {
        revealIO.unobserve(entry.target);
        playReveal(entry.target, Math.min(i, 5) * 70); // stagger 70ms, потолок 350ms
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });

    revealables.forEach(function (el) { revealIO.observe(el); });
  } else {
    revealables.forEach(function (el) {
      el.style.opacity = '';
      if (el.__split) el.__split.forEach(function (w) { w.style.opacity = ''; });
    });
  }

  // ------------------------------------------------------------------
  // 4. Ненавязчивый parallax hero-визуала (translate3d, rAF, только пока hero в кадре)
  // ------------------------------------------------------------------
  if (heroVisual && hasIO) {
    var heroInView = true;
    var ticking = false;
    var SPEED = 0.07; // ~ 40px сдвига на высоту экрана
    var MAX = 60;

    var update = function () {
      ticking = false;
      if (!heroInView) return;
      var y = Math.min(window.scrollY * SPEED, MAX);
      heroVisual.style.transform = 'translate3d(0,' + (-y).toFixed(1) + 'px,0)';
    };
    var onScroll = function () {
      if (ticking || !heroInView) return;
      ticking = true;
      requestAnimationFrame(update);
    };
    new IntersectionObserver(function (entries) {
      heroInView = entries[0].isIntersecting;
      if (heroInView) onScroll();
    }).observe(hero);
    window.addEventListener('scroll', onScroll, { passive: true });
    update();
  }

  // ------------------------------------------------------------------
  // 5. Float: чипы плавно «дышат» (бесконечный ease-in-out, разные фазы)
  // ------------------------------------------------------------------
  $$('[data-animate="float"]').forEach(function (chip, i) {
    chip.animate(
      [
        { transform: 'translateY(0)' },
        { transform: 'translateY(' + (i % 2 ? 8 : -8) + 'px)' }
      ],
      {
        duration: 3600 + i * 700,
        delay: 900 + i * 400, // стартуют после появления hero
        direction: 'alternate',
        iterations: Infinity,
        easing: 'ease-in-out',
        fill: 'backwards'
      }
    );
  });

  // Остановка float, когда вкладка скрыта (экономия батареи)
  document.addEventListener('visibilitychange', function () {
    document.getAnimations().forEach(function (a) {
      var t = a.effect && a.effect.getTiming && a.effect.getTiming();
      if (t && t.iterations === Infinity) {
        if (document.hidden) a.pause(); else a.play();
      }
    });
  });

  // button / link: hover и press уже в styles.css (transition + :active), JS не нужен.
})();
