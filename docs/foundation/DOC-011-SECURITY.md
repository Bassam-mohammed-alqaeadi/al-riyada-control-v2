# DOC-011 — Security | هندسة الأمان والخصوصية
- الإصدار: 0.2.0 | الحالة: draft | التاريخ: 2026-12-02 | المالك: الأمان
- [API](DOC-009-API.md)، [Roles](DOC-012-ROLES-PERMISSIONS.md)، [GOV-06](../governance/CONFIGURATION-GOVERNANCE.md). لا ادعاء امتثال أو فحص منفذ.

## حدود الثقة وتهديدات رئيسية
![DIA-014 — Engineering diagram](../diagrams/DIA-014.svg)

<details>
<summary>Mermaid source — DIA-014 (editable)</summary>

```text
flowchart LR
  B["Untrusted browser"] --> EDGE["TLS / rate limit"]
  EDGE --> APP["Laravel: auth + policy + validation"]
  APP --> DATA[("Scoped data")]
  APP --> FILE["Private files"]
  APP --> QUEUE["Jobs with verified context"]
  EXT["External providers"] --> VERIFY["Signature / replay validation"]
  VERIFY --> APP
  APP --> AUD["Redacted audit"]
```

</details>
| تهديد | ضابط تصميم / اختبار سلبي |
|---|---|
| IDOR وcross-org/branch | authorize لكل سجل وحقل ونطاق؛ اختبر ID صالح لجهة أخرى |
| حقن metadata/SQL/XSS | typed schema وallowlist ومكونات معروفة وتنقية rich text وparameterized queries |
| تصعيد صلاحيات | deny default، فصل منح الدور عن العمليات الحساسة، منع self-grant، مراجعة صلاحيات |
| فقد/تكرار معاملة | DB constraints، transactions، idempotency، reconciliation |
| اختطاف جلسة/CSRF/CORS | auth ADR، session rotate/revoke، secure cookies، origin allowlist وCSRF عند cookie |
| webhook مزور/replay | توقيع raw payload، freshness، dedupe، تحقق نتيجة مزود |
| ملف خبيث أو كشف مستند | تحقق MIME/content/size، quarantine وفحص مناسب، URLs موقعة قصيرة وpolicy |
| تسريب عبر تقارير/cache/export | scope + field authorization في query والنتيجة وjob؛ فصل cache، export محدود |
| عبث بإصدارات التهيئة | hash وموافقة عند الخطر وCAS وimmutable release وaudit |
| هجوم على supply chain | lockfiles وفحص اعتماديات وأسرار وCI least privilege، مراجعة تحديث |
| prompt injection أو بيانات AI | تعامل مع النص كبيانات غير موثوقة؛ لا تنفيذ تعليمات منه، أدوات محدودة وموافقة |
| إساءة الاستخدام/DoS | quotas، rate limit، bounded queries/rules وملفات، timeout ومراقبة |

## قواعد البيانات والخصوصية
تصنيف مقترح public/internal/confidential/restricted؛ بيانات العميل والموظف والهوية والمال والملفات الحساسة تقتصر على الغرض والمالك المخول. سجل inventory للبيانات (source/purpose/class/retention/access/deletion), consent عند الحاجة، حق التصحيح والحذف وفق سياسة وقيود معاملات وقانون يتحقق لاحقاً. لا بيانات إنتاج أو مفاتيح في Git/AI/test/log. أسرار خارج DB التهيئة؛ encryption transit/at rest حسب البيئة، rotation/access control. لا تعميم multi-tenant خارجي قبل نموذج عزل واختبارات.

## تدقيق واستجابة
سجل actor/action/resource/scope/time/correlation_id/decision/version/diff redacted؛ لا passwords/tokens أو payload كامل حساس؛ append-only وفق سياسة تخزين/احتفاظ. عمليات privileged تتطلب مراجعة/مصادقة إضافية بحسب الخطر. مراقبة أخطاء التفويض، anomalous export، failed auth، تغيير امتيازات، نشر تهيئة وفشل تكامل. خطة حادث: احتواء، إبطال وصول/مفاتيح، حفظ أدلة آمنة، تقييم أثر وإشعار وفق سياسة وقانون، إصلاح واختبار، postmortem. لا حذف الأدلة لتجميل النتائج.
قبل إطلاق: threat model تفصيلي، اختبار عزل API/UI/job/report، فحص dependencies/secrets، استعادة، سياسة الاحتفاظ وموافقات، مراجعة مختصة للامتثال والسلامة. لا قبول عائق أمني حرج. تفاصيل تنفيذ الأمان في M01/M02 وبوابات كل معلم.

## أمان عملي للإصدار الأول
حسابات الموظفين والمخولين بأدوار بسيطة وسياسات Laravel للسجل والنطاق؛ لا محرك ABAC قابل للبرمجة قبل حاجة مثبتة. طلب عام دون حساب عند السماح، rate limit، منع التكرار، لا كشف معلومات عبر رقم الطلب، حماية الملفات وبيانات الهاتف والعناوين. التحرير العادي لا يحتاج مراجعين متعددين؛ منح مدير، استيراد واسع، حذف/تغيير مخطط مستخدم، أسرار أو تسوية مالية: تحقق إضافي وتدقيق وموافقة بحسب الخطر مع عدم تصعيد المستخدم صلاحياته. لا تخفيف من صلاحيات الخادم أو ضوابط السلامة. HTTPS ونسخ واسترجاع قبل الإطلاق. قوانين وسياسات الشركة اليمنية تحتاج تحقق مختص قبل تفعيل المعاملات أو نشر معلومات حساسة.
