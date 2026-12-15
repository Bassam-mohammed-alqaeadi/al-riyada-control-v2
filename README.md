# AL-RIYADA CONTROL — Dynamic Business Platform

منصة أعمال ديناميكية لشركة الريادة كنترول في اليمن، لإدارة الخدمات والمنتجات والطلبات والتجارة تدريجياً.

- الحالة: راجع سجل المعالم؛ M00 مغلق كنطاق تأسيسي؛ M01 وM02 وM03/M08 وM09 (معاينة الموقع العام) قيد التنفيذ. CI أخضر على المستودع الحالي (التشغيل 47225071181 على commit 8d32d01).
- الوثيقة المرجعية: [الخطة المؤسسية الموسعة](docs/PROJECT-BLUEPRINT.md).
- المعمارية المستهدفة: React + Next.js / Laravel API / PostgreSQL.
- المبدأ الحاكم: لا ترتبط المنصة بمنتج أو خدمة أو قطاع بعينه؛ يتم تكوين الأعمال من لوحة التحكم وفق ضوابط آمنة.

## المستودع
- هذا المستودع `al-riyada-control-v2` عام، بصيغة كائنات sha1، وترخيص ملكية خاصة ([LICENSE](LICENSE)، ADR-0013).
- نُقل إليه محتوى المستودع السابق `al-riyada-control` (صيغة sha256) كلقطة ملفات بدون سجل commits (ADR-0012). السجل السابق (85 commit) باقٍ في المستودع القديم.
- سير العمل في هذه المرحلة: فرع عمل واحد وPR #1 واحد بقرار المالك ([سياسة المستودع](docs/governance/REPOSITORY-POLICY.md)).

## الحوكمة والتوثيق
- [الخطة التنفيذية الموحدة GOV-08](docs/governance/EXECUTION-PLAN.md)
- [سجل التقدم والقبول GOV-09](docs/governance/PROGRESS.md)
- [إطار الحوكمة DOC-020](docs/governance/DOC-020-PROJECT-GOVERNANCE.md)
- [سجل الوثائق المرجعية](docs/governance/DOCUMENT-REGISTRY.md)
- [بوابات المعالم وحالة التنفيذ](docs/governance/MILESTONE-GATES.md)
- [تتبع المتطلبات](docs/governance/DOC-019-TRACEABILITY.md)
- [سجل القرارات](docs/governance/DOC-018-ADR.md)
- [سجل المخاطر والتعارضات](docs/governance/CONTROL-REGISTER.md)
- [مقابلة المالك DISC-001](docs/discovery/DISC-001-OWNER-INTERVIEW-2026-12-03.md)
- [دراسة المواقع المماثلة DISC-002](docs/discovery/DISC-002-PUBLIC-WEBSITE-BENCHMARK-2026-12-03.md)
- [شرح القرارات والوثائق للمالك BRIEF-001](docs/governance/BRIEF-001-OWNER-DECISION-BRIEF.md)

نطاق R1 خط أساس معتمد (DOC-003 1.0.0)؛ تفاصيل 1.1.0 مسودة من مقابلة المالك (CR-002). بقية الوثائق الهندسية تستكمل عند التنفيذ. اختبارات Windows السابقة موثقة في M01، وCI أخضر على المستودع الحالي.

## المعمارية والمخططات
- [سجل الوثائق الكامل DOC-001..020](docs/governance/DOCUMENT-REGISTRY.md)
- [سجل المجالات والملكية](docs/foundation/DOC-004-SYSTEM-REGISTRY.md)
- [المعمارية التقنية](docs/foundation/DOC-006-TECHNICAL-ARCHITECTURE.md) و[المعمارية الديناميكية](docs/foundation/DOC-007-DYNAMIC-ARCHITECTURE.md)
- [مخطط قاعدة البيانات](docs/foundation/DOC-008-DATABASE.md) و[فهرس المخططات](docs/foundation/DIAGRAM-INDEX.md)
- [نطاق الإصدارات](docs/foundation/DOC-003-SCOPE.md) و[خارطة التنفيذ](docs/foundation/DOC-017-ROADMAP.md)
- [تعليمات الوكلاء](AGENTS.md) و[حوكمة AI](docs/governance/AI-ENGINEERING-GOVERNANCE.md)
- [تقرير مراجعة M00](docs/foundation/M00-REVIEW.md)

## الإصدار الأول والسوق المحلي
الموقع والكتالوج الديناميكي والطلبات والعملاء وعروض الأسعار ولوحة إدارة واضحة؛ القدرات المتقدمة تضاف عند حاجة مثبتة. العربية والإنجليزية في الإطلاق الأول، الهاتف والاتصال الضعيف، التخصيص من لوحة التحكم، موافقات حسب الخطر. [نطاق R1](docs/foundation/DOC-003-SCOPE.md) · [مخططات R1](docs/foundation/R1-DIAGRAMS.md). لا ERP شامل أو SaaS أو بنية موزعة كشرط إطلاق. راجع سجل القرارات قبل إضافة تعقيد.

## البدء المحلي — M01
راجع [تقرير التأسيس البرمجي وتشغيل Windows](docs/implementation/M01-BOOTSTRAP.md). من جذر الفرع شغّل `./scripts/check-environment.ps1` ثم `./scripts/setup-local.ps1`. اضبط قاعدة PostgreSQL محلياً، وشغّل التطبيقين في طرفيتين ثم `./scripts/smoke-local.ps1`. لا ترفع `.env` أو `.env.local` أو كلمات المرور. تم التحقق من التشغيل المحلي على Windows وتوليد `composer.lock` و`package-lock.json`، وCI أخضر على المستودع الحالي. عقد API: [OpenAPI](contracts/openapi.yaml).

### لوحة التحكم (M03/M08)
لوحة التحكم مقسمة حسب وظيفة العمل بقرار المالك (ADR-0018): `/admin` الرئيسية، `/admin/sales` المبيعات، `/admin/customers` العملاء، `/admin/catalog` الكتالوج، `/admin/website` الموقع الإلكتروني، `/admin/team` الفريق، `/admin/activity` سجل النشاط، `/admin/operations` العمليات، `/admin/settings` الإعدادات. المسارات القديمة `/admin/products` و`/admin/services` و`/admin/requests` و`/admin/customization` تعيد التوجيه إلى الأقسام الجديدة. المالك يدخل المنتجات والخدمات بنفسه؛ لا توجد بيانات مسودة.

معاينة التصميم (الافتراضي) ببيانات محفوظة في المتصفح وبلا خادم؛ صدّر نسخة احتياطية من «الإعدادات ← البيانات» قبل مسح بيانات المتصفح. أما التجربة المحلية على قاعدة البيانات (`al_riyada_control_pilot` مع `IDENTITY_PILOT=true` في التطوير) فلم تُختبر بعد إعادة الهيكلة، ولا تُفعَّل للمالك قبل مراجعة عقد الخادم (ADR-0019) واعتماده اللوحة. خطوات التشغيل السابقة: قاعدة PostgreSQL باسم `al_riyada_control_pilot` مع نسخة احتياطية؛ في `apps/api/.env`: `APP_ENV=local`، `DB_DATABASE=al_riyada_control_pilot`، `IDENTITY_ENABLED=true`، ثم `php artisan migrate` و`php artisan identity:bootstrap --pilot` مرة واحدة عند غياب المالك؛ في `apps/web/.env.local`: `IDENTITY_PILOT=true`، ثم `php artisan serve --host=127.0.0.1 --port=8000` و`npm run dev`.

رفع الفيديوهات حتى 20 م.ب يحتاج `upload_max_filesize=25M` و`post_max_size=30M` في `php.ini`. التفاصيل والقيود: [M03/M08](docs/implementation/M03-M08-CATALOG-PILOT.md).

### الموقع العام (M09 — معاينة)
طلب المالك البحث عن مواقع مماثلة وتطوير الموقع العام، واختار شركات مكافحة الحشرات والخدمات البيئية مرجعاً (ADR-0020، [DISC-002](docs/discovery/DISC-002-PUBLIC-WEBSITE-BENCHMARK-2026-12-03.md)). في التطوير ومعاينة التصميم يفتح `/` الموقع العام: `/`، `/about`، `/products`، `/products/[category]`، `/services`، `/services/[category]`، `/bundles`، `/bundles/[category]`، `/item/[id]`، `/faq`، `/contact`، `/request`. الموقع يقرأ إعدادات وكتالوج المعاينة نفسها، ولا يعرض إلا ما حالته «منشور»، وطلب الزائر يُحفظ في مخزن المعاينة فيظهر في «المبيعات». محتوى المواد والضمان والأرقام والتقييمات يكتبه المالك من «الموقع الإلكتروني» في اللوحة، ولا يظهر القسم وهو فارغ. لا نشر ولا نطاق ولا فهرسة ولا ربط بالخادم قبل اعتماد المالك.

## نظام التصميم — M01
تم دمج نظام التصميم الأصلي الذي قدمه المالك، مع ألوان شعار الريادة كنترول وإزالة النظام الأولي السابق. [دليل الدمج](docs/implementation/M01-DESIGN-IMPORT.md) · [دليل الواجهة](apps/web/README.md) · [الهوية](design/brand/README.md). ملف القفل متزامن مع `package.json` (يتحقق منه `npm ci` في CI). في التطوير ومعاينة التصميم تفتح `/` الموقع العام؛ وفي بناء الإنتاج العادي تبقى `/` شاشة فحص الاتصال التي تقرأها اختبارات التشغيل، و`/readiness` مسارها الدائم. `/design-system` معرض المكونات أثناء التطوير فقط. لا إغلاق M01 بعد.

لوحة التحكم (`/admin`) لا تستخدم التصميم المستورد: لها نظام تصميم المشروع الخاص في `apps/web/src/features/panel` بقرار المالك (ADR-0016)، وتُعرض في بيئة العمل قبل ربط الخادم. أُعيدت هيكلتها لاحقاً في الجلسة نفسها بقرار المالك (ADR-0018). [DOC-010](docs/foundation/DOC-010-DESIGN-SYSTEM.md) · [ADR](docs/governance/DOC-018-ADR.md).
