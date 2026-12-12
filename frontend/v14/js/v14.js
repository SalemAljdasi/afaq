/* Afaq v14: chapter rail + calm hero tilt + fast-scroll reveal safety.
   Vanilla, transform/opacity only, rAF-throttled. No libraries. */
(function () {
  'use strict';
  var reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* Chapter rail */
  var chapters = [
    ['idea', 'فكرتنا'], ['brands', 'علاماتنا'], ['services', 'خدماتنا'],
    ['packages', 'الباقات'], ['store', 'المتجر'], ['offers', 'العروض'],
    ['contact', 'تواصل']
  ];
  var rail = document.createElement('nav');
  rail.className = 'v14-rail';
  rail.setAttribute('aria-label', 'فصول الصفحة');
  var links = {};
  chapters.forEach(function (c) {
    if (!document.getElementById(c[0])) return;
    var a = document.createElement('a');
    a.href = '#' + c[0];
    a.innerHTML = '<i></i><span></span>';
    a.querySelector('span').textContent = c[1];
    rail.appendChild(a);
    links[c[0]] = a;
  });
  document.body.appendChild(rail);
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        Object.keys(links).forEach(function (k) { links[k].classList.remove('active'); });
        if (links[e.target.id]) links[e.target.id].classList.add('active');
      });
    }, { rootMargin: '-38% 0px -55% 0px' });
    chapters.forEach(function (c) {
      var el = document.getElementById(c[0]);
      if (el) io.observe(el);
    });
  }

  /* Reveal safety: anything already above the fold appears instantly,
     so fast scrolling never leaves blank gaps behind. */
  function revealPast() {
    document.querySelectorAll('.reveal:not(.visible)').forEach(function (el) {
      if (el.getBoundingClientRect().bottom < innerHeight * 0.92) {
        el.style.transitionDelay = '0s';
        el.classList.add('visible');
      }
    });
  }
  addEventListener('load', revealPast);
  setInterval(revealPast, 700);
  var ticking = false;
  addEventListener('scroll', function () {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(function () { ticking = false; revealPast(); });
  }, { passive: true });

  /* Hero emblem tilt: desktop pointers only, gentle, rAF-throttled. */
  var visual = document.getElementById('heroVisual');
  var gem = visual && visual.querySelector('.hero-gem');
  if (visual && gem && !reduced && matchMedia('(hover:hover) and (pointer:fine)').matches) {
    var raf = 0, tx = 0, ty = 0;
    visual.addEventListener('pointermove', function (e) {
      var r = visual.getBoundingClientRect();
      tx = ((e.clientX - r.left) / r.width - 0.5) * 10;
      ty = -((e.clientY - r.top) / r.height - 0.5) * 8;
      if (!raf) raf = requestAnimationFrame(function () {
        raf = 0;
        gem.style.transform = 'rotateY(' + tx.toFixed(2) + 'deg) rotateX(' + ty.toFixed(2) + 'deg)';
      });
    });
    visual.addEventListener('pointerleave', function () {
      gem.style.transform = '';
    });
  }
})();
