# DOC-016 — Deployment | النشر والتشغيل والاسترجاع
- الإصدار: 0.2.0 | الحالة: draft | التاريخ: 2026-12-02 | المالك: التشغيل
- [Architecture](DOC-006-TECHNICAL-ARCHITECTURE.md)، [Quality](../governance/DOC-015-QUALITY.md)، [Repository policy](../governance/REPOSITORY-POLICY.md). لا مزود استضافة أو CI/CD أو بيئة إنتاج مفعلة.

![DIA-016 — Engineering diagram](../diagrams/DIA-016.svg)

<details>
<summary>Mermaid source — DIA-016 (editable)</summary>

```text
flowchart LR
  PR["Reviewed change"] --> CHECK["Lint / types / tests / security"]
  CHECK --> BUILD["Immutable build artifacts"]
  BUILD --> STAGE["Staging + safe migrations"]
  STAGE --> SMOKE["Smoke / contract / restore checks"]
  SMOKE --> APPROVE["Authorized release approval"]
  APPROVE --> PROD["Production rollout"]
  PROD --> MON["Monitor / reconcile"]
  MON --> FIX["Rollback compatible app or forward fix"]
```

</details>
نفس artifact المختبر يترقى للبيئة التالية بإعدادات تشغيل خارجية؛ لا بناء مختلف بلا دليل. local/test/staging/production منفصلة DB/secrets/storage/access. feature flags business-config versioned، لا استخدام flag لتعطيل أمان. build provenance/lockfile/commit/release notes/check outputs. GitHub Actions مقترحة: concurrency cancel stale، cache keyed by lockfiles، minimum permissions، job timeouts، no secrets for untrusted PR. لا CI ينشأ في M00، تفعيل checks في M01 حسب الميزانية والإتاحة.

## قاعدة البيانات والعمليات
preflight schema compatibility، backup قابل للاستعادة، expand/backfill/verify/switch/contract، فحص worker compatibility وإيقاف/تصريف آمن إذا كانت الوظائف الخلفية مستخدمة. عدم تشغيل destructive migration تلقائياً. rollback للتطبيق فقط إن بقي schema compatible؛ معاملات أو data migration قد تحتاج forward fix أو restore مع خطة فقد البيانات المقبولة. configuration rollback مستقل عن app release. smoke: health/readiness/auth/public read/DB/queue/critical workflow حسب النطاق؛ لا تنفيذ معاملات حقيقية في smoke دون تصميم آمن.
## الرصد والتعافي
health checks بدون أسرار، error rate/latency/queue lag/delivery failures/storage/DB ومؤشرات الأعمال مع correlation IDs. تنبيه قابل للتصرف ومالك runbook، لا PII في logs. DB backup + private file manifest + configs، encryption/access/retention، تجربة restore في بيئة معزولة مع فحص counts/invariants. أهداف RPO/RTO/SLO تعتمد بعد بيانات الحمل واحتياجات الشركة؛ لا أرقام مفترضة. مراجعة التشغيل: حجم ونمو، التكلفة، الدعم، مزودون، incident contact. لا إطلاق دون قبول المالك ومراجعة أمنية واختبار استرجاع موثق.

## تشغيل منخفض التعقيد والتكلفة
R1 يستهدف استضافة مناسبة لواجهة React وخادم Laravel وPostgreSQL مع TLS ونسخ ملفات/DB واختبار استعادة، لا بنية HA موزعة أو Kubernetes مفروضة. staging قد يكون بيئة اختبار معزولة بسيطة لا خدمة مكلفة مستقلة، لكنه لا يشارك أسرار أو بيانات الإنتاج. queue/cache/storage تضاف عند الحاجة المقاسة؛ لا تشغيل GitHub Actions ثقيل لكل تعديل نصي، ولا نشر إنتاج تلقائي قبل اعتماد المالك. فحص هاتف واتصال ضعيف، ضغط الصور، cache للمحتوى العام فقط حسب السياسة. DIA-016 مسار جودة ونشر عام ويمكن دمج خطواته منخفضة المخاطر في فحص واحد موثق. لا مزود أو تكلفة أو بوابة دفع معتمدة.
