# DOC-006 — Technical Architecture | المعمارية التقنية
- الإصدار: 0.4.0 | الحالة: draft | التاريخ: 2026-12-02 | المالك: المعماري
- [System Registry](DOC-004-SYSTEM-REGISTRY.md)، [Dynamic Architecture](DOC-007-DYNAMIC-ARCHITECTURE.md)، [ADR](../governance/DOC-018-ADR.md).
- React + Laravel شرط مؤكد؛ Next.js وPostgreSQL وmodular monolith تصميم مرشح، لا نتائج اختبار توافق أو قرار اعتماد تفصيلي.

## C4-L1 — System Context
![DIA-001 — Engineering diagram](../diagrams/DIA-001.svg)

<details>
<summary>Mermaid source — DIA-001 (editable)</summary>

```text
flowchart LR
  V["Visitor / Customer"] --> ARC["Al-Riyada Control"]
  E["Employee / Technician"] --> ARC
  A["Business Admin / Config Admin"] --> ARC
  L["Executive"] --> ARC
  ARC --> P["Payment provider (optional)"]
  ARC --> S["Shipping provider (optional)"]
  ARC --> N["Messaging provider (optional)"]
  ARC --> F["External accounting (optional)"]
```

</details>
حدود الثقة: الإنترنت غير موثوق؛ الموظف ليس مدير منصة؛ موصلات الخارج تتحقق من الرسائل ولا تصل إلى DB. لا اختيار مزود في M00.

## C4-L2 — Containers
![DIA-002 — Engineering diagram](../diagrams/DIA-002.svg)

<details>
<summary>Mermaid source — DIA-002 (editable)</summary>

```text
flowchart TB
  U["Browsers / Mobile web"] --> WEB["React / Next.js web"]
  WEB --> API["Laravel API"]
  API --> DB[("PostgreSQL")]
  API --> FS["Private object / local storage"]
  API --> Q["Queue / cache (candidate)"]
  Q --> WK["Laravel workers"]
  WK --> DB
  WK --> FS
  WK --> EXT["External providers"]
  EXT --> API
  API --> OBS["Telemetry"]
  WK --> OBS
  WEB --> OBS
```

</details>
تطبيق واجهات موحد مرشح: public وadmin في R1؛ portal وfield عند الحاجة ضمن route groups؛ فصل bundle والصلاحيات والحدود، SSR للمحتوى العام، عدم cache لبيانات خاصة دون مفاتيح عزل. لا أسرار في client. API هو سلطة الأعمال، لا تكرار منطق السعر أو الصلاحية في Next.js. في الإنتاج يفضل origin موحد/وكيل عكسي عند قبول ADR-0006. cache/queue/storage خيارات قابلة للاستبدال.

## C4-L3 — Components / Dependency rule
![DIA-003 — Engineering diagram](../diagrams/DIA-003.svg)

<details>
<summary>Mermaid source — DIA-003 (editable)</summary>

```text
flowchart TB
  HTTP["HTTP adapters / controllers"] --> APP["Application use cases"]
  APP --> DOM["Domain aggregates / policies"]
  APP --> PORT["Ports / contracts"]
  INF["Infrastructure adapters"] --> PORT
  INF --> DOM
  INF --> STORE["DB / cache / providers"]
  APP --> MOD["Other module public contracts"]
  DOM --> TYPES["Shared kernel: money / IDs / time"]
```

</details>
تدخل الأوامر عبر controllers وvalidation ثم authorization/use case ثم قواعد المجال؛ لا يمر Eloquent عبر عقد مجال. العقود تتعامل مع DTOs ثابتة، أخطاء معرفة، أو أحداث. لا يستورد domain طبقة UI أو infrastructure. لا container service locator في منطق المجال. لا shared kernel يحتوي منطق نشاط؛ أي خدمة مشتركة لها مالك واحد. يقرر ADR-0002 نمط تنظيم Laravel الفعلي؛ المثال لا يفرض DDD كامل في كل CRUD.

## بنية المستودع المقترحة
    apps/
      web/                 # React / Next.js
      api/                 # Laravel
    packages/              # generated API client / approved shared UI when needed
    docs/                  # source of architecture and policies
    design/                # original brand assets and guidelines
    infrastructure/        # deploy configs, no secrets
    scripts/               # repeatable Windows-friendly tasks
    tests/                 # cross-application tests
    .github/               # review and CI policy
داخل api: app/Modules/<Domain> مع Models/Controllers/Requests/Resources/Services/Policies عند الحاجة؛ طبقات Domain/Application/Infrastructure اختيارية للمجالات المعقدة لا لكل CRUD. app/Http للمهام المشتركة، config لتجاوز إعدادات Laravel عند الحاجة، database/migrations مركزية. داخل web: src/app للمسارات، src/features/<feature> للوظائف، src/components/{ui,shared,layout} للمكونات، dynamic عند تنفيذ renderer، src/lib/api للنقل المشترك، src/app/globals.css وملفا CSS الخاصان بتخطيط مساحة العمل للمظهر والتوكنز. اتجاه الاستيراد: app → features → components/lib؛ لا استيراد features من UI العام. contracts/openapi.yaml مرجع العقد؛ عميل مولد فقط عند الحاجة. لا مجلدات فارغة أو نسخة ثانية من النموذج أو الهوية. مراجعة اتجاه التبعيات في PR؛ الفحص الآلي التفصيلي مؤجل حتى تتعدد المجالات.

## مسار الطلب ومرونة التشغيل
الهوية والسياق المصدق → policy → typed request → use case → transaction → audit/outbox → response؛ عمليات مزود خارجي بعد تثبيت الحالة اللازمة، retry محدود وidempotency، dead-letter/reconciliation، لا انتظار داخل transaction للشبكة. استعلامات قراءة بسيطة للملخص في R1، read models مستقلة فقط عند قياس الحاجة. تقسيم خدمة مستقلة فقط عند وجود قياس/متطلب عزل أو نشر؛ يبدأ من عقد ثابت لا rewrite.

## مخطط التوزيع
![DIA-004 — Engineering diagram](../diagrams/DIA-004.svg)

<details>
<summary>Mermaid source — DIA-004 (editable)</summary>

```text
flowchart LR
  subgraph Local_Windows
    W["localhost:3000"] --> A["127.0.0.1:8000"]
    A --> D[("127.0.0.1:5432")]
  end
  subgraph Production_candidate
    TLS["TLS / proxy"] --> NW["Web runtime"]
    TLS --> NA["API runtime"]
    NA --> PD[("Private database")]
    NA --> PQ["Private queue"]
    PQ --> PW["Worker"]
    PW --> PD
    NA --> PS["Private storage"]
  end
```

</details>
لا تعرض DB أو queue للإنترنت. فصل بيئات وأسرار، مراقبة ونشر واستعادة حسب DOC-016. مخطط الإنتاج لا يحدد مزوداً أو سعة أو توفر HA. تثبت ميزانيات الأداء، اعتماديات الحزم، security threat model، وtest seams في M01 قبل اعتماد البنية.

## بنية تشغيل متناسبة مع الشركة
DIA-001..004 تصاميم مستهدفة تشمل قدرات اختيارية. في R0/R1: تطبيق React/Next.js واحد مرشح للواجهة العامة والإدارة، Laravel واحد، PostgreSQL واحد، تخزين ملفات محلي خاص/عام مفصول وفق السياسة، TLS ونسخ احتياطي. لا microservices أو Kubernetes أو Redis أو S3 أو worker مستقل إلزامي؛ استخدم قدرات Laravel وقاعدة البيانات للمهام عند الحاجة بعد اختبارها، ثم انقل المزود عند ثبوت القيمة. لا Outbox/queue لكل CRUD؛ الأحداث الموثوقة عند أثر خارجي أو عمل غير متزامن. احتفظ بحدود المجالات دون طبقات أو repositories لكل جدول. افصل مسارات الواجهة العامة والإدارة والصلاحيات؛ لا بوابات مستقلة مبكراً. مخطط R1 في [الفهرس](DIAGRAM-INDEX.md). حسم Next.js ونسخ الحزم والتشغيل في M01.

## تطبيق M01
اعتمد المالك توجه الهيكل البسيط في المحادثة وطلب تنفيذ حزمة الهيكل والتصميم. تنظيم الواجهة الفعلي يبدأ بميزة diagnostics، لا مجلدات أعمال وهمية. Laravel حافظ على هيكله العامل؛ لا config أو models/migrations غير لازمة للمعلم. [دليل الواجهة](../../apps/web/README.md)، [دليل API](../../apps/api/README.md). نتائج Windows السابقة موثقة؛ إعادة فحص التعديلات الحالية مطلوبة.

نقل نظام التصميم السابق وفق توجيه المالك مع تعديل ألوان الهوية فقط. لا نقل API أو صلاحيات أو وظائف زراعية. المكونات المشتركة ضمن ui/shared؛ تخطيط مساحة العمل ضمن layout، معرض التطوير ضمن features/design-system. راجع [M01-DESIGN-IMPORT](../implementation/M01-DESIGN-IMPORT.md). فصل layout العام والإدارة عند تنفيذ مسارات R1؛ غلاف مساحة العمل الحالي خاص بواجهة التطوير الحالية.
