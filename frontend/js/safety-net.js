/* ==========================================================================
   مجموعة آفاق الرقمية — شبكة الأمان + حماية الإطار + معالجة أخطاء الصور
   --------------------------------------------------------------------------
   ملف خارجي صغير يُحمَّل في <head> قبل أي سكربت آخر، ليحل محل كتلة
   <script> المضمّنة السابقة — حتى تعمل سياسة أمان المحتوى (CSP) دون
   استثناء 'unsafe-inline'.
   لا يعتمد على أي مكتبة، ولا يرسل أي بيانات، ولا يغيّر أي سلوك ظاهر
   إلا في الحالات الثلاث الموثقة أدناه.
   ========================================================================== */
'use strict';
(function () {

  /* ---------- 1) حماية من الاحتواء في إطار (Clickjacking) ----------
     GitHub Pages لا يسمح بتعيين هيدرات استجابة، و frame-ancestors لا
     يعمل في CSP الوصفية — لذلك هذا هو البديل المتاح: إن فُتح الموقع
     داخل إطار موقع آخر، يخرج منه فورًا إلى نافذة كاملة.
     عند فتح الموقع مباشرة (الحالة الطبيعية) لا يفعل شيئًا إطلاقًا. */
  try {
    if (window.top !== window.self) {
      window.top.location = window.self.location;
    }
  } catch (e) { /* إن منع المتصفح الوصول، يبقى الموقع داخل الإطار — لا يكسر شيئًا */ }

  /* ---------- 2) شبكة أمان: إن فشل app.js في عرض المنتجات ----------
     (منقول حرفيًا من كتلة <script> المضمّنة السابقة في index.html)
     ملاحظة v4: الفحص يقتصر على فراغ شبكة المنتجات — فمع تأثيرات التمرير
     من الطبيعي ألا يكون أي عنصر ظاهرًا بعد 3 ثوانٍ إن لم يمرّر المستخدم
     بعد، فالفحص القديم (لا يوجد .reveal.visible) كان سيُفعّل خطأً ويقتل
     كل التأثيرات. */
  function appFailed() {
    var g = document.getElementById('productsGrid');
    return !g || g.children.length === 0;
  }
  function showAll() {
    if (appFailed()) { document.documentElement.classList.add('reveal-fallback'); }
  }
  window.addEventListener('load', function () { setTimeout(showAll, 3000); });
  setTimeout(showAll, 5000);

  /* ---------- 3) معالجة أخطاء تحميل الصور (بديل سمات onerror) ----------
     يحل محل سمات onerror المضمّنة في HTML المولّد من app.js و admin.js.
     يعمل بالتقاط أخطاء الصور (capture) على مستوى document، فيلتقط
     أيضًا الصور المُدرجة لاحقًا عبر innerHTML — دون أي سكربت مضمّن.
     السلوك مطابق تمامًا للسلوك السابق:
       data-img-fallback="unsplash" : جرّب صورة Unsplash الاحتياطية،
         وإن فشلت هي أيضًا أخفِ الصورة (أفضل من التكرار اللانهائي السابق).
       data-img-hide="display"     : أخفِ الصورة (display:none).
       data-img-hide="visibility"  : أخفِ الصورة مع بقاء مساحتها. */
  var UNSPLASH_FALLBACK = 'https://images.unsplash.com/photo-1441986300917-64674bd600d8?auto=format&fit=crop&w=800&q=80';
  document.addEventListener('error', function (e) {
    var t = e.target;
    if (!t || t.tagName !== 'IMG') return;
    if (t.getAttribute('data-img-fallback') === 'unsplash') {
      if (t.src !== UNSPLASH_FALLBACK) { t.src = UNSPLASH_FALLBACK; return; }
      t.style.display = 'none';
      return;
    }
    var hide = t.getAttribute('data-img-hide');
    if (hide === 'display') t.style.display = 'none';
    else if (hide === 'visibility') t.style.visibility = 'hidden';
  }, true);

})();
