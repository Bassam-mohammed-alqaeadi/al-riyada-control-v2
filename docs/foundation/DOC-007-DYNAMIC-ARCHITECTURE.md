# DOC-007 — Dynamic Architecture | هندسة الديناميكية
- الإصدار: 0.2.0 | الحالة: draft | التاريخ: 2026-12-02 | المالك: المعماري
- [GOV-06](../governance/CONFIGURATION-GOVERNANCE.md) مرجع السياسة؛ [DOC-008](DOC-008-DATABASE.md) مرجع التخزين.
- لا محرك منفذ؛ الأسماء capabilities مستقبلية مشتركة لا تعني 16 خدمات مستقلة أو شرطاً لإطلاق R1.

## سجل المحركات
| Engine | المالك | عقد التهيئة أو المخرجات |
|---|---|---|
| Entity Builder | DOM-21 | entity_definition + allowed capabilities |
| Schema Builder | DOM-21 | schema_version + field definitions |
| Attribute Builder | DOM-21 | attribute/attribute sets وقيود |
| Form Builder | DOM-21 | layout + typed fields + visibility/validation |
| Workflow Builder | DOM-20 | states/transitions/guards/actions |
| Rule Builder | DOM-20 | typed predicate AST + registered action |
| Page Builder | DOM-14 | versioned page blocks + allowed components |
| View Builder | DOM-21 | table/card/calendar/kanban + allowed fields |
| Dashboard Builder | DOM-19 | widgets + report references |
| Report Builder | DOM-19 | approved query source + filters/aggregation |
| Template Builder | DOM-18 | document template; notification content DOM-25 |
| Navigation Builder | DOM-14 | menu tree + visibility; access enforced by DOM-24 |
| Automation Builder | DOM-20 | trigger/rule/action + execution policy |
| Permission Builder | DOM-24 | role/grants/scope/field policy |
| Theme Builder | DOM-22 | validated tokens/component variants |
| Configuration Manager | DOM-21 | draft/version/release/active pointer + import/export |

## نموذج metadata مرشح
تعريف ثابت key/id منفصل عن label المترجم؛ field_type enum مسجل (text, integer, decimal, boolean, date, datetime, enum, multi_enum, measurement, asset_ref, relation_ref)، validation، required، cardinality، constraints، default، scope، permission_ref، visibility expression، search/filter/sort capabilities، options، migration policy. وحدات القياس DOM-23. نوع البيانات لا يتبدل في نسخة منشورة؛ تغيير غير متوافق إصدار جديد وتحويل مدروس. لا حقول تضيف صلاحيات فعلية بمجرد الظهور. العلاقات المخصصة إلى نوع مرخص، نطاق واحد افتراضياً، تحقق عدم الازدواج والدورات عند اللزوم.

![DIA-008 — Engineering diagram](../diagrams/DIA-008.svg)

<details>
<summary>Mermaid source — DIA-008 (editable)</summary>

```text
flowchart LR
  ST["Platform Studio"] --> REG["Definition Registry"]
  REG --> VALID["Schema / Policy Validator"]
  VALID --> IMP["Impact analysis / simulation"]
  IMP --> REV["Approval"]
  REV --> REL["Immutable release"]
  REL --> PTR["Active release pointer"]
  PTR --> API["Laravel typed runtime"]
  API --> FORM["React renderer"]
  API --> RULE["Rules / workflow runtime"]
  API --> STORE[("Relational data + typed extensions")]
```

</details>

## عقد العرض (مثال)
    schema_key: equipment
    schema_version: 1
    fields:
      - key: warranty_months
        type: integer
        required: true
        constraints: { min: 0 }
        filterable: true
      - key: manufacturer
        type: text
        required: true
    capabilities: [inventory, variants, quotation]
هذا مثال صيغة وليس بيانات شركة أو schema نهائي. React يرسم عبر registry محلي من component keys معتمدة؛ لا eval أو HTML/JS عشوائي، renderer مجهول النوع يعرض خطأ آمناً؛ API يتحقق من schema/version والحقول والحقوق ونطاقها. العميل لا يقرر publish eligibility أو السعر أو المخزون.

## حل الإعدادات
تعريف المفتاح في DOM-26 يحدد type/default/allowed scopes/precedence/validators/sensitive flag/cache policy. قيم التهيئة ذات إصدار في DOM-21؛ active release scoped. resolve(key, authenticated_context, release_id): تحقق النطاق ← اجمع المصادر المسموحة ← رتب حسب أولوية المفتاح ← تحقق النوع والقيود ← أعد value+provenance+version. فشل الإعداد الحساس fail closed. لا أسرار ضمن النتيجة. cache key يحتوي organization/scope/version/locale وسياسة الوصول اللازمة؛ invalidation بعد نشر موثوق.

## تغيير ونشر واسترجاع
![DIA-009 — Engineering diagram](../diagrams/DIA-009.svg)

<details>
<summary>Mermaid source — DIA-009 (editable)</summary>

```text
sequenceDiagram
  actor Admin
  participant Studio
  participant Validator
  participant Approver
  participant Registry
  participant Runtime
  Admin->>Studio: Create draft from active release
  Studio->>Validator: Validate dependencies and impact
  Validator-->>Studio: Report
  Studio->>Approver: Request approval
  Approver->>Registry: Approve exact revision hash
  Registry->>Registry: Publish atomically with outbox
  Registry-->>Runtime: Invalidate scoped cache
  Runtime->>Registry: Resolve active release
  Runtime-->>Admin: Effective configuration
```

</details>
DIA-009 يمثل مسار النشر الحساس. في التحرير العادي يكفي تحقق الخادم وحق النشر وإصدار وتدقيق؛ المراجعة عند الخطر مرتبطة بالhash وتعديل المسودة يبطل الموافقة. compare-and-swap لمؤشر الإصدار؛ منع publish متزامن قديم. rollback إلى نسخة متوافقة أو إصدار تعويضي جديد؛ لا rollback لمعاملات. حفظ schema version لكل سجل. import/export يحمل format/version/id mapping/dependencies/hash دون أسرار؛ dry-run وفروقات وتحقق قبل apply.

## قواعد وأحداث
AST نوعي AND/OR/NOT/comparisons على مصادر مسجلة، لا expressions قابلة لتنفيذ كود، حدود عمق وعدد وتعقيد بعد baseline. يحسم priority ثم tie-break ثابت؛ ارفض تعارضاً غير قابل للحسم. action handler يفحص policy وinvariants، يدعم idempotency/retry/correlation؛ حد recursion ودورات events. موافقات بشرية للأثر المالي/الأمني/النشر الحساس. سجل التفسير دون بيانات زائدة.

## مخطط الفئات والعقود المقترحة (DIA-018)
![DIA-018 — Engineering diagram](../diagrams/DIA-018.svg)

<details>
<summary>Mermaid source — DIA-018 (editable)</summary>

```text
classDiagram
  class SchemaRegistry {
    <<interface>>
    +findVersion(schemaVersionId)
  }
  class SchemaVersion {
    +id
    +version
    +contentHash
  }
  class FieldDefinition {
    +key
    +type
    +constraints
  }
  class FieldTypeHandler {
    <<interface>>
    +validate(value, definition)
    +normalize(value, definition)
  }
  class RecordValidator {
    +validate(schemaVersionId, data, context)
  }
  class SettingsResolver {
    +resolve(key, context, releaseId)
  }
  class ConfigurationRelease {
    +id
    +scopeId
    +version
    +contentHash
  }
  class CapabilityRegistry {
    <<interface>>
    +getHandler(capabilityKey)
  }
  class PolicyEvaluator {
    <<interface>>
    +authorize(actor, action, resource)
  }
  SchemaRegistry --> SchemaVersion
  SchemaVersion "1" *-- "*" FieldDefinition
  RecordValidator --> SchemaRegistry
  RecordValidator --> FieldTypeHandler
  RecordValidator --> PolicyEvaluator
  SettingsResolver --> ConfigurationRelease
  SettingsResolver --> PolicyEvaluator
  CapabilityRegistry --> FieldTypeHandler
```

</details>
هذا UML-style class diagram للعقود المنطقية وليس أسماء PHP ملزمة أو كوداً موجوداً. يوضح الاستبدال والاختبار عبر interfaces، لا يفرض inheritance أو طبقات إضافية على CRUD. تعاد مراجعة signatures وملكية capability registry (DOM-26) عند M03.

## مراحل التعميم
M03 schema/settings + إصدار واحد؛ M04 typed renderer مشترك؛ M05 rule/workflow مع شريحة منتج/خدمة؛ M07 studio وإدارة التبعيات؛ M08 اختبار نوعين مختلفين فعلياً في القوالب الاصطناعية. لا تعميم كل شيء قبل اختبار عقدين مختلفين. DYN-001..017 في DOC-019؛ اختبار server bypass، schema migration، permission leakage، invalid publish، rollback، concurrent publication، disabled dependency، incompatible import. لا ادعاء تحقق حتى تنفيذ الاختبارات.

## Studio مصغر في R1
نبدأ بكتالوج وأنواع منتجات وخدمات، حقول نص/رقم/اختيار/تاريخ/نعم-لا/ملف أو صورة/قياس عند الحاجة، ترتيب وإلزامية وقيم افتراضية وحدود وظهور؛ النموذج يتولد منها. معالج سهل لإنشاء نوع ونشره، أقسام صفحات معتمدة وقوائم وثيم أساسي، حالات طلب مسموحة، إعدادات الاتصال والتغطية والسعر. لا منشئ كيانات حرة أو تقارير أو AST عام أو تصميم workflow بصري شرطاً للإطلاق؛ القواعد تبدأ من احتياج مثبت، ثم تعمم. تغيير غير تدميري منخفض المخاطر ينشره المخول مباشرة بعد تحقق الخادم؛ schema مستخدم أو صلاحيات أو سلامة أو مال يخضع لتحليل أثر ومراجعة مناسبة. الإصدار والمخطط المثبت والاسترجاع لا تزال ثوابت. DIA-008/009/018 يمثل قدرات مستهدفة، لا كل المكونات التي تبنى الآن.
