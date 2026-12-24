// Vercel serverless API for مصنع أم يوسف store. DB: Supabase Postgres via DATABASE_URL (server-only).
import { Pool } from "pg";
import { createHash, randomBytes } from "node:crypto";
import { SEED_PRODUCTS, SEED_DEAL_IMAGES, SEED_SACK_IMAGE } from "./seed-data.js";

const pool = new Pool({ connectionString: process.env.DATABASE_URL, ssl: process.env.DATABASE_URL?.includes("localhost") ? undefined : { rejectUnauthorized: false }, max: 3 });
const q = async (sql: string, p: any[] = []) => (await pool.query(sql, p)).rows;
const one = async (sql: string, p: any[] = []) => (await q(sql, p))[0];
const arr = (s: any): string[] => { try { const v = typeof s === "string" ? JSON.parse(s) : s; return Array.isArray(v) ? v.filter((x: any) => typeof x === "string") : []; } catch { return []; } };
const sha = (t: string) => createHash("sha256").update(t).digest("hex");
const token = () => randomBytes(24).toString("hex");
const ALIASES = ["admin","ادمن","أدمن","إدمن","آدمن","الادمن","الأدمن"];
const phoneOk = (v: string) => /^01[0125][0-9]{8}$/.test(v);

async function owner(tok?: string) {
  if (tok) { const r = await one("select expires_at from admin_sessions where token_hash=$1", [sha(tok)]); if (r && Number(r.expires_at) > Date.now()) return; }
  throw new Error("سجّل دخول الإدارة الأول");
}
const prodOut = (p: any, sold: Map<number, number>) => ({ id:p.id,name:p.name,description:p.description,price:p.price,offerPrice:p.offer_price,category:p.category,sku:p.sku,stock:p.stock,minOrder:p.min_order,sizes:arr(p.sizes),colors:arr(p.colors),images:arr(p.image_keys),active:p.active===1,featured:p.featured===1,bestSeller:p.best_seller===1,facebookUrl:p.facebook_url,soldQty:sold.get(p.id)??0,createdAt:new Date(p.created_at).toISOString() });
const dealOut = (d: any) => ({ id:d.id,title:d.title,description:d.description,price:d.price,stock:d.stock,minOrder:d.min_order,sizes:arr(d.sizes),colors:arr(d.colors),images:arr(d.image_keys),active:d.active===1,soldOut:d.sold_out===1||d.stock===0,startsAt:d.starts_at,endsAt:d.ends_at,createdAt:new Date(d.created_at).toISOString() });
async function loadStore(admin: boolean) {
  const [prods, dls, setRows, cats, items] = await Promise.all([
    q("select * from products order by id desc"), q("select * from deals order by id desc"),
    q("select * from settings where id=1"), q("select name from categories order by name"),
    q("select kind,ref_id,qty from order_items")]);
  const sold = new Map<number, number>();
  for (const i of items) if (i.kind === "product") sold.set(i.ref_id, (sold.get(i.ref_id) ?? 0) + i.qty);
  const s = setRows[0];
  return { isOwner: false,
    products: prods.filter((p:any)=>admin||p.active===1).map((p:any)=>prodOut(p,sold)),
    deals: dls.filter((d:any)=>admin||d.active===1).map(dealOut),
    categories: cats.map((c:any)=>c.name),
    settings: s ? { whatsapp:s.whatsapp,vodafoneCash:s.vodafone_cash,address:s.address,shippingNote:s.shipping_note,facebook:s.facebook,telegram:s.telegram,whatsappGroup:s.whatsapp_group,mapsUrl:s.maps_url }
      : { whatsapp:"01004810812",vodafoneCash:"01115772224",address:"",shippingNote:"مصاريف الشحن يتم تأكيدها على الواتساب",facebook:"https://facebook.com/om.yousef.cloth",telegram:"",whatsappGroup:"",mapsUrl:"https://maps.google.com/?q=31.402769,31.738138" } };
}
async function orderWithItems(o: any) {
  const items = await q("select * from order_items where order_id=$1", [o.id]);
  return { id:o.id,orderNumber:o.order_number,customerName:o.customer_name,phone:o.phone,governorate:o.governorate,address:o.address,notes:o.notes,subtotal:o.subtotal,discount:o.discount,discountCode:o.discount_code,total:o.total,status:o.status,paymentStatus:o.payment_status,staffNote:o.staff_note,assignedTo:o.assigned_to,createdAt:new Date(o.created_at).toISOString(),
    items: items.map((i:any)=>({name:i.name,unitPrice:i.unit_price,qty:i.qty,size:i.size,color:i.color,kind:i.kind})) };
}
function saveImages(imgs: any[] = []) {
  const keys: string[] = [];
  for (const im of (imgs||[]).slice(0,6)) {
    if (!["image/jpeg","image/png","image/webp"].includes(im.mimeType)) throw new Error("نوع صورة غير مدعوم — استخدم JPG أو PNG أو WEBP");
    if ((im.dataBase64||"").length > 2_800_000) throw new Error("الصورة كبيرة جدًا — صغّرها وحاول تاني");
    keys.push(`data:${im.mimeType};base64,${im.dataBase64}`);
  }
  return keys;
}
const attempt = (kind:string, ok:number) => q("insert into auth_attempts(kind,success,at) values($1,$2,$3)",[kind,ok,Date.now()]);
const fails = async (kind:string) => Number((await one("select count(*)::int c from auth_attempts where kind=$1 and success=0 and at>$2",[kind,Date.now()-15*60*1000])).c);

const actions: Record<string,(a:any)=>Promise<any>> = {
  async seedStore() {
    const st = await one("select done from seed_state where id=1");
    if (st?.done === 1) return { seeded:false, products:Number((await one("select count(*)::int c from products")).c), deals:Number((await one("select count(*)::int c from deals")).c) };
    for (const p of SEED_PRODUCTS as any[]) await q("insert into products(name,description,price,category,sizes,colors,sku,stock,min_order,image_keys,active) values($1,$2,$3,$4,$5,$6,$7,100000,1,$8,1)",
      [p.name,p.description,p.price,p.category,JSON.stringify(p.sizes),JSON.stringify(p.colors),p.sku,JSON.stringify(p.images.map((f:string)=>`asset:${f}`))]);
    const deals = [
      ["صفقة شوال — قطعة بـ15 جنيه","شوال ملابس بسعر 15 جنيه للقطعة، يبدأ من 50 قطعة وتقدر تزود فوق الخمسين.",1500,50,[],[SEED_SACK_IMAGE]],
      ["صفقة شوال — قطعة بـ25 جنيه","شوال ملابس بسعر 25 جنيه للقطعة، يبدأ من 50 قطعة وتقدر تزود فوق الخمسين.",2500,50,[],[SEED_SACK_IMAGE]],
      ["صفقة شوال — قطعة بـ35 جنيه","شوال ملابس بسعر 35 جنيه للقطعة، يبدأ من 50 قطعة وتقدر تزود فوق الخمسين.",3500,50,[],[SEED_SACK_IMAGE]],
      ["صفقة العبايات القطيفة","صفقة عبايات قطيفة — مقاسات L وXL و2XL و3XL.",65000,1,["L","XL","2XL","3XL"],SEED_DEAL_IMAGES]];
    for (const d of deals as any[]) await q("insert into deals(title,description,price,stock,min_order,sizes,colors,image_keys,active) values($1,$2,$3,100000,$4,$5,'[]',$6,1)",
      [d[0],d[1],d[2],d[3],JSON.stringify(d[4]),JSON.stringify(d[5].map((f:string)=>`asset:${f}`))]);
    await q("insert into settings(id,whatsapp,vodafone_cash,address,shipping_note,facebook,telegram,whatsapp_group,maps_url) values(1,'01004810812','01115772224','دمياط – كفر البطيخ – المحطة الجديدة – شارع العلوية – مصنع أم يوسف','مصاريف الشحن يتم تأكيدها على الواتساب','https://facebook.com/om.yousef.cloth','','https://chat.whatsapp.com/Lpqj7coLc5p2JkL4MFHl68?mode=ems_copy_t','https://maps.google.com/?q=31.402769,31.738138') on conflict(id) do nothing");
    for (const n of ["حريمي","رجالي","أولادي","بناتي","ترينجات"]) await q("insert into categories(name) values($1) on conflict(name) do nothing",[n]);
    await q("insert into staff(name,role,phone,active) select 'أحمد','فريق العمل','',1 where not exists(select 1 from staff)");
    await q("insert into seed_state(id,done,prices_done) values(1,1,1) on conflict(id) do update set done=1,prices_done=1");
    return { seeded:true, products:(SEED_PRODUCTS as any[]).length, deals:deals.length };
  },
  getStore: () => loadStore(false),
  async validateDiscount(a) { const r = await one("select * from discount_codes where code=$1",[String(a.code).toUpperCase()]); return r&&r.active===1?{valid:true,percent:r.percent}:{valid:false,percent:0}; },
  async createOrder(a) {
    if (!phoneOk(a.phone)) throw new Error("رقم موبايل مصري غير صحيح");
    const ex = await one("select * from orders where idempotency_key=$1",[a.idempotencyKey]);
    if (ex) return { order: await orderWithItems(ex) };
    const lines:any[] = [];
    for (const it of a.items) {
      if (it.kind === "product") {
        const p = await one("select * from products where id=$1",[it.refId]);
        if (!p||p.active!==1) throw new Error("في منتج في السلة لم يعد متاحًا");
        if (p.price<=0) throw new Error(`سعر «${p.name}» يُؤكَّد على واتساب — كلمنا لطلبها`);
        if (p.min_order>0&&it.qty<p.min_order) throw new Error(`الحد الأدنى لطلب «${p.name}» هو ${p.min_order} قطعة`);
        if (p.stock>=0&&it.qty>p.stock) throw new Error(`الكمية المتاحة من «${p.name}» هي ${p.stock} فقط`);
        let unit = p.offer_price ?? p.price;
        const tier = String(it.size||"").match(/(\d+)\s*جنيه/);
        if (tier && arr(p.sizes).includes(it.size)) unit = Number(tier[1])*100;
        lines.push({kind:"product",refId:p.id,name:p.name,unitPrice:unit,qty:it.qty,size:it.size||"",color:it.color||"",imageKey:arr(p.image_keys)[0]??""});
      } else {
        const d = await one("select * from deals where id=$1",[it.refId]);
        if (!d||d.active!==1||d.sold_out===1||d.stock===0) throw new Error("تم نفاد الكمية — انتظروا الصفقة القادمة");
        if (d.min_order>0&&it.qty<d.min_order) throw new Error(`الحد الأدنى للصفقة «${d.title}» هو ${d.min_order} قطعة`);
        if (d.stock>=0&&it.qty>d.stock) throw new Error(`الكمية المتاحة في الصفقة هي ${d.stock} فقط`);
        lines.push({kind:"deal",refId:d.id,name:d.title,unitPrice:d.price,qty:it.qty,size:it.size||"",color:it.color||"",imageKey:arr(d.image_keys)[0]??""});
      }
    }
    const subtotal = lines.reduce((s,l)=>s+l.unitPrice*l.qty,0);
    let discount=0, code="";
    if (a.discountCode) { const r=await one("select * from discount_codes where code=$1",[String(a.discountCode).toUpperCase()]);
      if(!r||r.active!==1) throw new Error("كود الخصم غير صالح"); discount=Math.round(subtotal*r.percent/100); code=r.code; }
    const count = Number((await one("select count(*)::int c from orders")).c);
    const orderNumber = `OY-${new Date().getFullYear()}-${String(count+1).padStart(3,"0")}`;
    const o = await one("insert into orders(order_number,customer_name,phone,governorate,address,notes,subtotal,discount,discount_code,total,idempotency_key) values($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11) returning *",
      [orderNumber,a.customerName,a.phone,a.governorate,a.address,a.notes||"",subtotal,discount,code,subtotal-discount,a.idempotencyKey]);
    for (const l of lines) await q("insert into order_items(order_id,kind,ref_id,name,unit_price,qty,size,color,image_key) values($1,$2,$3,$4,$5,$6,$7,$8,$9)",[o.id,l.kind,l.refId,l.name,l.unitPrice,l.qty,l.size,l.color,l.imageKey]);
    return { order: await orderWithItems(o) };
  },
  async trackOrder(a) { const o=await one("select * from orders where order_number=$1",[String(a.orderNumber).toUpperCase()]);
    return { order: o&&o.phone===a.phone ? await orderWithItems(o) : null }; },
  async adminData(a) {
    await owner(a.adminToken);
    const store = await loadStore(true);
    const rows = await q("select * from orders order by id desc limit 300");
    const orders = await Promise.all(rows.map(orderWithItems));
    const discounts = await q("select * from discount_codes");
    const staff = await q("select * from staff");
    const customers = await q("select * from customers order by id desc");
    return { ...store, orders,
      discounts: discounts.map((d:any)=>({id:d.id,code:d.code,percent:d.percent,active:d.active===1})),
      staff: staff.map((s:any)=>({id:s.id,name:s.name,role:s.role,phone:s.phone,active:s.active===1})),
      customers: customers.map((c:any)=>({id:c.id,username:c.username,phone:c.phone,verified:c.verified===1,approved:c.approved===1})),
      stats:{ totalOrders:orders.length,
        pending:orders.filter((o:any)=>["awaiting_whatsapp","awaiting_confirmation"].includes(o.status)).length,
        confirmed:orders.filter((o:any)=>["confirmed","preparing","shipped","delivered"].includes(o.status)).length,
        cancelled:orders.filter((o:any)=>o.status==="cancelled").length,
        sales:orders.filter((o:any)=>o.status!=="cancelled").reduce((s:number,o:any)=>s+o.total,0),
        lowStock:store.products.filter((p:any)=>p.active&&p.stock>0&&p.stock<=20).length,
        soldOutDeals:store.deals.filter((d:any)=>d.soldOut).length } };
  },
  async saveProduct(a) {
    await owner(a.adminToken);
    const newKeys = saveImages(a.images); let keys = newKeys;
    if (a.id && a.keepImages!==false) { const old=await one("select image_keys from products where id=$1",[a.id]); keys=[...arr(old?.image_keys),...newKeys]; }
    const v=[a.name,a.description||"",a.price,a.offerPrice??null,a.category||"عام",a.sku||"",a.stock,a.minOrder,JSON.stringify(a.sizes||[]),JSON.stringify(a.colors||[]),JSON.stringify(keys),a.active?1:0,a.featured?1:0,a.bestSeller?1:0,a.facebookUrl||""];
    await q("insert into categories(name) values($1) on conflict(name) do nothing",[a.category||"عام"]);
    if (a.id) { await q("update products set name=$1,description=$2,price=$3,offer_price=$4,category=$5,sku=$6,stock=$7,min_order=$8,sizes=$9,colors=$10,image_keys=$11,active=$12,featured=$13,best_seller=$14,facebook_url=$15 where id=$16",[...v,a.id]); return {id:a.id}; }
    const r=await one("insert into products(name,description,price,offer_price,category,sku,stock,min_order,sizes,colors,image_keys,active,featured,best_seller,facebook_url) values($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15) returning id",v);
    return { id:r.id };
  },
  async deleteProduct(a){ await owner(a.adminToken); await q("delete from products where id=$1",[a.id]); return {ok:true}; },
  async saveDeal(a) {
    await owner(a.adminToken);
    const newKeys=saveImages(a.images); let keys=newKeys;
    if (a.id){ const old=await one("select image_keys from deals where id=$1",[a.id]); keys=[...arr(old?.image_keys),...newKeys]; }
    const v=[a.title,a.description||"",a.price,a.stock,a.minOrder,JSON.stringify(a.sizes||[]),JSON.stringify(a.colors||[]),JSON.stringify(keys),a.active?1:0,a.soldOut?1:0,a.startsAt||"",a.endsAt||""];
    if (a.id){ await q("update deals set title=$1,description=$2,price=$3,stock=$4,min_order=$5,sizes=$6,colors=$7,image_keys=$8,active=$9,sold_out=$10,starts_at=$11,ends_at=$12 where id=$13",[...v,a.id]); return {id:a.id}; }
    const r=await one("insert into deals(title,description,price,stock,min_order,sizes,colors,image_keys,active,sold_out,starts_at,ends_at) values($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12) returning id",v);
    return { id:r.id };
  },
  async deleteDeal(a){ await owner(a.adminToken); await q("delete from deals where id=$1",[a.id]); return {ok:true}; },
  async updateOrder(a) {
    await owner(a.adminToken);
    const o=await one("select * from orders where id=$1",[a.id]); if(!o) throw new Error("الطلب غير موجود");
    const counted=["confirmed","preparing","shipped","delivered"];
    if (counted.includes(o.status)!==counted.includes(a.status)) {
      const items=await q("select * from order_items where order_id=$1",[o.id]);
      for (const i of items){ const delta=counted.includes(a.status)?-i.qty:i.qty;
        const tbl=i.kind==="product"?"products":"deals";
        await q(`update ${tbl} set stock=greatest(0,stock+$1) where id=$2 and stock>=0`,[delta,i.ref_id]); }
    }
    await q("update orders set status=$1,payment_status=$2,assigned_to=$3,staff_note=$4 where id=$5",[a.status,a.paymentStatus||"pending",a.assignedTo||"",a.staffNote||"",a.id]);
    return {ok:true};
  },
  async saveSettings(a){ await owner(a.adminToken);
    await q("update settings set whatsapp=$1,vodafone_cash=$2,address=$3,shipping_note=$4,facebook=$5,telegram=$6,whatsapp_group=$7,maps_url=$8 where id=1",
      [a.whatsapp,a.vodafoneCash,a.address,a.shippingNote,a.facebook,a.telegram,a.whatsappGroup,a.mapsUrl]); return {ok:true}; },
  async saveDiscount(a){ await owner(a.adminToken); const code=String(a.code).toUpperCase();
    await q("insert into discount_codes(code,percent,active) values($1,$2,$3) on conflict(code) do update set percent=$2,active=$3",[code,a.percent,a.active?1:0]); return {ok:true}; },
  async deleteDiscount(a){ await owner(a.adminToken); await q("delete from discount_codes where id=$1",[a.id]); return {ok:true}; },
  async saveCategory(a){ await owner(a.adminToken); await q("insert into categories(name) values($1) on conflict(name) do nothing",[a.name]); return {ok:true}; },
  async saveStaff(a){ await owner(a.adminToken); const v=[a.name,a.role,a.phone||"",a.active?1:0];
    if(a.id) await q("update staff set name=$1,role=$2,phone=$3,active=$4 where id=$5",[...v,a.id]);
    else await q("insert into staff(name,role,phone,active) values($1,$2,$3,$4)",v); return {ok:true}; },
  async adminStatus(){ const r=await q("select id from admin_credentials"); return {hasCredentials:r.length>0,username:"",isOwner:false}; },
  async setAdminCredentials(a){
    const rows=await q("select * from admin_credentials");
    if (rows.length) await owner(a.adminToken);
    if (String(a.password).length<8) throw new Error("كلمة السر 8 حروف على الأقل");
    const salt=randomBytes(12).toString("hex");
    await q("insert into admin_credentials(id,username,salt,hash) values(1,$1,$2,$3) on conflict(id) do update set username=$1,salt=$2,hash=$3",[a.username,salt,sha(salt+":"+a.password)]);
    await attempt(rows.length?"admin_change":"admin_setup",1);
    const t=token(); await q("insert into admin_sessions(token_hash,expires_at) values($1,$2)",[sha(t),Date.now()+7*24*3600*1000]);
    return {ok:true,token:t};
  },
  async adminLogin(a){
    if (await fails("admin")>=20) throw new Error("محاولات كتير غلط — استنى 15 دقيقة وحاول تاني");
    const c=await one("select * from admin_credentials where id=1");
    const alias=ALIASES.includes(String(a.username).trim().toLowerCase());
    if (!c||(!alias&&c.username!==a.username)||sha(c.salt+":"+a.password)!==c.hash){ await attempt("admin",0); return {ok:false,token:""}; }
    await attempt("admin",1);
    const t=token(); await q("insert into admin_sessions(token_hash,expires_at) values($1,$2)",[sha(t),Date.now()+7*24*3600*1000]);
    return {ok:true,token:t};
  },
  async approveCustomer(a){ await owner(a.adminToken); await q("update customers set approved=$1 where id=$2",[a.approved===false?0:1,a.id]); return {ok:true}; },
  async requestCustomerCode(a){
    const username=String(a.username).trim();
    if (ALIASES.includes(username.toLowerCase())) throw new Error("اسم المستخدم ده محجوز للإدارة");
    if (!phoneOk(a.phone)) throw new Error("رقم موبايل مصري غير صحيح");
    const byName=await one("select * from customers where lower(username)=lower($1)",[username]);
    const byPhone=await one("select * from customers where phone=$1",[a.phone]);
    if (byName&&byName.phone!==a.phone) throw new Error("اسم المستخدم ده مسجل برقم موبايل تاني");
    if (byPhone&&byPhone.username.toLowerCase()!==username.toLowerCase()) throw new Error("رقم الموبايل ده مسجل باسم مستخدم تاني");
    const code=String(Math.floor(100000+Math.random()*900000));
    const vals=[sha(a.phone+":"+code),Date.now()+15*60*1000];
    if (byName) await q("update customers set code_hash=$1,code_expires=$2,code_attempts=0 where id=$3",[...vals,byName.id]);
    else await q("insert into customers(username,phone,code_hash,code_expires) values($1,$2,$3,$4)",[username,a.phone,...vals]);
    return {code,username,phone:a.phone};
  },
  async verifyCustomerCode(a){
    const c=await one("select * from customers where lower(username)=lower($1) and phone=$2",[String(a.username).trim(),a.phone]);
    if(!c) return {ok:false,pending:false,token:"",username:"",phone:""};
    if(Number(c.code_expires)<Date.now()) throw new Error("الكود انتهى — اطلب كود جديد");
    if(c.code_attempts>=5) throw new Error("محاولات كتير — اطلب كود جديد");
    if(sha(a.phone+":"+a.code)!==c.code_hash){ await q("update customers set code_attempts=code_attempts+1 where id=$1",[c.id]); return {ok:false,pending:false,token:"",username:"",phone:""}; }
    if(c.verified===1&&c.approved!==1) return {ok:false,pending:true,token:"",username:c.username,phone:c.phone};
    await q("update customers set verified=1,approved=1,code_hash='',code_expires=0,code_attempts=0 where id=$1",[c.id]);
    const t=token(); await q("insert into customer_sessions(token_hash,customer_id,expires_at) values($1,$2,$3)",[sha(t),c.id,Date.now()+365*24*3600*1000]);
    return {ok:true,pending:false,token:t,username:c.username,phone:c.phone};
  },
  async customerMe(a){
    if(!a.token) return {customer:null};
    const s=await one("select * from customer_sessions where token_hash=$1",[sha(a.token)]);
    if(!s||Number(s.expires_at)<Date.now()) return {customer:null};
    const c=await one("select * from customers where id=$1",[s.customer_id]);
    return {customer:c&&c.verified===1?{username:c.username,phone:c.phone}:null};
  },
  async customerLogin(a){
    if (await fails("customer_login")>=30) throw new Error("محاولات كتير — استنى 15 دقيقة وحاول تاني");
    const c=await one("select * from customers where lower(username)=lower($1) and phone=$2",[String(a.username).trim(),a.phone]);
    if(!c||c.verified!==1){ await attempt("customer_login",0); return {ok:false,pending:false,needsRegister:true,token:"",username:"",phone:""}; }
    if(c.approved!==1) return {ok:false,pending:true,needsRegister:false,token:"",username:c.username,phone:c.phone};
    await attempt("customer_login",1);
    const t=token(); await q("insert into customer_sessions(token_hash,customer_id,expires_at) values($1,$2,$3)",[sha(t),c.id,Date.now()+365*24*3600*1000]);
    return {ok:true,pending:false,needsRegister:false,token:t,username:c.username,phone:c.phone};
  },
};

export default async function handler(req: any, res: any) {
  if (req.method !== "POST") return res.status(405).json({ error: "POST only" });
  if (!process.env.DATABASE_URL) return res.status(500).json({ error: "DATABASE_URL مش متظبط في Vercel" });
  try {
    const { action, args } = typeof req.body === "string" ? JSON.parse(req.body) : (req.body ?? {});
    const fn = actions[action];
    if (!fn) return res.status(400).json({ error: "أكشن غير معروف" });
    // Auto-seed once on first store load so owner only runs schema SQL.
    if (action === "getStore") { try { await actions.seedStore({}); } catch {} }
    return res.status(200).json(await fn(args ?? {}));
  } catch (e: any) {
    return res.status(400).json({ error: e?.message || "حصلت مشكلة" });
  }
}
