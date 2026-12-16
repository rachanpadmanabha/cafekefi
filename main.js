/* Kefi, coming soon
 * One RAF driver (gsap.ticker) runs Lenis; ScrollTrigger reads Lenis' scroll.
 * Vanta FOG is the steam in the hero, destroyed when the hero leaves the screen.
 * Under prefers-reduced-motion nothing moves by itself and nothing stays hidden.
 */
(function () {
  'use strict';

  var root = document.documentElement;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  var hasGsap = typeof window.gsap !== 'undefined';

  function reveal() {
    clearTimeout(window.__kefiEnterTimer);
    root.classList.remove('js-enter');
  }

  var year = document.querySelector('[data-year]');
  if (year) year.textContent = String(new Date().getFullYear());

  /* ---------- Sign-up forms ----------
   * Set data-endpoint on each <form data-signup> to a form service that accepts POST
   * (Formspree: https://formspree.io/f/<id>, Basin, Getform, a Google Apps Script URL...).
   * Until then the form validates and says plainly that sign-ups are not switched on yet.
   */
  var EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

  document.querySelectorAll('[data-signup]').forEach(function (form) {
    var input = form.querySelector('input[type="email"]');
    var button = form.querySelector('button[type="submit"]');
    var label = button.querySelector('.btn__text');
    var msg = form.querySelector('.signup__msg');
    var idle = msg.textContent;
    var idleLabel = label.textContent;

    function say(text, tone) {
      msg.textContent = text;
      if (tone) msg.dataset.tone = tone; else delete msg.dataset.tone;
    }

    input.addEventListener('input', function () {
      if (input.getAttribute('aria-invalid') === 'true' && EMAIL.test(input.value.trim())) {
        input.removeAttribute('aria-invalid');
        say(idle);
      }
    });

    form.addEventListener('submit', function (event) {
      event.preventDefault();
      var value = input.value.trim();

      if (!value) {
        input.setAttribute('aria-invalid', 'true');
        say('Pop your email in so we can tell you the date', 'error');
        input.focus();
        return;
      }
      if (!EMAIL.test(value)) {
        input.setAttribute('aria-invalid', 'true');
        say('That email looks incomplete. Check it and try again', 'error');
        input.focus();
        return;
      }

      var endpoint = form.dataset.endpoint;
      if (!endpoint) {
        say('Sign-ups open in a few days. Come back soon?', 'error');
        return;
      }

      button.setAttribute('aria-busy', 'true');
      button.disabled = true;
      label.textContent = 'Sending';

      var data = new FormData(form);
      data.set('email', value);

      fetch(endpoint, { method: 'POST', body: data, headers: { Accept: 'application/json' } })
        .then(function (res) {
          if (!res.ok) throw new Error('HTTP ' + res.status);
          form.reset();
          say("Seat saved. We’ll write the week we open", 'ok');
        })
        .catch(function () {
          say("That didn’t go through. Check your connection and try again", 'error');
        })
        .then(function () {
          button.removeAttribute('aria-busy');
          button.disabled = false;
          label.textContent = idleLabel;
        });
    });
  });

  /* ---------- Nav: solid once the hero scrolls under it, hides on the way down, returns on the way up ---------- */
  var nav = document.querySelector('[data-nav]');
  var lastY = window.scrollY;
  function onScrollNav(y) {
    if (!nav) return;
    var solid = y > 24;
    nav.dataset.pastHero = y > window.innerHeight * 0.55 ? 'true' : 'false';
    var goingDown = y > lastY + 2;
    var goingUp = y < lastY - 2;
    if (y > window.innerHeight * 0.9 && goingDown) nav.dataset.state = 'hidden';
    else if (goingUp || !solid || y <= window.innerHeight * 0.9) nav.dataset.state = solid ? 'solid' : '';
    lastY = y;
  }
  onScrollNav(window.scrollY);

  /* No GSAP (CDN blocked) or reduced motion: show everything, keep native scroll, no fog */
  if (!hasGsap || reduce) {
    reveal();
    window.addEventListener('scroll', function () { onScrollNav(window.scrollY); }, { passive: true });
    return;
  }

  var gsap = window.gsap;
  var ScrollTrigger = window.ScrollTrigger;
  if (ScrollTrigger) gsap.registerPlugin(ScrollTrigger);

  /* ---------- Lenis, driven by the GSAP ticker ---------- */
  var lenis = null;
  if (typeof window.Lenis !== 'undefined') {
    lenis = new window.Lenis({
      duration: 1.15,
      easing: function (t) { return Math.min(1, 1.001 - Math.pow(2, -10 * t)); },
      smoothWheel: true,
      wheelMultiplier: 1,
      touchMultiplier: 1.5
    });
    if (ScrollTrigger) lenis.on('scroll', ScrollTrigger.update);
    lenis.on('scroll', function (e) { onScrollNav(e.scroll); });
    gsap.ticker.add(function (time) { lenis.raf(time * 1000); });
    gsap.ticker.lagSmoothing(0);

    document.querySelectorAll('a[href^="#"]').forEach(function (a) {
      a.addEventListener('click', function (e) {
        var href = a.getAttribute('href');
        if (!href || href === '#') return;
        var target = href === '#top' ? 0 : document.querySelector(href);
        if (target === null) return;
        e.preventDefault();
        var from = window.scrollY;
        var to = target === 0 ? 0 : target.getBoundingClientRect().top + from;
        var distance = Math.abs(to - from);
        lenis.scrollTo(target, {
          duration: Math.min(2, 0.8 + distance / 2400),
          easing: function (t) { return 1 - Math.pow(1 - t, 4); }
        });
        history.pushState(null, '', href);
        if (href === '#notify') {
          var field = document.getElementById('email-close');
          setTimeout(function () { field && field.focus({ preventScroll: true }); }, 900);
        }
      });
    });
  } else {
    window.addEventListener('scroll', function () { onScrollNav(window.scrollY); }, { passive: true });
  }

  /* ---------- Vanta FOG: the steam ---------- */
  var fogEl = document.getElementById('fog');
  var fog = null;
  function hex(name) {
    var v = getComputedStyle(root).getPropertyValue(name).trim().replace('#', '');
    return parseInt(v, 16);
  }
  function startFog() {
    if (fog || !fogEl || typeof window.VANTA === 'undefined' || !window.VANTA.FOG) return;
    try {
      fog = window.VANTA.FOG({
        el: fogEl,
        mouseControls: finePointer,
        touchControls: false,
        gyroControls: false,
        minHeight: 200,
        minWidth: 200,
        baseColor: hex('--fog-base'),
        lowlightColor: hex('--fog-low'),
        midtoneColor: hex('--fog-mid'),
        highlightColor: hex('--fog-high'),
        blurFactor: 0.62,
        speed: 0.9,
        zoom: 0.75
      });
      var canvas = fogEl.querySelector('canvas');
      if (canvas) {
        canvas.setAttribute('aria-hidden', 'true');
        gsap.fromTo(canvas, { opacity: 0 }, { opacity: 1, duration: 1.6, ease: 'power2.out' });
      }
    } catch (err) {
      fog = null; /* WebGL refused: the flat ground stays */
    }
  }
  function stopFog() {
    if (!fog) return;
    fog.destroy();
    fog = null;
  }
  if (fogEl && 'IntersectionObserver' in window) {
    new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) startFog(); else stopFog();
      });
    }, { threshold: 0 }).observe(fogEl.parentElement);
  } else {
    startFog();
  }
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) stopFog();
    else if (fogEl && fogEl.parentElement.getBoundingClientRect().bottom > 0) startFog();
  });

  /* ---------- Hero entrance, once on load ---------- */
  var heroLines = gsap.utils.toArray('[data-enter="title"] .line');
  var heroLede = document.querySelector('[data-enter="lede"]');
  var heroForm = document.querySelector('[data-enter="form"]');
  var heroShapes = gsap.utils.toArray('[data-enter="shape"]');

  /* y: 0 clears the px offset GSAP reads from the CSS pre-hide, so only yPercent moves the lines */
  gsap.set(heroLines, { y: 0, yPercent: 105 });
  gsap.set([heroLede, heroForm], { autoAlpha: 0, y: 16 });
  gsap.set(heroShapes, { autoAlpha: 0, scale: 0.86, y: 24 });
  reveal();

  gsap.timeline({ defaults: { ease: 'power4.out' }, delay: 0.15 })
    .to(heroShapes, { autoAlpha: 1, scale: 1, y: 0, duration: 0.9, stagger: 0.09, ease: 'back.out(1.5)' })
    .to(heroLines, { yPercent: 0, duration: 1.05, stagger: 0.12 }, 0.1)
    .to(heroLede, { autoAlpha: 1, y: 0, duration: 0.9 }, '-=0.7')
    .to(heroForm, { autoAlpha: 1, y: 0, duration: 0.9 }, '-=0.72');

  /* the shapes lean toward the pointer, a little each, like things on a table when someone sits down */
  var stage = document.querySelector('[data-mouse]');
  if (stage && finePointer) {
    var movers = heroShapes.map(function (el) {
      return {
        depth: Number(el.dataset.depth || 0.03),
        x: gsap.quickTo(el, 'x', { duration: 0.8, ease: 'power3.out' }),
        y: gsap.quickTo(el, 'y', { duration: 0.8, ease: 'power3.out' })
      };
    });
    var hero = stage.closest('.hero');
    hero.addEventListener('pointermove', function (e) {
      var r = stage.getBoundingClientRect();
      var dx = e.clientX - (r.left + r.width / 2);
      var dy = e.clientY - (r.top + r.height / 2);
      movers.forEach(function (m) { m.x(dx * m.depth); m.y(dy * m.depth); });
    });
    hero.addEventListener('pointerleave', function () {
      movers.forEach(function (m) { m.x(0); m.y(0); });
    });
  }

  if (!ScrollTrigger) return;

  /* ---------- The moment: on the just-tipsy-enough scale, the marker travels from sober and settles on Kefi ---------- */
  var scale = document.querySelector('[data-scale]');
  var marker = scale && scale.querySelector('[data-marker]');
  var kefiStop = scale && scale.querySelector('[data-kefi]');
  if (scale && marker && kefiStop && window.matchMedia('(min-width: 768px)').matches) {
    gsap.timeline({
      scrollTrigger: {
        trigger: scale,
        start: 'top 85%',
        end: 'top 35%',
        scrub: 1,
        invalidateOnRefresh: true
      }
    })
      .fromTo(marker,
        { x: function () { return -scale.querySelector('.scale__track').offsetWidth / 3; }, rotation: -8 },
        { x: 0, rotation: 0, ease: 'power2.inOut', duration: 1 })
      .fromTo(kefiStop, { y: 16 }, { y: 0, ease: 'back.out(2)', duration: 0.35 }, 0.7);
  }

  /* ---------- Second moment: the closing line lifts in, line by line, once ---------- */
  var liftLines = gsap.utils.toArray('[data-lift] .line');
  if (liftLines.length) {
    gsap.from(liftLines, {
      yPercent: 105,
      duration: 1.1,
      ease: 'power4.out',
      stagger: 0.12,
      scrollTrigger: { trigger: '[data-lift]', start: 'top 85%', once: true }
    });
  }

  window.addEventListener('load', function () { ScrollTrigger.refresh(); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { ScrollTrigger.refresh(); });
})();
