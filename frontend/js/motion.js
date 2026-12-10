/* ==========================================================================
   مجموعة آفاق الرقمية v4 — طبقة الحركة (motion.js)
   التعديل النهائي: تأثيرات التمرير (بعد ملاحظة سالم: الستارة عند النقر
   «لا بأس بها» لكن التمرير لا يُظهر شيئًا).

   البحث أولًا (MotionSites skill + site-study + العرض الفاخر):
   - MotionSites scroll §1: ظهور عند الدخول 0.7s / y 30px، مرة واحدة،
     IO threshold .15 + rootMargin -10% («ليَرى القارئ حدوثه»).
   - MotionSites type §10 + مثال Orvante: المانيفستو يضيء كلمةً كلمةً
     (من 0.15 إلى 1) مع التمرير عبره، نافذة ['start 0.8','end 0.2'].
   - MotionSites type §13: العدّادات عند الدخول، 1100ms، IO threshold .25.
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

   ما تغيّر في تأثيرات v8 (التنقيح بعد ملاحظة سالم: «الموقع رائع، يحتاج
   فقط تعديلات في التأثيرات والانتقالات»):
   - لغة حركة واحدة: 4 منحنيات موحّدة (--ease-out/soft/spring/wipe) بدل
     5 منحنيات متناثرة؛ الظهور .6s/22px بدل .7s/28px؛ فجوة التدرج .07s.
   - بطاقات المتجر تميل ±4° مع المؤشر (§15 الجديد — الميل كان مهيّأً في
     CSS دون أي JS)؛ وترتفع -5px عند التحويم بخاصية translate المستقلة.
   - الطيران إلى السلة 850ms بدل 1150ms على سطح المكتب؛ العدّادات
     1100ms/240ms بدل 1500ms/480ms؛ الستارة .26s/.32s بدل .3s/.38s.
   - توهج الجوهرة «يتنفس» ببطء (transform فقط)؛ بطاقة الخدمة تتحرك
     بـ transform بدل padding؛ ولا will-change على كل زر.
   ========================================================================== */
(function () {
  'use strict';
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function clamp(v, a, b) { return Math.min(b, Math.max(a, v)); }
  function lerp(a, b, t) { return a + (b - a) * t; }

  /* ---------- 1) عدّادات الأرقام — عند الدخول إلى العرض (لا عند التحميل) ----------
     MotionSites type §13: easeOutCubic، IO threshold .25، مرة واحدة،
     المدة 1100ms + 60ms لكل رقم تالٍ، والتأخير 240ms + 60ms. (تأثيرات v8:
     كان 1500ms/80ms و480ms/90ms — العدّ كان متثاقلًا) */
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
          var dur = 1100 + j * 60, delay = 240 + j * 60;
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
     (r.bottom < 0) — أي ما قفز المستخدم فوقه دون أن يراه يدخل.
     v10 F6: القائمة تُخزَّن بدل الاستعلام الحي في كل إطار تمرير؛
     تُحدَّث عند تغيّر DOM (إعادة عرض البطاقات) وتُصفَّى ممن ظهر. */
  var pendingReveals = null;
  var pendingRefreshTimer = null;
  function refreshPendingReveals() {
    try { pendingReveals = Array.prototype.slice.call(document.querySelectorAll('.reveal:not(.visible)')); }
    catch (e) { pendingReveals = []; }
  }
  function sweepPassed() {
    try {
      if (!pendingReveals) refreshPendingReveals();
      if (!pendingReveals.length) return;
      var rest = [];
      for (var i = 0; i < pendingReveals.length; i++) {
        var el = pendingReveals[i];
        if (!el.isConnected || el.classList.contains('visible')) continue;
        var r = el.getBoundingClientRect();
        if (r.bottom < 0) el.classList.add('visible');
        else rest.push(el);
      }
      pendingReveals = rest;
    } catch (e) { /* تجميلي فقط */ }
  }
  function watchRevealDom() {
    try {
      if (!('MutationObserver' in window)) return;
      new MutationObserver(function () {
        clearTimeout(pendingRefreshTimer);
        pendingRefreshTimer = setTimeout(refreshPendingReveals, 120);
      }).observe(document.body, { childList: true, subtree: true });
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
      watchRevealDom(); /* v10 F6: تحديث قائمة الكنس عند إعادة العرض */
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
  /* [v9] تحديث هاش الرابط دون قفزة أو إدخال في السجل — حتى تعمل الروابط
     العميقة (#store…) والمشاركة، دون إطلاق معالج hashchange الخاص بـ #admin. */
  function setSectionHash(id) {
    try {
      if (window.history && history.replaceState && id) history.replaceState(null, '', '#' + id);
    } catch (e) { /* تجميلي فقط */ }
  }
  function navWipeTo(targetId) {
    try {
      var dir = WIPE_DIRS[targetId] || 'lr';
      var wipe = document.getElementById('pageWipe');
      var target = document.getElementById(targetId);
      if (!wipe || !target) return false;
      if (reduceMotion || wiping) return false;
      wiping = true;
      setSectionHash(targetId); /* [v9] */
      wipe.className = 'page-wipe wipe-in-' + dir;
      setTimeout(function () {
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
        wipe.className = 'page-wipe wipe-out-' + dir;
        setTimeout(function () { wipe.className = 'page-wipe'; wiping = false; }, 360);
      }, 240);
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
            if (t) { setSectionHash(id); /* [v9] */ t.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' }); }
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
            if (en.isIntersecting) { setActiveNavLink(map[en.target.id]); setActiveBottomNav(en.target.id); }
          });
        }, { rootMargin: '-40% 0px -55% 0px' });
        sections.forEach(function (s) { io.observe(s); });
      }
      window.addEventListener('scroll', function () {
        if (window.scrollY < 80) { setActiveNavLink(null); setActiveBottomNav('top'); }
      }, { passive: true });
      window.addEventListener('resize', function () { setActiveNavLink(activeNavLinkEl); });
    } catch (e) { /* تجميلي فقط */ }
  }

  /* ---------- 8) إغلاق قائمة الجوال (زر الإغلاق + الخلفية + Esc) — v6 ---------- */
  function initNavClose() {
    try {
      var nav = document.getElementById('mainNav'),
          btn = document.getElementById('menuBtn'),
          closeBtn = document.getElementById('navCloseBtn'),
          ov = document.getElementById('navOverlay');
      if (!nav) return;
      function closeNav() {
        nav.classList.remove('open');
        if (btn) btn.classList.remove('open');
        if (ov) ov.classList.remove('show');
        document.body.classList.remove('nav-open');
      }
      if (closeBtn) closeBtn.addEventListener('click', closeNav);
      if (ov) ov.addEventListener('click', closeNav);
      document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeNav(); });
      /* app.js يبدّل .open على القائمة — زامِن الخلفية وقفل التمرير معه */
      if (ov && 'MutationObserver' in window) {
        new MutationObserver(function () {
          var open = nav.classList.contains('open');
          ov.classList.toggle('show', open);
          document.body.classList.toggle('nav-open', open);
          if (btn) btn.setAttribute('aria-expanded', open ? 'true' : 'false');
        }).observe(nav, { attributes: true, attributeFilter: ['class'] });
      }
    } catch (e) { /* تجميلي فقط */ }
  }

  /* ---------- 9) موضع قائمة الجوال: انقلها خارج الترويسة على الجوال — v6 ---------- */
  /* الترويسة فيها backdrop-filter فيحوّلها إلى مرجع لموضع fixed، فينكسر
     الدرج (يتموضع نسبة للترويسة لا للشاشة، ويغطيه الـ overlay). بنقل القائمة
     إلى body على الجوال تصبح كدرج السلة تمامًا: نسبة للشاشة وفوق الخلفية. */
  function initMobileNavPlacement() {
    try {
      var nav = document.getElementById('mainNav'),
          headerInner = document.querySelector('.header-inner'),
          actions = document.querySelector('.header-actions'),
          main = document.getElementById('top');
      if (!nav || !headerInner || !actions || !main) return;
      function placeNav() {
        if (window.innerWidth <= 960) {
          if (nav.parentNode !== document.body) document.body.insertBefore(nav, main);
        } else {
          if (nav.parentNode !== headerInner) headerInner.insertBefore(nav, actions);
        }
      }
      placeNav();
      window.addEventListener('resize', placeNav);
    } catch (e) { /* تجميلي فقط */ }
  }

  /* ---------- 10) طيران المنتج إلى السلة (Fly-to-Cart) — v6 TOP 5 ----------
     CartGlide + FLIP (دليل الإبداع §1.4 + §5.1): نسخة من صورة المنتج تطير
     بقوس (5 نقاط WAAPI، 700ms جوال / 850ms سطح مكتب) إلى السلة، ثم نبضة
     السلة + قفزة العدّاد + توست بصح مرسومة (انظر initToastCheck).
     لا يمسّ منطق السلة إطلاقًا (app.js يضيف المنتج؛ هنا الإحساس فقط).
     حدّ أقصى 3 رحلات متزامنة؛ بطاقات العروض (بلا صورة) تنبض فقط. */
  var flyCount = 0;
  function pulseCart() {
    try {
      var cartBtn = document.getElementById('cartBtn');
      var cartCount = document.getElementById('cartCount');
      var badge = document.getElementById('bottomNavCartCount');
      if (cartBtn) { cartBtn.classList.remove('pulse'); void cartBtn.offsetWidth; cartBtn.classList.add('pulse'); }
      if (cartCount) { cartCount.classList.remove('pop'); void cartCount.offsetWidth; cartCount.classList.add('pop'); }
      if (badge) { badge.classList.remove('pop'); void badge.offsetWidth; badge.classList.add('pop'); }
    } catch (e) { /* تجميلي فقط */ }
  }
  function initFlyToCart() {
    try {
      var cartBtn = document.getElementById('cartBtn');
      if (!cartBtn) return;
      document.addEventListener('click', function (e) {
        try {
          var btn = e.target.closest ? e.target.closest('[data-add]') : null;
          if (!btn) return;
          if (reduceMotion) return; /* المحتوى يظهر دون حركة */
          var card = btn.closest('.product-card') || btn.closest('.offer-card');
          var img = card ? card.querySelector('.product-img img') : null;
          var source = (img && img.naturalWidth > 0) ? img : (card ? card.querySelector('.product-img') : null);
          var cr = cartBtn.getBoundingClientRect();
          if (!source || cr.width === 0) { pulseCart(); return; }
          if (flyCount >= 3) { pulseCart(); return; }
          var sr = source.getBoundingClientRect();
          if (sr.width === 0 || sr.top > window.innerHeight || sr.bottom < 0) { pulseCart(); return; }
          var dx = (cr.left + cr.width / 2) - (sr.left + sr.width / 2);
          var dy = (cr.top + cr.height / 2) - (sr.top + sr.height / 2);
          var mobile = window.innerWidth <= 960;
          var lift = mobile ? 90 : 140;
          var dur = mobile ? 700 : 850; // v8: سطح المكتب 850ms بدل 1150ms
          var clone = document.createElement('div');
          clone.className = 'fly-clone';
          clone.setAttribute('aria-hidden', 'true');
          clone.style.left = sr.left + 'px';
          clone.style.top = sr.top + 'px';
          clone.style.width = sr.width + 'px';
          clone.style.height = sr.height + 'px';
          var inner = source.cloneNode(true);
          inner.removeAttribute('id');
          clone.appendChild(inner);
          document.body.appendChild(clone);
          flyCount++;
          var anim = clone.animate([
            { transform: 'translate(0px, 0px) scale(1) rotate(0deg)', opacity: 1, offset: 0 },
            { transform: 'translate(' + (dx * 0.30) + 'px,' + (dy * 0.30 - lift) + 'px) scale(1.05) rotate(-5deg)', opacity: 1, offset: 0.30 },
            { transform: 'translate(' + (dx * 0.60) + 'px,' + (dy * 0.65 - lift * 0.5) + 'px) scale(0.92) rotate(7deg)', opacity: 1, offset: 0.60 },
            { transform: 'translate(' + (dx * 0.85) + 'px,' + (dy * 0.92) + 'px) scale(0.62) rotate(13deg)', opacity: 1, offset: 0.85 },
            { transform: 'translate(' + dx + 'px,' + dy + 'px) scale(0.2) rotate(20deg)', opacity: 0, offset: 1 }
          ], { duration: dur, easing: 'cubic-bezier(.22,1,.36,1)', fill: 'forwards' });
          var doneCalled = false;
          function done() {
            if (doneCalled) return; doneCalled = true;
            try { clone.remove(); } catch (err) {}
            flyCount = Math.max(0, flyCount - 1); pulseCart();
          }
          if (anim && anim.finished) anim.finished.then(done).catch(done);
          setTimeout(done, dur + 150); /* شبكة أمان: إزالة حتمية حتى لو تعطّل الوعد */
        } catch (e) { /* تجميلي فقط */ }
      });
    } catch (e) { /* تجميلي فقط */ }
  }

  /* ---------- 11) الشريط السفلي الزجاجي للجوال — v6 TOP 5 ----------
     NovaNav + MagnetNav + زجاج سائل (دليل الإبداع §1.2/1.3/1.13/1.14 + §5.2):
     مؤشر منزلق واحد (translateX فقط) + نقطة خوخية متوهجة + شارة عدّاد
     السلة + بقعة ضوء تتبع الإصبع. النقر يستخدم ستارة التنقل نفسها. */
  var BNAV_MAP = { top: 'home', idea: 'home', brands: 'home', journey: 'home', services: 'home', packages: 'store', store: 'store', offers: 'offers', contact: 'contact' };
  var bnavActiveKey = 'home';
  function positionBottomNavIndicator() {
    try {
      var nav = document.getElementById('bottomNav'), ind = document.getElementById('bottomNavIndicator');
      if (!nav || !ind) return;
      if (window.innerWidth > 960) { ind.style.opacity = '0'; return; }
      var item = nav.querySelector('.bottomnav-item[data-bnav="' + bnavActiveKey + '"]');
      if (!item) return;
      var nr = nav.getBoundingClientRect(), ir = item.getBoundingClientRect();
      ind.style.width = ir.width + 'px';
      ind.style.transform = 'translateX(' + (ir.left - nr.left) + 'px)';
      ind.style.opacity = '1';
    } catch (e) { /* تجميلي فقط */ }
  }
  function setActiveBottomNav(sectionId) {
    try {
      var key = BNAV_MAP[sectionId] || 'home';
      if (key === bnavActiveKey) { positionBottomNavIndicator(); return; }
      bnavActiveKey = key;
      var nav = document.getElementById('bottomNav');
      if (!nav) return;
      nav.querySelectorAll('.bottomnav-item').forEach(function (it) {
        it.classList.toggle('active', it.getAttribute('data-bnav') === key);
      });
      positionBottomNavIndicator();
    } catch (e) { /* تجميلي فقط */ }
  }
  function initBottomNav() {
    try {
      var nav = document.getElementById('bottomNav');
      if (!nav) return;
      nav.querySelectorAll('a[href^="#"]').forEach(function (a) {
        a.addEventListener('click', function (e) {
          var id = (a.getAttribute('href') || '').slice(1);
          if (!id || !document.getElementById(id)) return;
          e.preventDefault();
          setActiveBottomNav(id);
          if (!navWipeTo(id)) {
            var t = document.getElementById(id);
            if (t) { setSectionHash(id); /* [v9] */ t.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' }); }
          }
        });
      });
      /* بقعة ضوء تتبع الإصبع (لمسة Code XR) — transform فقط */
      var spot = document.getElementById('bottomNavSpot');
      if (spot) {
        nav.addEventListener('pointermove', function (e) {
          try {
            var r = nav.getBoundingClientRect();
            spot.style.transform = 'translate(' + (e.clientX - r.left - 55) + 'px,' + (e.clientY - r.top - 55) + 'px)';
            spot.style.opacity = '0.9';
          } catch (err) { /* تجميلي فقط */ }
        });
        nav.addEventListener('pointerleave', function () { spot.style.opacity = '0'; });
      }
      /* شارة عدّاد السلة — مرآة #cartCount (لا نلمس app.js) */
      var badge = document.getElementById('bottomNavCartCount');
      var countEl = document.getElementById('cartCount');
      function syncBadge() {
        try {
          if (!badge || !countEl) return;
          var n = parseInt(countEl.textContent, 10) || 0;
          badge.textContent = String(n);
          badge.hidden = n <= 0;
        } catch (e) { /* تجميلي فقط */ }
      }
      syncBadge();
      if (countEl && 'MutationObserver' in window) {
        new MutationObserver(syncBadge).observe(countEl, { childList: true, characterData: true, subtree: true });
      }
      if (window.innerWidth <= 960 && !reduceMotion) nav.classList.add('bnav-enter');
      window.addEventListener('resize', positionBottomNavIndicator);
      window.addEventListener('load', function () { setTimeout(positionBottomNavIndicator, 350); });
      setTimeout(positionBottomNavIndicator, 300);
    } catch (e) { /* تجميلي فقط */ }
  }

  /* ---------- 12) الصح تُرسم في التوست — v6 TOP 5 ----------
     WaveDownload/BellNova (§1.11): app.js يكتب نص التوست عبر textContent
     (فلا نحقن فيه مباشرة) — نراقبه بـ MutationObserver ونُلحق SVG الصح
     عند توستي النجاح («أُضيف…» و«تم نسخ…»)؛ يُرسم بـ stroke-dashoffset. */
  var CHECK_SVG = '<svg class="toast-check" viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="#fdba74" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  function initToastCheck() {
    try {
      var t = document.getElementById('toast');
      if (!t || !('MutationObserver' in window)) return;
      new MutationObserver(function () {
        try {
          if (!t.classList.contains('show')) return;
          var msg = (t.textContent || '').trim();
          if (msg.indexOf('أُضيف') !== 0 && msg.indexOf('تم نسخ') !== 0) return;
          if (t.querySelector('.toast-check')) return;
          t.insertAdjacentHTML('beforeend', CHECK_SVG);
        } catch (e) { /* تجميلي فقط */ }
      }).observe(t, { attributes: true, attributeFilter: ['class'], childList: true, characterData: true, subtree: true });
    } catch (e) { /* تجميلي فقط */ }
  }

  /* ---------- 13) CopyFlip — زر «نسخ رقم الواتساب» — v6 TOP 5 ----------
     CopyFlip حرفيًا (§1.6): الأيقونة تخرج بـ rotateX(90deg)، والصح تدخل
     بـ flipCheck (ارتداد) + وميض يمسح الزر + تبديل النص، وإعادة ضبط
     بعد 1600ms. الزر نص فقط في app.js — نحقن الأيقونتين من هنا.
     ملاحظة صادقة: app.js يغلق مختار الواتساب فور النسخ، فالقلبة تُرى
     لمحة أثناء تلاشي النافذة؛ التأكيد المرئي الأساسي هو توست «تم نسخ…»
     بصحه المرسومة (initToastCheck). */
  function initCopyFlip() {
    try {
      var btn = document.getElementById('waCopyNumber');
      if (!btn) return;
      var label = (btn.textContent || '').trim() || 'نسخ رقم الواتساب';
      btn.innerHTML = '<span class="copyflip-icons" aria-hidden="true">' +
        '<svg class="copyflip-copy" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>' +
        '<svg class="copyflip-check" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="#fdba74" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>' +
        '</span><span class="copyflip-text">' + label + '</span>';
      var textEl = btn.querySelector('.copyflip-text');
      var resetTimer = null;
      btn.addEventListener('click', function () {
        try {
          if (!reduceMotion) {
            btn.classList.remove('copied'); void btn.offsetWidth;
            btn.classList.add('copied');
          }
          if (textEl) textEl.textContent = 'تم النسخ';
          clearTimeout(resetTimer);
          resetTimer = setTimeout(function () {
            btn.classList.remove('copied');
            if (textEl) textEl.textContent = label;
          }, 1600);
        } catch (e) { /* تجميلي فقط */ }
      });
    } catch (e) { /* تجميلي فقط */ }
  }

  /* ---------- 14) الأزرار القابلة للمس: اهتزاز 8ms عند الضغط — v6 TOP 5 ----------
     السطح القابل للمس (§2.4): الضغطة 6px نفسها في CSS (:active)؛ هنا
     الاهتزاز اللمسي فقط، على أزرار السلة/واتساب حصرًا. */
  function initTouchable() {
    try {
      if (!('vibrate' in navigator)) return;
      document.addEventListener('click', function (e) {
        try {
          var t = e.target.closest ? e.target.closest('[data-add],[data-wa-order],#waChooseNormal,#waChooseBusiness,#waCopyNumber,#checkoutBtn') : null;
          if (t) { try { navigator.vibrate(8); } catch (err) {} }
        } catch (e2) { /* تجميلي فقط */ }
      });
    } catch (e) { /* تجميلي فقط */ }
  }

  /* ---------- 15) ميل بطاقات المتجر مع المؤشر (تأثيرات v8 — اللحظة المميزة) ----------
     بطاقة المتجر كانت الوحيدة بلا «واو»: CSS كان يهيّئ لها perspective
     وpreserve-3d وwill-change لكن لم يكن يوجد أي JS يميلها. الآن تميل
     البطاقة ±4 درجات نحو المؤشر — transform فقط، بانتقال .12s من صنف
     .tilting في CSS (لا .6s انتقال الدخول، وإلا تأخر الميل عن المؤشر).
     سطح مكتب فقط (pointer:fine + hover:hover)، وبلا reduced-motion،
     وفقط للبطاقات الظاهرة (.visible) حتى لا يتعارض مع دخول reveal.
     لا يلمس النقر أو السلة أو أي منطق — إحساس فقط. */
  function initCardTilt() {
    try {
      if (reduceMotion) return;
      if (!window.matchMedia || !window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
      var grid = document.getElementById('productsGrid');
      if (!grid) return;
      var current = null, rafId = 0, lastEvt = null;
      function applyTilt() {
        rafId = 0;
        if (!current || !lastEvt) return;
        var r = current.getBoundingClientRect();
        if (!r.width || !r.height) return;
        var rx = (lastEvt.clientX - r.left) / r.width - 0.5;
        var ry = (lastEvt.clientY - r.top) / r.height - 0.5;
        var rotY = (rx * 8).toFixed(2), rotX = (-ry * 8).toFixed(2);
        current.classList.add('tilting');
        current.style.transform = 'perspective(900px) rotateX(' + rotX + 'deg) rotateY(' + rotY + 'deg)';
      }
      function resetCard(card) {
        if (!card) return;
        card.style.transform = '';
        /* يبقى صنف .tilting 160ms ليعود الميل بانتقال .12s السريع،
           ثم يُزال فيعود انتقال الدخول .6s العادي */
        setTimeout(function () { card.classList.remove('tilting'); }, 160);
      }
      grid.addEventListener('pointermove', function (e) {
        try {
          var card = e.target && e.target.closest ? e.target.closest('.product-card') : null;
          if (!card || !card.classList.contains('visible')) { if (current && card !== current) { resetCard(current); current = null; } return; }
          if (card !== current) { if (current) resetCard(current); current = card; }
          lastEvt = e;
          if (!rafId) rafId = requestAnimationFrame(applyTilt);
        } catch (err) { /* تجميلي فقط */ }
      });
      grid.addEventListener('pointerleave', function () {
        if (current) { resetCard(current); current = null; }
      });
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
  initNavClose();
  initMobileNavPlacement();
  initFlyToCart();
  initBottomNav();
  initToastCheck();
  initCopyFlip();
  initTouchable();
  initCardTilt();
})();
