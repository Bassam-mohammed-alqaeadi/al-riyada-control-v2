# DOC-014 — Local Environment | البيئة المحلية
- الإصدار: 0.4.0 | الحالة: draft | التاريخ: 2026-12-03 | المالك: التشغيل
- المصدر: تقرير المستخدم في المحادثة و[الخطة](../PROJECT-BLUEPRINT.md). لا وصول مباشر للجهاز، لا تحقق من وجود/توافق هذه النسخ.

| الأداة | القيمة المبلغ عنها |
|---|---|
| OS | Windows |
| PHP | 8.5.0 NTS VC++ 2022 x64، C:\php\php.exe |
| Composer | 2.9.2 |
| Laravel | ^12.0 |
| PostgreSQL | 16.4 |
| Node.js | v22.23.2 |
| npm | 12.0.2 |
| React / React DOM / types | ^19 |
| Next.js | 16.4.6 مع Turbopack |
| lucide-react | ^1.16.0 |
| @base-ui/react | ^1.5.0 |
| Web | http://localhost:3000 |
| API | http://127.0.0.1:8000 |
| DB | 127.0.0.1:5432 |

## قائمة تحقق M01 (PowerShell؛ لم تُشغل)
    Get-Command php, composer, node, npm, psql, git
    php -v
    php --ini
    php -m
    composer --version
    node --version
    npm --version
    psql --version
    git --version
    pg_isready -h 127.0.0.1 -p 5432
    Get-NetTCPConnection -LocalPort 3000,8000,5432 -ErrorAction SilentlyContinue
تحقق من extensions المطلوبة لـ Laravel وPostgreSQL (pdo_pgsql وغيرها حسب الحزم)، اتصال DB بحساب محدود وDB منفصلة local/test، مسار Git/line endings، TLS عند الحاجة. تحقق من توفر الإصدارات الفعلية ودورات الدعم ومتطلبات peer dependencies عبر وثائق رسمية وpackage metadata وقت التهيئة؛ لا تحديث تلقائي للإصدارات المبلغ عنها. سجل أي تعارض في CON-003 وADR، اختر نسخة مدعومة بموافقة. لا تستخدم credentials في أوامر محفوظة أو screenshots.
بعد إنشاء التطبيقات فقط: composer install / npm ci مع lockfiles موجودة، composer check-platform-reqs، php artisan about، npm ls، migrations على DB test أولاً. التشغيل: من apps/api: php artisan serve --host=127.0.0.1 --port=8000؛ من apps/web: npm run dev (port 3000). لا تفترض وجود المجلدات الآن. CORS/CSRF/cookies تختبر فعلياً مع اختلاف localhost و127.0.0.1؛ قد يلزم proxy أو توحيد hostname بقرار ADR.
## قابلية التكرار
.env.example آمن بلا secrets؛ .env محلي خارج Git، إعدادات الخادم منفصلة عن business config. scripts PowerShell أو أوامر cross-platform موثقة للتحقق/setup/start/test/stop. لا Docker مفروض؛ قيّم عند الحاجة. README أو runbook يوضح متطلبات وتشغيل وإيقاف وحل تعارض منافذ وrollback للمهاجرات التجريبية. سجل نتائج الجهاز والتاريخ والأمر لا بيانات حساسة؛ CI لا يغني عن اختبار Windows.

## ملاءمة التطوير المحلي
ابدأ بأدوات Windows المذكورة دون حاويات أو خدمات إضافية. مراعاة تنزيل الاعتماديات مرة واحدة مع lockfiles وcache آمن، تشغيل بسيط قابل للتكرار، لا حزم ثقيلة دون حاجة. لغة النظام العربية واتجاه RTL، locale/timezone وعملة قابلة للتكوين (Asia/Aden وYER افتراضيان مقترحان). لا تغيير الإصدارات أو ادعاء توافق قبل TASK-M01-001. لا شبكة محلية خارجية أو بيانات عملاء حقيقية أثناء الاختبار.
- لرفع وسائط الكتالوج (حتى 20 م.ب للفيديو) يجب أن تسمح إعدادات PHP المحلية بالحجم قبل تحقق التطبيق؛ القيم المقترحة `upload_max_filesize=25M` و`post_max_size=30M` في `C:\php\php.ini` ثم إعادة تشغيل الخادم. لا يلزم `php artisan storage:link`؛ التطبيق يبث الملفات عبر مسار API.

## أدوات M01 الفعلية (تحقق Windows — 2026-12-02)
- تم التحقق الفعلي على جهاز Windows (الفرع `feature/m01-bootstrap`):
  - **OS**: Windows (PowerShell 5.1)
  - **PHP**: `8.5.0` NTS VC++ 2022 x64 (`C:\php\php.exe`, ملف التهيئة `C:\php\php.ini`)؛ جميع الامتدادات المطلوبة محملة (`ctype, curl, dom, fileinfo, filter, hash, mbstring, openssl, pcre, PDO, pdo_pgsql, pgsql, session, tokenizer, xml, zip, bcmath, gd`؛ `intl` غير مفعل حالياً ولا تطلبه حزم M01).
  - **Composer**: `2.9.2` (`C:\ProgramData\ComposerSetup\bin\composer.bat`)؛ `laravel/framework v12.75.0`.
  - **PostgreSQL**: `16.4` (`C:\Program Files\PostgreSQL\16\bin\psql.exe`)؛ الخدمة `postgresql-x64-16` تعمل على `127.0.0.1:5432`؛ تم إنشاء المستخدم المحدود `al_riyada_app` (`NOSUPERUSER NOCREATEDB NOCREATEROLE`) وقاعدتي `al_riyada_control` (التطوير) و`al_riyada_control_test` (الاختبار).
  - **Node.js / npm**: `v22.23.2` / `12.0.2` (`C:\Users\bassa\AppData\Local\hermes\node\`)؛ ملاحظة: يوجد مسار ثانٍ لـ Node.js `v22.18.0` في `C:\Program Files\nodejs\` بترتيب لاحق في `PATH`.
  - **Next.js / React / TypeScript**: `next 16.4.6` (Turbopack)، `react 19.3.1`، `react-dom 19.3.1`، `typescript 5.9.3`، `eslint 9.39.5`.
  - **Git**: `2.51.0.windows.2` (`C:\Program Files\Git\cmd\git.exe`).
- [تقرير التشغيل](../implementation/M01-BOOTSTRAP.md) يملك سجل الاختبارات والنتائج. APP_TIMEZONE `UTC` للتخزين، وتوطين العرض `Asia/Aden` عند تنفيذ الإعدادات. الحزم المرئية مؤجلة لحين الحاجة.
