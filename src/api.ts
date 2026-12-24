// Client RPC: POST {action, args} to the Vercel serverless function /api/actions
export type Product = { id:number;name:string;description:string;price:number;offerPrice:number|null;category:string;sku:string;stock:number;minOrder:number;sizes:string[];colors:string[];images:string[];active:boolean;featured:boolean;bestSeller:boolean;facebookUrl:string;soldQty:number;createdAt:string };
export type Deal = { id:number;title:string;description:string;price:number;stock:number;minOrder:number;sizes:string[];colors:string[];images:string[];active:boolean;soldOut:boolean;startsAt:string;endsAt:string;createdAt:string };
export type Settings = { whatsapp:string;vodafoneCash:string;address:string;shippingNote:string;facebook:string;telegram:string;whatsappGroup:string;mapsUrl:string };
export type Order = { id:number;orderNumber:string;customerName:string;phone:string;governorate:string;address:string;notes:string;subtotal:number;discount:number;discountCode:string;total:number;status:string;paymentStatus:string;staffNote:string;assignedTo:string;createdAt:string;items:{name:string;unitPrice:number;qty:number;size:string;color:string;kind:string}[] };
export type Store = { isOwner:boolean;products:Product[];deals:Deal[];categories:string[];settings:Settings };
export type AdminData = Store & { orders:Order[];discounts:{id:number;code:string;percent:number;active:boolean}[];staff:{id:number;name:string;role:string;phone:string;active:boolean}[];customers:{id:number;username:string;phone:string;verified:boolean;approved:boolean}[];stats:{totalOrders:number;pending:number;confirmed:number;cancelled:number;sales:number;lowStock:number;soldOutDeals:number} };
type Returns = {
  seedStore:{seeded:boolean;products:number;deals:number}; getStore:Store;
  validateDiscount:{valid:boolean;percent:number}; createOrder:{order:Order};
  trackOrder:{order:Order|null}; adminData:AdminData;
  saveProduct:{id:number}; deleteProduct:{ok:boolean}; saveDeal:{id:number}; deleteDeal:{ok:boolean};
  updateOrder:{ok:boolean}; saveSettings:{ok:boolean}; saveDiscount:{ok:boolean}; deleteDiscount:{ok:boolean};
  saveCategory:{ok:boolean}; saveStaff:{ok:boolean};
  adminStatus:{hasCredentials:boolean;username:string;isOwner:boolean};
  setAdminCredentials:{ok:boolean;token:string}; adminLogin:{ok:boolean;token:string};
  approveCustomer:{ok:boolean};
  requestCustomerCode:{code:string;username:string;phone:string};
  verifyCustomerCode:{ok:boolean;pending:boolean;token:string;username:string;phone:string};
  customerMe:{customer:{username:string;phone:string}|null};
  customerLogin:{ok:boolean;pending:boolean;needsRegister:boolean;token:string;username:string;phone:string};
};
export type ApiResponse<_A, K extends keyof Returns> = Returns[K];
async function call(action:string, args:unknown){
  const r = await fetch("/api/actions",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({action,args})});
  const data = await r.json().catch(()=>({}));
  if(!r.ok) throw new Error((data as any)?.error || "حصلت مشكلة في الاتصال بالسيرفر");
  return data;
}
export const api = new Proxy({} as { [K in keyof Returns]: (args:any)=>Promise<Returns[K]> },
  { get:(_t,prop:string)=>(args:any)=>call(prop,args??{}) });
