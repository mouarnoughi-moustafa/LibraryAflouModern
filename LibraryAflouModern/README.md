# مكتبة المطالعة العمومية – ملحقة الشهيد شريط محمد – آفلو

موقع ويب احترافي وعصري لمكتبة المطالعة العمومية في آفلو، ولاية الأغواط، التابعة لوزارة الثقافة والفنون.

## ✨ الميزات الرئيسية

- **تصميم عصري (Modern UI/UX)**: أسلوب Modern Editorial & Bento Grid مع مساحات بيضاء مريحة
- **دعم RTL كامل**: خط IBM Plex Sans Arabic من Google Fonts
- **وضع ليلي/نهاري**: مع حفظ التفضيل في localStorage
- **فهرس كتب تفاعلي**: بحث فوري، تصفية بالتصنيف، نافذة منبثقة للتفاصيل
- **بطاقة قارئ رقمية**: نموذج تسجيل ينتج بطاقة عضوية قابلة للطباعة/الحفظ
- **أجندة ثقافية**: فعاليات قادمة مع إمكانية التسجيل
- **PWA جاهز**: Service Worker، Manifest، أيقونات، وضع عدم الاتصال
- **إمكانية وصول عالية**: ARIA، تركيز لوحة المفاتيح، تباين ألوان، prefers-reduced-motion
- **هيكل معياري (Modular)**: فصل HTML/CSS/JS/Data لسهولة الصيانة

## 📁 هيكل الملفات

```
LibraryAflouModern/
├── index.html              # الصفحة الرئيسية (HTML نظيف)
├── css/
│   └── style.css           # جميع الأنماط (43KB)
├── js/
│   └── app.js              # منطق التطبيق الرئيسي (38KB)
├── data/
│   ├── books.json          # بيانات الكتب (12 كتاب تجريبي)
│   └── events.json         # بيانات الفعاليات (3 فعاليات تجريبية)
├── icons/
│   ├── icon.svg            # الأيقونة الأساسية (SVG متجه)
│   └── generate-icons.html # أداة توليد PNG من SVG
├── manifest.json           # PWA Manifest
├── sw.js                   # Service Worker
├── offline.html            # صفحة عدم الاتصال
└── README.md               # هذا الملف
```

## 🔧 المرحلة 1: إصلاح المشاكل (مكتملة)

| # | المشكلة | الحل |
|---|----------|------|
| 1 | قسم الفهرس متداخل داخل الخدمات | فصل `#catalog` كقسم مستقل |
| 2 | تكرار `viewBox` في الأيقونة | تصحيح `viewBox="http://www.w3.org/2000/svg"` → `viewBox="0 0 24 24"` |
| 3 | التصفية بمفاتيح إنجليزية | أزرار الفلتر تستخدم الأسماء العربية مباشرة |
| 4 | عدم توحيد الحروف العربية | دالة `normalizeArabic()` توحد الهمزات، التاء المربوطة، الياء، تزيل التشكيل |
| 5 | زر "حفظ كصورة" لا يعمل | دالة `downloadCardAsImage()` مع fallback لملف نصي |
| 6 | الطباعة لا تُخرج البطاقة وحدها | `@media print` محسن يخفي كل شيء عدا البطاقة |
| 7 | روابط فارغة (#) | الشروط/الخصوصية → مودالات؛ الأجندة → `#agenda`؛ ساعات العمل → نصوص |
| 8 | الفعالية القادمة حسب التاريخ | تصفية `date >= today` وترتيب تصاعدي |
| 9 | سنة التذييل ثابتة | دالة `setCopyrightYear()` تضع السنة الحالية |

### إضافات المرحلة 1:
- قسم أجندة ثقافية كامل (`#agenda`) مع تسجيل حضور
- نوافذ مودال للشروط والخصوصية (محتوى تجريبي)
- رمز QR على بطاقة القارئ (Google Charts API)
- تحسينات إمكانية الوصول: Focus trap، Skip link، ARIA، `prefers-reduced-motion`، `prefers-contrast: high`
- SEO وبيانات منظمة: Meta tags، Open Graph، Twitter Cards، JSON-LD نوع `Library`
- PWA كامل: Manifest، SW بثلاث استراتيجيات، Offline page، أيقونات

## 🏗️ المرحلة 2: تحسين الأداء والتجربة (مكتملة)

### فصل الملفات (Modular Architecture)
| الملف | الحجم | الوصف |
|--------|-------|-------|
| `index.html` | 58KB | HTML نظيف مع references للـ CSS/JS |
| `css/style.css` | 43KB | جميع الأنماط مع CSS Custom Properties |
| `js/app.js` | 38KB | منطق التطبيق بـ ES6 Modules pattern |
| `data/books.json` | 7KB | 12 كتاب مع بيانات كاملة |
| `data/events.json` | 1KB | 3 فعاليات مع تواريخ وتفاصيل |

### تحسينات الأداء
- **Feather Icons مثبتة الإصدار**: `feather-icons@4.29.2` بدلاً من `unpkg.com/feather-icons` (أحدث)
- **تحميل البيانات غير المتزامن**: `fetch()` للـ JSON مع `Promise.all` متوازي
- **Debounce للبحث**: 150ms لتقليل عمليات الفلترة
- **إزالة الكود المكرر**: دوال مساعدة مركزية (`normalizeArabic`, `escapeHtml`, `formatEventDate`)
- **State Management مركزي**: كائن `state` واحد لإدارة الحالة

### تحسينات إمكانية الوصول (Accessibility)
- **Focus trap محسن** في جميع المودالات (Tab/Shift+Tab يدور داخل المودال)
- **ARIA labels شاملة** على جميع العناصر التفاعلية
- **Focus-visible مخصص** مع ألوان الثيم المتغيرة
- **Skip link** وظيفي في أعلى الصفحة
- **prefers-reduced-motion** يعطل جميع الانتقالات والرسوم المتحركة
- **prefers-contrast: high** يدعم الوضع عالي التباين
- **تنقل بلوحة المفاتيح** كامل لجميع المكونات التفاعلية

### تحسينات SEO والبيانات المنظمة
- **Meta tags**: description, keywords, author, theme-color
- **Open Graph**: og:title, og:description, og:image, og:url, og:locale
- **Twitter Cards**: summary_large_image
- **JSON-LD Structured Data**: نوع `Library` مع بيانات كاملة (العنوان، الهاتف، الإيميل، الإحداثيات، ساعات العمل، المنظمة الأم، الروابط الاجتماعية)

### دعم PWA محسن
- **manifest.json** مع shortcuts للفهرس، البطاقة، الأجندة
- **Service Worker** (sw.js) باستراتيجيات ثلاث:
  - Cache First: للأصول الثابتة (CSS, JS, صور, خطوط)
  - Stale While Revalidate: لصفحات HTML
  - Network First: لـ API (جاهز للمستقبل)
- **Background Sync** للنماذج (مسجل للحدث `membership-form`)
- **Push Notifications** جاهز (مع actions: فتح/إغلاق)
- **Periodic Background Sync** للأجندة (مسجل للحدث `update-agenda`)
- **Offline page** (`offline.html`) مع ميزات متاحة دون اتصال

## 🚀 كيفية التشغيل

```bash
# فتح مباشرة في المتصفح (بعض ميزات PWA تتطلب HTTPS أو localhost)
start index.html

# أو باستخدام خادم محلي (موصى به لـ PWA و fetch للـ JSON)
npx serve .
# أو
python -m http.server 8000
# ثم افتح http://localhost:8000
```

### توليد أيقونات PNG
افتح `icons/generate-icons.html` في المتصفح واضغط "توليد جميع الأحجام" ثم "تحميل الكل".

## 📋 بيانات تجريبية (تحتاج مراجعة)

جميع البيانات في `data/books.json` و `data/events.json` **تجريبية** وتحتاج مراجعة:
- عناوين الكتب، المؤلفين، دور النشر، ISBN
- تواريخ وأماكن الفعاليات
- معلومات الاتصال (الهاتف، الإيميل)
- النصوص القانونية (الشروط، الخصوصية) - تحتاج مراجعة قانونية وفق القانون الجزائري 18-07

## 🎨 الثيم والألوان (CSS Custom Properties)

```css
:root {
  --bg-primary: #F8FAFC;      /* عاجي دافئ */
  --accent-primary: #1E293B;  /* أزرق نيلي عميق */
  --accent-secondary: #0D9488; /* أخضر زمردي */
  --accent-amber: #D97706;    /* كهرماني دافئ */
  --radius-lg: 20px;          /* حواف دائرية ناعمة */
  --transition-normal: 250ms ease;
  --focus-ring: 0 0 0 3px rgba(13, 148, 136, 0.4);
}
```

## 📱 دعم المتصفحات

- Chrome/Edge 80+
- Firefox 75+
- Safari 14+
- يدعم PWA على Android و iOS (iOS 16.4+)

## 🔮 المراحل القادمة (مخطط)

| المرحلة | المحتوى |
|----------|---------|
| **المرحلة 3** | صفحة تفاصيل كتاب مستقلة • ترتيب وتقسيم الفهرس (pagination) • المفضلة • اقتراح شراء • أخبار • معرض صور • خريطة الموقع • FAQ • لغات إضافية (فرنسية، أمازيغية مع تبديل RTL/LTR) |
| **المرحلة 4** | Backend: قاعدة بيانات (PostgreSQL/MongoDB)، لوحة تحكم للموظفين مع JWT Auth، حماية بيانات وفق القانون الجزائري 18-07، API RESTful |

## 📄 الترخيص

مشروع تابع لوزارة الثقافة والفنون – الجزائر. جميع الحقوق محفوظة.

---

**تم تطويره بواسطة:** فريق التطوير التقني لمكتبة المطالعة العمومية – ملحقة الشهيد شريط محمد – آفلو  
**التاريخ:** 2025  
**الإصدار:** 2.0.0 (المرحلة 1 و 2 مكتملتان)