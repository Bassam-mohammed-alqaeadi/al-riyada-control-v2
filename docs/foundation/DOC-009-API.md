# DOC-009 — API | العقود والتكامل
- الإصدار: 0.2.0 | الحالة: draft | التاريخ: 2026-12-02 | المالك: المعماري
- ADR-0006 proposed. أمثلة REST /api/v1 وsnake_case متوافقة مع DOC-013؛ ليست endpoints منفذة. OpenAPI عقد قابل للتحقق في M01، generated TS client من المصدر الواحد.
- [Architecture](DOC-006-TECHNICAL-ARCHITECTURE.md)، [Security](DOC-011-SECURITY.md).

## عقد HTTP
GET قراءة بلا side effect، POST إنشاء/command، PATCH تغيير جزئي بمعرف إصدار/If-Match حيث يلزم؛ DELETE للأشياء التي تسمح سياسة حذفها فقط. transitions الحساسة commands لا تعديل status عام. 200/201/202/204، 400 malformed، 401 unauthenticated، 403 forbidden (أو 404 لإخفاء وجود سجل حسب سياسة ثابتة)، 404 missing، 409 conflict، 412 precondition، 422 validation، 429 rate limit، 5xx generic مع correlation ID. لا stack trace أو secret.
شكل success: data + meta اختيارية؛ list cursor أو pagination محدد في العقد مع حد max وسort allowlist. error: code ثابت، message مترجم، errors حقلية مقيدة، correlation_id. وقت ISO8601 UTC، money decimal string + currency، IDs opaque. الخادم يستخرج organization والscope من سياق موثق لا يثق بـ body/header وحده.

| endpoint candidate | policy | الوظيفة |
|---|---|---|
| GET /api/v1/product-types | catalog.product_type.read | تعريفات متاحة |
| POST /api/v1/product-types | catalog.product_type.create | إنشاء مسودة نوع |
| POST /api/v1/product-types/{id}/publish | catalog.product_type.publish | نشر بعد التحقق والموافقة عند الخطر |
| POST /api/v1/products | catalog.product.create | سجل مع schema version |
| GET /api/v1/products/{id} | catalog.product.read | قراءة الحقول المسموحة |
| POST /api/v1/service-requests | field_service.service_request.create | طلب خدمة |
| POST /api/v1/service-requests/{id}/transitions | field_service.service_request.transition | انتقال مصرح |
| POST /api/v1/configuration-releases/{id}/publish | platform_studio.configuration.publish | نشر تهيئة |
| POST /api/v1/commerce-orders | commerce.order.create | idempotent checkout عند تفعيل القدرة |
| POST /api/v1/integration-webhooks/{provider} | verified connector signature | استقبال حدث مزود |
هذه أسماء مرشحة، صلاحيات الزائر/العميل تختلف عن الإدارة؛ public read model لا يعرض admin schema أو حقول التكلفة.

## مثال إنشاء منتج
    POST /api/v1/products
    {
      "product_type_version_id": "opaque-id",
      "name": "Synthetic equipment",
      "attributes": {"warranty_months": 12, "manufacturer": "Test"}
    }
التحقق من schema pinned، المالك، قدرة نوع المنتج، حق الكتابة على الحقول، deny unknown keys؛ 422 للنوع الخاطئ، 409 لتعارض إصدار/sku، 201 عند إنشاء سجل صالح. لا نشر ضمن create افتراضياً. مثال اصطناعي.

## التوافق والموثوقية
- OpenAPI واحد في contracts/ عند M01، schema validation في CI، versioned deprecation policy، additive changes متوافقة واختبار consumers؛ تغيير كاسر يحتاج إصدار أو مسار انتقال معلن.
- idempotency key للعمليات غير الآمنة للتكرار: scope+actor+operation+request hash؛ replay النتيجة الأصلية لنفس payload؛ رفض إعادة المفتاح ببيانات مختلفة. TTL بعد تحليل زمن retry والمال. atomic persist مع المعاملة.
- Webhook: تحقق توقيع raw body والوقت/nonce وفق مزود، unique external event ID، retry وreconciliation، لا ثقة بحالة دفع من المتصفح.
- Events: envelope id/type/version/occurred_at/organization_id/aggregate_id/correlation_id/data minimal؛ transactional outbox، at-least-once مع dedupe؛ لا وعد exactly once.
- Auth candidate جلسة/Sanctum أو OAuth/OIDC حسب استخدام؛ CORS origin allowlist، CSRF عند cookie، secure/httpOnly/sameSite في إنتاج، تدوير وإلغاء، rate limits وfield masks. يحدد ADR بعد تجربة محلية.
- API clients لا تعتمد على أسماء داخلية للجداول. اختبارات التوافق والتحقق المباشر من API وتجاوز الواجهة، replay وconflict وunknown fields وscope، pagination، webhook tampering.

## عقد R1 المحلي
مسار مرشح POST /api/v1/product-inquiries لطلب منتج دون شراء، ومسار public intake لطلب خدمة ببيانات اتصال لازمة وعنوان وصفي حسب التغطية؛ idempotency لمنع الازدواج عند retry، rate limits ومكافحة الإساءة. الرد العام رقم مرجعي فقط بلا معلومات خاصة؛ متابعة العميل تتطلب هوية أو رمز متابعة عشوائي محدود/منتهي الصلاحية وفق ADR-0006، لا رقم طلب وحده. GET public catalog يعرض الحقول المنشورة المسموحة. الوسائل الهاتف/واتساب روابط قابلة للتكوين، لا مزود إرسال مفترض. عروض السعر decimal string مع currency_code (YER افتراضي قابل للتكوين). checkout/webhooks/settlement تؤجل إلى تفعيل R2. وثق OpenAPI تدريجياً للـ endpoints المنفذة فقط؛ الأمثلة المستقبلية ليست التزاماً بإتاحتها.
