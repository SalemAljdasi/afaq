/* ==========================================================================
   مجموعة آفاق الرقمية v4 — طبقة الحركة (motion.js)
   التعديل النهائي: تأثيرات التمرير (بعد ملاحظة سالم: الستارة عند النقر
   «لا بأس بها» لكن التمرير لا يُظهر شيئًا).

   البحث أولًا (MotionSites skill + site-study + العرض الفاخر):
   - MotionSites scroll §1: ظهور عند الدخول 0.7s / y 30px، مرة واحدة،
     IO threshold .15 + rootMargin -10% («ليَرى القارئ حدوثه»).
   - MotionSites type §10 + مثال Orvante: المانيفستو يضيء كلمةً كلمةً
     (من 0.15 إلى 1) مع التمرير عبره، نافذة ['start 0.8','end 0.2'].
   - MotionSites type §13: العدّادات عند الدخول، 1500ms، IO threshold .25.
   - Transition as Scroll (Reel-1): التمرير نفسه يحرّك المشهد — البطل
     يتلاشى/يتقلص مع الابتعاد، شريط تقدّم، عناصر تنجرف بسرعات مختلفة.
   - العرض الفاخر: hero-inner y -70 + opacity .25 مع التمرير (scrub).

   تشخيص مشكلة v3 (صادق — أربعة أسباب):
   1) بطاقات المتجر/الباقات/العروض تولد visible أصلًا (app.js يرسمها
      هكذا) — فلا تتحرك أبدًا عند التمرير.
   2) كنسة التمرير كانت تُظهر العناصر قبل 500px من دخولها العرض —
      فالحركة تنتهي قبل أن يراها المستخدم.
   3) الظهور نفسه خافت جدًا (20px / 0.55s).
   4) لا شيء مرتبط بالتمرير إطلاقًا (بارالاكس البطل ±12px لا يُرى).

   ما تغيّر في v4:
   - البطاقات الشبكية تُعاد إلى وضع مخفي وتُراقَب بـ IO (MutationObserver
     يلتقط كل إعادة رسم من app.js — دون لمس app.js إطلاقًا).
   - الكنسة المُصلحة تُظهر فقط ما تم تجاوزه فوق العرض (r.bottom < 0).
   - الظهور 0.7s / 28px + تصغير 0.98، ورؤوس الأقسام بستارة clip.
   - المانيفستو يضيء مع التمرير (لا مرة واحدة).
   - البطل يتلاشى وينجرف ويتقلص مع الابتعاد؛ الشرائح تنجرف بسرعات مختلفة.
   - شريط تقدّم + زر العودة إلى الأعلى.
   - الستارة تبقى للنقر فقط — لا ستارة عند التمرير أبدًا (مزعجة).
   - لا GSAP ولا Three.js ولا أي مكتبة — فانيليا فقط.
   ========================================================================== */
(function () {
  'use strict';
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function clamp(v, a, b) { return Math.min(b, Math.max(a, v)); }
  function lerp(a, b, t) { return a + (b - a) * t; }

  /* ---------- 1) عدّادات الأرقام — عند الدخول إلى العرض (لا عند التحميل) ----------
     MotionSites type §13: easeOutCubic، IO threshold .25، مرة واحدة،
     المدة 1500ms + 80ms لكل رقم تالٍ، والتأخير 480ms + 90ms. */
  function initCounters() {
    try {
      var els = document.querySelectorAll('[data-count]');
      if (!els.length) return;
      var targets = [];
      els.forEach(function (el) { targets.push(parseInt(el.getAttribute('data-count'), 10) || 0); });
      function setFinal() { els.forEach(function (el, i) { el.textContent = targets[i]; }); }
      if (reduceMotion) { setFinal(); return; }
      /* مجموعة واحدة لكل صف إحصاءات (تتدرج معًا)؛ أي رقم منفرد مجموعته بنفسه */
      var groups = {};
      els.forEach(function (el, i) {
        var host = el.closest('.hero-stats');
        var key = host ? 'hero-stats' : ('solo-' + i);
        (groups[key] = groups[key] || []).push(i);
      });
      function runGroup(idxList) {
        idxList.forEach(function (i, j) {
          var el = els[i], target = targets[i];
          var dur = 1500 + j * 80, delay = 480 + j * 90;
          el.textContent = '0';
          setTimeout(function () {
            var t0 = null;
            function step(ts) {
              if (!t0) t0 = ts;
              var p = Math.min((ts - t0) / dur, 1);
              var e = 1 - Math.pow(1 - p, 3);
              el.textContent = Math.round(target * e);
              if (p < 1) requestAnimationFrame(step);
            }
            requestAnimationFrame(step);
          }, delay);
        });
      }
      if ('IntersectionObserver' in window) {
        Object.keys(groups).forEach(function (key) {
          var idxList = groups[key];
          var anchor = key === 'hero-stats' ? document.querySelector('.hero-stats') : els[idxList[0]];
          if (!anchor) return;
          var done = false;
          var io = new IntersectionObserver(function (en) {
            if (en[0].isIntersecting && !done) { done = true; runGroup(idxList); io.disconnect(); }
          }, { threshold: 0.25 });
          io.observe(anchor);
        });
      } else {
        runGroup(Object.keys(targets).map(function (k) { return +k; }));
      }
    } catch (e) { /* تجميلي فقط — لا يكسر الموقع */ }
  }

  /* ---------- 2) المانيفستو يضيء مع التمرير ----------
     MotionSites type §10 + Orvante: كل كلمة تبدأ عند 0.16 وتضيء إلى 1
     بينما يمر القارئ عبر الفقرة؛ نافذة التقدم من (أعلى العنصر عند 80% من
     العرض) إلى (أسفل العنصر عند 20%)، وحافة ناعمة من 3 كلمات تقريبًا. */
  var manifestoState = null;
  function initManifesto() {
    try {
      var el = document.getElementById('manifestoTitle');
      if (!el) return;
      var words = el.textContent.trim().split(/\s+/);
      el.innerHTML = words.map(function (w) { return '<span class="mw">' + w + '</span>'; }).join(' ');
      var spans = Array.prototype.slice.call(el.querySelectorAll('.mw'));
      if (reduceMotion) {
        spans.forEach(function (s) { s.style.opacity = '1'; });
        return;
      }
      manifestoState = { el: el, spans: spans, n: spans.length, last: -1 };
      updateManifesto();
    } catch (e) { /* تجميلي فقط */ }
  }
  function updateManifesto() {
    try {
      var st = manifestoState;
      if (!st) return;
      var r = st.el.getBoundingClientRect(), vh = window.innerHeight;
      if (r.bottom < -100 || r.top > vh + 100) return;
      var start = 0.8, end = 0.2;
      var p = clamp((start * vh - r.top) / ((start - end) * vh + r.height), 0, 1);
      if (Math.abs(p - st.last) < 0.0005) return;
      st.last = p;
      for (var i = 0; i < st.n; i++) {
        var a = i / st.n - 0.1, b = i / st.n + 0.05;
        var t = clamp((p - a) / (b - a), 0, 1);
        st.spans[i].style.opacity = (0.16 + 0.84 * t).toFixed(3);
      }
    } catch (e) { /* تجميلي فقط */ }
  }

  /* ---------- 3) بطاقات الشبكات (المتجر/الباقات/العروض): دخول عند التمرير ----------
     app.js يرسم البطاقات بوضع visible أصلًا — وهنا نعيدها مخفية (إلا ما
     كان داخل العرض أصلًا حتى لا يومض) ونراقبها بـ IO. MutationObserver
     يلتقط كل إعادة رسم (تحميل Supabase، تغيير فلتر) دون لمس app.js. */
  var gridIO = null;
  function initGridCardReveals() {
    try {
      if (reduceMotion) return; /* تبقى البطاقات ظاهرة كما هي */
      if (!('IntersectionObserver' in window)) return;
      gridIO = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (en.isIntersecting) { en.target.classList.add('visible'); gridIO.unobserve(en.target); }
        });
      }, { threshold: 0.15, rootMargin: '0px 0px -10% 0px' });
      function prepCard(card) {
        try {
          if (document.documentElement.classList.contains('reveal-fallback')) return;
          if (card.classList.contains('visible')) {
            var r = card.getBoundingClientRect();
            if (r.top < window.innerHeight && r.bottom > 0) return; /* داخل العرض: لا وميض */
            card.classList.remove('visible');
          }
          gridIO.observe(card);
        } catch (e) { /* تجميلي فقط */ }
      }
      ['packagesGrid', 'productsGrid', 'offersGrid'].forEach(function (id) {
        var g = document.getElementById(id);
        if (!g) return;
        g.querySelectorAll('.reveal').forEach(prepCard);
        if ('MutationObserver' in window) {
          new MutationObserver(function (muts) {
            muts.forEach(function (m) {
              Array.prototype.forEach.call(m.addedNodes, function (n) {
                if (n.nodeType !== 1) return;
                if (n.classList && n.classList.contains('reveal')) prepCard(n);
                if (n.querySelectorAll) n.querySelectorAll('.reveal').forEach(prepCard);
              });
            });
          }).observe(g, { childList: true });
        }
      });
    } catch (e) { /* تجميلي فقط */ }
  }

  /* ---------- 3ب) رؤوس الأقسام: الستارة تُرفع عند دخول القسم ----------
     ملاحظة تقنية (اكتُشفت بالاختبار): clip-path على العنصر نفسه يجعل
     IntersectionObserver يراه غير متقاطع أبدًا — فلا تُضاف .visible أبدًا
     ويبقى الرأس مخفيًا في حلقة مغلقة. الحل: نراقب القسم نفسه (غير
     المقصوص) ونضيف .visible إلى رأسه عند دخول القسم. */
  function initSectionHeadReveals() {
    try {
      if (!('IntersectionObserver' in window)) {
        document.querySelectorAll('.section-head.reveal').forEach(function (h) { h.classList.add('visible'); });
        return;
      }
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (!en.isIntersecting) return;
          var head = en.target.querySelector(':scope > .container > .section-head.reveal');
          if (head) head.classList.add('visible');
          io.unobserve(en.target);
        });
      }, { threshold: 0, rootMargin: '0px 0px -8% 0px' });
      document.querySelectorAll('main section.section').forEach(function (s) { io.observe(s); });
    } catch (e) { /* تجميلي فقط */ }
  }

  /* ---------- 4) حلقة تمرير موحّدة (rAF واحد لكل شيء) ----------
     مستمع تمرير واحد passive + requestAnimationFrame، وكل التأثيرات
     transform/opacity فقط. */

  var ticking = false;
  var heroSmooth = 0, heroSettled = true;
  var chipsCanTranslate = ('translate' in document.documentElement.style);
  var heroEls = null, progressEl = null, toTopBtn = null;

  function collectHeroEls() {
    if (heroEls) return heroEls;
    heroEls = {
      hero: document.querySelector('.hero'),
      inner: document.querySelector('.hero-inner'),
      visual: document.getElementById('heroVisual'),
      cue: document.querySelector('.hero-scroll'),
      chips: [
        document.querySelector('.hero-visual-chip.chip-1'),
        document.querySelector('.hero-visual-chip.chip-2'),
        document.querySelector('.hero-visual-chip.chip-3')
      ].filter(Boolean)
    };
    return heroEls;
  }

  /* البطل يتلاشى وينجرف ويتقلص مع الابتعاد عنه بالتمرير (Transition as
     Scroll) — تقدّم 0 عند أعلى الصفحة إلى 1 عند خروج البطل تمامًا،
     بتنعيم lerp 0.14 (MotionSites scroll §2). */
  function updateHero() {
    try {
      if (reduceMotion) { heroSettled = true; return; }
      var h = collectHeroEls();
      if (!h.hero || !h.inner) { heroSettled = true; return; }
      var r = h.hero.getBoundingClientRect(), vh = window.innerHeight;
      var target = 0;
      if (r.bottom <= 0) target = 1;
      else if (r.top < vh) target = clamp(-r.top / vh, 0, 1);
      heroSmooth = lerp(heroSmooth, target, 0.14);
      if (Math.abs(heroSmooth - target) < 0.004) { heroSmooth = target; heroSettled = true; }
      else heroSettled = false;
      var p = heroSmooth;
      h.inner.style.opacity = (1 - 0.88 * p).toFixed(3);
      h.inner.style.transform = 'translateY(' + (-48 * p).toFixed(1) + 'px)';
      if (h.visual) {
        h.visual.style.transform = 'scale(' + (1 - 0.12 * p).toFixed(4) + ')';
        h.visual.style.opacity = (1 - 0.75 * p).toFixed(3);
      }
      if (h.cue) h.cue.style.opacity = Math.max(0, 1 - p * 2.5).toFixed(3);
      /* الشرائح تنجرف بسرعات مختلفة (عمق خفيف) — خاصية translate المستقلة
         حتى لا تتعارض مع تحريك الطفو transform الموجود أصلًا عليها. */
      if (chipsCanTranslate) {
        var drifts = [-14, -30, -8];
        h.chips.forEach(function (chip, i) {
          chip.style.translate = '0 ' + (drifts[i % drifts.length] * p).toFixed(1) + 'px';
        });
      }
    } catch (e) { heroSettled = true; }
  }

  /* شريط تقدّم التمرير: scaleX فقط. */
  function updateProgress() {
    try {
      if (!progressEl) progressEl = document.getElementById('scrollProgress');
      if (!progressEl) return;
      var max = document.documentElement.scrollHeight - window.innerHeight;
      var p = max > 0 ? clamp(window.scrollY / max, 0, 1) : 0;
      progressEl.style.transform = 'scaleX(' + p.toFixed(4) + ')';
      progressEl.classList.toggle('on', window.scrollY > 40);
    } catch (e) { /* تجميلي فقط */ }
  }

  /* زر العودة إلى الأعلى: يظهر بعد 600px. */
  function updateToTop() {
    try {
      if (!toTopBtn) toTopBtn = document.getElementById('toTopBtn');
      if (!toTopBtn) return;
      toTopBtn.classList.toggle('show', window.scrollY > 600);
    } catch (e) { /* تجميلي فقط */ }
  }

  /* ---------- 4ب) كنس التمرير المُصلحة ----------
     v3 كانت تُظهر أي عنصر اقترب 500px قبل دخوله العرض — فتنتهي الحركة
     قبل أن يراها المستخدم. الآن: تُظهر فقط ما تم تجاوزه فوق العرض
     (r.bottom < 0) — أي ما قفز المستخدم فوقه دون أن يراه يدخل. */
  function sweepPassed() {
    try {
      var hidden = document.querySelectorAll('.reveal:not(.visible)');
      for (var i = 0; i < hidden.length; i++) {
        var r = hidden[i].getBoundingClientRect();
        if (r.bottom < 0) hidden[i].classList.add('visible');
      }
    } catch (e) { /* تجميلي فقط */ }
  }

  function frame() {
    ticking = false;
    updateHero();
    updateProgress();
    updateToTop();
    updateManifesto();
    sweepPassed();
    if (!heroSettled) requestFrame();
  }
  function requestFrame() { if (!ticking) { ticking = true; requestAnimationFrame(frame); } }
  function initScrollFX() {
    try {
      window.addEventListener('scroll', requestFrame, { passive: true });
      window.addEventListener('resize', requestFrame);
      window.addEventListener('load', function () { setTimeout(requestFrame, 300); });
      requestFrame();
      setTimeout(requestFrame, 600);
    } catch (e) { /* تجميلي فقط */ }
  }

  /* ---------- 5) زر العودة إلى الأعلى ---------- */
  function initBackToTop() {
    try {
      var btn = document.getElementById('toTopBtn');
      if (!btn) return;
      btn.addEventListener('click', function () {
        try { window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' }); }
        catch (e) { window.scrollTo(0, 0); }
      });
    } catch (e) { /* تجميلي فقط */ }
  }

  /* ---------- 6) ستارة انتقال سينمائية بين الأقسام (v3 — بلا تغيير) ----------
     اتجاه مختلف لكل قسم (لا يتكرر): الستارة تغطي، والصفحة تنساب،
     ثم تنكشف الستارة. transform/opacity فقط — لا تمنع النقر أبدًا.
     تبقى للنقر على القائمة فقط — لا ستارة عند التمرير أبدًا. */
  var WIPE_DIRS = { idea: 'lr', brands: 'rl', services: 'tb', packages: 'bt', store: 'diag-dr', offers: 'diag-dl', contact: 'iris' };
  var wiping = false;
  function navWipeTo(targetId) {
    try {
      var dir = WIPE_DIRS[targetId] || 'lr';
      var wipe = document.getElementById('pageWipe');
      var target = document.getElementById(targetId);
      if (!wipe || !target) return false;
      if (reduceMotion || wiping) return false;
      wiping = true;
      wipe.className = 'page-wipe wipe-in-' + dir;
      setTimeout(function () {
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
        wipe.className = 'page-wipe wipe-out-' + dir;
        setTimeout(function () { wipe.className = 'page-wipe'; wiping = false; }, 420);
      }, 300);
      return true;
    } catch (e) { wiping = false; return false; }
  }
  function initNavWipe() {
    try {
      var links = document.querySelectorAll('#mainNav a[href^="#"]');
      links.forEach(function (a) {
        a.addEventListener('click', function (e) {
          var id = (a.getAttribute('href') || '').slice(1);
          if (!id || !document.getElementById(id)) return;
          e.preventDefault();
          setActiveNavLink(a);
          if (!navWipeTo(id)) {
            var t = document.getElementById(id);
            if (t) t.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
          }
        });
      });
    } catch (e) { /* تجميلي فقط */ }
  }

  /* ---------- 7) مؤشر القائمة المنزلق (حبة تنساب بين الروابط) — v3 بلا تغيير ---------- */
  var activeNavLinkEl = null;
  function setActiveNavLink(a) {
    try {
      activeNavLinkEl = a || null;
      var ind = document.getElementById('navIndicator');
      var nav = document.getElementById('mainNav');
      if (!ind || !nav) return;
      document.querySelectorAll('#mainNav a').forEach(function (x) { x.classList.toggle('active-link', x === a); });
      if (!a || window.innerWidth <= 960) { ind.style.opacity = '0'; return; }
      var nr = nav.getBoundingClientRect(), lr = a.getBoundingClientRect();
      ind.style.left = (lr.left - nr.left) + 'px';
      ind.style.width = lr.width + 'px';
      ind.style.opacity = '1';
    } catch (e) { /* تجميلي فقط */ }
  }
  function initNavIndicator() {
    try {
      var map = {};
      document.querySelectorAll('#mainNav a[href^="#"]').forEach(function (a) {
        var id = (a.getAttribute('href') || '').slice(1);
        if (id) map[id] = a;
      });
      var sections = Object.keys(map).map(function (id) { return document.getElementById(id); }).filter(Boolean);
      if ('IntersectionObserver' in window && sections.length) {
        var io = new IntersectionObserver(function (entries) {
          entries.forEach(function (en) {
            if (en.isIntersecting) setActiveNavLink(map[en.target.id]);
          });
        }, { rootMargin: '-40% 0px -55% 0px' });
        sections.forEach(function (s) { io.observe(s); });
      }
      window.addEventListener('scroll', function () {
        if (window.scrollY < 80) setActiveNavLink(null);
      }, { passive: true });
      window.addEventListener('resize', function () { setActiveNavLink(activeNavLinkEl); });
    } catch (e) { /* تجميلي فقط */ }
  }

  initCounters();
  initManifesto();
  initGridCardReveals();
  initSectionHeadReveals();
  initScrollFX();
  initBackToTop();
  initNavWipe();
  initNavIndicator();
})();
