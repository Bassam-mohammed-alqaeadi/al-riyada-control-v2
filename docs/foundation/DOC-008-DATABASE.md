# DOC-008 — Database | مخطط قاعدة البيانات
- الإصدار: 0.2.0 | الحالة: draft | التاريخ: 2026-12-02 | المالك: البيانات
- PostgreSQL 16.4 مرجع البيئة المبلغ عنها؛ ADR-0004 مقترح. هذا نموذج منطقي أولي ERD، وليس migrations أو schema مادي مكتمل.
- [ملكية المجالات](DOC-004-SYSTEM-REGISTRY.md)، [نموذج المجال](DOC-005-DOMAIN-MODEL.md).

## قواعد عامة
علاقات المعاملات الأساسية علائقية، JSONB لامتدادات metadata المرنة مع تحقق نوعي في الخادم؛ القيم التي تحتاج filter/range/sort لها إسقاطات مفهرسة typed حسب قياس. لا تخزين المال والمخزون والحقوق الأساسية كـ JSON حر. لكل صف مملوك للأعمال organization_id؛ قيود UNIQUE مركبة/FK متوافقة مع النطاق عند الحاجة تمنع مرجعاً عابراً للمؤسسة، حتى إن كان id عاماً. لا اعتماد على FK منفرد لضمان العزل. معرفات UUID/ULID أو bigint تحسم بتجربة ADR؛ المخططات تستخدم uuid للتوضيح فقط. الزمن UTC وtimezone العرض حسب DOM-23. decimal/numeric مضبوط حسب عملة/وحدة، لا float للمال. الحقول التالية مختارة ولا تمثل DDL.

## ERD-01 المؤسسة والهوية والكتالوج
![DIA-010 — Engineering diagram](../diagrams/DIA-010.svg)

<details>
<summary>Mermaid source — DIA-010 (editable)</summary>

```text
erDiagram
  ORGANIZATIONS ||--o{ BRANCHES : has
  ORGANIZATIONS ||--o{ ROLE_ASSIGNMENTS : scopes
  USERS ||--o{ ROLE_ASSIGNMENTS : receives
  ROLES ||--o{ ROLE_ASSIGNMENTS : grants
  ROLES ||--o{ ROLE_PERMISSIONS : contains
  PERMISSIONS ||--o{ ROLE_PERMISSIONS : maps
  ORGANIZATIONS ||--o{ PRODUCT_TYPES : owns
  ORGANIZATIONS ||--o{ SERVICE_TYPES : owns
  SCHEMA_DEFINITIONS ||--o{ SCHEMA_VERSIONS : versions
  SCHEMA_VERSIONS ||--o{ FIELD_DEFINITIONS : contains
  SCHEMA_VERSIONS ||--o{ PRODUCT_TYPE_VERSIONS : validates
  PRODUCT_TYPES ||--o{ PRODUCT_TYPE_VERSIONS : versions
  PRODUCT_TYPE_VERSIONS ||--o{ PRODUCTS : classifies
  PRODUCTS ||--o{ PRODUCT_SKUS : offers
  SCHEMA_VERSIONS ||--o{ SERVICE_TYPE_VERSIONS : validates
  SERVICE_TYPES ||--o{ SERVICE_TYPE_VERSIONS : versions
  SERVICE_TYPE_VERSIONS ||--o{ SERVICES : classifies
  PRODUCTS {
    uuid id PK
    uuid organization_id FK
    uuid product_type_version_id FK
    jsonb attributes
    string status
  }
  PRODUCT_SKUS {
    uuid id PK
    uuid product_id FK
    uuid organization_id FK
    string sku
    jsonb variant_attributes
  }
  SCHEMA_VERSIONS {
    uuid id PK
    uuid schema_definition_id FK
    int version
    string content_hash
    string status
  }
```

</details>
Product/Service type versions تملكها مجالاتها وتربط schema_version من DOM-21؛ type capability لا يتغير في version منشور. التصنيف منفصل: categories، product_categories (M:N)، service_categories، service_category_links؛ attribute sets وfield definitions قابلة لإعادة الاستخدام عبر تعريفات versioned. سجل SKU واحد حتى المنتج البسيط عند حاجة بيع/مخزون؛ service غير مخزنية إلا عناصر منتجات مرتبطة.

## ERD-02 التهيئة وسير العمل
![DIA-011 — Engineering diagram](../diagrams/DIA-011.svg)

<details>
<summary>Mermaid source — DIA-011 (editable)</summary>

```text
erDiagram
  CONFIGURATION_SCOPES ||--o{ CONFIGURATION_RELEASES : has
  CONFIGURATION_SCOPES ||--o| ACTIVE_RELEASES : points
  CONFIGURATION_RELEASES ||--o| ACTIVE_RELEASES : active
  CONFIGURATION_RELEASES ||--o{ RELEASE_ITEMS : includes
  CONFIGURATION_RELEASES ||--o{ CONFIGURATION_APPROVALS : reviewed
  WORKFLOW_DEFINITIONS ||--o{ WORKFLOW_VERSIONS : versions
  WORKFLOW_VERSIONS ||--o{ WORKFLOW_TRANSITIONS : defines
  WORKFLOW_VERSIONS ||--o{ WORKFLOW_INSTANCES : runs
  WORKFLOW_INSTANCES ||--o{ WORKFLOW_EVENTS : records
  CONFIGURATION_RELEASES {
    uuid id PK
    uuid scope_id FK
    int version
    string content_hash
    string status
  }
  ACTIVE_RELEASES {
    uuid scope_id PK
    uuid release_id FK
  }
```

</details>
active_release FK يضمن scope_id نفسه بالتركيب؛ compare-and-swap. configuration_scopes تستخدم kind + نطاق متحقق من registry، لا polymorphic id غير محكوم. release_items تحفظ references إلى نسخ غير قابلة للتعديل أو snapshots محددة النوع؛ workflow definitions إصدارات مستقلة قابلة لإعادة الاستخدام، الربط بين إصدار تهيئة وإصدار workflow عبر release_items ذات مرجع نوعي متحقق؛ لا FK مكرر في workflow_versions. يحدد النموذج المادي آلية سلامة هذا المرجع في M03. workflow instance يثبت النسخة، transition logs append-only. settings_definitions DOM-26، values ضمن release items DOM-21. audit_events وoutbox_events منفصلان.

## ERD-03 التجارة والعمليات والمخزون والمالية
![DIA-012 — Engineering diagram](../diagrams/DIA-012.svg)

<details>
<summary>Mermaid source — DIA-012 (editable)</summary>

```text
erDiagram
  CUSTOMERS ||--o{ COMMERCE_ORDERS : places
  CUSTOMERS ||--o{ QUOTES : requests
  CUSTOMERS ||--o{ SERVICE_REQUESTS : requests
  COMMERCE_ORDERS ||--|{ COMMERCE_ORDER_LINES : contains
  PRODUCT_SKUS ||--o{ COMMERCE_ORDER_LINES : references
  QUOTES ||--o{ QUOTE_LINES : contains
  QUOTES ||--o{ SALES_ORDERS : accepts
  SALES_ORDERS ||--o{ SALES_ORDER_LINES : contains
  SERVICE_REQUESTS ||--o{ WORK_ORDERS : schedules
  WORK_ORDERS ||--o{ VISITS : includes
  WAREHOUSES ||--o{ STOCK_BALANCES : holds
  PRODUCT_SKUS ||--o{ STOCK_BALANCES : tracks
  STOCK_BALANCES ||--o{ STOCK_RESERVATIONS : reserves
  STOCK_BALANCES ||--o{ STOCK_MOVEMENTS : records
  INVOICES ||--|{ INVOICE_LINES : contains
  INVOICES ||--o{ PAYMENT_ALLOCATIONS : settles
  PAYMENTS ||--o{ PAYMENT_ALLOCATIONS : allocates
  COMMERCE_ORDER_LINES {
    uuid id PK
    uuid order_id FK
    uuid sku_id FK
    decimal quantity
    decimal unit_price
    string currency_code
    jsonb price_snapshot
  }
  STOCK_BALANCES {
    uuid id PK
    uuid warehouse_id FK
    uuid sku_id FK
    decimal on_hand
    decimal reserved
  }
  PAYMENT_ALLOCATIONS {
    uuid id PK
    uuid invoice_id FK
    uuid payment_id FK
    decimal amount
  }
```

</details>
المخطط يوضح العلاقات الأساسية فقط: الطلبات والخدمات والعقود ترتبط بالفواتير عبر مصدر إصدار مضبوط النوع والنطاق (invoice_sources)، وليس FK اختياري متعدد بلا check. المبيعات من المتجر قد تربط sales_order واحداً عبر unique source reference فقط إذا احتاجت orchestration؛ لا مضاعفة الإيراد. sku/variant والاسم والسعر snapshot في السطر التاريخي، لا تغيير سعر الطلب بعد تحديث الكتالوج. مخزون حسب warehouse/location/SKU/batch/serial عند انطباقه؛ balance projection يعاد تسويته من movements؛ unique business operation key يمنع التكرار. الدفعات وallocations تدعم جزئياً وعدة فواتير ضمن عملة متوافقة. تحقق foreign keys وtransaction constraints. لا افتراض نظام محاسبي مكتمل.

## قاموس جداول مرشح للنواة
| المالك | جداول منطقية | قيود مهمة |
|---|---|---|
| DOM-02 | organizations, branches | unique organization/code |
| DOM-24 | users, roles, permissions, role_permissions, role_assignments, audit_events | scope grant؛ لا حذف audit عشوائي |
| DOM-21 | schema_definitions, schema_versions, field_definitions, configuration_scopes, configuration_releases, active_releases, release_items, configuration_approvals | unique definition/version؛ immutable published |
| DOM-26 | settings_definitions, module_capabilities, feature_flags | typed key + scope policy |
| DOM-03 | product_types, product_type_versions, products, product_skus, categories, product_categories | unique org/sku؛ schema pinned |
| DOM-04 | service_types, service_type_versions, services | schema pinned |
| DOM-06 | price_lists, price_rules, price_list_entries | currency, validity, priority |
| DOM-07 | customers, customer_addresses | org isolation |
| DOM-05 | commerce_orders, commerce_order_lines, order_status_events | idempotency, snapshots |
| DOM-08 | quotes, quote_lines, sales_orders, sales_order_lines, contracts | expiry, source uniqueness |
| DOM-09 | service_requests, work_orders, visits | versioned workflow, scope |
| DOM-10 | warehouses, stock_balances, stock_movements, stock_reservations, stock_batches | reconciliation, idempotency |
| DOM-12 | invoices, invoice_lines, invoice_sources, payments, payment_allocations | exact money, source uniqueness |
| DOM-14 | pages, page_versions, navigation_menus | locale/channel slug |
| DOM-20 | workflow_definitions, workflow_versions, workflow_transitions, workflow_instances, workflow_events, rule_definitions | pinned version, action registry |
| DOM-25 | integration_deliveries | provider-event uniqueness |
| DOM-26 (infra) | outbox_events, idempotency_keys | atomic outbox, expiration policy |

باقي المجالات تُفصّل عند شرائح التنفيذ قبل migrations، ولا يحول هذا الجدول كل DOM إلى جدول واحد.

## الأداء والترحيل والخصوصية
- فهارس (organization_id,status,created_at)، unique keys، FK indexes حسب query plans. JSONB GIN فقط لاستعلامات مفيدة؛ typed projections لrange/order؛ مصدر قيم واحد وإعادة بناء الإسقاطات. تحليل EXPLAIN بأحجام واقعية، عدم فهرسة كل field.
- migrations بالـ expand → backfill → verify → switch → contract؛ تغييرات مدمرة بعد تحقق النسخة الاحتياطية ونافذة التوافق وموافقة. لا down migration يحذف بيانات جديدة في الإنتاج؛ forward fix أو استعادة مخططة.
- قفل/عزل transactions لreservation/payment، optimistic concurrency للتهيئة. حذف منطقي فقط حيث يناسب؛ لا soft-delete شامل للقيود المالية. retention وفق نوع البيانات وسياسة معتمدة.
- النسخ الاحتياطية مشفرة، اختبار استعادة، فصل أسرار وبيانات اصطناعية للاختبار. RLS خيار دفاع إضافي يحتاج ADR وتجربة؛ لا يغني عن policy في API.
- قبل تنفيذ M02/M03: ERD مادي، data dictionary لكل حقل (type/null/default/constraints/index/owner/classification)، migrations ومقارنة schema، اختبارات FK وعزل وتزامن وترحيل. لا DB منشأة في هذه المرحلة.

## نطاق قاعدة البيانات R1
DIA-010..012 تمثل النموذج المنطقي المستهدف، وليست قائمة migrations للإصدار الأول. ابدأ بجداول الشركة/فرع افتراضي، المستخدمين والأدوار والمنح، إعدادات وتعريفات المخطط ونسخه وحقوله، أنواع المنتجات والخدمات ونسخها وسجلاتها وSKU عند الحاجة، التصنيفات، صفحات ونسخ/وسائط، العملاء وعناوينهم، product_inquiries (DOM-05)، service_requests (DOM-09)، quotes وquote_lines (DOM-08)، سجل حالات وتدقيق. product_inquiries ليست commerce_orders؛ لا جداول حجوزات/دفعات/فواتير/مستودعات متقدمة قبل R2. customer_id اختياري عند استقبال الضيف ثم ربط مصرح عند المتابعة؛ بيانات اتصال لازمة محفوظة في الطلب وفق الاحتفاظ. عنوان وصفي قابل للتكوين (governorate, district, locality, street, landmark, description؛ coordinates اختيارية)، مرجع منطقة تغطية عند التوفر. YER افتراضي مرشح قابل للتكوين، العملة تثبت في عرض السعر، لا سعر صرف مفترض. لا تعقيد multi-tenant لكن حافظ على نطاق البيانات وFK. مخطط شريحة R1 في [الفهرس](DIAGRAM-INDEX.md)؛ physical schema والقيود الفعلية قبل migrations في M02/M03 وما يليهما. لا جداول منفذة الآن.
