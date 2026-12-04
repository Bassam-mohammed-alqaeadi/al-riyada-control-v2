import { checkApi } from "@/lib/api-health";

export const dynamic = "force-dynamic";

export default async function Home() {
  const connected = await checkApi();
  return (
    <main className="shell">
      <p className="eyebrow">بيئة التطوير · M01</p>
      <h1>الريادة كنترول</h1>
      <p className="intro">أساس المنصة الرقمية لإدارة المنتجات والخدمات. هذه شاشة تحقق هندسية وليست الموقع النهائي.</p>
      <section className="panel" aria-labelledby="status-title">
        <h2 id="status-title">حالة الاتصال بالخادم</h2>
        <p className="status" data-connected={connected}>
          <span aria-hidden="true" />
          {connected ? "خادم Laravel يستجيب" : "خادم Laravel غير متاح"}
        </p>
        <p>فحص الاتصال فقط؛ لا يثبت جاهزية قاعدة البيانات أو أنظمة الأعمال.</p>
      </section>
    </main>
  );
}
