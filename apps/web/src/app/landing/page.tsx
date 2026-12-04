import type { Metadata } from "next";

/*
 * Al-Riyada Control — landing page (Stitch trial).
 *
 * Method: the Stitch `stitch::react-components` skill applied by hand.
 * The real README (google-labs-code/stitch-skills, read 2026-12-04) says
 * Stitch designs become React components via the Stitch MCP server with
 * "automated validation and design token consistency", driven by an
 * uploaded DESIGN.md (`stitch::manage-design-system`). No Stitch MCP
 * server or API key exists in this environment, and no install/run was
 * allowed in this task — so the method was applied manually: the
 * DESIGN.md equivalent (design-system.md tokens) + the approved Arabic
 * copy (marketing-copy.md) + the Uiverse/Transitions map
 * (components-and-motion.md) turned into this React server component,
 * with every color/spacing/radius taken from the tokens and validated
 * by reading the files back.
 *
 * The live check page at apps/web/src/app/page.tsx is untouched.
 *
 * Integration note: the "./landing.css" import lives in this route's
 * layout.tsx (apps/web/src/app/landing/layout.tsx) — App Router allows
 * global CSS only in layouts. All rules here are scoped under `.landing`,
 * so the move is safe.
 */

export const metadata: Metadata = {
  title:
    "الريادة كنترول | اعرض خدماتك ومنتجاتك واستقبل طلباتك من مكان واحد",
  description:
    "منصة أعمال ديناميكية لشركتك في اليمن: كتالوج خدمات ومنتجات تكوّنه من لوحة التحكم، وطلبات وعروض أسعار تصل إليك مرتبة.",
};

export default function LandingPage() {
  return (
    <div lang="ar" dir="rtl" className="landing">
      <a className="skip-link" href="#main">
        تخطَّ إلى المحتوى
      </a>

      <header className="landing-header">
        <div className="landing-shell landing-header-inner">
          <p className="brand">الريادة كنترول</p>
          <nav className="landing-nav" aria-label="التنقل الرئيسي">
            <a href="#top">الرئيسية</a>
            <a href="#catalog">الكتالوج</a>
            <a href="#how">كيف تعمل</a>
            <a href="#faq">الأسئلة الشائعة</a>
          </nav>
          <a className="btn btn-primary" href="#quote">
            اطلب عرض سعر
          </a>
        </div>
      </header>

      <main id="main">
        {/* البطل — Hero */}
        <section className="hero" id="top" aria-labelledby="hero-title">
          {/* حشرات زخرفية تتحرك — للزينة فقط، بلا أي وظيفة */}
          <div className="insects" aria-hidden="true">
            <svg className="insect insect-butterfly" viewBox="0 0 48 36">
              <g className="wing wing-left">
                <ellipse cx="14" cy="12" rx="12" ry="10" fill="#7a541a" />
                <ellipse cx="15" cy="26" rx="8" ry="7" fill="#7a541a" opacity="0.55" />
                <circle cx="12" cy="10" r="2" fill="#ffffff" opacity="0.8" />
              </g>
              <g className="wing wing-right">
                <ellipse cx="34" cy="12" rx="12" ry="10" fill="#7a541a" />
                <ellipse cx="33" cy="26" rx="8" ry="7" fill="#7a541a" opacity="0.55" />
                <circle cx="36" cy="10" r="2" fill="#ffffff" opacity="0.8" />
              </g>
              <ellipse cx="24" cy="18" rx="2.5" ry="9" fill="#17203e" />
              <path d="M24 9 Q20 2 16 2 M24 9 Q28 2 32 2" stroke="#17203e" strokeWidth="1.2" fill="none" />
            </svg>
            <svg className="insect insect-bee" viewBox="0 0 44 30">
              <defs>
                <clipPath id="beeClip">
                  <ellipse cx="22" cy="18" rx="13" ry="9" />
                </clipPath>
              </defs>
              <g className="bee-wings">
                <ellipse cx="20" cy="7" rx="8" ry="4.5" fill="#ffffff" opacity="0.75" />
                <ellipse cx="28" cy="6" rx="7" ry="4" fill="#ffffff" opacity="0.6" />
              </g>
              <ellipse cx="22" cy="18" rx="13" ry="9" fill="#7a541a" />
              <g clipPath="url(#beeClip)">
                <rect x="19" y="8" width="3.5" height="20" fill="#17203e" />
                <rect x="27" y="8" width="3.5" height="20" fill="#17203e" />
              </g>
              <circle cx="10" cy="18" r="4.5" fill="#17203e" />
              <circle cx="8.5" cy="16.5" r="1.2" fill="#ffffff" />
              <path d="M35 18 L39 16.5 L39 19.5 Z" fill="#17203e" />
            </svg>
          </div>
          <div className="landing-shell">
            <h1 id="hero-title" className="hero-title">
              اعرض خدماتك ومنتجاتك، واستقبل طلبات عملائك من مكان واحد
            </h1>
            <p className="hero-sub">
              الريادة كنترول منصة أعمال ديناميكية لشركتك في اليمن. تضيف
              خدماتك ومنتجاتك وأسعارك من لوحة التحكم، فيظهر كتالوجك للعملاء
              ويصل طلبهم إليك مباشرة. صفحات خفيفة تعمل على الهاتف والإنترنت
              الضعيف.
            </p>
            <p className="hero-actions">
              <a className="btn btn-primary" href="#quote">
                اطلب عرض سعر
              </a>
              <a className="btn btn-secondary" href="#how">
                شاهد كيف تعمل المنصة
              </a>
            </p>
            <p className="hero-note">
              أرسل طلبك، ونعود إليك بعرض سعر واضح.
            </p>
          </div>
        </section>

        {/* المشكلة */}
        <section className="section" aria-labelledby="problem-title">
          <div className="landing-shell">
            <h2 id="problem-title">
              طلباتك مبعثرة بين المكالمات والرسائل والورق
            </h2>
            <p>
              يتصل بك عميل، ويراسلك آخر على واتساب، ويسأل ثالث عن السعر في
              تعليق. كل طلب في مكان، ولا سجل واحد يجمعها. تضيع الطلبات،
              وتتأخر الردود، ويذهب العميل إلى من يردّ أولاً.
            </p>
          </div>
        </section>

        {/* لماذا الريادة كنترول — 4 مزايا */}
        <section
          className="section"
          id="features"
          aria-labelledby="features-title"
        >
          <div className="landing-shell">
            <h2 id="features-title">لماذا الريادة كنترول</h2>
            <ul className="feature-grid">
              <li className="card">
                <h3>كتالوج يتغير معك</h3>
                <p>
                  أضف خدمة أو منتجاً أو غيّر سعراً من لوحة التحكم، فيظهر
                  التغيير لعملائك فوراً. لا تنتظر مبرمجاً ولا إعادة بناء
                  للموقع.
                </p>
              </li>
              <li className="card">
                <h3>كل طلب في سجل واحد</h3>
                <p>
                  تصل الطلبات وطلبات عروض الأسعار إلى لوحة الإدارة باسم
                  العميل وتفاصيل طلبه، فتتابعها من مكان واحد بدل البحث بين
                  التطبيقات.
                </p>
              </li>
              <li className="card">
                <h3>عرض سعر واضح لكل طلب</h3>
                <p>
                  يطلب العميل عرض سعر من صفحة الخدمة نفسها، وترد عليه بسعر
                  واحد موثق بدل تبادل الرسائل.
                </p>
              </li>
              <li className="card">
                <h3>يفتح على الهاتف أولاً</h3>
                <p>
                  عملاؤك يتصفحون من الهاتف، وكثير منهم على إنترنت ضعيف.
                  صفحات المنصة خفيفة وتفتح بسرعة.
                </p>
              </li>
            </ul>
          </div>
        </section>

        {/* الكتالوج والخدمات */}
        <section
          className="section"
          id="catalog"
          aria-labelledby="catalog-title"
        >
          <div className="landing-shell">
            <h2 id="catalog-title">ماذا يعرض كتالوجك؟</h2>
            <p>
              الكتالوج ليس قالباً ثابتاً. أنت تحدد ما يظهر فيه من لوحة
              التحكم: الخدمات التي تقدمها، والمنتجات التي تبيعها، والأسعار،
              وطريقة الطلب. يتغير الكتالوج كلما تغيّر نشاطك.
            </p>
            <p>أمثلة على ما يمكن أن يعرضه الكتالوج:</p>
            <ul className="catalog-grid">
              <li className="card">
                <h3>خدمات</h3>
                <p>
                  [يحتاج تأكيد: قائمة الخدمات الأولى التي ستُعرض عند الإطلاق]
                </p>
              </li>
              <li className="card">
                <h3>منتجات</h3>
                <p>
                  مثال مُكوَّن في المنصة: زرافان — [يحتاج تأكيد: ما هو
                  زرافان؟ فئته ووصفه وسعره وطريقة طلبه]
                </p>
              </li>
              <li className="card">
                <h3>عروض أسعار</h3>
                <p>
                  يطلب العميل عرض سعر لأي خدمة أو منتج من صفحته مباشرة.
                </p>
              </li>
            </ul>
          </div>
        </section>

        {/* كيف تعمل المنصة — 3 خطوات */}
        <section className="section" id="how" aria-labelledby="how-title">
          <div className="landing-shell">
            <h2 id="how-title">ثلاث خطوات تفصلك عن استقبال الطلبات</h2>
            <ol className="steps">
              <li>
                <h3>نجهّز نشاطك</h3>
                <p>
                  نضيف خدماتك ومنتجاتك وأسعارك إلى لوحة التحكم، ونرتب
                  الكتالوج كما يعرضه عملاؤك.
                </p>
              </li>
              <li>
                <h3>عملاؤك يتصفحون ويطلبون</h3>
                <p>
                  يفتح العميل الكتالوج من هاتفه، يجد ما يريد، ويرسل طلبه أو
                  طلب عرض سعر.
                </p>
              </li>
              <li>
                <h3>تدير كل شيء من لوحة واحدة</h3>
                <p>
                  تتابع الطلبات والعملاء وعروض الأسعار من لوحة الإدارة، وترد
                  على كل طلب من مكانه.
                </p>
              </li>
            </ol>
          </div>
        </section>

        {/* اطلب عرض سعر — النموذج */}
        <section className="section" id="quote" aria-labelledby="quote-title">
          <div className="landing-shell">
            <div className="panel">
              <h2 id="quote-title">اطلب عرض سعر</h2>
              <p>
                أخبرنا بما تحتاجه، ونعود إليك بعرض سعر واضح. [يحتاج تأكيد:
                خلال كم يصل الرد؟]
              </p>
              {/* No backend yet — wire this form to the quote endpoint when the API lands. */}
              <form method="post">
                <div className="field">
                  <label htmlFor="quote-name">
                    الاسم{" "}
                    <span className="required-mark" aria-hidden="true">
                      *
                    </span>{" "}
                    <span className="required-text">(مطلوب)</span>
                  </label>
                  <input
                    id="quote-name"
                    name="name"
                    type="text"
                    autoComplete="name"
                    required
                  />
                </div>
                <div className="field">
                  <label htmlFor="quote-phone">
                    رقم الهاتف{" "}
                    <span className="required-mark" aria-hidden="true">
                      *
                    </span>{" "}
                    <span className="required-text">(مطلوب)</span>
                  </label>
                  <input
                    id="quote-phone"
                    name="phone"
                    type="tel"
                    inputMode="tel"
                    autoComplete="tel"
                    dir="ltr"
                    required
                  />
                </div>
                <fieldset className="field fieldset">
                  <legend>نوع الطلب</legend>
                  <label className="radio-row">
                    <input type="radio" name="request-type" value="service" />{" "}
                    خدمة
                  </label>
                  <label className="radio-row">
                    <input type="radio" name="request-type" value="product" />{" "}
                    منتج
                  </label>
                  <label className="radio-row">
                    <input type="radio" name="request-type" value="quote" />{" "}
                    عرض سعر
                  </label>
                </fieldset>
                <div className="field">
                  <label htmlFor="quote-details">تفاصيل الطلب</label>
                  <textarea id="quote-details" name="details" rows={5} />
                </div>
                <button className="btn btn-primary btn-block" type="submit">
                  أرسل طلبي
                </button>
                <p className="form-note">
                  نستخدم رقم هاتفك للرد على طلبك فقط.
                </p>
              </form>
            </div>
          </div>
        </section>

        {/* الأسئلة الشائعة */}
        <section className="section" id="faq" aria-labelledby="faq-title">
          <div className="landing-shell">
            <h2 id="faq-title">الأسئلة الشائعة</h2>
            <div className="faq-list">
              <details className="faq-item">
                <summary>هل المنصة مخصصة لنشاط معين؟</summary>
                <p>
                  لا. المنصة لا ترتبط بمنتج أو قطاع بعينه. نكوّن الكتالوج
                  والخدمات من لوحة التحكم حسب نشاطك، سواء كنت تبيع منتجات أو
                  تقدم خدمات.
                </p>
              </details>
              <details className="faq-item">
                <summary>
                  هل أحتاج إلى مبرمج كلما أردت تغيير سعر أو إضافة منتج؟
                </summary>
                <p>
                  لا. تضيف المنتجات وتغيّر الأسعار من لوحة التحكم مباشرة،
                  ويظهر التغيير في الموقع فوراً.
                </p>
              </details>
              <details className="faq-item">
                <summary>هل يعمل الموقع على الهاتف والإنترنت الضعيف؟</summary>
                <p>
                  نعم. الموقع عربي أولاً، ومصمم للهاتف، وصفحاته خفيفة لتفتح
                  بسرعة على الاتصال الضعيف.
                </p>
              </details>
              <details className="faq-item">
                <summary>كيف تصلني الطلبات وطلبات عروض الأسعار؟</summary>
                <p>
                  تصل إلى لوحة الإدارة في حسابك، باسم العميل وتفاصيل طلبه.
                  [يحتاج تأكيد: هل يصل إشعار بالبريد أو واتساب أيضاً؟]
                </p>
              </details>
              <details className="faq-item">
                <summary>كم تكلفة المنصة؟</summary>
                <p>
                  [يحتاج تأكيد: لم يحدد المالك نموذج الأسعار بعد — اشتراك
                  شهري أم رسوم إعداد أم غير ذلك. لا تُنشر الصفحة بسعر قبل
                  تأكيده.]
                </p>
              </details>
            </div>
          </div>
        </section>

        {/* الدعوة الأخيرة */}
        <section
          className="section final-cta"
          aria-labelledby="final-cta-title"
        >
          <div className="landing-shell">
            <div className="panel final-cta-panel">
              <h2 id="final-cta-title">
                اعرض أعمالك، واستقبل طلباتك من مكان واحد
              </h2>
              <p>أرسل طلبك اليوم، ونعود إليك بعرض سعر واضح.</p>
              <p>
                <a className="btn btn-primary" href="#quote">
                  اطلب عرض سعر
                </a>
              </p>
            </div>
          </div>
        </section>
      </main>

      <footer className="landing-footer">
        <div className="landing-shell">
          <p className="footer-about">
            الريادة كنترول — منصة أعمال ديناميكية في اليمن.
          </p>
          <nav className="footer-nav" aria-label="روابط التذييل">
            <a href="#catalog">الكتالوج</a>
            <a href="#how">كيف تعمل</a>
            <a href="#faq">الأسئلة الشائعة</a>
            <a href="#quote">اطلب عرض سعر</a>
          </nav>
          <ul className="footer-contact">
            <li>الهاتف: [يحتاج تأكيد]</li>
            <li>واتساب: [يحتاج تأكيد]</li>
            <li>البريد الإلكتروني: [يحتاج تأكيد]</li>
            <li>العنوان: [يحتاج تأكيد: المدينة والعنوان]</li>
          </ul>
          <p className="footer-rights">
            © 2026 الريادة كنترول. جميع الحقوق محفوظة.
          </p>
        </div>
        {/* نملة تمشي على حافة التذييل — للزينة فقط */}
        <svg className="insect insect-ant" viewBox="0 0 56 22" aria-hidden="true">
          <path d="M15 7 Q12 2 8 2 M18 6 Q18 1 15 0" stroke="#17203e" strokeWidth="1.2" fill="none" />
          <ellipse cx="44" cy="13" rx="10" ry="7" fill="#17203e" />
          <circle cx="29" cy="12" r="5" fill="#17203e" />
          <circle cx="18" cy="11" r="5.5" fill="#17203e" />
          <circle cx="16" cy="9.5" r="1.2" fill="#ffffff" />
          <path d="M26 15 L22 21 M30 16 L30 22 M34 15 L38 21" stroke="#17203e" strokeWidth="1.5" fill="none" />
        </svg>
      </footer>
    </div>
  );
}
