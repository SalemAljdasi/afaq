/* ==========================================================================
   مجموعة آفاق الرقمية v2 — طبقة الحركة (motion.js)
   خفيفة وسريعة عمدًا (درس سالم من عرض MAISON LUMIÈRE: لا ثقل، لا تأخير):
   - لا GSAP ولا Three.js ولا أي مكتبة — فانيليا فقط (~4KB).
   - الظهور: IntersectionObserver + انتقالات CSS (0.55s / 20px) — لا يتأخر
     عن التمرير السريع أبدًا.
   - لحظتان مميزتان فقط: دخول البطل (CSS) + عدّادات الأرقام + إضاءة
     كلمات المانيفستو — كلها transform/opacity فقط.
   - لا تمسّ منطق التطبيق (app.js) إطلاقًا، وكل جزء محميّ بـ try/catch.
   ========================================================================== */
(function () {
  'use strict';
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- 1) عدّادات أرقام البطل (0.9s) ---------- */
  function initCounters() {
    try {
      var els = document.querySelectorAll('.stat strong[data-count]');
      if (!els.length) return;
      var targets = [];
      els.forEach(function (el) { targets.push(parseInt(el.getAttribute('data-count'), 10) || 0); });
      if (reduceMotion) {
        els.forEach(function (el, i) { el.textContent = targets[i]; });
        return;
      }
      var done = false;
      function run() {
        if (done) return; done = true;
        els.forEach(function (el, i) {
          var target = targets[i], t0 = null, dur = 900;
          function step(ts) {
            if (!t0) t0 = ts;
            var p = Math.min((ts - t0) / dur, 1);
            var e = 1 - Math.pow(1 - p, 3);
            el.textContent = Math.round(target * e);
            if (p < 1) requestAnimationFrame(step);
          }
          requestAnimationFrame(step);
        });
      }
      if ('IntersectionObserver' in window) {
        var stats = document.querySelector('.hero-stats');
        var io = new IntersectionObserver(function (en) {
          if (en[0].isIntersecting) { run(); io.disconnect(); }
        }, { threshold: 0.4 });
        io.observe(stats || els[0]);
      } else run();
    } catch (e) { /* تجميلي فقط — لا يكسر الموقع */ }
  }

  /* ---------- 2) المانيفستو: الكلمات تضيء بتدرّج سريع (0.05s بين الكلمات) ---------- */
  function initManifesto() {
    try {
      var el = document.getElementById('manifestoTitle');
      if (!el) return;
      var words = el.textContent.trim().split(/\s+/);
      el.innerHTML = words.map(function (w, i) {
        return '<span class="mw" style="transition-delay:' + (i * 0.05).toFixed(2) + 's">' + w + '</span>';
      }).join(' ');
      if (reduceMotion || !('IntersectionObserver' in window)) { el.classList.add('lit'); return; }
      var io = new IntersectionObserver(function (en) {
        if (en[0].isIntersecting) { el.classList.add('lit'); io.disconnect(); }
      }, { threshold: 0.15 });
      io.observe(el);
    } catch (e) { /* تجميلي فقط */ }
  }

  /* ---------- 2ب) كنس التمرير: لا يبقى أي محتوى مخفيًا بعد تمرير سريع ----------
     IntersectionObserver وحده يفوّت العناصر التي يقفز المستخدم فوقها دون
     أن تدخل نافذة العرض. هذه الكنسة تُظهر فورًا كل عنصر تم تجاوزه أو
     اقترب (500px) — فلا يظهر أي قسم متأخرًا مهما كان التمرير سريعًا. */
  function initRevealSweep() {
    try {
      var ticking = false;
      function sweep() {
        ticking = false;
        var vh = window.innerHeight;
        var hidden = document.querySelectorAll('.reveal:not(.visible)');
        for (var i = 0; i < hidden.length; i++) {
          var r = hidden[i].getBoundingClientRect();
          if (r.top < vh + 500 || r.bottom < 0) hidden[i].classList.add('visible');
        }
        var man = document.getElementById('manifestoTitle');
        if (man && !man.classList.contains('lit')) {
          var mr = man.getBoundingClientRect();
          if (mr.top < vh + 500 || mr.bottom < 0) man.classList.add('lit');
        }
      }
      function queue() { if (!ticking) { ticking = true; requestAnimationFrame(sweep); } }
      window.addEventListener('scroll', queue, { passive: true });
      window.addEventListener('load', function () { setTimeout(sweep, 300); });
      setTimeout(sweep, 600);
    } catch (e) { /* تجميلي فقط */ }
  }

  /* ---------- 3) بارالاكس خفيف للبطل فقط (transform فقط، ±12px) ---------- */
  function initParallax() {
    try {
      if (reduceMotion) return;
      var vis = document.getElementById('heroVisual');
      var hero = vis && vis.closest('.hero');
      if (!vis || !hero) return;
      var ticking = false;
      function update() {
        ticking = false;
        var r = hero.getBoundingClientRect();
        if (r.bottom < 0 || r.top > window.innerHeight) return;
        var y = Math.max(-12, Math.min(12, r.top * -0.04));
        vis.style.transform = 'translateY(' + y.toFixed(1) + 'px)';
      }
      window.addEventListener('scroll', function () {
        if (!ticking) { ticking = true; requestAnimationFrame(update); }
      }, { passive: true });
      update();
    } catch (e) { /* تجميلي فقط */ }
  }

  initCounters();
  initManifesto();
  initRevealSweep();
  initParallax();
})();
