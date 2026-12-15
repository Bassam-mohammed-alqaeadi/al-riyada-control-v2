# DOC-013 — Naming | معيار التسمية
- الإصدار: 0.3.0 | الحالة: draft | التاريخ: 2026-12-02
- الأسماء الحالية محفوظة. الأمثلة التالية اصطلاحات مقترحة وليست كيانات منفذة.

| العنصر | النمط | مثال |
|---|---|---|
| المستودع | kebab-case | al-riyada-control-v2 |
| المجال | DOM-NN ثابت | DOM-03 |
| متطلب ديناميكي | DYN-NNN | DYN-001 |
| متطلب أعمال | BR-NNN | BR-001 |
| متطلب غير وظيفي | NFR-NNN | NFR-001 |
| مخطط | DIA-NNN | DIA-001 |
| اختبار متطلب أعمال / غير وظيفي | AC-BR-NNN-NN / AC-NFR-NNN-NN | AC-BR-001-01 |
| وثيقة | DOC-NNN | DOC-020 |
| حوكمة مساندة | GOV-NN | GOV-01 |
| قرار | ADR-NNNN | ADR-0001 |
| معلم | MNN | M03 |
| مهمة | TASK-MNN-NNN | TASK-M03-001 |
| اختبار قبول | AC-DYN-NNN-NN | AC-DYN-001-01 |
| خطر/تعارض/تغيير | RISK-NNN / CON-NNN / CR-NNN | RISK-001 |
| فرع | type/mNN-short-slug | docs/m00-governance |
| commit | type(scope): imperative summary | docs(governance): define review gates |
| سجل إصدار | vMAJOR.MINOR.PATCH | v0.1.0 |
| React component | PascalCase | ProductTypeForm |
| React hooks | use + PascalCase | useProductType |
| TS functions/variables | camelCase | resolveSettings |
| PHP class | PascalCase | ProductType |
| PHP method | camelCase | resolveSettings |
| PostgreSQL table / column | plural snake_case / snake_case | product_types / product_type_id |
| API route | kebab-case plural nouns | /api/v1/product-types |
| JSON property | snake_case عبر API (مقترح ADR) | product_type_id |
| permission | domain.resource.action | catalog.product_type.create |
| event | domain.resource.past_tense.vN | catalog.product_type.created.v1 |
| config key | domain.module.key | catalog.product_type.default_status |
| translation key | domain.section.key | catalog.product_type.title |
| design token | category.role.variant | color.brand.primary |

## القواعد
IDs لا يعاد تخصيصها بعد الحذف/الاستبدال. أسماء الأعمال المعروضة قابلة للترجمة والتعديل؛ المفتاح المستقر لا يتغير معها. مفاتيح الحقول المخصصة machine keys فريدة ضمن namespace المخطط، ولا تستمد حصراً من العربية أو الاسم الظاهر. لا تستخدم اسم منتج مثل zarafan كاسم جدول أو وحدة أو محرك عام. حالات workflow لها رمز ثابت وlabel مترجم؛ حالات الطلب غير حالات الوثائق. ملكية المسميات المتداخلة تحدد في DOC-004. لا تضارب بين اسم URL وملكية البيانات.

## قاموس أولي
Product Type = نوع المنتج (مخطط وقدرات)؛ Category = تصنيف العرض؛ Attribute = خاصية؛ Attribute Set = مجموعة خصائص؛ Variant = متغير المنتج؛ SKU = رمز وحدة البيع؛ Service Type = نوع الخدمة؛ Workflow = سير العمل؛ Rule = قاعدة أعمال؛ Configuration = تهيئة؛ Settings = إعدادات؛ Capability = قدرة معتمدة؛ Domain = مجال أعمال؛ Channel = قناة؛ Branch = فرع المؤسسة، وGit Branch = فرع المستودع؛ Platform Studio = استوديو تخصيص المنصة؛ Control Plane = طبقة التهيئة والتحكم. لا تساوي العلامة التجارية الكيان القانوني. لا تساوي الوحدة البرمجية المجال بالضرورة.

## المراجعة
عند إدخال مفهوم جديد: ابحث في القاموس وسجل المجالات، عيّن مالكاً، اختر الاسم ومعرفه، حدّث العقود والوثائق والترجمات، وامنع التعارض. تغيير مفاتيح منشورة يتطلب توافقاً وترحيلاً وADR عند أثر معماري. لا تلزم أداة أو مكتبة بنمط غير قابل للتطبيق؛ وثّق الاستثناء. التفاصيل التقنية النهائية في DOC-006/008/009 بعد التحقق.

## لغة المستخدم
المفاتيح الإنجليزية الثابتة تبقى كما هي؛ أسماء الواجهات عربية مفهومة (المنتجات، الطلبات، العملاء، التخصيص، الإعدادات) لا اختصارات معمارية. لا إعادة تسمية DOM/DYN/M/DOC بسبب تجميع القائمة أو تأجيل قدرات. مصطلح طلب منتج product_inquiry يختلف عن commerce_order؛ طلب خدمة service_request، عرض سعر quote. لا تثبيت أسماء المحافظات أو العملة أو قنوات الدفع داخل منطق الأعمال؛ default قابل للتهيئة.

## تنظيم ملفات الواجهة والخلفية
ملفات ومجلدات React بصيغة kebab-case، أسماء المكونات PascalCase، hooks/functions camelCase. مجلدات Laravel للمجالات والفئات PascalCase وفق PSR-4؛ لا أسماء وحدات مكررة مع مالك آخر. مواقع الملفات في DOC-006 ودليل كل تطبيق. routes في app، ميزات في features، المكونات العامة لا تعتمد على مجال أعمال. لا مجلد فارغ لمجرد المعيار.
