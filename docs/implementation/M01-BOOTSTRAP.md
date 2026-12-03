# M01 — التأسيس البرمجي | Bootstrap
- الحالة: in-progress؛ هذا التقرير دليل عمل وليس إغلاقاً.
- الفرع: feature/m01-bootstrap، مصدر النطاق [DOC-003](../foundation/DOC-003-SCOPE.md).
- ملاحظة 2026-12-03: نُقل المحتوى إلى المستودع al-riyada-control-v2؛ أسماء الفروع في هذا التقرير تاريخية. CI أخضر على commit 2410176 (التشغيل 47181894388).
- المعمارية المرشحة: تطبيق Laravel 12 واحد، Next.js 16.4.6/React 19، PostgreSQL. لا Redis أو Docker أو microservices. لا حزم UI قبل الحاجة.
- المصدر الرسمي: https://laravel.com/docs/12.x/installation و https://nextjs.org/docs/app/getting-started/installation ؛ تم تثبيت Next 16.4.6 وReact 19.3.1 على Windows وفق تقرير 7285b03.

## مهام M01
| ID | المخرج | الحالة |
|---|---|---|
| TASK-M01-001 | تحقق Windows والإصدارات وامتدادات PHP وDB | verified: Windows checked |
| TASK-M01-002 | ملفات Laravel وReact/Next.js الأولية وبيئة آمنة | verified: local env ready |
| TASK-M01-003 | OpenAPI لعمليتي health/ready واختبارات أولية | verified: 3/3 tests pass |
| TASK-M01-004 | تثبيت الاعتماديات وlockfiles والتحقق من التوافق | verified on 7285b03; new UI dependencies pending lock regeneration |
| TASK-M01-005 | إعداد قاعدة محلية محدودة الصلاحية وتجربة التكامل | verified: al_riyada_app & smoke-local passed |
| TASK-M01-006 | lint/typecheck/build/test وCI أولي وأتمتة المخططات | in-progress: 7285b03 local checks pass; imported UI pending validation |

## الأدلة والقيود (تحقق Windows — 2026-12-02)
- تم تشغيل `scripts/check-environment.ps1` بنجاح على Windows (PHP 8.5.0، Composer 2.9.2، Node v22.23.2، npm 12.0.2، PostgreSQL 16.4، Git 2.51.0).
- **Laravel (`apps/api`)**: تم تثبيت الاعتماديات (`laravel/framework v12.75.0`) وتوليد `composer.lock` و`.env` و`APP_KEY`. نجح `composer validate --strict`، و`composer check-platform-reqs`، و`php artisan about`، و`php artisan db:show`، و`php artisan route:list`، و`php artisan test` (`3 passed, 9 assertions`). ملاحظة: تشغيل `vendor\bin\phpunit.bat` غير متوفر في حزمة Windows؛ يُستخدم `php artisan test`.
- **PostgreSQL**: تم إنشاء الدور محدود الصلاحيات `al_riyada_app` وقاعدتي `al_riyada_control` و`al_riyada_control_test` بترميز `UTF8`.
- **Next.js (`apps/web`)**: تم تثبيت 346 حزمة (`0 vulnerabilities`) وتوليد `package-lock.json` و`.env.local` (كما أنشأ `next dev` ملف `apps/web/AGENTS.md` تلقائياً). نجح `npm run lint` و`npm run typecheck` و`npm run build` (Next.js 16.4.6 Turbopack).
- **التشغيل والتكامل (`smoke-local.ps1`)**: نجح `GET /up` (`200`)، و`GET /api/v1/health` (`{"data":{"status":"ok"}}`)، و`GET /api/v1/ready` (`{"data":{"status":"ready"}}`)، و`http://localhost:3000` (`data-connected="true"`، وحالة `data-connected="false"` عند إيقاف Laravel). لم يُتح فحص الواجهة عبر أداة المتصفح التلقائية بسبب تعطيل أدوات التنقل في `chrome_devtools` ضمن هذه الجلسة؛ تم التحقق عبر HTTP/HTML.
- لا migrations أعمال في M01؛ مخطط مادي للنواة قبل M02، وتفاصيل metadata قبل M03. لا Auth أو CMS أو منتجات فعلية بعد. المعلم M01 يبقى `in-progress` لحين مراجعة المالك وإعداد CI.

## تشغيل Windows من الفرع
1. افتح PowerShell في جذر المستودع بعد جلب الفرع.
2. شغّل scripts/check-environment.ps1، ثم scripts/setup-local.ps1. لا تغيّر execution policy على مستوى النظام؛ استخدم جلسة مسموحة وفق إعداداتك. راجع أخطاء تثبيت npm 12 ولا توافق على install scripts غير معروفة.
3. أنشئ قاعدة PostgreSQL محلية باسم al_riyada_control وحساباً غير superuser بصلاحيات القاعدة فقط عبر pgAdmin أو psql، بكلمة مرور محلية قوية. عدّل apps/api/.env بقيمك الخاصة؛ لا ترفع الملف أو كلمة المرور. لا تجرّب على قاعدة إنتاج. APP_KEY يولد مرة واحدة فقط.
4. افتح طرفيتين: في apps/api شغّل php artisan serve --host=127.0.0.1 --port=8000، وفي apps/web شغّل npm run dev.
5. من الجذر شغّل scripts/smoke-local.ps1. افتح http://localhost:3000 وشاهد حالة الاتصال؛ /api/v1/ready يتحقق من PostgreSQL دون تفاصيل.
6. داخل apps/api: php artisan test، composer check-platform-reqs؛ داخل apps/web: npm run lint، npm run typecheck، npm run build. أرسل النتائج دون أسرار. اختبارات readiness تستخدم mocks؛ smoke يختبر قاعدة حقيقية.
7. ملفات القفل الأصلية مودعة في 7285b03؛ بعد تحديث التصميم الحالي استخدم npm install مرة واحدة لتحديث package-lock.json، ثم npm ci للتشغيل المتكرر. Composer دون تغيير.

## قرارات تحتاج تحقق
ADR-0002..0010 ما زالت مقترحة أو تحتاج تجارب M01. اعتماد baseline R1 ليس اعتماد كل حزمة أو سياسة أمن أو دفع. لا auth cookie عبر origins قبل حل CORS/CSRF في ADR-0006. الاتصال الأول server-side فقط. تشغيل localhost للتطوير، لا نشر إنتاج. CI بعد lockfiles؛ لا استهلاك Actions الآن.

## تنظيم الهيكل ونظام التصميم — التحديث التالي
تأكيد GitHub: 7285b03 موجود وملفا القفل قابلان للقراءة. سجل القفل Composer يحتوي 74 حزمة إنتاج و31 تطوير؛ npm lock يحتوي 400 مدخل (يشمل root/optional)، لا تساوي بالضرورة عدد الحزم المثبتة في تقرير Windows. نفذت أساس feature diagnostics وUI/shared/layout/brand وsemantic tokens، ونقلت النقل إلى lib/api. أضيف فحص /up إلى smoke فعلياً. ملفات القفل لم تتغير. كانت النسخة المصغرة مستخدمة في هذه الحزمة السابقة؛ استبدلت لاحقاً بالأصل الكامل في تحديث الدمج. لم تعد اختبارات Windows بعد هذه التغييرات؛ يلزم lint/typecheck/build، smoke، عرض 360/768/1440px، focus، فشل الخادم/DB. CI يحتاج تشغيل وفحص نتيجة، لا إغلاق M01 بعد.

## CI and test safety
أضيف مسار GitHub Actions واحد (m01-quality.yml) بحد 15 دقيقة، إلغاء التشغيل السابق المتكرر، trigger للـ PR عند تغييرات الكود أو العقود أو السكربتات فقط، وصلاحية قراءة. يستخدم PostgreSQL 16 مؤقتاً خاصاً بالـ runner وملفات القفل. فحوص PHP/Node والتكامل الفعلي، بلا نشر. phpunit.xml يثبت اسم قاعدة الاختبار والمنفذ والمضيف المحلي ويمنع DB_URL من تحويل الاتصال؛ قبل أول migration/اختبار كتابة يلزم تحقق صريح من هوية قاعدة الاختبار. لم يُعد تشغيل Windows أو يُتحقق من CI لهذا التحديث. أتمتة المخططات وتفاصيل اعتماد M01 متبقية؛ لا إغلاق.

## استيراد نظام التصميم — Commit 555f42e
تم دمج المكونات الأصلية وتغيير الهوية اللونية وفصل روابط الأعمال الزراعية، وإزالة ملفات التصميم الأولي. المصدر المرجعي [M01-DESIGN-IMPORT](M01-DESIGN-IMPORT.md). فحص صياغة 40 ملف TS/TSX و3 ملفات CSS ناجح محلياً، ولا تثبيت أو build أو lint أو typecheck لهذه النسخة. اتصال npm registry تعذر؛ القفل السابق محفوظ ولم يتم اختلاق قفل جديد. مطلوب npm install مرة واحدة على Windows ثم رفع القفل بعد الاختبار؛ CI يبقى صارماً. لا تعديل Laravel أو بيانات الأعمال في هذا التحديث ولا إغلاق للمعلم.
