# ARC-DIAGRAM-001 — سجل المخططات الهندسية
- الإصدار: 0.3.0 | الحالة: draft | التاريخ: 2026-12-02 | المالك: المعماري
- المصدر المرجعي Mermaid محفوظ داخل كل وثيقة في كتلة نصية قابلة للنسخ. العرض الافتراضي SVG محلي داخل المستودع، ولا يعتمد على عارض Mermaid في GitHub. الصور مشتقات عرض وليست مصدراً مستقلاً للمعمارية. جميع المخططات تصاميم أولية.

| ID | المخطط | النوع | المصدر | عرض SVG |
|---|---|---|---|---|
| DIA-001 | النظام والجهات الخارجية | C4-like context | [DOC-006](DOC-006-TECHNICAL-ARCHITECTURE.md) | [SVG](../diagrams/DIA-001.svg) |
| DIA-002 | الحاويات وعلاقات التشغيل | C4-like container | [DOC-006](DOC-006-TECHNICAL-ARCHITECTURE.md) | [SVG](../diagrams/DIA-002.svg) |
| DIA-003 | المكونات واتجاه التبعيات | C4-like component | [DOC-006](DOC-006-TECHNICAL-ARCHITECTURE.md) | [SVG](../diagrams/DIA-003.svg) |
| DIA-004 | التوزيع المحلي والإنتاج المرشح | deployment | [DOC-006](DOC-006-TECHNICAL-ARCHITECTURE.md) | [SVG](../diagrams/DIA-004.svg) |
| DIA-005 | علاقات مجال الأعمال | logical domain model | [DOC-005](DOC-005-DOMAIN-MODEL.md) | [SVG](../diagrams/DIA-005.svg) |
| DIA-006 | دورة خدمة نموذجية | state machine | [DOC-005](DOC-005-DOMAIN-MODEL.md) | [SVG](../diagrams/DIA-006.svg) |
| DIA-007 | دورة طلب متجر | sequence | [DOC-005](DOC-005-DOMAIN-MODEL.md) | [SVG](../diagrams/DIA-007.svg) |
| DIA-008 | تشغيل محركات metadata | component/data flow | [DOC-007](DOC-007-DYNAMIC-ARCHITECTURE.md) | [SVG](../diagrams/DIA-008.svg) |
| DIA-009 | نشر التهيئة | sequence | [DOC-007](DOC-007-DYNAMIC-ARCHITECTURE.md) | [SVG](../diagrams/DIA-009.svg) |
| DIA-010 | المؤسسة والهوية والكتالوج | ERD logical | [DOC-008](DOC-008-DATABASE.md) | [SVG](../diagrams/DIA-010.svg) |
| DIA-011 | التهيئة وسير العمل | ERD logical | [DOC-008](DOC-008-DATABASE.md) | [SVG](../diagrams/DIA-011.svg) |
| DIA-012 | التجارة والعمليات والمخزون والمالية | ERD logical | [DOC-008](DOC-008-DATABASE.md) | [SVG](../diagrams/DIA-012.svg) |
| DIA-013 | هيكل تجربة المستخدم | navigation | [DOC-010](DOC-010-DESIGN-SYSTEM.md) | [SVG](../diagrams/DIA-013.svg) |
| DIA-014 | حدود الثقة | threat/data flow | [DOC-011](DOC-011-SECURITY.md) | [SVG](../diagrams/DIA-014.svg) |
| DIA-015 | قرار التفويض | activity/decision | [DOC-012](DOC-012-ROLES-PERMISSIONS.md) | [SVG](../diagrams/DIA-015.svg) |
| DIA-016 | نشر التطبيق | deployment workflow | [DOC-016](DOC-016-DEPLOYMENT.md) | [SVG](../diagrams/DIA-016.svg) |
| DIA-017 | تبعيات المعالم | dependency | [DOC-017](DOC-017-ROADMAP.md) | [SVG](../diagrams/DIA-017.svg) |
| DIA-018 | عقود وفئات محرك التهيئة | class diagram | [DOC-007](DOC-007-DYNAMIC-ARCHITECTURE.md) | [SVG](../diagrams/DIA-018.svg) |
| DIA-019 | معمارية التشغيل البسيطة R1 | container | [R1](R1-DIAGRAMS.md) | [SVG](../diagrams/DIA-019.svg) |
| DIA-020 | نموذج بيانات الكتالوج والطلبات R1 | logical relationship | [R1](R1-DIAGRAMS.md) | [SVG](../diagrams/DIA-020.svg) |
| DIA-021 | رحلة الطلب المبسطة R1 | flowchart | [R1](R1-DIAGRAMS.md) | [SVG](../diagrams/DIA-021.svg) |

## نطاق العرض
DIA-001..018 تصف قدرات مستهدفة وتوسعات مشروطة ولا تلزم الإصدار الأول بكاملها؛ DIA-019..021 تعرض النطاق المبسط المتناسب مع الشركة اليمنية، دون تغيير المعرفات الأصلية. المصدر النصي محفوظ والـ SVG مستقل عن عارض GitHub. المصادر الثلاثة الجديدة لم تختبر بمحرك Mermaid أو معاينة GitHub؛ يلزم فحص مرئي لاحقاً. لا ندعي نجاحاً لم يُختبر.

## سياسة المخططات
تستخدم أسماء المجالات والعقود من DOC-004 وDOC-013. كل مخطط يحدد المستوى (context/container/component/class/sequence/state/ERD)، النطاق والمالك والافتراضات؛ التغيير في schema أو contract يراجع المخطط في PR نفسه. لا نسخ صور ثابتة دون مصدر. مخططات C4-like ليست تطبيقاً لأداة C4 أو UML رسمي؛ Mermaid للوضوح. المخطط المنطقي لا يساوي migration. قبل تنفيذ كل مجال، أضف physical ERD وdata dictionary وsequence/error paths وAPI contract واختبارات بحسب الحاجة؛ قبل تكامل أمني أضف trust boundaries ومصفوفة التهديدات؛ قبل إطلاق أضف topology واستعادة. لا نولد عشرات مخططات غير متصلة بعقود لمجرد العدد.

## فحص العرض والصيانة
بتاريخ 2026-12-02 أُجري تحليل وتصوير المصادر الـ18 محلياً عبر Mermaid في Chromium، واجتازت جميعها الفحص. طابقت مصادر الفرع نتائج الفحص ببصمات FNV-1a. أُعد عرض SVG مستقل لجميع المعرفات: DIA-001 ناتج Mermaid المحلي، وDIA-002..018 نسخ عرض متجهة مبسطة مشتقة من المصادر نفسها، قد تختلف في التخطيط البصري. جرى فحص بنية الملفات المولدة، ولم يُختبر العرض المباشر داخل واجهة GitHub؛ لذلك لا ندعي إثبات سبب رسالة الخطأ الحمراء. لا تغير هذه المعالجة المعنى المعماري أو حالة الاعتماد. عند تغيير مصدر مخطط، أعد توليد SVG من المصدر نفسه بواسطة Mermaid CLI مثبت الإصدار بعد التحقق من توافقه، وافحص المصدر والصورة والروابط في نفس PR. لا تعدل SVG يدوياً باعتباره مرجعاً هندسياً. يُضاف فحص تلقائي للتوليد والمطابقة في M01؛ لا CI مفعل ضمن هذا التصحيح.
