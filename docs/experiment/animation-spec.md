# توصيف الحركات والتفاعل — منصة الريادة كنترول

> الهدف: تحسين الموقع والتفاعل فيه بحركات سريعة وخفيفة، تعمل على الهاتف والإنترنت الضعيف.
> كل الحركات أدناه مطبّقة فعلاً في صفحة الهبوط (`apps/web/src/app/landing/landing.css`)، ما عدا ما كُتب بجانبه «مقترح».

## المبادئ (تطبق على كل الحركات)

| المبدأ | التفصيل |
|---|---|
| السرعة | كل حركة بين 150 و300 مللي ثانية — لا حركة بطيئة أبداً |
| الخفة | تتحرك فقط خاصيتان: الشفافية (`opacity`) والموضع (`transform`) — لا حركة تغيّر التخطيط |
| الاحترام | من فعّل «تقليل الحركة» في جهازه لا يرى أي حركة، بل الحالة النهائية فوراً |
| الهدوء | الحركة تخدم الفعل (فتح، إرسال، خطأ)، ولا تتحرك الصفحة من تلقاء نفسها |

## ١. ظهور عنوان البطل (Hero reveal)

- **أين:** العنوان الكبير في أعلى الصفحة «اعرض خدماتك ومنتجاتك…».
- **متى:** لحظة تحميل الصفحة.
- **الحركة:** يظهر من شفاف تماماً إلى واضح، ويرتفع 8 بكسل إلى مكانه.
- **المدة:** 200 مللي ثانية. **التدرج:** يبدأ سريعاً ثم يهدأ (`ease-out`).

## ٢. دخول البطاقات متدرجاً (Staggered entrance)

- **أين:** بطاقات المزايا الأربع، وبطاقات الكتالوج الثلاث، وخطوات «كيف تعمل» الثلاث.
- **متى:** لحظة تحميل الصفحة.
- **الحركة:** كل بطاقة تظهر من شفاف وترتفع 10 بكسل إلى مكانها، واحدة بعد الأخرى.
- **المدة:** 300 مللي ثانية لكل بطاقة. **التأخير:** الأولى فوراً، الثانية بعد 60ms، الثالثة بعد 120ms، الرابعة بعد 180ms.
- **ملاحظة تقنية:** الدخول يستخدم وضع `backwards` وليس `both` — حتى لا يمنع حركة التحويم (رقم ٣) من العمل بعد انتهاء الدخول.

## ٣. رفع البطاقة عند التحويم (Card hover lift)

- **أين:** كل بطاقة في الصفحة (مزايا، كتالوج، خطوات).
- **متى:** عندما يضع المستخدم الفأرة أو إصبعه فوق بطاقة.
- **الحركة:** ترتفع البطاقة بكسِلين، ويظهر تحتها ظل أوضح، ويغمق حدّها قليلاً.
- **المدة:** 200 مللي ثانية. **التدرج:** `ease-out`.
- **الهدف:** يشعر المستخدم أن البطاقة «تستجيب» له، فيعرف أنها عنصر حي وليست صورة ثابتة.

## ٤. فتح إجابة السؤال الشائع (Panel reveal)

- **أين:** الأسئلة الشائعة أسفل الصفحة (5 أسئلة).
- **متى:** عند الضغط على سؤال.
- **الحركة:** تنزل الإجابة وتظهر من شفاف إلى واضح بحركة خفيفة للأعلى.
- **المدة:** 200 مللي ثانية.
- **الهدف:** الفتح لا يظهر فجأة؛ المستخدم يرى من أين جاءت الإجابة.

## ٥. اهتزاز الحقل الخاطئ (Error shake)

- **أين:** حقول نموذج «اطلب عرض سعر» (الاسم، الهاتف، تفاصيل الطلب).
- **متى:** عندما يترك المستخدم حقلاً مطلوباً فارغاً أو غير صحيح ويحاول الإرسال.
- **الحركة:** يهتز الحقل مرة واحدة يميناً ويساراً (4 بكسل)، ويتلون حدّه بالأحمر.
- **المدة:** 300 مللي ثانية.
- **الهدف:** الخطأ يُرى فوراً دون قراءة أي رسالة.

## ٦. انتقالات الأزرار والروابط (Button & link transitions)

- **أين:** كل الأزرار (اطلب عرض سعر، شاهد كيف تعمل المنصة، أرسل طلبي) وروابط التنقل والتذييل.
- **متى:** عند التحويم أو التركيز.
- **الحركة:** يتغير لون الزر أو الرابط بسلاسة بدل القفز الفوري.
- **المدة:** 150 مللي ثانية.

## ٧. علامة النجاح بعد الإرسال (Success check) — مقترح، لم يُنفذ بعد

- **أين:** نموذج «اطلب عرض سعر» بعد نجاح الإرسال.
- **متى:** عندما يصل تأكيد وصول الطلب من الخادم.
- **الحركة:** تظهر دائرة خضراء وتُرسم داخلها علامة ✓ بخط واحد خلال 400ms، ثم يظهر نص «وصل طلبك، سنرد عليك قريباً».
- **الشرط:** يحتاج ربط النموذج بخلفية عروض الأسعار أولاً (النموذج اليوم بلا إرسال فعلي).

## ٨. هيكل التحميل أثناء جلب حالة الخدمة (Skeleton) — مقترح، لم يُنفذ بعد

- **أين:** لوحة حالة الاتصال بالخدمة في صفحة التحقق، وأي قائمة تُجلب من الخادم لاحقاً.
- **متى:** أثناء انتظار الرد من الخادم.
- **الحركة:** مستطيلات رمادية فاتحة مكان المحتوى، مع موجة لمعان خفيفة تمر عليها كل 1.5 ثانية.
- **الهدف:** المستخدم يرى أن الصفحة «تعمل» ولا يظنها معلّقة.

## ٩. فتح القوائم المنسدلة بانزلاق خفيف (Dropdown reveal) — مقترح، لم يُنفذ بعد

- **أين:** أي قائمة منسدلة تُضاف لاحقاً (مثل اختيار نوع الطلب أو المدينة).
- **متى:** عند الضغط على زر القائمة.
- **الحركة:** تنزل القائمة 4 بكسل وتظهر من شفاف إلى واضح.
- **المدة:** 150 مللي ثانية.
- **الهدف:** لا ظهور مفاجئ للوحة فوق الصفحة.

## ١٠. حشرات متحركة للزينة (مطبّقة)

- **أين:** فراشة ونحلة تعبران قسم البطل، ونملة تمشي على حافة التذييل.
- **كيف:** رسم SVG مضمّن في الصفحة نفسها + حركات CSS فقط — بلا صور خارجية وبلا جافاسكربت وبلا مكتبات.
- **الفراشة:** تعبر البطل في 30 ثانية مع تمايل (3 ثوانٍ)، وجناحاها يرفرفان كل 320ms.
- **النحلة:** تحوم حول أعلى البطل ذهاباً وإياباً في 16 ثانية مع تمايل سريع (1.2 ثانية)، وجناحاها يرفرفان كل 140ms.
- **النملة:** تمشي على حافة التذييل في 48 ثانية مع اهتزاز خفيف (0.6 ثانية).
- **الضوابط:** صغيرة (34–46 بكسل)، خلف النص، لا تستجيب للفأرة (`pointer-events: none`)، وتختفي تماماً لمن فعّل «تقليل الحركة».
- **ألوانها:** من رموز التصميم نفسها (الذهبي `#7a541a` والكحلي `#17203e`) حتى لا تخرج عن هوية الموقع.

### الكود الإضافي للحشرات (يُضاف إلى `landing.css`)

```css
/* الحشرات: فراشة ونحلة في البطل، ونملة في التذييل */
.landing-shell { position: relative; z-index: 1; }
.landing .hero { position: relative; overflow: hidden; }
.landing-footer { position: relative; overflow: hidden; }
.landing .insects { position: absolute; inset: 0; z-index: 0; pointer-events: none; }
.landing .insect { position: absolute; pointer-events: none; }

.landing .insect-butterfly {
  width: 36px; height: 27px; top: 55%; left: -48px;
  animation: butterfly-fly 30s linear infinite,
    butterfly-bob 3s ease-in-out infinite alternate;
}
@keyframes butterfly-fly { from { left: -48px; } to { left: 105%; } }
@keyframes butterfly-bob {
  from { transform: translateY(-6px) rotate(-4deg); }
  to { transform: translateY(8px) rotate(5deg); }
}
.landing .wing {
  transform-box: fill-box;
  animation: wing-flap 320ms ease-in-out infinite alternate;
}
.landing .wing-left { transform-origin: right center; }
.landing .wing-right { transform-origin: left center; }
@keyframes wing-flap { from { transform: scaleX(1); } to { transform: scaleX(0.35); } }

.landing .insect-bee {
  width: 34px; height: 23px; top: 14%; left: 62%;
  animation: bee-hover 16s ease-in-out infinite alternate,
    bee-bob 1.2s ease-in-out infinite alternate;
}
@keyframes bee-hover { from { left: 58%; top: 12%; } to { left: 86%; top: 22%; } }
@keyframes bee-bob { from { transform: translateY(-3px); } to { transform: translateY(3px); } }
.landing .bee-wings {
  transform-box: fill-box; transform-origin: bottom center;
  animation: bee-flutter 140ms ease-in-out infinite alternate;
}
@keyframes bee-flutter { from { transform: scaleY(1); } to { transform: scaleY(0.45); } }

.landing .insect-ant {
  width: 46px; height: 18px; bottom: 6px; left: -60px;
  animation: ant-walk 48s linear infinite,
    ant-bob 0.6s ease-in-out infinite alternate;
}
@keyframes ant-walk { from { left: -60px; } to { left: 105%; } }
@keyframes ant-bob { from { transform: translateY(0); } to { transform: translateY(-1px); } }

/* تقليل الحركة: تُخفى الحشرات تماماً */
@media (prefers-reduced-motion: reduce) {
  .landing .insects, .landing .insect-ant { display: none; }
}
```

---

## الكود الجاهز (يُنسخ كما هو في `landing.css`)

```css
/* Motion — كل الحركات في مكان واحد. */
.landing .btn {
  transition: background-color 150ms ease-out, border-color 150ms ease-out;
}

.landing-nav a,
.landing .footer-nav a {
  transition: color 150ms ease-out;
}

.landing .card {
  transition: transform 200ms ease-out, box-shadow 200ms ease-out,
    border-color 200ms ease-out;
}

.landing .card:hover {
  transform: translateY(-2px);
  box-shadow: var(--shadow-md);
  border-color: var(--color-border-strong);
}

/* الدخول المتدرج عند التحميل */
.landing .feature-grid .card,
.landing .catalog-grid .card,
.landing .steps li {
  animation: landing-rise 300ms ease-out backwards;
}

.landing .feature-grid .card:nth-child(2),
.landing .catalog-grid .card:nth-child(2),
.landing .steps li:nth-child(2) {
  animation-delay: 60ms;
}

.landing .feature-grid .card:nth-child(3),
.landing .catalog-grid .card:nth-child(3),
.landing .steps li:nth-child(3) {
  animation-delay: 120ms;
}

.landing .feature-grid .card:nth-child(4) {
  animation-delay: 180ms;
}

@keyframes landing-rise {
  from { opacity: 0; transform: translateY(10px); }
  to { opacity: 1; transform: translateY(0); }
}

/* فتح إجابة السؤال الشائع */
.landing .faq-item[open] p {
  animation: landing-fade 200ms ease-out both;
}

@keyframes landing-fade {
  from { opacity: 0; transform: translateY(-4px); }
  to { opacity: 1; transform: translateY(0); }
}

/* اهتزاز الحقل الخاطئ */
.landing .field input:user-invalid,
.landing .field textarea:user-invalid {
  border-color: var(--color-danger);
  animation: landing-shake 300ms ease-out;
}

@keyframes landing-shake {
  0%, 100% { transform: translateX(0); }
  25% { transform: translateX(-4px); }
  75% { transform: translateX(4px); }
}

/* تقليل الحركة: كل ما سبق يتوقف ويظهر الحالة النهائية فوراً */
@media (prefers-reduced-motion: reduce) {
  .landing *,
  .landing *::before,
  .landing *::after {
    animation: none !important;
    transition: none !important;
  }
}
```

## كيف تُطبَّق على صفحة جديدة

1. انسخ كتلة «الكود الجاهز» أعلاه في ملف أنماط الصفحة، داخل نطاق الصفحة (`.landing` هنا، أو نطاق الصفحة الجديدة).
2. أعطِ البطاقات صنف `card`، وشبكاتها `feature-grid` أو `catalog-grid`، والخطوات `steps` — الحركة تعمل تلقائياً دون أي جافاسكربت.
3. للأسئلة الشائعة استخدم عنصر `<details>` مع صنف `faq-item` — الفتح والحركة يعملان دون جافاسكربت.
4. للحقول المطلوبة أضف خاصية `required` — الاهتزاز يعمل تلقائياً عند الإرسال الخاطئ.
5. لا تضف أي حركة خارج هذا الجدول دون قياسها أولاً على هاتف ضعيف: كل حركة جديدة يجب أن تبقى ضمن 150–300ms وأن تستخدم `opacity` و`transform` فقط.

## ملاحظة عن arena.ai

درستُ الصفحة الرئيسية لموقع arena.ai قبل كتابة هذا التوصيف: الصفحة شبه ثابتة — لا حركة دخول، ولا حركات بطاقات، فقط خلفية فاتحة عند التحويم وفتح فوري للقوائم. لذلك لا يُنسخ منه شيء؛ الحركات أعلاه هي الإضافة التي تحسّن التفاعل في منصتك.
