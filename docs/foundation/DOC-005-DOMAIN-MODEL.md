# DOC-005 — Domain Model | نموذج المجال والعمليات
- الإصدار: 0.2.0 | الحالة: draft | التاريخ: 2026-12-02 | المالك: المعماري
- حدود الملكية: [DOC-004](DOC-004-SYSTEM-REGISTRY.md). مخطط البيانات: [DOC-008](DOC-008-DATABASE.md). جميع النماذج مقترحة.

## التجميعات وقواعدها
| Aggregate | المالك | الثوابت |
|---|---|---|
| Organization / Branch | DOM-02 | كل فرع تابع لكيان؛ صلاحية الكيان لا تعني جميع الفروع |
| User / RoleAssignment | DOM-24 | grant محدد النطاق، deny افتراضي، لا تصعيد ذاتي |
| SchemaDefinition / SchemaVersion | DOM-21 | معرف ثابت وإصدار منشور غير قابل للتعديل |
| ProductType / Product / SKU | DOM-03 | نوع مرتبط بمخطط منشور؛ SKU ثابت ومميز في نطاق الكيان؛ لا منتج بلا تحقق |
| ServiceType / Service | DOM-04 | تعريف طلب وقدرات ومدة/سعر حسب السياسة |
| PriceList / PriceRule | DOM-06 | عملة وفترة صلاحية وأولوية حتمية؛ لا أعداد floating point للمال |
| Customer | DOM-07 | نطاق مؤسسة، هوية أعمال منفصلة عن حساب الدخول |
| CommerceOrder | DOM-05 | عناصر ولقطة أسعار؛ idempotency؛ انتقالات لا تتجاوز الدفع والمخزون |
| Quote / SalesOrder / Contract | DOM-08 | عرض منتهي لا يقبل؛ مصدر أمر واحد؛ عقد مرتبط بالموافقة |
| ServiceRequest / WorkOrder | DOM-09 | انتقالات مرخصة؛ تثبيت إصدار workflow؛ تقرير ومراجعة عند الحاجة |
| StockReservation / StockMovement | DOM-10 | رصيد مشتق وحجز محكوم وتزامن؛ عدم الازدواج |
| Invoice / Payment | DOM-12 | دقة عملة وتسوية لا تتكرر؛ تعديل بتعويض لا حذف تاريخ |
| ConfigurationRelease | DOM-21 | إصدار immutable، نطاق وتبعيات وموافقة عند الخطر، تفعيل ذري |
| WorkflowInstance | DOM-20 | إصدار مثبت، انتقال مأذون، تنفيذ قابل للإعادة دون تكرار الأثر |
| Page | DOM-14 | مسودة ونشر وإصدار، slug فريد لكل موقع/لغة |

## علاقات المجال (منطقية وليست جداول)
![DIA-005 — Engineering diagram](../diagrams/DIA-005.svg)

<details>
<summary>Mermaid source — DIA-005 (editable)</summary>

```text
flowchart LR
  ORG["Organization / Branch"] --> CUST["Customer"]
  ORG --> PROD["Product"]
  ORG --> SERV["Service"]
  META["Schema Version"] --> PROD
  META --> SERV
  PROD --> SKU["SKU"]
  CUST --> ORD["Commerce Order"]
  SKU --> ORD
  CUST --> QUOTE["Quote"]
  SERV --> REQ["Service Request"]
  CUST --> REQ
  QUOTE --> CONTRACT["Contract"]
  REQ --> WORK["Work Order"]
  CONTRACT --> WORK
  ORD --> RES["Stock Reservation"]
  ORD --> INV["Invoice"]
  WORK --> INV
  INV --> PAY["Payment"]
```

</details>

## مسارات عملية مرجعية
![DIA-006 — Engineering diagram](../diagrams/DIA-006.svg)

<details>
<summary>Mermaid source — DIA-006 (editable)</summary>

```text
stateDiagram-v2
  [*] --> Draft
  Draft --> Submitted: submit
  Submitted --> Quoted: quotation required
  Submitted --> Scheduled: direct booking authorized
  Quoted --> Accepted: customer approval
  Accepted --> Scheduled
  Scheduled --> InProgress
  InProgress --> QualityReview
  QualityReview --> Completed: approved
  QualityReview --> InProgress: correction
  Completed --> Closed
  Submitted --> Cancelled
  Scheduled --> Cancelled: policy
  Closed --> [*]
  Cancelled --> [*]
```

</details>
هذا قالب service request لا مسار مفروض لكل خدمة. الحالة في المجال لا تسمح بتجاوز invariant أو تسوية مالية. عند إلغاء زيارة بعد دفع، تتبع إجراءات مالية/تشغيلية مستقلة.

![DIA-007 — Engineering diagram](../diagrams/DIA-007.svg)

<details>
<summary>Mermaid source — DIA-007 (editable)</summary>

```text
sequenceDiagram
  actor Customer
  participant Web
  participant Commerce
  participant Pricing
  participant Inventory
  participant Finance
  Customer->>Web: Confirm cart
  Web->>Commerce: Submit with idempotency key
  Commerce->>Pricing: Validate quoted price
  Commerce->>Inventory: Reserve SKU
  alt Reservation rejected
    Commerce-->>Web: Unavailable
  else Reservation accepted
    Commerce->>Commerce: Persist order and outbox
    Commerce->>Finance: Request payment or invoice
    Finance-->>Commerce: Verified outcome event
    Commerce-->>Web: Order status
  end
```

</details>
التسلسل تصور منطقي؛ حدود المعاملة والتعويض عند فشل حفظ الطلب بعد الحجز أو فشل الدفع تُختبر. في modular monolith يفضل transaction محلية للكتابة المتزامنة التي تحفظ الثوابت إن أمكن عبر خدمات المجالات؛ الأحداث الخارجية بعد commit. لا تكرار عملية من webhook. طلب عرض سعر دون checkout لا يحجز أو يسجل دفعاً.

## أحداث وعقود مرشحة
catalog.product.published.v1؛ services.service.published.v1؛ commerce.order.submitted.v1؛ inventory.reservation.created.v1؛ finance.payment.confirmed.v1؛ field_service.work_order.completed.v1؛ platform_studio.configuration.published.v1. يحمل الحدث id/version/occurred_at/organization_id/correlation_id/aggregate_id والحد الأدنى من البيانات. لا PII غير لازم. المصدر يمتلك المعنى؛ المستهلك يحافظ على idempotency. تسمية النطاقات وفق DOC-013 وDOC-004. تفاصيل العقد قبل M01/M02.

## مسارات R1 المبسطة
DIA-005..007 تصف الإمكانات المستهدفة، لا التزامات R1. طلب منتج أو خدمة: جديد ← قيد التواصل ← عرض سعر (اختياري) ← منتهٍ أو ملغى. يمكن للمدير تهيئة الحالات المسموحة؛ الطلب ليس بيعاً أو حجزاً أو فاتورة. العميل فرد أو مؤسسة، بياناته من CRM ولا يشترط حساباً؛ طلب ضيف لا يمنحه قراءة السجل عبر الرقم المرجعي وحده. طلب المنتج DOM-05 (product inquiry منفصل عن order)، طلب الخدمة DOM-09، عرض السعر DOM-08 مرتبط بالمصدر والنطاق، لا تكرار الطلب في المبيعات. السعر اختياري في الكتالوج، مبلغ العرض مثبت بالعملة. حالات البيع والزيارات والتسويات لاحقاً. راجع مخططات R1 في [فهرس المخططات](DIAGRAM-INDEX.md).
