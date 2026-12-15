# DOC-012 — Roles & Permissions | الهوية والصلاحيات
- الإصدار: 0.2.0 | الحالة: draft | التاريخ: 2026-12-02 | المالك: الأمان والأعمال
- [Security](DOC-011-SECURITY.md)، [Registry](DOC-004-SYSTEM-REGISTRY.md). الأدوار قوالب مقترحة وليست موظفين أو grants فعلية.

## نموذج التفويض
DOM-24 يملك users, roles, permissions, role_permissions, role_assignments. role قابل للتكوين من قدرات مسجلة؛ grant يحمل organization ونطاق branch/channel عند انطباقه ومدة. RBAC بسيط في R1 يحدد الفعل، وسياسات Laravel تضيق السياق والملكية والحقول؛ ABAC عام خيار توسعي لا شرط إطلاق؛ deny افتراضي، deny الصريح يتغلب على allow؛ fail closed عند غياب سياق. لا صلاحية global تعبر المؤسسات ضمنياً. service accounts مختلفة عن البشر وبنطاق محدود؛ جلسات/وظائف خلفية تعيد التحقق حسب نوع العملية. لا قبول scope غير مصدق من React.
![DIA-015 — Engineering diagram](../diagrams/DIA-015.svg)

<details>
<summary>Mermaid source — DIA-015 (editable)</summary>

```text
flowchart TD
  REQ["Actor + action + resource"] --> AUTH{"Authenticated?"}
  AUTH -->|No| DENY["Deny or public policy"]
  AUTH -->|Yes| CAP{"Registered permission?"}
  CAP -->|No| DENY
  CAP -->|Yes| SC{"Scope and record match?"}
  SC -->|No| DENY
  SC -->|Yes| POL{"Field and context policy?"}
  POL -->|No| DENY
  POL -->|Yes| SEP{"Approval / separation required?"}
  SEP -->|Satisfied| ALLOW["Allow + audit"]
  SEP -->|Missing| DENY
```

</details>
المسارات العامة لها policy مستقلة لا تعني وصولاً عاماً للبيانات الداخلية.

| قالب الدور | قدرات مرشحة | ممنوع افتراضياً |
|---|---|---|
| Platform administrator | registry/feature/settings metadata | كشف أسرار أو تجاوز invariants |
| Configuration designer | draft schemas/forms/rules | اعتماد نشره الحساس منفرداً |
| Configuration approver | مراجعة ونشر نسخة معتمدة | تعديل المسودة دون إبطال موافقة |
| Catalog manager | إنشاء وتعديل سجل/نوع ضمن التفويض | تكلفة أو مخزون خارج نطاقه |
| Content editor | مسودة صفحات ووسائط | نشر دون حق publish |
| Sales agent | عملاء وعروض ضمن نطاق | تجاوز خصم أو اعتماد نفسه |
| Field technician | المهام والزيارات المسندة | جميع عملاء الفروع أو بيانات مالية |
| Warehouse operator | حركات وحجز حسب السياسة | تغيير ledger أو تسوية غير مصرح |
| Finance officer | فواتير وتسويات مع صلاحية | حذف التاريخ أو اعتماد رد ذاتي |
| Executive / analyst | read models مع نطاق وmask | raw unrestricted exports |
| Auditor | تدقيق قراءة محددة | تعديل سجل التدقيق |
| Customer | سجلات حسابه وسياسات الخدمة | سجلات عملاء آخرين |
| Guest | محتوى عام وintake محدود | admin API |

## ضوابط التنفيذ
permission keys في DOC-013؛ registry في الخادم مصدر القدرات، لا توليد قدرة غير موجودة من Studio. field masks للقراءة والكتابة والبحث والتصدير؛ validate mass assignment؛ لا تغيير permission via arbitrary attribute. delegation مؤقت ومقيد بمصدر التفويض، إبطال عند تغيير الدور، ومراجعة فورية للعمليات الحساسة. break-glass فقط بسياسة معتمدة وتدقيق ومراجعة ولا يتجاوز ضوابط البيانات الأساسية.
اختبارات: scope mismatch، role revoke/session، field edit/read/export، job stale context، self approval، privilege escalation، public endpoint leak، direct API. المسؤوليات الإدارية الفعلية وحدود الموافقات المالية تحتاج تأكيد الشركة.

## الأدوار الافتراضية المقترحة في R1
| الدور | العمل اليومي |
|---|---|
| مدير الشركة | إعدادات الشركة، المستخدمون، مراجعة العمليات الحساسة، نشر حسب صلاحية |
| مسؤول المحتوى والكتالوج | صفحات ومنتجات وخدمات وأنواع وخصائص ضمن التفويض |
| مسؤول الطلبات والمبيعات | عملاء وطلبات وعروض سعر ومتابعة |
| موظف مساعد | المهام والسجلات المسندة أو المسموح بها فقط |
| عميل/زائر | محتوى وطلب عام، متابعة خاصة بعد تحقق |
الأدوار المتقدمة في الجدول السابق قوالب مستقبلية لا حسابات إلزامية؛ يمكن جمع المهام في شخص مخول، لا فصل اصطناعي لعمليات منخفضة المخاطر. لا يستطيع الشخص منح نفسه صلاحيات غير مفوض بها أو تجاوز الضوابط. موافقات حساسة حسب السياسة؛ DIA-015 مسار قرار عام، شرط الموافقة يُفحص فقط عند الحاجة. إضافة دور/صلاحية من قدرات الخادم المسجلة، لا توليد قدرة تنفيذية غير موجودة.
