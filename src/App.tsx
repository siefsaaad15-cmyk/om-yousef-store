import { Suspense, lazy, useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, type ApiResponse } from "./api";
const FIELDS: any = new Proxy({}, { get: () => new Proxy({}, { get: () => ({}) }) });
const SafeAreaTopScrim = (_: any) => null;
const fileToBase64 = (f: File) => new Promise<{dataBase64:string;mimeType:string}>((res,rej)=>{const r=new FileReader();r.onload=()=>{const d=String(r.result);res({dataBase64:d.split(",")[1]??"",mimeType:f.type})};r.onerror=rej;r.readAsDataURL(f)});
import heroImg from "./assets/hero.jpg";
import warehouseImg from "./assets/warehouse.jpg";
import galleryImg from "./assets/gallery.jpg";
import logoImg from "./assets/logo.jpg";
import logoMark from "./assets/logo-mark.jpg";
import factoryVideo from "./assets/factory.mp4";
import realVideo from "./assets/real.mp4";
import abayaVideo from "./assets/abaya.mp4";
import abaya2Video from "./assets/abaya2.mp4";
import heartsVideo from "./assets/hearts.mp4";
import trainingVideo from "./assets/training.mp4";
import boysVideo from "./assets/boys.mp4";
import boys2Video from "./assets/boys2.mp4";
import girlsVideo from "./assets/girls.mp4";
import { resolveImage } from "./productAssets";
// three.js is heavy; load the 3D wardrobe only after login, when a wardrobe
// or product actually opens — the login page must stay light in TikTok/WhatsApp browsers.
const Wardrobe3D = lazy(() => import("./Wardrobe3D").then((m) => ({ default: m.Wardrobe3D })));
const Product360 = lazy(() => import("./Wardrobe3D").then((m) => ({ default: m.Product360 })));
const storeGet = (k: string) => { try { return localStorage.getItem(k); } catch { return null; } };
const storeSet = (k: string, v: string) => { try { localStorage.setItem(k, v); } catch { /* in-app browser */ } };
const storeDel = (k: string) => { try { localStorage.removeItem(k); } catch { /* in-app browser */ } };
const tok = () => storeGet("oy-admin-token") ?? undefined;

type Store = ApiResponse<typeof api, "getStore">;
type Product = Store["products"][number];
type Deal = Store["deals"][number];
type Order = ApiResponse<typeof api, "createOrder">["order"];
type View = "login" | "home" | "products" | "deals" | "cart" | "checkout" | "success" | "track" | "about" | "contact" | "faq" | "privacy" | "terms" | "admin";
type CartItem = { key: string; kind: "product" | "deal"; refId: number; name: string; unitPrice: number; qty: number; size: string; color: string; image: string; minOrder: number; stock: number };
const tierPrice = (size: string, fallback: number) => { const m = size.match(/(\d+)\s*جنيه/); return m ? Number(m[1]) * 100 : fallback; };
const egp = (p: number) => `${(p / 100).toLocaleString("ar-EG", { maximumFractionDigits: 2 })} جنيه`;
const GOVS = ["القاهرة","الجيزة","الإسكندرية","الدقهلية","البحر الأحمر","البحيرة","الفيوم","الغربية","الإسماعيلية","المنوفية","المنيا","القليوبية","الوادي الجديد","السويس","أسوان","أسيوط","بني سويف","بورسعيد","دمياط","الشرقية","جنوب سيناء","كفر الشيخ","مطروح","الأقصر","قنا","شمال سيناء","سوهاج"];
const STATUS: Record<string, string> = { awaiting_whatsapp: "في انتظار إرسال الواتساب", awaiting_confirmation: "في انتظار التأكيد", confirmed: "تم التأكيد", preparing: "جاري التجهيز", shipped: "تم الشحن", delivered: "تم التسليم", cancelled: "ملغي" };
const digitsOnly = (v: string) => v.replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d))).replace(/[۰-۹]/g, (d) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(d))).replace(/\D/g, "");
const phoneDigits = (v: string) => { let d = digitsOnly(v); if (d.length === 12 && d.startsWith("20")) d = d.slice(2); if (d.length === 13 && d.startsWith("0020")) d = d.slice(4); return d.slice(0, 11); };
const waLink = (phone: string, msg: string) => `https://wa.me/2${phone.replace(/\D/g, "").replace(/^2/, "")}?text=${encodeURIComponent(msg)}`;

export function App() {
  const qc = useQueryClient();
  const store = useQuery({ queryKey: ["store"], queryFn: () => api.getStore({}) });
  const [customer, setCustomer] = useState<{ username: string; phone: string } | null>(() => { try { return JSON.parse(storeGet("oy-customer") ?? "null") as { username: string; phone: string } | null; } catch { return null; } });
  const [view, setView] = useState<View>(() => (storeGet("oy-customer") || storeGet("oy-admin-token")) ? "home" : "login");
  const [dark, setDark] = useState(() => storeGet("oy-dark") === "1");
  const [cart, setCart] = useState<CartItem[]>(() => { try { return JSON.parse(storeGet("oy-cart") ?? "[]") as CartItem[]; } catch { return []; } });
  const [selected, setSelected] = useState<Product | null>(null);
  const [selectedDeal, setSelectedDeal] = useState<Deal | null>(null);
  const [toast, setToast] = useState("");
  const [showRating, setShowRating] = useState(false);
  const [lastOrder, setLastOrder] = useState<Order | null>(null);
  const [catFilter, setCatFilter] = useState("");
  useEffect(() => { storeSet("oy-cart", JSON.stringify(cart)); }, [cart]);
  useEffect(() => {
    const token = storeGet("oy-customer-token");
    if (!customer) return;
    if (!token) { storeDel("oy-customer"); setCustomer(null); setView("login"); return; }
    let live = true;
    api.customerMe({ token }).then((r) => { if (live && !r.customer) { storeDel("oy-customer"); storeDel("oy-customer-token"); setCustomer(null); setView("login"); } }).catch(() => {});
    return () => { live = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => { document.documentElement.classList.toggle("dark", dark); storeSet("oy-dark", dark ? "1" : "0"); }, [dark]);
  useEffect(() => { window.scrollTo({ top: 0 }); }, [view]);
  const go = (v: View) => {
    if (v !== "login" && !customer && !storeGet("oy-customer") && !storeGet("oy-admin-token")) {
      setView("login");
      setToast("سجّل دخولك الأول عشان بياناتك تتخزن وتقدر تكمل 👤");
      setTimeout(() => setToast(""), 3200);
      return;
    }
    setView(v);
  };
  const addToCart = (item: Omit<CartItem, "key">) => {
    const key = `${item.kind}-${item.refId}-${item.size}-${item.color}`;
    setCart((c) => {
      const ex = c.find((x) => x.key === key);
      if (ex) return c.map((x) => x.key === key ? { ...x, qty: x.stock > 0 ? Math.min(x.stock, x.qty + item.qty) : x.qty + item.qty } : x);
      return [...c, { ...item, key }];
    });
    setToast(`اتضاف «${item.name}» للسلة ✅`); setTimeout(() => setToast(""), 2600);
  };
  const data = useMemo(() => store.data ? { ...store.data,
    products: store.data.products.map((p) => ({ ...p, images: p.images.map(resolveImage) })),
    deals: store.data.deals.map((d) => ({ ...d, images: d.images.map(resolveImage) })),
  } : undefined, [store.data]);
  const settings = data?.settings;
  const cartCount = cart.reduce((s, i) => s + i.qty, 0);

  return (
    <div dir="rtl" className="min-h-screen bg-[var(--bg)] text-[var(--text)]">
      <SafeAreaTopScrim backgroundColor="var(--charcoal)" />
      <header className="sticky top-0 z-40 bg-[#141414] text-[#fff6e3] shadow-lg">
        <div className="hazard h-1.5" />
        <div className="mx-auto flex max-w-6xl items-center gap-2 px-3 py-2.5">
          <button type="button" onClick={() => go("home")} className="flex items-center gap-2 text-start" aria-label="الرئيسية — مصنع أم يوسف">
            <img src={logoMark} alt="شعار مصنع أم يوسف" className="h-11 w-11 shrink-0 rounded-xl object-cover" />
            <span className="hidden leading-tight min-[460px]:block"><span className="block whitespace-nowrap text-sm font-black sm:text-base">مصنع أم يوسف للملابس</span><span className="block whitespace-nowrap text-xs text-[#f5b301] font-bold">مكسب التاجر يهمنا</span></span>
          </button>
          <nav className="ms-auto hidden items-center gap-1 md:flex" aria-label="التنقل الرئيسي">
            {([["home","الرئيسية"],["products","المنتجات"],["deals","صفقات المصنع"],["about","عن المصنع"],["faq","الأسئلة"],["contact","تواصل"]] as [View,string][]).map(([v,l]) => (
              <button key={v} type="button" onClick={() => go(v)} className={`rounded-full px-3 py-2 text-sm font-bold ${view===v?"bg-[var(--accent)] text-black":"hover:bg-white/10"}`}>{l}</button>
            ))}
          </nav>
          <button type="button" onClick={() => go("login")} className="ms-auto md:ms-0 shrink-0 rounded-full bg-[var(--accent)] px-3 py-2 text-sm font-black text-black" aria-label={customer ? `حساب ${customer.username}` : "تسجيل الدخول أو إنشاء حساب"}>{customer ? `👤 ${customer.username}` : "👤 دخول / تسجيل"}</button>
          <button type="button" aria-label={dark ? "الوضع الفاتح" : "الوضع الليلي"} onClick={() => setDark(!dark)} className="rounded-full bg-white/10 px-3 py-2">{dark ? "☀️" : "🌙"}</button>
          <button type="button" aria-label={`سلة التسوق، ${cartCount} قطعة`} onClick={() => go("cart")} className="relative rounded-full bg-[var(--accent)] px-3 py-2 font-black text-black">🛒{cartCount > 0 && <span className="absolute -top-1 -start-1 rounded-full bg-red-600 px-1.5 text-xs text-white">{cartCount}</span>}</button>
        </div>
        <nav className="flex gap-1 overflow-x-auto px-3 pb-2 md:hidden" aria-label="تنقل الموبايل">
          {([["home","الرئيسية"],["products","المنتجات"],["deals","الصفقات 🔥"],["track","تتبع طلب"],["about","عن المصنع"],["contact","تواصل"]] as [View,string][]).map(([v,l]) => (
            <button key={v} type="button" onClick={() => go(v)} className={`shrink-0 rounded-full px-3 py-1.5 text-sm font-bold ${view===v?"bg-[var(--accent)] text-black":"bg-white/10"}`}>{l}</button>
          ))}
        </nav>
      </header>

      {store.isPending && <div className="p-10 text-center"><img src={logoImg} alt="شعار مصنع أم يوسف" className="mx-auto w-44 rounded-3xl" /><p className="mt-4 font-black">جاري تحميل المتجر…</p></div>}
      {store.error && <div className="mx-auto max-w-md p-6 text-center"><p className="font-bold">حصلت مشكلة في تحميل المتجر</p><button type="button" className="mt-3 rounded-full bg-[var(--accent)] px-5 py-2 font-black text-black" onClick={() => store.refetch()}>حاول تاني</button></div>}

      {data && settings && (
        <main>
          {view === "home" && <Home data={data} go={go} onProduct={setSelected} onDeal={setSelectedDeal} addToCart={addToCart} setCat={(c) => { setCatFilter(c); go("products"); }} />}
          {view === "products" && <Catalog data={data} initialCat={catFilter} onProduct={setSelected} addToCart={addToCart} go={go} />}
          {view === "deals" && <DealsPage data={data} onDeal={setSelectedDeal} addToCart={addToCart} go={go} />}
          {view === "cart" && <CartPage cart={cart} setCart={setCart} settings={settings} go={go} />}
          {view === "checkout" && <Checkout cart={cart} setCart={setCart} settings={settings} customer={customer} go={go} onDone={(o) => { setLastOrder(o); setCart([]); go("success"); }} />}
          {view === "success" && lastOrder && <Success order={lastOrder} settings={settings} go={go} />}
          {view === "track" && <Track />}
          {view === "about" && <About settings={settings} go={go} />}
          {view === "contact" && <Contact settings={settings} />}
          {view === "faq" && <Faq settings={settings} />}
          {view === "privacy" && <Legal title="سياسة الخصوصية" body={["بنجمع بيانات الطلب بس (الاسم، رقم الموبايل، المحافظة، العنوان) عشان نجهز طلبك ونتواصل معاك على واتساب.","مش بنبيع بياناتك ولا بنشاركها مع طرف تالت غير شركات الشحن عند الحاجة لتوصيل الطلب.","تقدر تطلب حذف بياناتك في أي وقت من خلال واتساب المصنع."]} />}
          {view === "terms" && <Legal title="الشروط والأحكام" body={["البيع بالجملة، ولكل منتج وصفقة حد أدنى للطلب موضح في صفحته.","الأسعار بالجنيه المصري، ومصاريف الشحن يتم تأكيدها على الواتساب قبل التنفيذ.","الطلب لا يُعتبر مؤكدًا إلا بعد تأكيد المصنع على واتساب.","الدفع عند الاستلام أو فودافون كاش حسب الاتفاق على واتساب، وحالة الدفع بتفضل «قيد الانتظار» لحد التأكيد.","الفاتورة المعروضة في الموقع هي فاتورة طلب إلكترونية وليست فاتورة ضريبية رسمية."]} />}
          {view === "login" && <LoginPage settings={settings} customer={customer} setCustomer={setCustomer} go={go} setToast={setToast} onLoggedIn={() => { if (storeGet("oy-rated-google") !== "1") setShowRating(true); }} />}
          {view === "admin" && <AdminGate qc={qc} isOwner={data.isOwner} />}
        </main>
      )}

      {data && settings && (
        <footer className="mt-14 bg-[#141414] text-[#fff6e3]">
          <div className="hazard h-1.5" />
          <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 md:grid-cols-3">
            <div><img src={logoImg} alt="شعار مصنع أم يوسف للملابس الجاهزة — جملة للمكاتب والمحلات" className="mb-3 w-36 rounded-2xl" /><p className="text-lg font-black">مصنع أم يوسف للملابس</p><p className="mt-1 font-bold text-[#f5b301]">مكسب التاجر يهمنا</p><p className="mt-3 text-sm text-white/70">{settings.address}</p></div>
            <div className="flex flex-col items-start gap-2 text-sm font-bold">
              <button type="button" onClick={() => go("products")}>المنتجات</button>
              <button type="button" onClick={() => go("deals")}>صفقات المصنع</button>
              <button type="button" onClick={() => go("login")}>تسجيل الدخول / حساب جديد</button>
              <button type="button" onClick={() => go("track")}>تتبع طلبك</button>
              <button type="button" onClick={() => go("faq")}>الأسئلة الشائعة</button>
              <button type="button" onClick={() => go("privacy")}>سياسة الخصوصية</button>
              <button type="button" onClick={() => go("terms")}>الشروط والأحكام</button>
              <button type="button" onClick={() => go("admin")} className="text-white/50">لوحة الإدارة</button>
            </div>
            <div className="flex flex-col items-start gap-2 text-sm font-bold">
              <a href={waLink(settings.whatsapp, "السلام عليكم، عايز أستفسر عن منتجات مصنع أم يوسف")} target="_blank" rel="noreferrer">💬 واتساب: {settings.whatsapp}</a>
              <p>📱 فودافون كاش: {settings.vodafoneCash}</p>
              <a href={settings.facebook} target="_blank" rel="noreferrer">فيسبوك المصنع</a>
              <a href={settings.whatsappGroup} target="_blank" rel="noreferrer">جروب واتساب العروض</a>
              <a href={settings.telegram} target="_blank" rel="noreferrer">قناة تيليجرام</a>
              <a href={settings.mapsUrl} target="_blank" rel="noreferrer">📍 موقع المصنع على الخريطة</a>
            </div>
          </div>
        </footer>
      )}
      {settings && <a aria-label="تواصل واتساب" href={waLink(settings.whatsapp, "السلام عليكم، عايز أستفسر عن منتجات مصنع أم يوسف للملابس")} target="_blank" rel="noreferrer" className="fixed bottom-safe-offset-5 start-4 z-40 grid h-14 w-14 place-items-center rounded-full bg-[#25d366] text-2xl shadow-xl">💬</a>}
      {toast && <div role="status" className="fixed left-1/2 top-24 z-50 w-[calc(100%-2rem)] max-w-md -translate-x-1/2 rounded-2xl bg-[#141414] px-5 py-3 text-center font-bold text-white shadow-xl ring-1 ring-[#f5b301]/70">{toast}</div>}
      {showRating && (
        <div role="dialog" aria-label="قيّمنا على جوجل" className="fixed inset-x-3 bottom-safe-offset-4 z-50 mx-auto max-w-md rounded-3xl bg-[#141414] p-4 text-[#fff6e3] shadow-2xl ring-1 ring-[#f5b301]/60">
          <div className="flex items-start gap-3">
            <span className="text-3xl" aria-hidden="true">⭐</span>
            <div className="flex-1">
              <p className="font-black">قيّمنا على جوجل</p>
              <p className="text-sm text-white/75">رأيك بيفرق معانا وبيساعد تجار تانيين يعرفوا المصنع. دوس وقيّم مصنع أم يوسف على خرائط جوجل.</p>
            </div>
            <button type="button" aria-label="إغلاق تنبيه التقييم" className="rounded-full bg-white/10 px-2.5 py-1 font-black" onClick={() => setShowRating(false)}>✕</button>
          </div>
          <div className="mt-3 flex gap-2">
            <a href="https://maps.google.com/?q=31.402769,31.738138" target="_blank" rel="noreferrer"
              className="flex-1 rounded-full bg-[#f5b301] px-4 py-3 text-center font-black text-black"
              onClick={() => { storeSet("oy-rated-google", "1"); setShowRating(false); }}>⭐ قيّم المصنع على جوجل</a>
            <button type="button" className="rounded-full bg-white/10 px-4 py-3 font-black" onClick={() => setShowRating(false)}>بعدين</button>
          </div>
        </div>
      )}
      {selected && settings && <ProductModal p={selected} settings={settings} close={() => setSelected(null)} addToCart={addToCart} go={go} related={(data?.products ?? []).filter((x) => x.id !== selected.id && x.category === selected.category).slice(0, 4)} onProduct={setSelected} />}
      {selectedDeal && settings && <DealModal d={selectedDeal} settings={settings} close={() => setSelectedDeal(null)} addToCart={addToCart} go={go} />}
    </div>
  );
}

const btn = "rounded-full bg-[var(--accent)] px-5 py-3 font-black text-black shadow hover:brightness-105 active:scale-[.98] transition";
const btnGhost = "rounded-full border-2 border-[var(--border)] bg-[var(--surface)] px-5 py-3 font-black";
const inputCls = "w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] px-4 py-3 font-semibold outline-none focus:border-[var(--accent)]";

function EmptyCatalog({ go }: { go: (v: View) => void }) {
  return <div className="rounded-3xl border-2 border-dashed border-[var(--border)] bg-[var(--surface)] p-8 text-center">
    <p className="text-5xl">🧵</p><h3 className="mt-3 text-xl font-black">الكتالوج بيجهز دلوقتي</h3>
    <p className="mx-auto mt-2 max-w-md text-[var(--dim)]">لسه ما اتضافتش منتجات حقيقية هنا — أول ما المصنع ينزل منتجاته هتلاقيها بصورها وأسعار الجملة. لحد ما ده يحصل، كلمنا واتساب أو تابع صفحة فيسبوك لأحدث الشغل.</p>
    <div className="mt-4 flex flex-wrap justify-center gap-2"><button type="button" className={btn} onClick={() => go("deals")}>شوف صفقات المصنع</button><button type="button" className={btnGhost} onClick={() => go("contact")}>تواصل معانا</button></div>
  </div>;
}

function ProductCard({ p, onProduct, addToCart, list }: { p: Product; onProduct: (p: Product) => void; addToCart: (i: Omit<CartItem, "key">) => void; list?: boolean }) {
  const price = p.offerPrice ?? p.price;
  return <article className={`relative overflow-hidden rounded-3xl bg-[var(--surface)] shadow-sm ring-1 ring-[var(--border)] ${list ? "flex" : ""}`}>
    {!list && <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 z-10 flex flex-col items-center"><span className="h-5 w-5 rounded-full border-[3px] border-[#8a6d2f] border-b-transparent" /><span className="h-1 w-3/4 rounded bg-gradient-to-l from-transparent via-[#8a6d2f] to-transparent" /></div>}
    <button type="button" onClick={() => onProduct(p)} aria-label={`عرض ${p.name}`} className={list ? "w-36 shrink-0" : "block w-full"}>
      {p.images[0] ? <img loading="lazy" decoding="async" src={p.images[0]} alt={p.name} className={`${list ? "h-full min-h-44" : "aspect-[3/4]"} w-full bg-gradient-to-b from-[#241a10] to-[#120d08] object-contain`} />
        : <span className={`grid ${list ? "h-full min-h-44" : "aspect-[3/4]"} w-full place-items-center bg-[#141414] text-5xl`}>👕</span>}
    </button>
    <div className="p-4">
      <p className="text-xs font-bold text-[var(--gold)]">{p.category}{p.sku ? ` · كود ${p.sku}` : ""}</p>
      <h3 className="mt-1 font-black leading-snug">{p.name}</h3>
      <p className="mt-1 text-sm text-[var(--dim)]">{p.minOrder > 0 ? `حد أدنى ${p.minOrder} قطعة` : "الحد الأدنى يُؤكَّد على واتساب"}{p.stock >= 10000 ? " · متاح" : p.stock > 0 ? ` · متاح ${p.stock}` : p.stock === 0 ? " · نفدت الكمية" : ""}</p>
      {price > 0 ? <p className="mt-2"><span className="text-xl font-black text-[var(--gold)]">{p.sizes.some((x) => x.includes("جنيه")) ? `من ${egp(price)}` : egp(price)}</span> <span className="text-sm font-bold">/ قطعة</span>{p.offerPrice && <span className="ms-2 text-sm line-through opacity-60">{egp(p.price)}</span>}</p>
      : <p className="mt-2 text-lg font-black text-[var(--gold)]">السعر على الواتساب 💬</p>}
      <div className="mt-3 flex gap-2">
        {price > 0 && <button type="button" disabled={p.stock === 0} className={`${btn} flex-1 px-3 py-2.5 text-sm disabled:opacity-40`} onClick={() => addToCart({ kind: "product", refId: p.id, name: p.name, unitPrice: tierPrice(p.sizes[0] ?? "", price), qty: Math.max(1, p.minOrder), size: p.sizes[0] ?? "", color: p.colors[0] ?? "", image: p.images[0] ?? "", minOrder: p.minOrder, stock: p.stock })}>🛒 ضيف للسلة</button>}
        <button type="button" className={`${btnGhost} px-3 py-2.5 text-sm`} onClick={() => onProduct(p)}>التفاصيل</button>
      </div>
    </div>
  </article>;
}

function DealCard({ d, onDeal, addToCart }: { d: Deal; onDeal: (d: Deal) => void; addToCart: (i: Omit<CartItem, "key">) => void }) {
  return <article className="overflow-hidden rounded-3xl bg-[#141414] text-[#fff6e3] shadow-lg ring-1 ring-[#f5b301]/40">
    {d.images[0] ? <img loading="lazy" decoding="async" src={d.images[0]} alt={d.title} className="aspect-[4/3] w-full bg-black object-contain" /> : <div className="grid aspect-[4/3] place-items-center bg-gradient-to-br from-[#2a2110] to-black text-6xl">🔥</div>}
    <div className="p-5">
      <p className="font-black text-[#f5b301]">صفقة مصنع</p>
      <h3 className="mt-1 text-xl font-black">{d.title}</h3>
      {d.soldOut ? <p className="mt-3 rounded-xl bg-red-600/20 px-4 py-3 font-black text-red-300">تم نفاد الكمية — انتظروا الصفقة القادمة</p> : <>
        {d.price > 0 ? <p className="mt-2 text-3xl font-black text-[#f5b301]">{egp(d.price)} <span className="text-sm text-white/70">/ قطعة</span></p>
        : <p className="mt-2 text-2xl font-black text-[#f5b301]">السعر على الواتساب 💬</p>}
        <p className="mt-1 text-sm text-white/70">{d.minOrder > 0 ? `حد أدنى ${d.minOrder} قطعة` : "الحد الأدنى يُؤكَّد على واتساب"}{d.stock >= 10000 ? " · متاح" : d.stock > 0 ? ` · المتبقي ${d.stock} قطعة` : ""}</p>
        <div className="mt-4 flex gap-2">
          {d.price > 0 && <button type="button" className={`${btn} flex-1`} onClick={() => addToCart({ kind: "deal", refId: d.id, name: d.title, unitPrice: d.price, qty: Math.max(1, d.minOrder), size: d.sizes[0] ?? "", color: d.colors[0] ?? "", image: d.images[0] ?? "", minOrder: d.minOrder, stock: d.stock })}>🛒 ضيف الصفقة</button>}
          <button type="button" className="rounded-full border-2 border-white/25 px-5 py-3 font-black" onClick={() => onDeal(d)}>التفاصيل</button>
        </div></>}
    </div>
  </article>;
}

function Section({ title, sub, children }: { title: string; sub?: string; children: React.ReactNode }) {
  return <section className="mx-auto max-w-6xl px-4 py-10"><h2 className="text-2xl font-black md:text-3xl">{title}</h2>{sub && <p className="mt-1 text-[var(--dim)]">{sub}</p>}<div className="mt-6">{children}</div></section>;
}

function Home({ data, go, onProduct, onDeal, addToCart, setCat }: { data: Store; go: (v: View) => void; onProduct: (p: Product) => void; onDeal: (d: Deal) => void; addToCart: (i: Omit<CartItem, "key">) => void; setCat: (c: string) => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const [off, setOff] = useState(0);
  useEffect(() => { const f = () => setOff(Math.min(80, window.scrollY * 0.25)); window.addEventListener("scroll", f, { passive: true }); return () => window.removeEventListener("scroll", f); }, []);
  return <div ref={ref}>
    <section className="relative overflow-hidden bg-black text-white">
      <img src={heroImg} alt="أجواء خطوط إنتاج الملابس في المصانع (صورة توضيحية)" className="absolute inset-0 h-[115%] w-full object-cover opacity-55" style={{ transform: `translateY(${-off}px)` }} />
      <div className="absolute inset-0 bg-gradient-to-t from-black via-black/40 to-transparent" />
      <div className="relative mx-auto max-w-6xl px-4 pb-16 pt-16 md:pb-24 md:pt-24">
        <p className="rise inline-block rounded-full bg-[#f5b301] px-4 py-1.5 font-black text-black">بيع جملة من المصنع مباشرة 🏭</p><span className="absolute bottom-4 end-4 rounded-full bg-black/60 px-3 py-1 text-xs font-bold text-white/80">صورة توضيحية</span>
        <h1 className="rise mt-4 max-w-2xl text-5xl font-black leading-[1.15] md:text-6xl" style={{ animationDelay: ".08s" }}>مكسب التاجر <span className="text-[#f5b301]">يهمنا</span></h1>
        <p className="rise mt-4 max-w-xl text-lg text-white/85" style={{ animationDelay: ".16s" }}>تصفح ملابس الجملة من مصنع أم يوسف في دمياط، اختار الكمية اللي تناسبك، واطلب على واتساب بفاتورة طلب واضحة قبل ما تبعت.</p>
        <div className="rise mt-7 flex flex-wrap gap-3" style={{ animationDelay: ".24s" }}>
          <button type="button" className={btn} onClick={() => go("products")}>تصفح المنتجات</button>
          <button type="button" className="rounded-full bg-white px-5 py-3 font-black text-black" onClick={() => go("deals")}>اكتشف الصفقات 🔥</button>
          <a className="rounded-full bg-[#25d366] px-5 py-3 font-black text-black" href={waLink(data.settings.whatsapp, "السلام عليكم، عايز أطلب من مصنع أم يوسف للملابس")} target="_blank" rel="noreferrer">اطلب دلوقتي 💬</a>
        </div>
        <div className="mt-10 grid max-w-lg grid-cols-3 gap-3 text-center">
          {[["من المصنع","بدون وسطاء"],["سعر القطعة","واضح قبل الطلب"],["واتساب","تأكيد سريع"]].map(([a,b]) => <div key={a} className="rounded-2xl bg-white/10 p-3 backdrop-blur"><p className="font-black text-[#f5b301]">{a}</p><p className="text-xs text-white/75">{b}</p></div>)}
        </div>
      </div>
      <div className="hazard relative h-2" />
    </section>

    <WardrobeSection data={data} onProduct={onProduct} setCat={setCat} />

    <Section title="🔥 صفقات المصنع" sub="صفقات بسعر قطعة مميز — بتظهر هنا بس لما المصنع يؤكدها">
      {data.deals.length ? <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{data.deals.slice(0, 6).map((d) => <DealCard key={d.id} d={d} onDeal={onDeal} addToCart={addToCart} />)}</div>
        : <div className="rounded-3xl bg-[#141414] p-8 text-center text-[#fff6e3]"><p className="text-4xl">🔥</p><p className="mt-2 text-lg font-black">مفيش صفقة شغالة دلوقتي</p><p className="text-white/70">أول ما تنزل صفقة مؤكدة هتظهر هنا بسعر القطعة والكمية المتبقية.</p><a className="mt-4 inline-block rounded-full bg-[#25d366] px-5 py-2.5 font-black text-black" href={data.settings.whatsappGroup} target="_blank" rel="noreferrer">انضم لجروب العروض</a></div>}
    </Section>

    <Section title="🎬 من المصنع على الطبيعة" sub="فيديوهات حقيقية من شغل المصنع والمنتجات">
      <div className="grid grid-cols-2 gap-4 md:grid-cols-3">
        {([[factoryVideo, "جودة المصنع"], [realVideo, "تصوير طبيعي من المصنع"], [abayaVideo, "عباية قطيفة شمواه"], [abaya2Video, "عباية قطيفة — تصميم تاني"], [heartsVideo, "دفاية حريمي قلوب"], [trainingVideo, "ترينج غطس سوفت — 325 جنيه"], [boysVideo, "ترنج ولادي ميلتون — 135 جنيه"], [boys2Video, "ترينج ولادي سوبر هشيرة"], [girlsVideo, "ترنج بناتي سوبر هشيرة"]] as [string, string][]).map(([src, label]) => (
          <figure key={label} className="overflow-hidden rounded-3xl bg-black ring-1 ring-[var(--border)]">
            <video src={src} controls playsInline preload="none" className="aspect-[3/4] w-full bg-black object-contain" aria-label={label} />
            <figcaption className="p-3 text-center font-black text-[#fff6e3]">{label}</figcaption>
          </figure>))}
      </div>
    </Section>
    <section className="mx-auto max-w-6xl px-4 pb-4">
      <div className="rounded-3xl bg-gradient-to-l from-[#f5b301] to-[#c9962e] p-6 text-center text-black shadow-lg">
        <p className="text-3xl" aria-hidden>⭐⭐⭐⭐⭐</p>
        <h2 className="mt-2 text-2xl font-black">قيّمنا على جوجل</h2>
        <p className="mx-auto mt-1 max-w-md font-semibold">رأيك بيفرق معانا وبيساعد تجار غيرك يوصلوا للمصنع. دوس وقيّم تجربتك على خرائط جوجل.</p>
        <a href="https://maps.google.com/?q=31.402769,31.738138" target="_blank" rel="noreferrer" className="mt-4 inline-block rounded-full bg-black px-6 py-3 font-black text-[#f5b301]">قيّمنا على جوجل ⭐</a>
      </div>
    </section>
    <section className="bg-[#141414] text-[#fff6e3]">
      <div className="mx-auto grid max-w-6xl items-center gap-8 px-4 py-14 md:grid-cols-2">
        <div><h2 className="text-3xl font-black">ليه تتعامل مع <span className="text-[#f5b301]">مصنع أم يوسف؟</span></h2>
          <ul className="mt-5 space-y-3 font-semibold text-white/85">
            <li>🏭 سعر مصنع مباشر — مكسبك يبدأ من سعر الشراء</li>
            <li>🧾 فاتورة طلب إلكترونية واضحة قبل الإرسال</li>
            <li>💬 تأكيد ومتابعة على واتساب مع فريق المبيعات</li>
            <li>📦 كميات مرنة للتجار والمحلات حسب المتاح</li>
            <li>📍 مصنع في كفر البطيخ – دمياط، تقدر تزورنا</li>
          </ul>
          <div className="mt-6 flex flex-wrap gap-3"><button type="button" className={btn} onClick={() => go("about")}>اعرف المصنع</button><a href={data.settings.facebook} target="_blank" rel="noreferrer" className="rounded-full bg-[#1877f2] px-5 py-3 font-black text-white">تابعنا على فيسبوك</a></div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <img src={warehouseImg} alt="مخازن ملابس جملة (صورة توضيحية)" className="h-64 w-full rounded-3xl object-cover" />
          <img src={galleryImg} alt="رفوف ملابس مطوية في مخزن (صورة توضيحية)" className="mt-8 h-64 w-full rounded-3xl object-cover" />
        </div>
      </div>
    </section>

    <Section title="طلب الجملة بيتم إزاي؟">
      <ol className="grid gap-4 md:grid-cols-4">
        {[["١","اختار المنتج أو الصفقة","حدد المقاس واللون والكمية (فوق الحد الأدنى)."],["٢","راجع فاتورة الطلب","شوف الإجمالي قبل الشحن بوضوح."],["٣","ابعت على واتساب","الطلب بيتحفظ ويتبعت جاهز للمصنع."],["٤","التأكيد والشحن","المصنع يؤكد الشحن والدفع معاك."]].map(([n,t,d]) => (
          <li key={n} className="rounded-3xl bg-[var(--surface)] p-5 ring-1 ring-[var(--border)]"><span className="grid h-11 w-11 place-items-center rounded-full bg-[var(--accent)] text-lg font-black text-black">{n}</span><h3 className="mt-3 font-black">{t}</h3><p className="mt-1 text-sm text-[var(--dim)]">{d}</p></li>
        ))}
      </ol>
      <p className="mt-4 rounded-2xl bg-[var(--surface)] px-5 py-3 font-bold ring-1 ring-[var(--border)]">🚚 {data.settings.shippingNote} · 📱 فودافون كاش: {data.settings.vodafoneCash}</p>
    </Section>
  </div>;
}


function WardrobeSection({ data, onProduct, setCat }: { data: Store; onProduct: (p: Product) => void; setCat: (c: string) => void }) {
  const cats = [...new Set([...data.categories, ...data.products.map((p) => p.category)])].filter((c) => data.products.some((p) => p.category === c));
  const [cat, setLocalCat] = useState("");
  const active = cats.includes(cat) ? cat : (cats[0] ?? "");
  if (!active) return null;
  const items = data.products.filter((p) => p.category === active);
  return <Section title="دواليب المصنع 🚪" sub="مش بنعرض منتجات وخلاص — افتح الدولاب بنفسك واتفرج على الشغل متعلّق على الشماعات">
    <div className="mb-4 flex flex-wrap gap-2">
      {cats.map((c) => <button key={c} type="button" aria-label={`افتح دولاب ${c}`} onClick={() => setLocalCat(c)}
        className={`rounded-full px-5 py-3 font-black shadow-sm transition active:scale-95 ${c === active ? "bg-[var(--accent)] text-black" : "bg-[var(--surface)] ring-1 ring-[var(--border)]"}`}>
        🚪 دولاب {c} <span className="text-sm opacity-70">({data.products.filter((p) => p.category === c).length})</span></button>)}
    </div>
    <Suspense fallback={<div className="grid h-64 place-items-center rounded-3xl bg-[#141414] font-black text-[#f5b301]">جاري فتح الدولاب… 🚪</div>}><Wardrobe3D category={active} products={items} onProduct={(id) => { const p = data.products.find((x) => x.id === id); if (p) onProduct(p); }} /></Suspense>
    <div className="mt-4 flex flex-wrap items-center gap-3">
      <button type="button" className={btn} onClick={() => setCat(active)}>شوف كل منتجات دولاب {active} ({items.length})</button>
      <p className="text-sm font-bold text-[var(--dim)]">دوس على أي منتج متعلّق جوه الدولاب عشان يظهر لك كامل وتقدر تلفه 360°</p>
    </div>
  </Section>;
}

function Catalog({ data, initialCat, onProduct, addToCart, go }: { data: Store; initialCat: string; onProduct: (p: Product) => void; addToCart: (i: Omit<CartItem, "key">) => void; go: (v: View) => void }) {
  const [q, setQ] = useState(""); const [cat, setCat] = useState(initialCat); const [size, setSize] = useState("");
  const [color, setColor] = useState(""); const [maxPrice, setMaxPrice] = useState(""); const [sort, setSort] = useState("latest");
  const [list, setList] = useState(false);
  const cats = [...new Set([...data.categories, ...data.products.map((p) => p.category)])];
  const sizes = [...new Set(data.products.flatMap((p) => p.sizes))];
  const colors = [...new Set(data.products.flatMap((p) => p.colors))];
  const items = useMemo(() => {
    let r = data.products.filter((p) =>
      (!q || p.name.includes(q) || p.description.includes(q) || p.sku.includes(q)) &&
      (!cat || p.category === cat) && (!size || p.sizes.includes(size)) && (!color || p.colors.includes(color)) &&
      (!maxPrice || (p.offerPrice ?? p.price) <= Number(maxPrice) * 100));
    if (sort === "price-asc") r = [...r].sort((a, b) => (a.offerPrice ?? a.price) - (b.offerPrice ?? b.price));
    if (sort === "price-desc") r = [...r].sort((a, b) => (b.offerPrice ?? b.price) - (a.offerPrice ?? a.price));
    if (sort === "popular") r = [...r].sort((a, b) => b.soldQty - a.soldQty);
    return r;
  }, [data.products, q, cat, size, color, maxPrice, sort]);
  return <div className="mx-auto max-w-6xl px-4 py-8">
    <h1 className="text-3xl font-black">{cat ? `🚪 دولاب ${cat}` : "دواليب المصنع 🚪"}</h1>
    <p className="mt-1 text-[var(--dim)]">افتح الدولاب، اتفرج على الشغل متعلّق على الشماعات، ودوس على أي منتج عشان تلفه 360° وتشوفه كامل.</p>
    {cats.length > 0 && <div className="mt-5">
      <div className="mb-3 flex flex-wrap gap-2">{cats.map((c) => <button key={c} type="button" aria-label={`دولاب ${c}`} onClick={() => setCat(c)} className={`rounded-full px-4 py-2.5 font-black ${((cat || cats[0]) === c) ? "bg-[var(--accent)] text-black" : "bg-[var(--surface)] ring-1 ring-[var(--border)]"}`}>🚪 {c}</button>)}</div>
      <Suspense fallback={<div className="grid h-64 place-items-center rounded-3xl bg-[#141414] font-black text-[#f5b301]">جاري فتح الدولاب… 🚪</div>}><Wardrobe3D category={cat || cats[0]!} products={data.products.filter((p) => p.category === (cat || cats[0]))} onProduct={(id) => { const p = data.products.find((x) => x.id === id); if (p) onProduct(p); }} /></Suspense>
    </div>}
    <div className="mt-5 grid gap-3 rounded-3xl bg-[var(--surface)] p-4 ring-1 ring-[var(--border)] md:grid-cols-3">
      <label className="font-bold">ابحث<input aria-label="بحث في المنتجات" className={inputCls} value={q} onChange={(e) => setQ(e.target.value)} placeholder="اسم المنتج أو الكود…" /></label>
      <label className="font-bold">التصنيف<select aria-label="تصنيف" className={inputCls} value={cat} onChange={(e) => setCat(e.target.value)}><option value="">كل التصنيفات</option>{cats.map((c) => <option key={c}>{c}</option>)}</select></label>
      <label className="font-bold">الترتيب<select aria-label="ترتيب" className={inputCls} value={sort} onChange={(e) => setSort(e.target.value)}><option value="latest">الأحدث</option><option value="price-asc">السعر: من الأقل</option><option value="price-desc">السعر: من الأعلى</option><option value="popular">الأكثر مبيعًا</option></select></label>
      <label className="font-bold">المقاس<select aria-label="مقاس" className={inputCls} value={size} onChange={(e) => setSize(e.target.value)}><option value="">كل المقاسات</option>{sizes.map((s) => <option key={s}>{s}</option>)}</select></label>
      <label className="font-bold">اللون<select aria-label="لون" className={inputCls} value={color} onChange={(e) => setColor(e.target.value)}><option value="">كل الألوان</option>{colors.map((c) => <option key={c}>{c}</option>)}</select></label>
      <label className="font-bold">أقصى سعر للقطعة (جنيه)<input aria-label="أقصى سعر" type="number" className={inputCls} value={maxPrice} onChange={(e) => setMaxPrice(e.target.value)} placeholder="مثال: 150" /></label>
    </div>
    <div className="mt-4 flex items-center justify-between"><p className="font-bold text-[var(--dim)]">{items.length} منتج</p>
      <div className="flex gap-2"><button type="button" aria-label="عرض شبكة" onClick={() => setList(false)} className={`rounded-full px-4 py-2 font-black ${!list ? "bg-[var(--accent)] text-black" : "bg-[var(--surface)] ring-1 ring-[var(--border)]"}`}>▦ شبكة</button>
      <button type="button" aria-label="عرض قائمة" onClick={() => setList(true)} className={`rounded-full px-4 py-2 font-black ${list ? "bg-[var(--accent)] text-black" : "bg-[var(--surface)] ring-1 ring-[var(--border)]"}`}>☰ قائمة</button></div></div>
    <div className="mt-5">{data.products.length === 0 ? <EmptyCatalog go={go} /> : items.length === 0 ? <p className="rounded-3xl bg-[var(--surface)] p-8 text-center font-bold">مفيش منتجات مطابقة للفلاتر دي — جرّب توسّع البحث.</p>
      : <div className={list ? "grid gap-4" : "grid gap-5 sm:grid-cols-2 lg:grid-cols-4"}>{items.map((p) => <ProductCard key={p.id} p={p} onProduct={onProduct} addToCart={addToCart} list={list} />)}</div>}</div>
  </div>;
}

function DealsPage({ data, onDeal, addToCart, go }: { data: Store; onDeal: (d: Deal) => void; addToCart: (i: Omit<CartItem, "key">) => void; go: (v: View) => void }) {
  return <div className="mx-auto max-w-6xl px-4 py-8">
    <h1 className="text-3xl font-black">🔥 صفقات المصنع</h1>
    <p className="mt-1 text-[var(--dim)]">كميات بسعر قطعة خاص للتجار — الصفقة بتظهر بس لما المصنع يؤكدها، والكمية المتبقية حقيقية.</p>
    <div className="mt-6">{data.deals.length ? <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{data.deals.map((d) => <DealCard key={d.id} d={d} onDeal={onDeal} addToCart={addToCart} />)}</div>
      : <div className="rounded-3xl bg-[#141414] p-10 text-center text-[#fff6e3]"><p className="text-5xl">🔥</p><h2 className="mt-3 text-xl font-black">مفيش صفقة شغالة دلوقتي</h2><p className="mt-2 text-white/70">تابع جروب واتساب وقناة تيليجرام عشان يوصلك تنبيه أول ما تنزل صفقة.</p>
        <div className="mt-5 flex flex-wrap justify-center gap-3"><a className="rounded-full bg-[#25d366] px-5 py-3 font-black text-black" href={data.settings.whatsappGroup} target="_blank" rel="noreferrer">جروب واتساب</a><a className="rounded-full bg-[#229ed9] px-5 py-3 font-black text-white" href={data.settings.telegram} target="_blank" rel="noreferrer">تيليجرام</a><button type="button" className={btn} onClick={() => go("products")}>تصفح المنتجات</button></div></div>}</div>
  </div>;
}

function Modal({ title, close, children }: { title: string; close: () => void; children: React.ReactNode }) {
  return <div className="fixed inset-0 z-50 overflow-y-auto bg-black/70 p-3" role="dialog" aria-label={title}>
    <div className="mx-auto my-6 max-w-2xl rounded-3xl bg-[var(--bg)] p-5 shadow-2xl">
      <div className="flex items-start justify-between gap-3"><h2 className="text-xl font-black">{title}</h2>
      <button type="button" aria-label="إغلاق" onClick={close} className="rounded-full bg-[var(--surface)] px-3 py-1.5 font-black ring-1 ring-[var(--border)]">✕</button></div>
      <div className="mt-4">{children}</div>
    </div></div>;
}
function QtySizeColor({ min, stock, sizes, colors, qty, setQty, size, setSize, color, setColor }: { min: number; stock: number; sizes: string[]; colors: string[]; qty: number; setQty: (n: number) => void; size: string; setSize: (s: string) => void; color: string; setColor: (s: string) => void }) {
  return <div className="grid gap-3 sm:grid-cols-3">
    <label className="font-bold">الكمية (حد أدنى {min})<span className="mt-1 flex items-center gap-2">
      <button type="button" aria-label="تقليل الكمية" className="rounded-full bg-[var(--surface)] px-3 py-2 font-black ring-1 ring-[var(--border)]" onClick={() => setQty(Math.max(min, qty - 1))}>−</button>
      <input aria-label="الكمية" type="number" className={`${inputCls} text-center`} value={qty} min={min} max={stock > 0 ? stock : undefined} onChange={(e) => setQty(Math.max(min, Number(e.target.value) || min))} />
      <button type="button" aria-label="زيادة الكمية" className="rounded-full bg-[var(--accent)] px-3 py-2 font-black text-black" onClick={() => setQty(stock > 0 ? Math.min(stock, qty + 1) : qty + 1)}>+</button></span></label>
    {sizes.length > 0 && <label className="font-bold">المقاس<select aria-label="اختيار المقاس" className={inputCls} value={size} onChange={(e) => setSize(e.target.value)}>{sizes.map((s) => <option key={s}>{s}</option>)}</select></label>}
    {colors.length > 0 && <label className="font-bold">اللون<select aria-label="اختيار اللون" className={inputCls} value={color} onChange={(e) => setColor(e.target.value)}>{colors.map((c) => <option key={c}>{c}</option>)}</select></label>}
  </div>;
}
function ProductModal({ p, settings, close, addToCart, go, related, onProduct }: { p: Product; settings: Store["settings"]; close: () => void; addToCart: (i: Omit<CartItem, "key">) => void; go: (v: View) => void; related: Product[]; onProduct: (p: Product) => void }) {
  const [qty, setQty] = useState(Math.max(1, p.minOrder)); const [size, setSize] = useState(p.sizes[0] ?? ""); const [color, setColor] = useState(p.colors[0] ?? "");
  useEffect(() => { setQty(Math.max(1, p.minOrder)); setSize(p.sizes[0] ?? ""); setColor(p.colors[0] ?? ""); }, [p.id]); // eslint-disable-line
  const basePrice = p.offerPrice ?? p.price;
  const price = tierPrice(size, basePrice);
  const item = { kind: "product" as const, refId: p.id, name: p.name, unitPrice: price, qty, size, color, image: p.images[0] ?? "", minOrder: p.minOrder, stock: p.stock };
  return <Modal title={p.name} close={close}>
    <Suspense fallback={p.images[0] ? <img loading="lazy" decoding="async" src={p.images[0]} alt={p.name} className="aspect-[3/4] w-full rounded-3xl bg-[#141414] object-contain" /> : <div className="grid aspect-[3/4] place-items-center rounded-3xl bg-[#141414] text-5xl">👕</div>}><Product360 images={p.images} name={p.name} /></Suspense>
    <p className="mt-4 text-sm font-bold text-[var(--gold)]">{p.category}{p.sku ? ` · كود ${p.sku}` : ""}{p.stock >= 10000 ? " · متاح" : p.stock > 0 ? ` · متاح ${p.stock} قطعة` : " · الكمية والحد الأدنى يُؤكَّدان على واتساب"}</p>
    {p.description && <p className="mt-2 whitespace-pre-line text-[var(--dim)]">{p.description}</p>}
    {basePrice > 0 ? <p className="mt-3 text-3xl font-black text-[var(--gold)]">{egp(price)} <span className="text-sm">/ قطعة</span></p> : <p className="mt-3 text-2xl font-black text-[var(--gold)]">السعر يُؤكَّد على واتساب 💬</p>}
    <div className="mt-4"><QtySizeColor min={Math.max(1, p.minOrder)} stock={p.stock} sizes={p.sizes} colors={p.colors} qty={qty} setQty={setQty} size={size} setSize={setSize} color={color} setColor={setColor} /></div>
    <p className="mt-3 font-black">{basePrice > 0 ? `الإجمالي: ${egp(price * qty)}` : "كلمنا واتساب لمعرفة السعر وتأكيد الكمية"}</p>
    <div className="mt-4 flex flex-wrap gap-2">
      {basePrice > 0 && <><button type="button" disabled={p.stock === 0 || qty < p.minOrder} className={`${btn} flex-1 disabled:opacity-40`} onClick={() => { addToCart(item); close(); }}>🛒 ضيف للسلة</button>
      <button type="button" disabled={p.stock === 0 || qty < p.minOrder} className="flex-1 rounded-full bg-[#141414] px-5 py-3 font-black text-[#f5b301] disabled:opacity-40" onClick={() => { addToCart(item); close(); go("checkout"); }}>اشتري دلوقتي</button></>}
      <a className="rounded-full bg-[#25d366] px-5 py-3 font-black text-black" target="_blank" rel="noreferrer" href={waLink(settings.whatsapp, `السلام عليكم، عايز أستفسر عن «${p.name}»${p.sku ? ` (كود ${p.sku})` : ""} ${basePrice > 0 ? ` بسعر ${egp(price)} للقطعة` : " وعايز أعرف سعر الجملة"}.`)}>💬 استفسر واتساب</a>
      <button type="button" className={btnGhost} onClick={() => { void navigator.clipboard?.writeText(`${p.name} — ${basePrice > 0 ? egp(price) + "/قطعة" : "السعر على الواتساب"} من مصنع أم يوسف للملابس`); }}>📋 نسخ للمشاركة</button>
      {p.facebookUrl && <a className="rounded-full bg-[#1877f2] px-5 py-3 font-black text-white" href={p.facebookUrl} target="_blank" rel="noreferrer">منشور فيسبوك</a>}
    </div>
    {related.length > 0 && <><h3 className="mt-6 font-black">منتجات مشابهة</h3><div className="mt-3 grid grid-cols-2 gap-3">{related.map((r) => <ProductCard key={r.id} p={r} onProduct={onProduct} addToCart={addToCart} />)}</div></>}
  </Modal>;
}
function DealModal({ d, settings, close, addToCart, go }: { d: Deal; settings: Store["settings"]; close: () => void; addToCart: (i: Omit<CartItem, "key">) => void; go: (v: View) => void }) {
  const [qty, setQty] = useState(Math.max(1, d.minOrder)); const [size, setSize] = useState(d.sizes[0] ?? ""); const [color, setColor] = useState(d.colors[0] ?? "");
  const item = { kind: "deal" as const, refId: d.id, name: d.title, unitPrice: d.price, qty, size, color, image: d.images[0] ?? "", minOrder: d.minOrder, stock: d.stock };
  return <Modal title={d.title} close={close}>
    <Suspense fallback={d.images[0] ? <img loading="lazy" decoding="async" src={d.images[0]} alt={d.title} className="aspect-[4/3] w-full rounded-3xl bg-black object-contain" /> : <div className="grid aspect-[4/3] place-items-center rounded-3xl bg-[#141414] text-5xl">🔥</div>}><Product360 images={d.images} name={d.title} /></Suspense>
    {d.description && <p className="mt-4 whitespace-pre-line text-[var(--dim)]">{d.description}</p>}
    {d.soldOut ? <p className="mt-4 rounded-2xl bg-red-600/15 px-5 py-4 text-center font-black text-red-500">تم نفاد الكمية — انتظروا الصفقة القادمة</p> : <>
      {d.price > 0 ? <p className="mt-3 text-3xl font-black text-[var(--gold)]">{egp(d.price)} <span className="text-sm">/ قطعة</span></p> : <p className="mt-3 text-2xl font-black text-[var(--gold)]">السعر يُؤكَّد على واتساب 💬</p>}
      <p className="font-bold text-[var(--dim)]">{d.stock > 0 ? `المتبقي ${d.stock} قطعة` : d.minOrder > 0 ? `الحد الأدنى للطلب ${d.minOrder} قطعة — الكمية بتبدأ من ${d.minOrder} وتزيد فوقها` : "الكمية والحد الأدنى يُؤكَّدان على واتساب"}{d.endsAt ? ` · تنتهي ${d.endsAt}` : ""}</p>
      <div className="mt-4"><QtySizeColor min={Math.max(1, d.minOrder)} stock={d.stock} sizes={d.sizes} colors={d.colors} qty={qty} setQty={setQty} size={size} setSize={setSize} color={color} setColor={setColor} /></div>
      <p className="mt-3 font-black">{d.price > 0 ? `الإجمالي: ${egp(d.price * qty)}` : "كلمنا واتساب لمعرفة سعر الصفقة وتأكيد الكمية"}</p>
      <div className="mt-4 flex flex-wrap gap-2">
        {d.price > 0 && <><button type="button" disabled={qty < d.minOrder} className={`${btn} flex-1 disabled:opacity-40`} onClick={() => { addToCart(item); close(); }}>🛒 ضيف الصفقة للسلة</button>
        <button type="button" disabled={qty < d.minOrder} className="flex-1 rounded-full bg-[#141414] px-5 py-3 font-black text-[#f5b301] disabled:opacity-40" onClick={() => { addToCart(item); close(); go("checkout"); }}>اشتري دلوقتي</button></>}
        <a className="rounded-full bg-[#25d366] px-5 py-3 font-black text-black" target="_blank" rel="noreferrer" href={waLink(settings.whatsapp, `السلام عليكم، عايز أستفسر عن صفقة «${d.title}» ${d.price > 0 ? ` بسعر ${egp(d.price)} للقطعة` : " وعايز أعرف سعرها"}.`)}>💬 استفسر واتساب</a>
      </div></>}
  </Modal>;
}

function CartPage({ cart, setCart, settings, go }: { cart: CartItem[]; setCart: (c: CartItem[]) => void; settings: Store["settings"]; go: (v: View) => void }) {
  const subtotal = cart.reduce((s, i) => s + i.unitPrice * i.qty, 0);
  if (!cart.length) return <div className="mx-auto max-w-md px-4 py-16 text-center"><p className="text-6xl">🛒</p><h1 className="mt-3 text-2xl font-black">السلة فاضية</h1><p className="mt-2 text-[var(--dim)]">ضيف منتجات أو صفقات وارجع هنا تكمل طلبك.</p><button type="button" className={`${btn} mt-5`} onClick={() => go("products")}>تصفح المنتجات</button></div>;
  return <div className="mx-auto max-w-4xl px-4 py-8 pb-32">
    <h1 className="text-3xl font-black">سلة الطلب</h1>
    <div className="mt-5 space-y-3">{cart.map((i) => <div key={i.key} className="flex gap-3 rounded-3xl bg-[var(--surface)] p-4 ring-1 ring-[var(--border)]">
      {i.image ? <img src={i.image} alt={i.name} className="h-24 w-20 rounded-2xl bg-[#141414] object-contain" /> : <span className="grid h-20 w-20 place-items-center rounded-2xl bg-[#141414] text-3xl">{i.kind === "deal" ? "🔥" : "👕"}</span>}
      <div className="flex-1"><p className="font-black">{i.name} {i.kind === "deal" && <span className="text-sm text-[var(--gold)]">(صفقة)</span>}</p>
        <p className="text-sm text-[var(--dim)]">{[i.size && `مقاس ${i.size}`, i.color && `لون ${i.color}`, `${egp(i.unitPrice)}/قطعة`].filter(Boolean).join(" · ")}</p>
        <div className="mt-2 flex items-center gap-2">
          <button type="button" aria-label={`تقليل كمية ${i.name}`} className="rounded-full ring-1 ring-[var(--border)] px-3 py-1 font-black" onClick={() => setCart(cart.map((x) => x.key === i.key ? { ...x, qty: Math.max(x.minOrder, x.qty - 1) } : x))}>−</button>
          <input aria-label={`كمية ${i.name}`} type="number" className="w-20 rounded-xl border border-[var(--border)] px-2 py-1.5 text-center font-bold" value={i.qty} min={i.minOrder} onChange={(e) => setCart(cart.map((x) => x.key === i.key ? { ...x, qty: Math.max(x.minOrder, Number(e.target.value) || x.minOrder) } : x))} />
          <button type="button" aria-label={`زيادة كمية ${i.name}`} className="rounded-full bg-[var(--accent)] px-3 py-1 font-black text-black" onClick={() => setCart(cart.map((x) => x.key === i.key ? { ...x, qty: x.stock > 0 ? Math.min(x.stock, x.qty + 1) : x.qty + 1 } : x))}>+</button>
          <span className="ms-auto font-black">{egp(i.unitPrice * i.qty)}</span>
          <button type="button" aria-label={`حذف ${i.name}`} className="rounded-full bg-red-600/10 px-3 py-1.5 font-black text-red-500" onClick={() => setCart(cart.filter((x) => x.key !== i.key))}>🗑</button>
        </div>
        {i.qty < i.minOrder && <p className="mt-1 text-sm font-bold text-red-500">الحد الأدنى {i.minOrder} قطعة</p>}
      </div></div>)}</div>
    <div className="mt-5 rounded-3xl bg-[var(--surface)] p-5 ring-1 ring-[var(--border)]">
      <p className="flex justify-between font-bold"><span>إجمالي المنتجات</span><span>{egp(subtotal)}</span></p>
      <p className="mt-1 flex justify-between text-[var(--dim)]"><span>الشحن</span><span>{settings.shippingNote}</span></p>
      <button type="button" className="mt-3 font-bold text-red-500" onClick={() => setCart([])}>تفريغ السلة</button>
    </div>
    <div className="fixed inset-x-0 bottom-0 z-30 bg-[var(--bg)]/95 p-3 pb-safe backdrop-blur">
      <button type="button" disabled={cart.some((i) => i.qty < i.minOrder)} className={`${btn} w-full disabled:opacity-40`} onClick={() => go("checkout")}>إتمام الطلب · {egp(subtotal)} قبل الشحن</button>
    </div>
  </div>;
}

function invoiceText(o: Order, settings: Store["settings"]) {
  return ["فاتورة طلب إلكترونية — مصنع أم يوسف للملابس", `رقم الطلب: ${o.orderNumber}`, `التاريخ: ${new Date(o.createdAt).toLocaleString("ar-EG")}`,
    `اسم العميل: ${o.customerName}`, `رقم الهاتف: ${o.phone}`, `المحافظة: ${o.governorate}`, `العنوان: ${o.address}`, "", "تفاصيل الطلب:",
    ...o.items.map((i, n) => `${n + 1}. ${i.name}${i.size ? ` — مقاس ${i.size}` : ""}${i.color ? ` — لون ${i.color}` : ""}\n   الكمية: ${i.qty} · سعر القطعة: ${egp(i.unitPrice)} · الإجمالي: ${egp(i.unitPrice * i.qty)}`),
    "", `إجمالي المنتجات: ${egp(o.subtotal)}`, ...(o.discount ? [`خصم (${o.discountCode}): −${egp(o.discount)}`] : []),
    `مصاريف الشحن: يتم التأكيد على الواتساب`, `الإجمالي قبل الشحن: ${egp(o.total)}`,
    `حالة الدفع: قيد الانتظار حتى التأكيد`, `حالة الطلب: ${STATUS[o.status] ?? o.status}`,
    ...(o.notes ? [`ملاحظات: ${o.notes}`] : []), "", `مصنع أم يوسف للملابس — ${settings.address}`, `واتساب: ${settings.whatsapp} · فودافون كاش: ${settings.vodafoneCash}`,
    "ملحوظة: دي فاتورة طلب إلكترونية وليست فاتورة ضريبية رسمية."].join("\n");
}
function Invoice({ o, settings }: { o: Order; settings: Store["settings"] }) {
  const [copied, setCopied] = useState(false);
  const download = () => {
    const blob = new Blob([invoiceText(o, settings)], { type: "text/plain;charset=utf-8" });
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = `فاتورة-طلب-${o.orderNumber}.txt`; a.click(); URL.revokeObjectURL(a.href);
  };
  return <div className="overflow-hidden rounded-3xl bg-[var(--surface)] ring-1 ring-[var(--border)]">
    <div className="flex items-center gap-3 bg-[#141414] p-5 text-[#fff6e3]">
      <img src={logoMark} alt="شعار مصنع أم يوسف" className="h-12 w-12 rounded-xl object-cover" />
      <div><p className="font-black">فاتورة طلب إلكترونية</p><p className="text-sm text-white/70">مصنع أم يوسف للملابس · مكسب التاجر يهمنا</p></div>
      <p className="ms-auto text-end text-sm font-bold">{o.orderNumber}<br /><span className="text-white/60">{new Date(o.createdAt).toLocaleString("ar-EG")}</span></p>
    </div>
    <div className="hazard h-1.5" />
    <div className="p-5">
      <p className="font-bold">{o.customerName} · {o.phone}</p><p className="text-[var(--dim)]">{o.governorate} — {o.address}</p>
      <div className="mt-4 divide-y divide-[var(--border)]">{o.items.map((i, n) => <div key={n} className="flex justify-between gap-3 py-2.5">
        <span><b>{i.name}</b><span className="block text-sm text-[var(--dim)]">{[i.size && `مقاس ${i.size}`, i.color && `لون ${i.color}`, `${i.qty} × ${egp(i.unitPrice)}`].filter(Boolean).join(" · ")}</span></span>
        <b>{egp(i.unitPrice * i.qty)}</b></div>)}</div>
      <div className="mt-4 space-y-1 border-t-2 border-dashed border-[var(--border)] pt-3 font-bold">
        <p className="flex justify-between"><span>إجمالي المنتجات</span><span>{egp(o.subtotal)}</span></p>
        {o.discount > 0 && <p className="flex justify-between text-green-600"><span>خصم {o.discountCode}</span><span>−{egp(o.discount)}</span></p>}
        <p className="flex justify-between text-[var(--dim)]"><span>الشحن</span><span>يتم التأكيد على الواتساب</span></p>
        <p className="flex justify-between text-xl font-black"><span>الإجمالي قبل الشحن</span><span className="text-[var(--gold)]">{egp(o.total)}</span></p>
        <p className="text-sm text-[var(--dim)]">حالة الدفع: قيد الانتظار حتى التأكيد · حالة الطلب: {STATUS[o.status] ?? o.status}</p>
        <p className="text-xs text-[var(--dim)]">فاتورة طلب إلكترونية — ليست فاتورة ضريبية رسمية.</p>
      </div>
      <div className="mt-4 flex flex-wrap gap-2">
        <button type="button" className={btnGhost} onClick={download}>⬇️ تنزيل الفاتورة</button>
        <button type="button" className={btnGhost} onClick={() => { void navigator.clipboard?.writeText(invoiceText(o, settings)); setCopied(true); }}>{copied ? "اتنسخت ✅" : "📋 نسخ التفاصيل"}</button>
      </div>
    </div>
  </div>;
}

function Checkout({ cart, settings, customer, go, onDone }: { cart: CartItem[]; setCart: (c: CartItem[]) => void; settings: Store["settings"]; customer: { username: string; phone: string } | null; go: (v: View) => void; onDone: (o: Order) => void }) {
  const [name, setName] = useState(customer?.username ?? ""); const [phone, setPhone] = useState(customer?.phone ?? ""); const [gov, setGov] = useState("دمياط");
  const [address, setAddress] = useState(""); const [notes, setNotes] = useState(""); const [code, setCode] = useState("");
  const [discountPct, setDiscountPct] = useState(0); const [err, setErr] = useState(""); const [preview, setPreview] = useState<Order | null>(null);
  const idem = useRef(`oy-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`);
  const subtotal = cart.reduce((s, i) => s + i.unitPrice * i.qty, 0);
  const discount = Math.round(subtotal * discountPct / 100);
  const checkCode = useMutation({ mutationFn: () => api.validateDiscount({ code }), onSuccess: (r) => { setDiscountPct(r.valid ? r.percent : 0); setErr(r.valid ? "" : "كود الخصم غير صالح"); }, onError: () => setErr("تعذّر التحقق من الكود") });
  const create = useMutation({
    mutationFn: () => api.createOrder({ customerName: name, phone, governorate: gov, address, notes, discountCode: discountPct ? code : "", idempotencyKey: idem.current, items: cart.map((i) => ({ kind: i.kind, refId: i.refId, qty: i.qty, size: i.size, color: i.color })) }),
    onSuccess: (r) => setPreview(r.order), onError: (e) => setErr(e instanceof Error ? e.message : "تعذّر حفظ الطلب"),
  });
  if (!cart.length && !preview) return <div className="mx-auto max-w-md px-4 py-16 text-center"><p className="text-6xl">🛒</p><h1 className="mt-3 text-2xl font-black">السلة فاضية</h1><button type="button" className={`${btn} mt-5`} onClick={() => go("products")}>تصفح المنتجات</button></div>;
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (name.trim().length < 2) return setErr("اكتب اسمك بالكامل");
    if (!/^01[0125][0-9]{8}$/.test(phone)) return setErr("اكتب رقم موبايل مصري صحيح (11 رقم يبدأ بـ 01)");
    if (address.trim().length < 5) return setErr("اكتب عنوان التوصيل بالتفصيل");
    setErr(""); create.mutate();
  };
  if (preview) return <div className="mx-auto max-w-2xl px-4 py-8">
    <h1 className="text-3xl font-black">راجع فاتورة طلبك 🧾</h1>
    <p className="mt-1 text-[var(--dim)]">طلبك اتحفظ برقم {preview.orderNumber}. دوس الزر عشان تبعته للمصنع على واتساب — الطلب مش مؤكد لحد ما المصنع يرد عليك.</p>
    <div className="mt-5"><Invoice o={preview} settings={settings} /></div>
    <a className="mt-5 block rounded-full bg-[#25d366] px-5 py-4 text-center text-lg font-black text-black" target="_blank" rel="noreferrer"
      href={waLink(settings.whatsapp, `السلام عليكم، عايز أطلب من مصنع أم يوسف للملابس.\n\n${invoiceText(preview, settings)}\n\nيرجى تأكيد الطلب.`)}
      onClick={() => setTimeout(() => onDone(preview), 400)}>تأكيد وإرسال الطلب على واتساب 💬</a>
    <button type="button" className={`${btnGhost} mt-3 w-full`} onClick={() => onDone(preview)}>تمام، هبعت بعدين</button>
  </div>;
  return <div className="mx-auto max-w-2xl px-4 py-8">
    <h1 className="text-3xl font-black">إتمام الطلب</h1>
    <p className="mt-1 text-[var(--dim)]">من غير دفع أونلاين — هنحفظ الطلب ونبعته واتساب، والمصنع يؤكد معاك الشحن والدفع.</p>
    <form onSubmit={submit} className="mt-6 space-y-4 rounded-3xl bg-[var(--surface)] p-5 ring-1 ring-[var(--border)]">
      <label className="block font-bold">الاسم بالكامل *<input {...FIELDS.createOrder.customerName} aria-label="الاسم بالكامل" className={inputCls} value={name} onChange={(e) => setName(e.target.value)} placeholder="مثال: محمد أحمد" /></label>
      <label className="block font-bold">رقم الموبايل (واتساب) *<input aria-label="رقم الموبايل" dir="ltr" inputMode="tel" className={`${inputCls} text-left`} value={phone} onChange={(e) => setPhone(phoneDigits(e.target.value))} placeholder="01xxxxxxxxx" /></label>
      <label className="block font-bold">المحافظة *<select aria-label="المحافظة" className={inputCls} value={gov} onChange={(e) => setGov(e.target.value)}>{GOVS.map((g) => <option key={g}>{g}</option>)}</select></label>
      <label className="block font-bold">عنوان التوصيل *<textarea {...FIELDS.createOrder.address} aria-label="عنوان التوصيل" className={inputCls} rows={2} value={address} onChange={(e) => setAddress(e.target.value)} placeholder="المدينة – الشارع – علامة مميزة" /></label>
      <label className="block font-bold">ملاحظات (اختياري)<textarea {...FIELDS.createOrder.notes} aria-label="ملاحظات" className={inputCls} rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} /></label>
      <div className="flex gap-2"><label className="flex-1 font-bold">كود خصم<input {...FIELDS.createOrder.discountCode} aria-label="كود الخصم" className={inputCls} value={code} onChange={(e) => { setCode(e.target.value); setDiscountPct(0); }} placeholder="لو معاك كود" /></label>
        <button type="button" className={`${btnGhost} self-end`} disabled={!code.trim() || checkCode.isPending} onClick={() => checkCode.mutate()}>تفعيل</button></div>
      {discountPct > 0 && <p className="font-black text-green-600">خصم {discountPct}% اتفعّل ✅</p>}
      <div className="space-y-1 border-t-2 border-dashed border-[var(--border)] pt-3 font-bold">
        {cart.map((i) => <p key={i.key} className="flex justify-between text-sm"><span>{i.name} × {i.qty}</span><span>{egp(i.unitPrice * i.qty)}</span></p>)}
        <p className="flex justify-between"><span>إجمالي المنتجات</span><span>{egp(subtotal)}</span></p>
        {discount > 0 && <p className="flex justify-between text-green-600"><span>الخصم</span><span>−{egp(discount)}</span></p>}
        <p className="flex justify-between text-[var(--dim)]"><span>الشحن</span><span>{settings.shippingNote}</span></p>
        <p className="flex justify-between text-xl font-black"><span>الإجمالي قبل الشحن</span><span className="text-[var(--gold)]">{egp(subtotal - discount)}</span></p>
        <p className="text-sm text-[var(--dim)]">الدفع: عند الاستلام أو فودافون كاش {settings.vodafoneCash} — حسب تأكيد المصنع على واتساب.</p>
      </div>
      {err && <p role="alert" className="rounded-xl bg-red-600/10 px-4 py-3 font-bold text-red-500">{err}</p>}
      <button type="submit" disabled={create.isPending} className={`${btn} w-full text-lg disabled:opacity-50`}>{create.isPending ? "جاري حفظ الطلب…" : "معاينة الفاتورة وحفظ الطلب 🧾"}</button>
    </form>
  </div>;
}

function Success({ order, settings, go }: { order: Order; settings: Store["settings"]; go: (v: View) => void }) {
  return <div className="mx-auto max-w-2xl px-4 py-10">
    <div className="text-center"><p className="text-6xl">🎉</p><h1 className="mt-3 text-3xl font-black">طلبك اتسجل!</h1>
    <p className="mt-2 text-[var(--dim)]">رقم الطلب <b className="text-[var(--text)]">{order.orderNumber}</b> — لو لسه ما بعتش رسالة الواتساب، ابعتها عشان المصنع يؤكد طلبك. احتفظ برقم الطلب ورقم موبايلك لتتبع الحالة.</p></div>
    <div className="mt-6"><Invoice o={order} settings={settings} /></div>
    <div className="mt-5 flex flex-wrap gap-3">
      <a className="flex-1 rounded-full bg-[#25d366] px-5 py-3.5 text-center font-black text-black" target="_blank" rel="noreferrer" href={waLink(settings.whatsapp, `السلام عليكم، عايز أطلب من مصنع أم يوسف للملابس.\n\n${invoiceText(order, settings)}\n\nيرجى تأكيد الطلب.`)}>إرسال على واتساب 💬</a>
      <button type="button" className={`${btnGhost} flex-1`} onClick={() => go("track")}>تتبع الطلب</button>
      <button type="button" className={`${btn} flex-1`} onClick={() => go("products")}>كمل تسوق</button>
    </div>
  </div>;
}

function Track() {
  const [num, setNum] = useState(""); const [phone, setPhone] = useState(""); const [err, setErr] = useState("");
  const track = useMutation({ mutationFn: () => api.trackOrder({ orderNumber: num, phone }), onSuccess: (r) => setErr(r.order ? "" : "مفيش طلب بالرقم ده ورقم الموبايل ده — راجع البيانات"), onError: () => setErr("تعذّر البحث، حاول تاني") });
  const o = track.data?.order;
  const steps = ["awaiting_whatsapp", "awaiting_confirmation", "confirmed", "preparing", "shipped", "delivered"];
  return <div className="mx-auto max-w-xl px-4 py-10">
    <h1 className="text-3xl font-black">تتبع طلبك 📦</h1>
    <form className="mt-5 space-y-3 rounded-3xl bg-[var(--surface)] p-5 ring-1 ring-[var(--border)]" onSubmit={(e) => { e.preventDefault(); if (!num.trim() || phone.length < 10) return setErr("اكتب رقم الطلب ورقم الموبايل اللي طلبت بيه"); setErr(""); track.mutate(); }}>
      <label className="block font-bold">رقم الطلب<input {...FIELDS.trackOrder.orderNumber} aria-label="رقم الطلب" dir="ltr" className={`${inputCls} text-left`} value={num} onChange={(e) => setNum(e.target.value)} placeholder="OY-2026-001" /></label>
      <label className="block font-bold">رقم الموبايل<input {...FIELDS.trackOrder.phone} aria-label="رقم الموبايل للتتبع" dir="ltr" inputMode="tel" className={`${inputCls} text-left`} value={phone} onChange={(e) => setPhone(phoneDigits(e.target.value))} placeholder="01xxxxxxxxx" /></label>
      {err && <p role="alert" className="font-bold text-red-500">{err}</p>}
      <button type="submit" disabled={track.isPending} className={`${btn} w-full disabled:opacity-50`}>ابحث عن الطلب</button>
    </form>
    {o && <div className="mt-5 rounded-3xl bg-[var(--surface)] p-5 ring-1 ring-[var(--border)]">
      <p className="font-black">طلب {o.orderNumber} — {STATUS[o.status] ?? o.status}</p>
      {o.status === "cancelled" ? <p className="mt-2 font-bold text-red-500">الطلب ده اتلغى. كلمنا واتساب لو محتاج مساعدة.</p> : (
        <ol className="mt-4 space-y-2">{steps.map((s, i) => <li key={s} className={`flex items-center gap-2 font-bold ${i <= steps.indexOf(o.status) ? "" : "opacity-40"}`}><span className={`grid h-7 w-7 place-items-center rounded-full text-sm ${i <= steps.indexOf(o.status) ? "bg-[var(--accent)] text-black" : "bg-[var(--border)]"}`}>{i <= steps.indexOf(o.status) ? "✓" : i + 1}</span>{STATUS[s]}</li>)}</ol>)}
      <div className="mt-4 border-t border-[var(--border)] pt-3 text-sm font-semibold text-[var(--dim)]">
        {o.items.map((i, n) => <p key={n}>{i.name} × {i.qty} — {egp(i.unitPrice * i.qty)}</p>)}
        <p className="mt-2 text-base font-black text-[var(--text)]">الإجمالي قبل الشحن: {egp(o.total)}</p>
      </div>
    </div>}
  </div>;
}

function About({ settings, go }: { settings: Store["settings"]; go: (v: View) => void }) {
  return <div className="mx-auto max-w-4xl px-4 py-10">
    <h1 className="text-3xl font-black">عن مصنع أم يوسف للملابس 🏭</h1>
    <p className="mt-4 text-lg leading-relaxed text-[var(--dim)]">مصنع ملابس في {settings.address}. بنبيع بالجملة للتجار والمحلات مباشرة من خط الإنتاج، وشعارنا <b className="text-[var(--gold)]">«مكسب التاجر يهمنا»</b> — لأن نجاح التاجر هو اللي بيكبّر المصنع.</p>
    <div className="mt-6 grid gap-3 sm:grid-cols-2">
      <img src={heroImg} alt="خطوط إنتاج ملابس (صورة توضيحية)" className="h-64 w-full rounded-3xl object-cover" />
      <img src={galleryImg} alt="مخزن ملابس جملة (صورة توضيحية)" className="h-64 w-full rounded-3xl object-cover" />
    </div>
    <p className="mt-2 text-xs text-[var(--dim)]">صور توضيحية لأجواء مصانع الملابس — صور منتجاتنا الحقيقية هتلاقيها في الكتالوج وعلى صفحة فيسبوك.</p>
    <div className="mt-6 flex flex-wrap gap-3">
      <button type="button" className={btn} onClick={() => go("products")}>تصفح المنتجات</button>
      <a className="rounded-full bg-[#1877f2] px-5 py-3 font-black text-white" href={settings.facebook} target="_blank" rel="noreferrer">صفحة فيسبوك</a>
      <a className={btnGhost} href={settings.mapsUrl} target="_blank" rel="noreferrer">📍 موقعنا على الخريطة</a>
    </div>
  </div>;
}
function Contact({ settings }: { settings: Store["settings"] }) {
  const rows: [string, string, string][] = [
    ["💬 واتساب المبيعات", settings.whatsapp, waLink(settings.whatsapp, "السلام عليكم، عايز أستفسر عن منتجات مصنع أم يوسف")],
    ["📱 فودافون كاش", settings.vodafoneCash, `tel:${settings.vodafoneCash}`],
    ["👥 جروب واتساب العروض", "انضم للجروب", settings.whatsappGroup],
    ["✈️ قناة تيليجرام", "تابع القناة", settings.telegram],
    ["📘 فيسبوك", "facebook.com/om.yousef.cloth", settings.facebook],
    ["📍 العنوان", settings.address, settings.mapsUrl],
  ];
  return <div className="mx-auto max-w-2xl px-4 py-10"><h1 className="text-3xl font-black">تواصل معانا</h1>
    <div className="mt-6 space-y-3">{rows.map(([t, v, href]) => <a key={t} href={href} target="_blank" rel="noreferrer" className="flex items-center justify-between gap-3 rounded-3xl bg-[var(--surface)] p-5 font-black ring-1 ring-[var(--border)]"><span>{t}</span><span className="text-[var(--gold)]">{v}</span></a>)}</div>
    <p className="mt-4 font-bold text-[var(--dim)]">🚚 {settings.shippingNote}</p></div>;
}
function Faq({ settings }: { settings: Store["settings"] }) {
  const qs: [string, string][] = [
    ["إزاي أطلب بالجملة؟", "اختار المنتج أو الصفقة، حدد الكمية والمقاس واللون، ضيف للسلة، وبعدين املا بياناتك وراجع فاتورة الطلب وابعتها واتساب. المصنع هيؤكد معاك قبل التنفيذ."],
    ["إيه الحد الأدنى للطلب؟", "كل منتج وصفقة مكتوب عليهم الحد الأدنى لعدد القطع في صفحتهم، والسلة مش هتكمل بأقل منه."],
    ["مصاريف الشحن كام؟", `${settings.shippingNote} — حسب محافظتك ووزن الطلب، وبتتأكد قبل ما تدفع أي حاجة.`],
    ["الدفع إزاي؟", `عند الاستلام أو فودافون كاش على ${settings.vodafoneCash}، حسب الاتفاق مع المصنع على واتساب. حالة الدفع في الفاتورة بتفضل «قيد الانتظار» لحد التأكيد.`],
    ["الفاتورة دي ضريبية؟", "لا، دي فاتورة طلب إلكترونية لتوثيق طلبك (الأصناف والكميات والإجمالي قبل الشحن)، وليست فاتورة ضريبية رسمية."],
    ["أعرف حالة طلبي منين؟", "من صفحة «تتبع طلبك» برقم الطلب ورقم موبايلك، أو كلمنا واتساب في أي وقت."],
    ["الصفقات بتتجدد إمتى؟", "لما المصنع يؤكد كمية وسعر جديدين. انضم لجروب الواتساب وقناة التيليجرام عشان يوصلك التنبيه أول ما تنزل صفقة."],
  ];
  return <div className="mx-auto max-w-2xl px-4 py-10"><h1 className="text-3xl font-black">الأسئلة الشائعة</h1>
    <div className="mt-6 space-y-3">{qs.map(([q, a]) => <details key={q} className="rounded-3xl bg-[var(--surface)] p-5 ring-1 ring-[var(--border)]"><summary className="cursor-pointer font-black">{q}</summary><p className="mt-2 text-[var(--dim)]">{a}</p></details>)}</div></div>;
}
function Legal({ title, body }: { title: string; body: string[] }) {
  return <div className="mx-auto max-w-2xl px-4 py-10"><h1 className="text-3xl font-black">{title}</h1>
    <div className="mt-6 space-y-4 rounded-3xl bg-[var(--surface)] p-6 leading-relaxed ring-1 ring-[var(--border)]">{body.map((p) => <p key={p}>{p}</p>)}</div></div>;
}

type AdminData = ApiResponse<typeof api, "adminData">;
async function filesToImages(files: FileList | null) {
  if (!files) return [];
  const out: { dataBase64: string; mimeType: string }[] = [];
  for (const f of Array.from(files).slice(0, 6)) out.push(await fileToBase64(f));
  return out;
}
const splitList = (s: string) => s.split(/[،,]/).map((x) => x.trim()).filter(Boolean);

function Admin({ qc }: { qc: ReturnType<typeof useQueryClient> }) {
  const q = useQuery({ queryKey: ["admin"], queryFn: () => api.adminData({ adminToken: tok() }) });
  const [tab, setTab] = useState("overview");
  const refresh = () => { void qc.invalidateQueries({ queryKey: ["admin"] }); void qc.invalidateQueries({ queryKey: ["store"] }); };
  if (q.isPending) return <div className="p-10 text-center"><img src={logoImg} alt="شعار مصنع أم يوسف" className="mx-auto w-36 rounded-3xl" /><p className="mt-3 font-black">جاري تحميل لوحة الإدارة…</p></div>;
  if (q.error || !q.data) return <p className="p-10 text-center font-bold text-red-500">تعذّر تحميل لوحة الإدارة — تأكد إنك فاتح من حساب المالك.</p>;
  const d = q.data;
  const tabs: [string, string][] = [["overview", "نظرة عامة"], ["products", "المنتجات"], ["deals", "الصفقات"], ["orders", "الطلبات"], ["customers", "العملاء"], ["discounts", "أكواد الخصم"], ["staff", "الفريق"], ["settings", "الإعدادات"]];
  return <div className="mx-auto max-w-6xl px-4 py-8">
    <div className="flex items-center gap-3"><img src={logoMark} alt="شعار مصنع أم يوسف" className="h-14 w-14 rounded-2xl object-cover" />
      <div><h1 className="text-2xl font-black">لوحة إدارة المصنع</h1><p className="text-sm text-[var(--dim)]">منتجات · صفقات · طلبات · عملاء — كل حاجة من مكان واحد</p></div></div>
    <nav className="mt-5 flex gap-2 overflow-x-auto pb-1" aria-label="أقسام الإدارة">
      {tabs.map(([t, l]) => <button key={t} type="button" onClick={() => setTab(t)} className={`shrink-0 rounded-full px-4 py-2.5 font-black ${tab === t ? "bg-[var(--accent)] text-black" : "bg-[var(--surface)] ring-1 ring-[var(--border)]"}`}>{l}</button>)}
    </nav>
    <div className="mt-6">
      {tab === "overview" && <AdminOverview d={d} setTab={setTab} />}
      {tab === "products" && <AdminProducts d={d} refresh={refresh} />}
      {tab === "deals" && <AdminDeals d={d} refresh={refresh} />}
      {tab === "orders" && <AdminOrders d={d} refresh={refresh} />}
      {tab === "customers" && <AdminCustomers d={d} refresh={refresh} />}
      {tab === "discounts" && <AdminDiscounts d={d} refresh={refresh} />}
      {tab === "staff" && <AdminStaff d={d} refresh={refresh} />}
      {tab === "settings" && <><AdminSettings d={d} refresh={refresh} /><AdminCredentials /></>}
    </div>
  </div>;
}
function AdminOverview({ d, setTab }: { d: AdminData; setTab: (t: string) => void }) {
  const s = d.stats;
  const cards: [string, string][] = [["إجمالي الطلبات", String(s.totalOrders)], ["طلبات في الانتظار", String(s.pending)], ["طلبات مؤكدة", String(s.confirmed)], ["طلبات ملغية", String(s.cancelled)], ["قيمة الطلبات (قبل الشحن)", egp(s.sales)], ["منتجات قربت تخلص", String(s.lowStock)], ["صفقات نافدة", String(s.soldOutDeals)], ["منتجات منشورة", String(d.products.filter((p) => p.active).length)]];
  const best = [...d.products].filter((p) => p.soldQty > 0).sort((a, b) => b.soldQty - a.soldQty).slice(0, 5);
  return <div>
    <div className="grid grid-cols-2 gap-3 md:grid-cols-4">{cards.map(([t, v]) => <div key={t} className="rounded-3xl bg-[var(--surface)] p-5 ring-1 ring-[var(--border)]"><p className="text-sm font-bold text-[var(--dim)]">{t}</p><p className="mt-1 text-2xl font-black text-[var(--gold)]">{v}</p></div>)}</div>
    {d.products.length === 0 && <div className="mt-5 rounded-3xl bg-[#141414] p-6 text-[#fff6e3]"><p className="text-lg font-black">الخطوة الجاية: ضيف أول منتج حقيقي 👕</p><p className="mt-1 text-white/70">الكتالوج فاضي لحد ما تضيف منتجات المصنع بصورها وأسعار الجملة والكميات.</p><button type="button" className={`${btn} mt-4`} onClick={() => setTab("products")}>ضيف منتج</button></div>}
    {best.length > 0 && <div className="mt-6 rounded-3xl bg-[var(--surface)] p-5 ring-1 ring-[var(--border)]"><h2 className="font-black">الأكثر مبيعًا (قطع مباعة فعليًا)</h2>{best.map((p) => <p key={p.id} className="mt-2 flex justify-between font-semibold"><span>{p.name}</span><span>{p.soldQty} قطعة</span></p>)}</div>}
    <div className="mt-6 rounded-3xl bg-[var(--surface)] p-5 ring-1 ring-[var(--border)]"><h2 className="font-black">أحدث الطلبات</h2>
      {d.orders.length === 0 ? <p className="mt-2 text-[var(--dim)]">لسه مفيش طلبات.</p> : d.orders.slice(0, 5).map((o) => <p key={o.id} className="mt-2 flex flex-wrap justify-between gap-2 font-semibold"><span>{o.orderNumber} — {o.customerName}</span><span>{egp(o.total)} · {STATUS[o.status]}</span></p>)}
    </div>
  </div>;
}
function AdminProducts({ d, refresh }: { d: AdminData; refresh: () => void }) {
  const [edit, setEdit] = useState<Product | null>(null); const [msg, setMsg] = useState("");
  const [f, setF] = useState({ name: "", description: "", price: "", offerPrice: "", category: "", sku: "", stock: "0", minOrder: "12", sizes: "", colors: "", facebookUrl: "", active: true, featured: false, bestSeller: false });
  const fileRef = useRef<HTMLInputElement>(null);
  const save = useMutation({ mutationFn: async () => api.saveProduct({ adminToken: tok(), id: edit?.id, name: f.name, description: f.description, price: Math.round(Number(f.price) * 100), offerPrice: f.offerPrice ? Math.round(Number(f.offerPrice) * 100) : null, category: f.category || "عام", sku: f.sku, stock: Number(f.stock) || 0, minOrder: Number(f.minOrder) || 1, sizes: splitList(f.sizes), colors: splitList(f.colors), facebookUrl: f.facebookUrl, active: f.active, featured: f.featured, bestSeller: f.bestSeller, images: await filesToImages(fileRef.current?.files ?? null), keepImages: true }),
    onSuccess: () => { setMsg("اتحفظ المنتج ✅"); setEdit(null); setF({ name: "", description: "", price: "", offerPrice: "", category: "", sku: "", stock: "0", minOrder: "12", sizes: "", colors: "", facebookUrl: "", active: true, featured: false, bestSeller: false }); if (fileRef.current) fileRef.current.value = ""; refresh(); },
    onError: (e) => setMsg(e instanceof Error ? e.message : "تعذّر الحفظ") });
  const del = useMutation({ mutationFn: (id: number) => api.deleteProduct({ adminToken: tok(), id }), onSuccess: refresh });
  const startEdit = (p: Product) => { setEdit(p); setF({ name: p.name, description: p.description, price: String(p.price / 100), offerPrice: p.offerPrice ? String(p.offerPrice / 100) : "", category: p.category, sku: p.sku, stock: String(p.stock), minOrder: String(p.minOrder), sizes: p.sizes.join("، "), colors: p.colors.join("، "), facebookUrl: p.facebookUrl, active: p.active, featured: p.featured, bestSeller: p.bestSeller }); window.scrollTo({ top: 0, behavior: "smooth" }); };
  return <div>
    <form className="grid gap-3 rounded-3xl bg-[var(--surface)] p-5 ring-1 ring-[var(--border)] md:grid-cols-2" onSubmit={(e) => { e.preventDefault(); if (!f.name.trim() || f.price === "" || Number(f.price) < 0) return setMsg("اكتب اسم المنتج وسعر القطعة (0 يعني السعر على الواتساب)"); setMsg(""); save.mutate(); }}>
      <h2 className="font-black md:col-span-2">{edit ? `تعديل: ${edit.name}` : "➕ إضافة منتج حقيقي"}</h2>
      <label className="font-bold">اسم المنتج *<input {...FIELDS.saveProduct.name} aria-label="اسم المنتج" className={inputCls} value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></label>
      <label className="font-bold">التصنيف<input {...FIELDS.saveProduct.category} aria-label="تصنيف المنتج" className={inputCls} value={f.category} onChange={(e) => setF({ ...f, category: e.target.value })} placeholder="مثال: عبايات / أطفال / رجالي" list="cats" /><datalist id="cats">{d.categories.map((c) => <option key={c} value={c} />)}</datalist></label>
      <label className="font-bold">سعر الجملة للقطعة (جنيه) — 0 = السعر على الواتساب *<input aria-label="سعر القطعة" type="number" className={inputCls} value={f.price} onChange={(e) => setF({ ...f, price: e.target.value })} /></label>
      <label className="font-bold">سعر عرض (اختياري)<input aria-label="سعر العرض" type="number" className={inputCls} value={f.offerPrice} onChange={(e) => setF({ ...f, offerPrice: e.target.value })} /></label>
      <label className="font-bold">الكمية المتاحة<input {...FIELDS.saveProduct.stock} aria-label="الكمية المتاحة" type="number" className={inputCls} value={f.stock} onChange={(e) => setF({ ...f, stock: e.target.value })} /></label>
      <label className="font-bold">الحد الأدنى للطلب<input {...FIELDS.saveProduct.minOrder} aria-label="الحد الأدنى" type="number" className={inputCls} value={f.minOrder} onChange={(e) => setF({ ...f, minOrder: e.target.value })} /></label>
      <label className="font-bold">المقاسات (افصل بفاصلة)<input aria-label="المقاسات" className={inputCls} value={f.sizes} onChange={(e) => setF({ ...f, sizes: e.target.value })} placeholder="S، M، L، XL" /></label>
      <label className="font-bold">الألوان (افصل بفاصلة)<input aria-label="الألوان" className={inputCls} value={f.colors} onChange={(e) => setF({ ...f, colors: e.target.value })} placeholder="أسود، كحلي، بيج" /></label>
      <label className="font-bold">كود المنتج SKU<input {...FIELDS.saveProduct.sku} aria-label="كود المنتج" className={inputCls} value={f.sku} onChange={(e) => setF({ ...f, sku: e.target.value })} /></label>
      <label className="font-bold">رابط منشور فيسبوك (اختياري)<input {...FIELDS.saveProduct.facebookUrl} aria-label="رابط فيسبوك" dir="ltr" className={`${inputCls} text-left`} value={f.facebookUrl} onChange={(e) => setF({ ...f, facebookUrl: e.target.value })} /></label>
      <label className="font-bold md:col-span-2">الوصف<textarea {...FIELDS.saveProduct.description} aria-label="وصف المنتج" className={inputCls} rows={3} value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} placeholder="الخامة، التفاصيل، أي معلومة تهم التاجر…" /></label>
      <label className="font-bold md:col-span-2">صور المنتج (لحد 6 صور)<input aria-label="صور المنتج" ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" multiple className={inputCls} /></label>
      <div className="flex flex-wrap gap-4 font-bold md:col-span-2">
        <label className="flex items-center gap-2"><input type="checkbox" checked={f.active} onChange={(e) => setF({ ...f, active: e.target.checked })} /> منشور في المتجر</label>
        <label className="flex items-center gap-2"><input type="checkbox" checked={f.featured} onChange={(e) => setF({ ...f, featured: e.target.checked })} /> مميز</label>
        <label className="flex items-center gap-2"><input type="checkbox" checked={f.bestSeller} onChange={(e) => setF({ ...f, bestSeller: e.target.checked })} /> الأكثر مبيعًا</label>
      </div>
      {msg && <p role="status" className="font-bold md:col-span-2">{msg}</p>}
      <div className="flex gap-2 md:col-span-2"><button type="submit" disabled={save.isPending} className={`${btn} flex-1 disabled:opacity-50`}>{save.isPending ? "جاري الحفظ…" : edit ? "حفظ التعديل" : "إضافة المنتج"}</button>
      {edit && <button type="button" className={btnGhost} onClick={() => setEdit(null)}>إلغاء التعديل</button>}</div>
    </form>
    <div className="mt-5 space-y-3">{d.products.map((p) => <div key={p.id} className="flex flex-wrap items-center gap-3 rounded-3xl bg-[var(--surface)] p-4 ring-1 ring-[var(--border)]">
      {p.images[0] ? <img loading="lazy" decoding="async" src={resolveImage(p.images[0])} alt={p.name} className="h-20 w-16 rounded-2xl bg-[#141414] object-contain" /> : <span className="grid h-16 w-16 place-items-center rounded-2xl bg-[#141414] text-2xl">👕</span>}
      <div className="min-w-40 flex-1"><p className="font-black">{p.name} {!p.active && <span className="text-sm text-red-500">(غير منشور)</span>}</p>
      <p className="text-sm text-[var(--dim)]">{p.category} · {p.price > 0 ? `${egp(p.offerPrice ?? p.price)}/قطعة` : "السعر على الواتساب"} · {p.stock >= 0 ? `متاح ${p.stock}` : "الكمية على واتساب"} · {p.minOrder > 0 ? `حد أدنى ${p.minOrder}` : "بدون حد أدنى محدد"} · اتباع {p.soldQty}</p></div>
      <button type="button" className={btnGhost} onClick={() => startEdit(p)}>تعديل</button>
      <button type="button" className="rounded-full bg-red-600/10 px-5 py-3 font-black text-red-500" onClick={() => del.mutate(p.id)}>حذف</button>
    </div>)}{d.products.length === 0 && <p className="rounded-3xl bg-[var(--surface)] p-6 text-center font-bold text-[var(--dim)]">لسه مفيش منتجات — ضيف أول منتج من النموذج اللي فوق.</p>}</div>
  </div>;
}
function AdminDeals({ d, refresh }: { d: AdminData; refresh: () => void }) {
  const [edit, setEdit] = useState<Deal | null>(null); const [msg, setMsg] = useState("");
  const [f, setF] = useState({ title: "", description: "", price: "", stock: "0", minOrder: "50", sizes: "", colors: "", active: false, soldOut: false, startsAt: "", endsAt: "" });
  const fileRef = useRef<HTMLInputElement>(null);
  const save = useMutation({ mutationFn: async () => api.saveDeal({ adminToken: tok(), id: edit?.id, title: f.title, description: f.description, price: Math.round(Number(f.price) * 100), stock: Number(f.stock) || 0, minOrder: Number(f.minOrder) || 1, sizes: splitList(f.sizes), colors: splitList(f.colors), active: f.active, soldOut: f.soldOut, startsAt: f.startsAt, endsAt: f.endsAt, images: await filesToImages(fileRef.current?.files ?? null) }),
    onSuccess: () => { setMsg("اتحفظت الصفقة ✅"); setEdit(null); setF({ title: "", description: "", price: "", stock: "0", minOrder: "50", sizes: "", colors: "", active: false, soldOut: false, startsAt: "", endsAt: "" }); if (fileRef.current) fileRef.current.value = ""; refresh(); },
    onError: (e) => setMsg(e instanceof Error ? e.message : "تعذّر الحفظ") });
  const del = useMutation({ mutationFn: (id: number) => api.deleteDeal({ adminToken: tok(), id }), onSuccess: refresh });
  return <div>
    <form className="grid gap-3 rounded-3xl bg-[var(--surface)] p-5 ring-1 ring-[var(--border)] md:grid-cols-2" onSubmit={(e) => { e.preventDefault(); if (!f.title.trim() || !(Number(f.price) > 0)) return setMsg("اكتب اسم الصفقة وسعر القطعة"); setMsg(""); save.mutate(); }}>
      <h2 className="font-black md:col-span-2">{edit ? `تعديل: ${edit.title}` : "🔥 صفقة مصنع جديدة"}</h2>
      <p className="text-sm text-[var(--dim)] md:col-span-2">الصفقة مش هتظهر للعملاء غير لما تفعّل «منشورة» بعد تأكيد السعر والكمية.</p>
      <label className="font-bold">اسم الصفقة *<input {...FIELDS.saveDeal.title} aria-label="اسم الصفقة" className={inputCls} value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} placeholder="مثال: صفقة العبايات القطيفة" /></label>
      <label className="font-bold">سعر القطعة (جنيه) *<input aria-label="سعر قطعة الصفقة" type="number" className={inputCls} value={f.price} onChange={(e) => setF({ ...f, price: e.target.value })} /></label>
      <label className="font-bold">الكمية المتاحة<input {...FIELDS.saveDeal.stock} aria-label="كمية الصفقة" type="number" className={inputCls} value={f.stock} onChange={(e) => setF({ ...f, stock: e.target.value })} /></label>
      <label className="font-bold">الحد الأدنى للطلب<input {...FIELDS.saveDeal.minOrder} aria-label="حد أدنى الصفقة" type="number" className={inputCls} value={f.minOrder} onChange={(e) => setF({ ...f, minOrder: e.target.value })} /></label>
      <label className="font-bold">المقاسات<input aria-label="مقاسات الصفقة" className={inputCls} value={f.sizes} onChange={(e) => setF({ ...f, sizes: e.target.value })} /></label>
      <label className="font-bold">الألوان<input aria-label="ألوان الصفقة" className={inputCls} value={f.colors} onChange={(e) => setF({ ...f, colors: e.target.value })} /></label>
      <label className="font-bold">تبدأ<input aria-label="بداية الصفقة" type="date" className={inputCls} value={f.startsAt} onChange={(e) => setF({ ...f, startsAt: e.target.value })} /></label>
      <label className="font-bold">تنتهي<input aria-label="نهاية الصفقة" type="date" className={inputCls} value={f.endsAt} onChange={(e) => setF({ ...f, endsAt: e.target.value })} /></label>
      <label className="font-bold md:col-span-2">الوصف<textarea {...FIELDS.saveDeal.description} aria-label="وصف الصفقة" className={inputCls} rows={2} value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} /></label>
      <label className="font-bold md:col-span-2">صور الصفقة<input aria-label="صور الصفقة" ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" multiple className={inputCls} /></label>
      <div className="flex flex-wrap gap-4 font-bold md:col-span-2">
        <label className="flex items-center gap-2"><input type="checkbox" checked={f.active} onChange={(e) => setF({ ...f, active: e.target.checked })} /> منشورة للعملاء</label>
        <label className="flex items-center gap-2"><input type="checkbox" checked={f.soldOut} onChange={(e) => setF({ ...f, soldOut: e.target.checked })} /> نافدة الكمية</label>
      </div>
      {msg && <p role="status" className="font-bold md:col-span-2">{msg}</p>}
      <div className="flex gap-2 md:col-span-2"><button type="submit" disabled={save.isPending} className={`${btn} flex-1 disabled:opacity-50`}>{save.isPending ? "جاري الحفظ…" : "حفظ الصفقة"}</button>
      {edit && <button type="button" className={btnGhost} onClick={() => setEdit(null)}>إلغاء</button>}</div>
    </form>
    <div className="mt-5 space-y-3">{d.deals.map((x) => <div key={x.id} className="flex flex-wrap items-center gap-3 rounded-3xl bg-[var(--surface)] p-4 ring-1 ring-[var(--border)]">
      <div className="min-w-40 flex-1"><p className="font-black">{x.title} {!x.active && <span className="text-sm text-[var(--dim)]">(غير منشورة)</span>}{x.soldOut && <span className="text-sm text-red-500"> — نافدة</span>}</p>
      <p className="text-sm text-[var(--dim)]">{egp(x.price)}/قطعة · متبقي {x.stock} · حد أدنى {x.minOrder}</p></div>
      <button type="button" className={btnGhost} onClick={() => { setEdit(x); setF({ title: x.title, description: x.description, price: String(x.price / 100), stock: String(x.stock), minOrder: String(x.minOrder), sizes: x.sizes.join("، "), colors: x.colors.join("، "), active: x.active, soldOut: x.soldOut, startsAt: x.startsAt, endsAt: x.endsAt }); window.scrollTo({ top: 0, behavior: "smooth" }); }}>تعديل</button>
      <button type="button" className="rounded-full bg-red-600/10 px-5 py-3 font-black text-red-500" onClick={() => del.mutate(x.id)}>حذف</button>
    </div>)}{d.deals.length === 0 && <p className="rounded-3xl bg-[var(--surface)] p-6 text-center font-bold text-[var(--dim)]">لسه مفيش صفقات — أنشئ أول صفقة لما تأكد سعرها وكميتها.</p>}</div>
  </div>;
}
function AdminOrders({ d, refresh }: { d: AdminData; refresh: () => void }) {
  const [q, setQ] = useState(""); const [filter, setFilter] = useState("");
  const update = useMutation({ mutationFn: (a: { id: number; status: string; paymentStatus: string; assignedTo: string; staffNote: string }) => api.updateOrder({ adminToken: tok(), ...a } as never), onSuccess: refresh });
  const orders = d.orders.filter((o) => (!filter || o.status === filter) && (!q || o.orderNumber.includes(q.toUpperCase()) || o.customerName.includes(q) || o.phone.includes(q)));
  return <div>
    <div className="flex flex-wrap gap-3">
      <input aria-label="بحث في الطلبات" className={`${inputCls} max-w-xs`} value={q} onChange={(e) => setQ(e.target.value)} placeholder="ابحث برقم الطلب أو الاسم أو الموبايل" />
      <select aria-label="فلترة حالة الطلب" className={`${inputCls} max-w-56`} value={filter} onChange={(e) => setFilter(e.target.value)}><option value="">كل الحالات</option>{Object.entries(STATUS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
    </div>
    <div className="mt-5 space-y-4">{orders.map((o) => <OrderAdminCard key={o.id} o={o} staff={d.staff.map((s) => s.name)} settings={d.settings} onSave={(status, paymentStatus, assignedTo, staffNote) => update.mutate({ id: o.id, status, paymentStatus, assignedTo, staffNote })} />)}
    {orders.length === 0 && <p className="rounded-3xl bg-[var(--surface)] p-6 text-center font-bold text-[var(--dim)]">مفيش طلبات مطابقة.</p>}</div>
  </div>;
}
function OrderAdminCard({ o, staff, settings, onSave }: { o: Order; staff: string[]; settings: Store["settings"]; onSave: (s: string, p: string, a: string, n: string) => void }) {
  const [status, setStatus] = useState(o.status); const [pay, setPay] = useState(o.paymentStatus);
  const [assigned, setAssigned] = useState(o.assignedTo); const [note, setNote] = useState(o.staffNote); const [saved, setSaved] = useState(false);
  return <div className="rounded-3xl bg-[var(--surface)] p-5 ring-1 ring-[var(--border)]">
    <div className="flex flex-wrap justify-between gap-2"><p className="font-black">{o.orderNumber} — {o.customerName}</p><p className="font-black text-[var(--gold)]">{egp(o.total)} قبل الشحن</p></div>
    <p className="mt-1 text-sm text-[var(--dim)]">{o.phone} · {o.governorate} — {o.address} · {new Date(o.createdAt).toLocaleString("ar-EG")}</p>
    <div className="mt-2 text-sm font-semibold">{o.items.map((i, n) => <p key={n}>• {i.name}{i.size ? ` (${i.size})` : ""}{i.color ? ` (${i.color})` : ""} × {i.qty} = {egp(i.unitPrice * i.qty)}</p>)}</div>
    {o.notes && <p className="mt-1 text-sm">ملاحظات العميل: {o.notes}</p>}
    <div className="mt-4 grid gap-3 md:grid-cols-4">
      <label className="font-bold">حالة الطلب<select aria-label={`حالة طلب ${o.orderNumber}`} className={inputCls} value={status} onChange={(e) => setStatus(e.target.value)}>{Object.entries(STATUS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>
      <label className="font-bold">الدفع<select aria-label="حالة الدفع" className={inputCls} value={pay} onChange={(e) => setPay(e.target.value)}><option value="pending">قيد الانتظار</option><option value="paid">اتدفع</option></select></label>
      <label className="font-bold">مسؤول المتابعة<select aria-label="مسؤول المتابعة" className={inputCls} value={assigned} onChange={(e) => setAssigned(e.target.value)}><option value="">—</option>{staff.map((s) => <option key={s}>{s}</option>)}</select></label>
      <label className="font-bold">ملاحظة داخلية<input aria-label="ملاحظة داخلية" className={inputCls} value={note} onChange={(e) => setNote(e.target.value)} /></label>
    </div>
    <div className="mt-3 flex flex-wrap gap-2">
      <button type="button" className={btn} onClick={() => { onSave(status, pay, assigned, note); setSaved(true); }}>{saved ? "اتحفظ ✅" : "حفظ"}</button>
      <a className="rounded-full bg-[#25d366] px-5 py-3 font-black text-black" target="_blank" rel="noreferrer" href={waLink(o.phone, `السلام عليكم ${o.customerName}، بخصوص طلبك ${o.orderNumber} من مصنع أم يوسف للملابس — حالة الطلب: ${STATUS[status]}. الإجمالي قبل الشحن ${egp(o.total)}.`)}>💬 واتساب العميل</a>
      <button type="button" className={btnGhost} onClick={() => void navigator.clipboard?.writeText(invoiceText(o, settings))}>📋 نسخ الفاتورة</button>
    </div>
    <p className="mt-2 text-xs text-[var(--dim)]">تأكيد الطلب بيخصم الكمية من المخزون تلقائيًا، والإلغاء بيرجعها.</p>
  </div>;
}
function AdminCustomers({ d, refresh }: { d: AdminData; refresh: () => void }) {
  const approve = useMutation({ mutationFn: (v: { id: number; approved: boolean }) => api.approveCustomer({ adminToken: tok(), id: v.id, approved: v.approved }), onSuccess: refresh });
  const map = new Map<string, { name: string; phone: string; gov: string; orders: number; total: number; last: string }>();
  for (const o of d.orders) { const c = map.get(o.phone) ?? { name: o.customerName, phone: o.phone, gov: o.governorate, orders: 0, total: 0, last: o.createdAt }; c.orders++; if (o.status !== "cancelled") c.total += o.total; map.set(o.phone, c); }
  const customers = [...map.values()].sort((a, b) => b.total - a.total);
  const pending = d.customers.filter((c) => !c.approved);
  return <div className="space-y-3">
    <div className="rounded-3xl bg-[#141414] p-5 text-[#fff6e3]">
      <h2 className="font-black">👤 تسجيلات العملاء ({d.customers.length}){pending.length > 0 && ` — ${pending.length} في انتظار الموافقة ⏳`}</h2>
      <p className="mt-1 text-sm text-white/70">العميل بيأكد رقمه بكود بيبعته على واتساب المصنع وبيتفعّل على طول — تقدر توقف أي حساب من هنا.</p>
      {d.customers.length === 0 && <p className="mt-3 font-bold text-white/70">لسه مفيش حد سجّل حساب.</p>}
      {d.customers.map((c) => <div key={c.id} className="mt-3 flex flex-wrap items-center gap-3 rounded-2xl bg-white/10 p-4">
        <div className="flex-1"><p className="font-black">{c.username}</p><p className="text-sm text-white/70" dir="ltr">{c.phone}</p></div>
        <span className={`rounded-full px-3 py-1 text-sm font-black ${c.approved ? "bg-green-500 text-black" : "bg-[var(--accent)] text-black"}`}>{c.approved ? "مفعّل ✅" : "موقوف ⏸️"}</span>
        <a className="rounded-full bg-[#25d366] px-4 py-2.5 font-black text-black" target="_blank" rel="noreferrer" href={waLink(c.phone, `السلام عليكم ${c.username}، معاك مصنع أم يوسف للملابس.`)}>💬 واتساب</a>
        <button type="button" disabled={approve.isPending} className="rounded-full bg-[var(--accent)] px-4 py-2.5 font-black text-black disabled:opacity-50" onClick={() => approve.mutate({ id: c.id, approved: !c.approved })}>{c.approved ? "إيقاف الحساب" : "تفعيل الحساب ✅"}</button>
      </div>)}
    </div>
    {customers.map((c) => <div key={c.phone} className="flex flex-wrap items-center gap-3 rounded-3xl bg-[var(--surface)] p-5 ring-1 ring-[var(--border)]">
      <div className="flex-1"><p className="font-black">{c.name}</p><p className="text-sm text-[var(--dim)]">{c.phone} · {c.gov} · {c.orders} طلب</p></div>
      <p className="font-black text-[var(--gold)]">{egp(c.total)}</p>
      <a className="rounded-full bg-[#25d366] px-4 py-2.5 font-black text-black" target="_blank" rel="noreferrer" href={waLink(c.phone, `السلام عليكم ${c.name}، معاك مصنع أم يوسف للملابس.`)}>💬 واتساب</a>
    </div>)}
    {customers.length === 0 && <p className="rounded-3xl bg-[var(--surface)] p-6 text-center font-bold text-[var(--dim)]">لسه مفيش طلبات — العملاء هيظهروا هنا مع أول طلب.</p>}
  </div>;
}
function AdminDiscounts({ d, refresh }: { d: AdminData; refresh: () => void }) {
  const [code, setCode] = useState(""); const [pct, setPct] = useState("5"); const [msg, setMsg] = useState("");
  const save = useMutation({ mutationFn: () => api.saveDiscount({ adminToken: tok(), code, percent: Number(pct) || 0, active: true }), onSuccess: () => { setCode(""); setMsg("اتحفظ الكود ✅"); refresh(); }, onError: (e) => setMsg(e instanceof Error ? e.message : "خطأ") });
  const del = useMutation({ mutationFn: (id: number) => api.deleteDiscount({ adminToken: tok(), id }), onSuccess: refresh });
  return <div>
    <form className="flex flex-wrap items-end gap-3 rounded-3xl bg-[var(--surface)] p-5 ring-1 ring-[var(--border)]" onSubmit={(e) => { e.preventDefault(); if (code.trim().length < 2) return setMsg("اكتب كود الخصم"); save.mutate(); }}>
      <label className="font-bold">الكود<input {...FIELDS.saveDiscount.code} aria-label="كود الخصم الجديد" className={inputCls} value={code} onChange={(e) => setCode(e.target.value)} placeholder="مثال: TAGER10" /></label>
      <label className="font-bold">نسبة الخصم %<input {...FIELDS.saveDiscount.percent} aria-label="نسبة الخصم" type="number" className={inputCls} value={pct} onChange={(e) => setPct(e.target.value)} /></label>
      <button type="submit" className={btn}>إضافة الكود</button>{msg && <p role="status" className="font-bold">{msg}</p>}
    </form>
    <div className="mt-4 space-y-3">{d.discounts.map((x) => <div key={x.id} className="flex items-center gap-3 rounded-3xl bg-[var(--surface)] p-4 ring-1 ring-[var(--border)]"><p className="flex-1 font-black" dir="ltr">{x.code}</p><p className="font-black text-[var(--gold)]">{x.percent}%</p><button type="button" className="rounded-full bg-red-600/10 px-4 py-2 font-black text-red-500" onClick={() => del.mutate(x.id)}>حذف</button></div>)}
    {d.discounts.length === 0 && <p className="font-bold text-[var(--dim)]">مفيش أكواد خصم لسه.</p>}</div>
  </div>;
}
function AdminStaff({ d, refresh }: { d: AdminData; refresh: () => void }) {
  const [name, setName] = useState(""); const [nameErr, setNameErr] = useState(""); const [role, setRole] = useState("مندوب مبيعات"); const [phone, setPhone] = useState("");
  const save = useMutation({ mutationFn: (a: { id?: number; name: string; role: string; phone: string; active: boolean }) => api.saveStaff({ adminToken: tok(), ...a }), onSuccess: () => { setName(""); setPhone(""); refresh(); } });
  return <div>
    <form className="flex flex-wrap items-end gap-3 rounded-3xl bg-[var(--surface)] p-5 ring-1 ring-[var(--border)]" onSubmit={(e) => { e.preventDefault(); if (!name.trim()) { setNameErr("اكتب اسم الموظف"); return; } setNameErr(""); save.mutate({ name, role, phone, active: true }); }}>
      <label className="font-bold">الاسم<input {...FIELDS.saveStaff.name} aria-label="اسم الموظف" className={inputCls} value={name} onChange={(e) => setName(e.target.value)} /></label>
      <label className="font-bold">الدور<select aria-label="دور الموظف" className={inputCls} value={role} onChange={(e) => setRole(e.target.value)}>{["المالك", "مدير", "مدير مبيعات", "مندوب مبيعات", "مسؤول محتوى"].map((r) => <option key={r}>{r}</option>)}</select></label>
      <label className="font-bold">الموبايل<input {...FIELDS.saveStaff.phone} aria-label="موبايل الموظف" className={inputCls} value={phone} onChange={(e) => setPhone(e.target.value)} /></label>
      <button type="submit" className={btn}>إضافة</button>{nameErr && <p role="alert" className="font-bold text-red-500">{nameErr}</p>}
    </form>
    <div className="mt-4 space-y-3">{d.staff.map((s) => <div key={s.id} className="flex flex-wrap items-center gap-3 rounded-3xl bg-[var(--surface)] p-4 ring-1 ring-[var(--border)]">
      <span className="grid h-11 w-11 place-items-center rounded-full bg-[var(--accent)] font-black text-black">{s.name.slice(0, 1)}</span>
      <div className="flex-1"><p className="font-black">{s.name}</p><p className="text-sm text-[var(--dim)]">{s.role}{s.phone ? ` · ${s.phone}` : ""}</p></div>
      <button type="button" className={btnGhost} onClick={() => save.mutate({ id: s.id, name: s.name, role: s.role, phone: s.phone, active: !s.active })}>{s.active ? "إيقاف" : "تفعيل"}</button>
    </div>)}</div>
    <p className="mt-3 text-sm text-[var(--dim)]">أحمد (مندوب المبيعات) يقدر يتسند له طلبات من قسم الطلبات لمتابعة العملاء على واتساب. لوحة الإدارة نفسها للمالك فقط.</p>
  </div>;
}
function AdminSettings({ d, refresh }: { d: AdminData; refresh: () => void }) {
  const [f, setF] = useState(d.settings); const [msg, setMsg] = useState("");
  const save = useMutation({ mutationFn: () => api.saveSettings({ adminToken: tok(), ...f }), onSuccess: () => { setMsg("اتحفظت الإعدادات ✅"); refresh(); }, onError: () => setMsg("تعذّر الحفظ") });
  const fields: [keyof typeof f, string][] = [["whatsapp", "رقم واتساب المبيعات"], ["vodafoneCash", "رقم فودافون كاش"], ["address", "عنوان المصنع"], ["shippingNote", "ملاحظة الشحن"], ["facebook", "رابط فيسبوك"], ["whatsappGroup", "رابط جروب واتساب"], ["telegram", "رابط تيليجرام"], ["mapsUrl", "رابط الخريطة"]];
  return <form className="grid gap-3 rounded-3xl bg-[var(--surface)] p-5 ring-1 ring-[var(--border)] md:grid-cols-2" onSubmit={(e) => { e.preventDefault(); save.mutate(); }}>
    {fields.map(([k, l]) => <label key={k} className="font-bold">{l}<input aria-label={l} className={inputCls} value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value })} /></label>)}
    {msg && <p role="status" className="font-bold md:col-span-2">{msg}</p>}
    <button type="submit" disabled={save.isPending} className={`${btn} md:col-span-2 disabled:opacity-50`}>حفظ الإعدادات</button>
  </form>;
}

function LoginPage({ settings, customer, setCustomer, go, setToast, onLoggedIn }: { settings: Store["settings"]; customer: { username: string; phone: string } | null; setCustomer: (c: { username: string; phone: string } | null) => void; go: (v: View) => void; setToast: (t: string) => void; onLoggedIn: () => void }) {
  const lastLogin = (() => { try { return JSON.parse(storeGet("oy-last-login") ?? "{}") as { username?: string; phone?: string }; } catch { return {}; } })();
  const [username, setUsername] = useState(lastLogin.username ?? "");
  const [phone, setPhone] = useState(lastLogin.phone ?? "");
  const [password, setPassword] = useState("");
  const [err, setErr] = useState("");
  const [step, setStep] = useState<"form" | "code" | "pending">("form");
  const [sentCode, setSentCode] = useState("");
  const [codeInput, setCodeInput] = useState("");
  const isAdmin = ["admin", "ادمن", "أدمن", "إدمن", "آدمن", "الادمن", "الأدمن"].includes(username.trim().toLowerCase());
  const adminStatus = useQuery({ queryKey: ["admin-status"], queryFn: () => api.adminStatus({}), enabled: isAdmin });
  const needsSetup = isAdmin && adminStatus.data && !adminStatus.data.hasCredentials;
  const adminLogin = useMutation({ mutationFn: () => api.adminLogin({ username: "admin", password }),
    onSuccess: (r) => { if (r.ok) { storeSet("oy-admin-token", r.token); setToast("أهلًا بيك في لوحة الإدارة 🔐"); go("admin"); } else setErr("كلمة السر غلط"); },
    onError: (e) => setErr(e instanceof Error ? e.message : "تعذّر تسجيل الدخول") });
  const adminSetup = useMutation({ mutationFn: () => api.setAdminCredentials({ adminToken: tok(), username: "admin", password }),
    onSuccess: (r) => { if (r.token) storeSet("oy-admin-token", r.token); setToast("اتعمل دخول الإدارة ✅ أهلًا بيك يا سيف"); go("admin"); },
    onError: (e) => setErr(e instanceof Error ? e.message : "تعذّر إنشاء كلمة سر الإدارة — حاول تاني") });
  const finishLogin = (token: string, uname: string, ph: string, msg: string) => {
    storeSet("oy-customer-token", token);
    const c = { username: uname, phone: ph };
    storeSet("oy-customer", JSON.stringify(c));
    storeSet("oy-last-login", JSON.stringify(c));
    setCustomer(c); setToast(msg); go("home"); onLoggedIn();
  };
  const requestCode = useMutation({ mutationFn: () => api.requestCustomerCode({ username: username.trim(), phone }),
    onSuccess: (r) => { setSentCode(r.code); setStep("code"); setErr(""); },
    onError: (e) => setErr(e instanceof Error ? e.message : "تعذّر إرسال الكود") });
  const customerLogin = useMutation({ mutationFn: () => api.customerLogin({ username: username.trim(), phone }),
    onSuccess: (r) => {
      if (r.ok) finishLogin(r.token, r.username, r.phone, `أهلًا بيك تاني يا ${r.username} 👋`);
      else if (r.pending) setStep("pending");
      else requestCode.mutate();
    },
    onError: (e) => setErr(e instanceof Error ? e.message : "تعذّر تسجيل الدخول") });
  const verify = useMutation({ mutationFn: () => api.verifyCustomerCode({ username: username.trim(), phone, code: codeInput.trim() }),
    onSuccess: (r) => { if (r.ok) finishLogin(r.token, r.username, r.phone, `أهلًا بيك يا ${r.username} ✅ تم تأكيد حسابك — بعد كده الدخول بالاسم والرقم بس`); else if (r.pending) setStep("pending"); else setErr("الكود غلط — راجعه وحاول تاني"); },
    onError: (e) => setErr(e instanceof Error ? e.message : "تعذّر التأكيد") });
  if (customer) return <div className="mx-auto max-w-md px-4 py-12 text-center">
    <div className="rounded-3xl bg-[var(--surface)] p-6 ring-1 ring-[var(--border)]">
      <p className="text-6xl">👤</p>
      <h1 className="mt-3 text-2xl font-black">أهلًا بيك يا {customer.username}</h1>
      <p className="mt-1 font-bold text-[var(--dim)]" dir="ltr">{customer.phone}</p>
      <p className="mt-2 text-sm font-bold text-green-600">حسابك مؤكد على واتساب ✅</p>
      <button type="button" className={`${btn} mt-5 w-full`} onClick={() => go("products")}>تصفح المنتجات</button>
      <button type="button" className={`${btnGhost} mt-3 w-full`} onClick={() => { storeDel("oy-customer"); storeDel("oy-customer-token"); setCustomer(null); go("login"); }}>تسجيل الخروج</button>
    </div>
  </div>;
  const submitForm = (e: FormEvent) => {
    e.preventDefault(); setErr("");
    if (isAdmin) {
      if (adminStatus.isPending) return setErr("لحظة واحدة… بنتحقق من دخول الإدارة");
      if (password.length < (needsSetup ? 8 : 1)) return setErr(needsSetup ? "كلمة السر 8 حروف على الأقل" : "اكتب كلمة السر");
      if (needsSetup) adminSetup.mutate(); else adminLogin.mutate();
      return;
    }
    if (username.trim().length < 2) return setErr("اكتب اسم مستخدم (حرفين على الأقل)");
    if (!/^01[0125][0-9]{8}$/.test(phone)) return setErr("اكتب رقم موبايل مصري صحيح (11 رقم يبدأ بـ 01)");
    customerLogin.mutate();
  };
  return <div className="mx-auto max-w-md px-4 py-10">
    <div className="rounded-3xl bg-[var(--surface)] p-6 ring-1 ring-[var(--border)]">
      <img src={logoImg} alt="شعار مصنع أم يوسف" className="mx-auto w-28 rounded-3xl" />
      <h1 className="mt-4 text-center text-2xl font-black">دخول / تسجيل حساب 👤</h1>
      <p className="mt-1 text-center text-sm font-bold text-[var(--dim)]">اكتب اسم المستخدم ورقم موبايلك. أول مرة بس هنأكد رقمك بكود على واتساب، وبعد كده هنعرفك من اسمك ورقمك على طول من غير أكواد.</p>
      {step === "pending" ? (
        <div className="mt-5 space-y-3 text-center">
          <p className="text-6xl">⏳</p>
          <p className="font-black">حسابك موقوف مؤقتًا يا {username.trim()}</p>
          <p className="text-sm font-bold text-[var(--dim)]">كلّم المصنع على واتساب عشان يفعّل حسابك من لوحة الإدارة، وبعدها سجّل دخول بنفس الاسم والرقم.</p>
          <a className="block rounded-full bg-[#25d366] px-5 py-4 text-lg font-black text-black" target="_blank" rel="noreferrer"
            href={waLink(settings.whatsapp, `السلام عليكم، أنا ${username.trim()} ورقمي ${phone}.\nكود تأكيد تسجيلي في متجر مصنع أم يوسف: ${sentCode}`)}>
            ابعت الكود على واتساب المصنع 💬</a>
          <button type="button" className={`${btn} w-full`} onClick={() => { setStep("form"); setErr(""); }}>رجوع لتسجيل الدخول</button>
        </div>
      ) : step === "form" ? (
        <form className="mt-5 space-y-3" onSubmit={submitForm}>
          <label className="block font-bold">اسم المستخدم
            <input {...FIELDS.requestCustomerCode.username} aria-label="اسم المستخدم" className={inputCls} value={username} onChange={(e) => { setUsername(e.target.value); setErr(""); }} placeholder="مثال: ahmed.store" autoComplete="username" /></label>
          {isAdmin ? (
            <>
              <p className="rounded-xl bg-[var(--accent)]/20 px-4 py-3 text-sm font-black">🔐 دخول الإدارة — كلمة السر بس، من غير رقم موبايل{needsSetup ? " (أول مرة: اختار كلمة سر للإدارة)" : ""}</p>
              <label className="block font-bold">كلمة السر
                <input {...FIELDS.adminLogin.password} aria-label="كلمة سر الإدارة" type="password" dir="ltr" className={`${inputCls} text-left`} value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" /></label>
            </>
          ) : (
            <label className="block font-bold">رقم الموبايل (واتساب)
              <input aria-label="رقم الموبايل" dir="ltr" inputMode="tel" className={`${inputCls} text-left`} value={phone} onChange={(e) => setPhone(phoneDigits(e.target.value))} placeholder="01xxxxxxxxx" autoComplete="tel" /></label>
          )}
          {err && <p role="alert" className="rounded-xl bg-red-600/10 px-4 py-3 font-bold text-red-500">{err}</p>}
          <button type="submit" disabled={customerLogin.isPending || requestCode.isPending || adminLogin.isPending || adminSetup.isPending || (isAdmin && adminStatus.isPending)} className={`${btn} w-full text-lg disabled:opacity-50`}>
            {isAdmin ? (adminStatus.isPending ? "جاري التحقق…" : needsSetup ? "إنشاء كلمة سر الإدارة 🔐" : "دخول لوحة الإدارة 🔐") : customerLogin.isPending || requestCode.isPending ? "جاري الدخول…" : "دخول / تسجيل ✅"}
          </button>
        </form>
      ) : (
        <div className="mt-5 space-y-3">
          <p className="text-center font-bold">كود التأكيد بتاعك:</p>
          <p className="text-center text-4xl font-black tracking-[.3em]" dir="ltr">{sentCode}</p>
          <p className="text-center text-sm font-bold text-[var(--dim)]">١) دوس الزر الأخضر وابعت الكود للمصنع على واتساب من رقمك {phone}<br />٢) ارجع هنا واكتب الكود عشان نكمل تسجيلك على طول</p>
          <a className="block rounded-full bg-[#25d366] px-5 py-4 text-center text-lg font-black text-black" target="_blank" rel="noreferrer"
            href={waLink(settings.whatsapp, `السلام عليكم، أنا ${username.trim()} ورقمي ${phone}.\nكود تأكيد تسجيلي في متجر مصنع أم يوسف: ${sentCode}`)}>
            ابعت الكود على واتساب المصنع 💬</a>
          <label className="block font-bold">اكتب كود التأكيد (6 أرقام)
            <input {...FIELDS.verifyCustomerCode.code} aria-label="كود التأكيد" dir="ltr" inputMode="numeric" className={`${inputCls} text-center text-2xl tracking-[.3em]`} value={codeInput} onChange={(e) => setCodeInput(digitsOnly(e.target.value).slice(0, 6))} placeholder="------" /></label>
          {err && <p role="alert" className="rounded-xl bg-red-600/10 px-4 py-3 font-bold text-red-500">{err}</p>}
          <button type="button" disabled={codeInput.length !== 6 || verify.isPending} className={`${btn} w-full text-lg disabled:opacity-50`} onClick={() => { setErr(""); verify.mutate(); }}>
            {verify.isPending ? "جاري التأكيد…" : "تأكيد وإكمال التسجيل ✅"}</button>
          <button type="button" className={`${btnGhost} w-full`} onClick={() => { setStep("form"); setCodeInput(""); setErr(""); }}>تغيير الاسم أو الرقم</button>
        </div>
      )}
    </div>
  </div>;
}

function AdminGate({ qc, isOwner }: { qc: ReturnType<typeof useQueryClient>; isOwner: boolean }) {
  const status = useQuery({ queryKey: ["admin-status"], queryFn: () => api.adminStatus({}) });
  const [authed, setAuthed] = useState(() => !!storeGet("oy-admin-token"));
  const [username, setUsername] = useState(""); const [password, setPassword] = useState(""); const [err, setErr] = useState("");
  const login = useMutation({ mutationFn: () => api.adminLogin({ username, password }),
    onSuccess: (r) => { if (r.ok) { storeSet("oy-admin-token", r.token); setAuthed(true); } else setErr("اسم المستخدم أو كلمة السر غلط"); },
    onError: () => setErr("تعذّر تسجيل الدخول، حاول تاني") });
  const setup = useMutation({ mutationFn: () => api.setAdminCredentials({ adminToken: tok(), username, password }),
    onSuccess: (r) => { if (r.token) storeSet("oy-admin-token", r.token); setErr(""); void status.refetch(); setAuthed(true); },
    onError: (e) => setErr(e instanceof Error ? e.message : "تعذّر الحفظ") });
  if (isOwner || authed) return <div>
    <div className="mx-auto flex max-w-6xl justify-end px-4 pt-4">
      <button type="button" className="rounded-full bg-[var(--surface)] px-4 py-2 text-sm font-black ring-1 ring-[var(--border)]"
        onClick={() => { storeDel("oy-admin-token"); setAuthed(false); }}>تسجيل الخروج من الإدارة</button>
    </div>
    <Admin qc={qc} />
  </div>;
  const needsSetup = status.data && !status.data.hasCredentials;
  return <div className="mx-auto max-w-md px-4 py-12">
    <div className="rounded-3xl bg-[var(--surface)] p-6 text-center ring-1 ring-[var(--border)]">
      <img src={logoImg} alt="شعار مصنع أم يوسف" className="mx-auto w-32 rounded-3xl" />
      <h1 className="mt-4 text-2xl font-black">{needsSetup ? "إنشاء دخول الإدارة" : "دخول الإدارة 🔐"}</h1>
      <p className="mt-1 text-sm text-[var(--dim)]">{needsSetup ? "أول مرة بس: اختار اسم مستخدم وكلمة سر للإدارة (8 حروف على الأقل)، وبعدها هتدخل بيهم من أي موبايل أو كمبيوتر." : "اكتب اسم المستخدم وكلمة السر عشان تفتح لوحة الإدارة."}</p>
      <form className="mt-5 space-y-3 text-start" onSubmit={(e) => { e.preventDefault(); setErr(""); if (needsSetup) setup.mutate(); else login.mutate(); }}>
        <label className="block font-bold">اسم المستخدم<input {...FIELDS.adminLogin.username} aria-label="اسم مستخدم الإدارة" dir="ltr" className={`${inputCls} text-left`} value={username} onChange={(e) => setUsername(e.target.value)} autoComplete="username" /></label>
        <label className="block font-bold">كلمة السر<input {...FIELDS.adminLogin.password} aria-label="كلمة سر الإدارة" type="password" dir="ltr" className={`${inputCls} text-left`} value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" /></label>
        {err && <p role="alert" className="font-bold text-red-500">{err}</p>}
        <button type="submit" disabled={login.isPending || setup.isPending} className={`${btn} w-full disabled:opacity-50`}>{needsSetup ? "إنشاء الدخول" : "تسجيل الدخول"}</button>
      </form>
    </div>
  </div>;
}
function AdminCredentials() {
  const [username, setUsername] = useState(""); const [password, setPassword] = useState(""); const [msg, setMsg] = useState("");
  const save = useMutation({ mutationFn: () => api.setAdminCredentials({ adminToken: tok(), username, password }),
    onSuccess: (r) => { if (r.token) storeSet("oy-admin-token", r.token); setMsg("اتحفظ دخول الإدارة ✅ — ادخل بيه من أي جهاز من صفحة الإدارة"); setPassword(""); },
    onError: (e) => setMsg(e instanceof Error ? e.message : "تعذّر الحفظ") });
  return <form className="mt-5 grid gap-3 rounded-3xl bg-[#141414] p-5 text-[#fff6e3] md:grid-cols-2" onSubmit={(e) => { e.preventDefault(); if (username.trim().length < 3) return setMsg("اسم المستخدم 3 حروف على الأقل"); if (password.length < 8) return setMsg("كلمة السر 8 حروف على الأقل"); setMsg(""); save.mutate(); }}>
    <h2 className="font-black md:col-span-2">🔐 اسم مستخدم وكلمة سر الإدارة</h2>
    <p className="text-sm text-white/70 md:col-span-2">بيهم تفتح لوحة الإدارة من أي موبايل أو كمبيوتر. كلمة السر بتتحفظ مشفّرة ومش بتظهر لحد.</p>
    <label className="font-bold">اسم المستخدم<input {...FIELDS.setAdminCredentials.username} aria-label="اسم مستخدم جديد للإدارة" dir="ltr" className="w-full rounded-xl bg-white/10 px-4 py-3 font-semibold text-left outline-none" value={username} onChange={(e) => setUsername(e.target.value)} autoComplete="username" /></label>
    <label className="font-bold">كلمة السر<input {...FIELDS.setAdminCredentials.password} aria-label="كلمة سر جديدة للإدارة" type="password" dir="ltr" className="w-full rounded-xl bg-white/10 px-4 py-3 font-semibold text-left outline-none" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="new-password" /></label>
    {msg && <p role="status" className="font-bold md:col-span-2">{msg}</p>}
    <button type="submit" disabled={save.isPending} className={`${btn} md:col-span-2 disabled:opacity-50`}>حفظ دخول الإدارة</button>
  </form>;
}
