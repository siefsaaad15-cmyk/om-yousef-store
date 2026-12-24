-- مصنع أم يوسف — شغّل الملف ده مرة واحدة في Supabase SQL Editor
create table if not exists products(id serial primary key,name text not null,description text not null default '',price int not null,offer_price int,category text not null default 'عام',sku text not null default '',stock int not null default 0,min_order int not null default 1,sizes text not null default '[]',colors text not null default '[]',image_keys text not null default '[]',active int not null default 1,featured int not null default 0,best_seller int not null default 0,facebook_url text not null default '',created_at timestamptz not null default now());
create table if not exists deals(id serial primary key,title text not null,description text not null default '',price int not null,stock int not null default 0,min_order int not null default 1,sizes text not null default '[]',colors text not null default '[]',image_keys text not null default '[]',active int not null default 0,sold_out int not null default 0,starts_at text not null default '',ends_at text not null default '',created_at timestamptz not null default now());
create table if not exists orders(id serial primary key,order_number text not null,customer_name text not null,phone text not null,governorate text not null,address text not null,notes text not null default '',subtotal int not null,discount int not null default 0,discount_code text not null default '',total int not null,status text not null default 'awaiting_whatsapp',payment_status text not null default 'pending',staff_note text not null default '',assigned_to text not null default '',idempotency_key text not null unique,created_at timestamptz not null default now());
create table if not exists order_items(id serial primary key,order_id int not null references orders(id) on delete cascade,kind text not null,ref_id int not null,name text not null,unit_price int not null,qty int not null,size text not null default '',color text not null default '',image_key text not null default '');
create table if not exists settings(id int primary key,whatsapp text not null,vodafone_cash text not null,address text not null,shipping_note text not null,facebook text not null,telegram text not null,whatsapp_group text not null,maps_url text not null);
create table if not exists discount_codes(id serial primary key,code text not null unique,percent int not null,active int not null default 1);
create table if not exists categories(id serial primary key,name text not null unique);
create table if not exists staff(id serial primary key,name text not null,role text not null,phone text not null default '',active int not null default 1);
create table if not exists admin_credentials(id int primary key,username text not null,salt text not null,hash text not null);
create table if not exists admin_sessions(token_hash text primary key,expires_at bigint not null);
create table if not exists seed_state(id int primary key,done int not null default 0,prices_done int not null default 0);
create table if not exists customers(id serial primary key,username text not null,phone text not null,code_hash text not null default '',code_expires bigint not null default 0,code_attempts int not null default 0,verified int not null default 0,approved int not null default 0,created_at timestamptz not null default now());
create unique index if not exists customers_username_uq on customers(lower(username));
create unique index if not exists customers_phone_uq on customers(phone);
create table if not exists customer_sessions(token_hash text primary key,customer_id int not null references customers(id) on delete cascade,expires_at bigint not null);
create table if not exists auth_attempts(id serial primary key,kind text not null,success int not null,at bigint not null);
-- قفل الوصول المباشر: السيرفر بس (DATABASE_URL) هو اللي يوصل، مفيش وصول من المتصفح
alter table products enable row level security; alter table deals enable row level security;
alter table orders enable row level security; alter table order_items enable row level security;
alter table settings enable row level security; alter table discount_codes enable row level security;
alter table categories enable row level security; alter table staff enable row level security;
alter table admin_credentials enable row level security; alter table admin_sessions enable row level security;
alter table seed_state enable row level security; alter table customers enable row level security;
alter table customer_sessions enable row level security; alter table auth_attempts enable row level security;
