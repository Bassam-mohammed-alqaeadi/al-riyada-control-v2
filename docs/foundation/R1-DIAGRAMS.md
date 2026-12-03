# مخططات الإصدار الأول R1
- المعرف: ARC-DIAGRAM-R1 | الإصدار: 0.1.0 | الحالة: draft | التاريخ: 2026-12-02
- المرجع: [نطاق الإصدار](DOC-003-SCOPE.md). المخططات عروض لنطاق R1 فقط؛ المرجع الهندسي DOC-005/006/008. لا تمثل قاعدة بيانات منشأة أو عقداً نهائياً.

## DIA-019 — R1 — Simple application architecture
Public and admin use one web application and Laravel API; storage and database private.
![DIA-019](../diagrams/DIA-019.svg)

<details>
<summary>Mermaid source — DIA-019 (editable)</summary>

```text
flowchart TB
  PUBLIC["Public website / mobile"]
  ADMIN["Admin workspace"]
  WEB["React / Next.js"]
  API["Laravel API"]
  DB["PostgreSQL"]
  FILES["Managed file storage"]
  PUBLIC --> WEB
  ADMIN --> WEB
  WEB --> API
  API --> DB
  API --> FILES
```

</details>

## DIA-020 — R1 — Catalog and request data model
Logical relationships, not physical schema. Optional customer or quote links follow policy.
![DIA-020](../diagrams/DIA-020.svg)

<details>
<summary>Mermaid source — DIA-020 (editable)</summary>

```text
flowchart TB
  SCHEMA["Schema versions"]
  PT["Product type version"]
  ST["Service type version"]
  P["Product"]
  S["Service"]
  PI["Product inquiry"]
  SR["Service request"]
  C["Customer (optional)"]
  Q["Quote (optional)"]
  SCHEMA -->|1 : N| PT
  SCHEMA -->|1 : N| ST
  PT -->|1 : N| P
  ST -->|1 : N| S
  P -->|1 : N| PI
  S -->|1 : N| SR
  PI -->|N : 0..1| C
  SR -->|N : 0..1| C
  PI -->|optional source| Q
  SR -->|optional source| Q
```

</details>

## DIA-021 — R1 — Simple request journey
The request is not an order or payment. Optional quote, follow-up, and closure.
![DIA-021](../diagrams/DIA-021.svg)

<details>
<summary>Mermaid source — DIA-021 (editable)</summary>

```text
flowchart TB
  NEW["New request"]
  CONTACT["Contact customer"]
  QUOTE["Send quote if needed"]
  DONE["Complete / close"]
  CANCEL["Cancel with reason"]
  NEW --> CONTACT
  CONTACT -->|optional| QUOTE
  CONTACT -->|no quote| DONE
  QUOTE -->|follow up| DONE
  CONTACT --> CANCEL
```

</details>

DIA-020 يعرض العلاقات الأساسية بأسهم من السجل إلى العميل في الطلبات؛ لا يحدد اتجاه FK أو كل الأعمدة. عرض السعر له مصدر واحد مضبوط النوع والنطاق (طلب منتج أو خدمة)؛ لا يشترط أن يرتبط بكليهما. عنوان العميل والحقول والأدوار والمحتوى مفصلة في DOC-008. DIA-021 لا يثبت مساراً وحيداً لكل خدمة. ملفات SVG رسم مشتق من المصدر، فحص العرض الفعلي في GitHub وMermaid parser للمصادر الجديدة لم يجر بعد.
