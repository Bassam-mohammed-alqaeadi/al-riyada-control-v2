# AL-RIYADA CONTROL — Dynamic Business Platform

منصة أعمال ديناميكية لشركة الريادة كنترول في اليمن، لإدارة الخدمات والمنتجات والطلبات والتجارة تدريجياً.

- الحالة: راجع سجل المعالم؛ M00 مغلق كنطاق تأسيسي؛ M01 قيد التنفيذ. تم التحقق من التشغيل المحلي في 7285b03؛ إعادة اختبار التحديث التصميمي الحالي مطلوبة.
- الوثيقة المرجعية: [الخطة المؤسسية الموسعة](docs/PROJECT-BLUEPRINT.md).
- المعمارية المستهدفة: React + Next.js / Laravel API / PostgreSQL.
- المبدأ الحاكم: لا ترتبط المنصة بمنتج أو خدمة أو قطاع بعينه؛ يتم تكوين الأعمال من لوحة التحكم وفق ضوابط آمنة.

## الحوكمة والتوثيق
- [إطار الحوكمة DOC-020](docs/governance/DOC-020-PROJECT-GOVERNANCE.md)
- [سجل الوثائق المرجعية](docs/governance/DOCUMENT-REGISTRY.md)
- [بوابات المعالم وحالة التنفيذ](docs/governance/MILESTONE-GATES.md)
- [تتبع المتطلبات](docs/governance/DOC-019-TRACEABILITY.md)
- [سجل القرارات](docs/governance/DOC-018-ADR.md)
- [سجل المخاطر والتعارضات](docs/governance/CONTROL-REGISTER.md)

نطاق R1 خط أساس معتمد؛ بقية الوثائق الهندسية تستكمل عند التنفيذ. اختبارات Windows السابقة موثقة في M01؛ ملف CI موجود، ولا ادعاء اجتيازه بعد التحديث التصميمي.

## المعمارية والمخططات
- [سجل الوثائق الكامل DOC-001..020](docs/governance/DOCUMENT-REGISTRY.md)
- [سجل المجالات والملكية](docs/foundation/DOC-004-SYSTEM-REGISTRY.md)
- [المعمارية التقنية](docs/foundation/DOC-006-TECHNICAL-ARCHITECTURE.md) و[المعمارية الديناميكية](docs/foundation/DOC-007-DYNAMIC-ARCHITECTURE.md)
- [مخطط قاعدة البيانات](docs/foundation/DOC-008-DATABASE.md) و[فهرس المخططات](docs/foundation/DIAGRAM-INDEX.md)
- [نطاق الإصدارات](docs/foundation/DOC-003-SCOPE.md) و[خارطة التنفيذ](docs/foundation/DOC-017-ROADMAP.md)
- [تعليمات الوكلاء](AGENTS.md) و[حوكمة AI](docs/governance/AI-ENGINEERING-GOVERNANCE.md)
- [تقرير مراجعة M00](docs/foundation/M00-REVIEW.md)

## الإصدار الأول والسوق المحلي
الموقع العربي والكتالوج الديناميكي والطلبات والعملاء وعروض الأسعار ولوحة إدارة واضحة؛ القدرات المتقدمة تضاف عند حاجة مثبتة. العربية أولاً، الهاتف والاتصال الضعيف، التخصيص من لوحة التحكم، موافقات حسب الخطر. [نطاق R1](docs/foundation/DOC-003-SCOPE.md) · [مخططات R1](docs/foundation/R1-DIAGRAMS.md). لا ERP شامل أو SaaS أو بنية موزعة كشرط إطلاق. راجع سجل القرارات قبل إضافة تعقيد.

## البدء المحلي — M01
راجع [تقرير التأسيس البرمجي وتشغيل Windows](docs/implementation/M01-BOOTSTRAP.md). من جذر الفرع شغّل `./scripts/check-environment.ps1` ثم `./scripts/setup-local.ps1`. اضبط قاعدة PostgreSQL محلياً، وشغّل التطبيقين في طرفيتين ثم `./scripts/smoke-local.ps1`. لا ترفع `.env` أو `.env.local` أو كلمات المرور. تم التحقق من التشغيل المحلي على Windows وتوليد `composer.lock` و`package-lock.json` (بانتظار مراجعة المالك وإعداد CI). عقد API: [OpenAPI](contracts/openapi.yaml).

## نظام التصميم — M01
تم دمج نظام التصميم الأصلي الذي قدمه المالك، مع ألوان شعار الريادة كنترول وإزالة النظام الأولي السابق. [دليل الدمج](docs/implementation/M01-DESIGN-IMPORT.md) · [دليل الواجهة](apps/web/README.md) · [الهوية](design/brand/README.md). بعد pull نفّذ `npm install` من `apps/web` لتحديث القفل بسبب الاعتماديات الجديدة، ثم `npm run lint` و`npm run typecheck` و`npm run build` و`npm run dev`. الصفحة `/` لفحص الاتصال، و`/design-system` معرض المكونات أثناء التطوير فقط. ارفع القفل المحدث في فرع feature/m01-bootstrap بعد التحقق. لا دمج في main ولا إغلاق M01 بعد.
