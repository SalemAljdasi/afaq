/* ============================================================================
   ملف الإعدادات الوحيد — مجموعة آفاق الرقمية
   ============================================================================
   هذا هو المكان الوحيد الذي تُضبط فيه قيم الاتصال.
   عند النشر: استبدل القيم أدناه بالقيم الحقيقية من لوحة Supabase
   (Project Settings ← API ← Project URL و anon public key)،
   ومن إعدادات واتساب العمل.

   ⚠️ لا تضع رموز دخول الشركاء هنا أبدًا — الرموز تُتحقق منها
   في الخادم (Supabase) فقط، ولا تظهر في أي ملف من ملفات الواجهة.
   ========================================================================== */

const CONFIG = {
  /* رابط مشروع Supabase — مثال: https://abcdefghijklm.supabase.co */
  SUPABASE_URL: 'https://ovixmqwkxrknjkpmcity.supabase.co',

  /* المفتاح العام (anon public key) من لوحة Supabase — مثال: eyJhbGciOi... */
  SUPABASE_ANON_KEY: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im92aXhtcXdreHJrbmprcG1jaXR5Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTY0NDQ1NDAsImV4cCI6MjExMjAyMDU0MH0.rgGPWVU9OHJmz3D1m22VOjktUOGuymIHFCG4tztniqc',

  /* رقم واتساب العمل للطلبات والتواصل.
     اكتبه بصيغة دولية بدون علامة + وافصل المجموعات بمسافات
     (يُبنى رابط wa.me تلقائيًا بحذف المسافات).
     مثال: '967 774 411 800' */
  WHATSAPP_NUMBER: '967 774 411 800',

  /* اسم الشركة كما يظهر في رسائل واتساب */
  COMPANY_NAME: 'مجموعة آفاق الرقمية',

  /* هل يعمل الموقع في وضع العرض التجريبي (بيانات احتياطية مضمّنة)
     عندما لا يكون Supabase مضبوطًا بعد؟ true = نعم */
  USE_FALLBACK: true
};
