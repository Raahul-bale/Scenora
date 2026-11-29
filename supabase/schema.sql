-- Run in Supabase SQL Editor. Sales remain closed and capacities unset until configured.
create extension if not exists pgcrypto;
create table if not exists public.events (
 id text primary key, title text not null, starts_at timestamptz not null, venue text not null,
 city text not null default 'Hyderabad', map_url text, sales_enabled boolean not null default false
);
create table if not exists public.pass_types (
 id text primary key, event_id text not null references public.events(id) on delete cascade,
 name text not null, price_paise integer not null check(price_paise>=0), capacity integer check(capacity is null or capacity>=0),
 sold integer not null default 0 check(sold>=0), reserved integer not null default 0 check(reserved>=0), active boolean not null default true,
 check(capacity is null or sold+reserved<=capacity)
);
create table if not exists public.bookings (
 id uuid primary key default gen_random_uuid(), event_id text not null references public.events(id), pass_type_id text not null references public.pass_types(id),
 quantity integer not null check(quantity between 1 and 10), guest_count integer not null default 1 check(guest_count between 1 and 30),
 name text not null, email text not null, phone text not null, amount_paise integer not null check(amount_paise>=0),
 status text not null default 'creating' check(status in ('creating','pending','paid','expired','cancelled','refunded')),
 reservation_expires_at timestamptz not null default now()+interval '10 minutes', razorpay_order_id text unique,
 razorpay_payment_id text unique, ticket_token uuid unique default gen_random_uuid(), ticket_email_sent_at timestamptz,
 checked_in_at timestamptz, created_at timestamptz not null default now()
);
create table if not exists public.payment_events (
 id bigserial primary key, provider_event_id text unique, booking_id uuid references public.bookings(id),
 event_type text not null, payload jsonb not null default '{}'::jsonb, created_at timestamptz not null default now()
);
create table if not exists public.organizers (user_id uuid primary key references auth.users(id) on delete cascade, created_at timestamptz not null default now());
alter table public.bookings add column if not exists ticket_email_sent_at timestamptz;
alter table public.events enable row level security;
alter table public.pass_types enable row level security;
alter table public.bookings enable row level security;
alter table public.payment_events enable row level security;
alter table public.organizers enable row level security;
revoke all on public.events,public.pass_types,public.bookings,public.payment_events,public.organizers from anon,authenticated;
insert into public.events(id,title,starts_at,venue,city,map_url,sales_enabled) values
 ('year-end','The Last Light: New Year’s Eve','2026-12-31 20:00:00+05:30','Hyderabad','Hyderabad','https://maps.app.goo.gl/CpCpe4vs36m2RDtn6',false)
on conflict(id) do update set title=excluded.title,starts_at=excluded.starts_at,venue=excluded.venue,city=excluded.city,map_url=excluded.map_url;
insert into public.pass_types(id,event_id,name,price_paise,capacity) values
 ('general','year-end','General Pass',90000,null),('vip','year-end','VIP Pass',120000,null),('vvip','year-end','VVIP Pass',180000,null)
on conflict(id) do update set name=excluded.name,price_paise=excluded.price_paise;

create or replace function public.reserve_pass(eid text,pid text,qty integer,guests integer,pname text,pemail text,pphone text)
returns table(booking_id uuid,amount_paise integer,expires_at timestamptz) language plpgsql security definer set search_path=public as $$
declare e events%rowtype; p pass_types%rowtype; b bookings%rowtype;
begin
 if qty not between 1 and 10 or guests not between 1 and 30 then raise exception 'Invalid quantity'; end if;
 select * into e from events where id=eid for share;
 if not found or not e.sales_enabled then raise exception 'Sales are not open'; end if;
 select * into p from pass_types where id=pid and event_id=eid and active for update;
 if not found then raise exception 'Pass unavailable'; end if;
 -- Expired holds are released while this pass row is locked.
 for b in select * from bookings where pass_type_id=pid and status in ('creating','pending') and reservation_expires_at<now() for update loop
   update bookings set status='expired' where id=b.id;
   update pass_types set reserved=greatest(0,reserved-b.quantity) where id=pid;
 end loop;
 select * into p from pass_types where id=pid;
 if p.capacity is null or p.sold+p.reserved+qty>p.capacity then raise exception 'Pass inventory unavailable'; end if;
 insert into bookings(event_id,pass_type_id,quantity,guest_count,name,email,phone,amount_paise)
 values(eid,pid,qty,guests,left(trim(pname),60),lower(trim(pemail)),trim(pphone),p.price_paise*qty) returning * into b;
 update pass_types set reserved=reserved+qty where id=pid;
 return query select b.id,b.amount_paise,b.reservation_expires_at;
end $$;
create or replace function public.set_booking_order(bid uuid,oid text) returns void language plpgsql security definer set search_path=public as $$
begin update bookings set razorpay_order_id=oid,status='pending' where id=bid and status='creating' and reservation_expires_at>now(); if not found then raise exception 'Reservation expired'; end if; end $$;
create or replace function public.confirm_booking(oid text,payment text) returns table(booking_id uuid,ticket_token uuid,status text)
language plpgsql security definer set search_path=public as $$ declare b bookings%rowtype; pid text;
begin
 select pass_type_id into pid from bookings where razorpay_order_id=oid;
 if not found then raise exception 'Booking not found'; end if;
 perform 1 from pass_types where id=pid for update;
 select * into b from bookings where razorpay_order_id=oid for update;
 if not found then raise exception 'Booking not found'; end if;
 if b.status='paid' then
   if b.razorpay_payment_id like 'webhook-%' then update bookings set razorpay_payment_id=payment where id=b.id returning * into b; end if;
   return query select b.id,b.ticket_token,b.status; return;
 end if;
 if b.status<>'pending' or b.reservation_expires_at<now() then raise exception 'Reservation expired'; end if;
 update bookings set status='paid',razorpay_payment_id=payment where id=b.id returning * into b;
 update pass_types set reserved=greatest(0,reserved-b.quantity),sold=sold+b.quantity where id=b.pass_type_id;
 return query select b.id,b.ticket_token,b.status;
end $$;
create or replace function public.cancel_reservation(oid text) returns void language plpgsql security definer set search_path=public as $$ declare b bookings%rowtype; pid text;
begin select pass_type_id into pid from bookings where razorpay_order_id=oid; if not found then return; end if;
 perform 1 from pass_types where id=pid for update;
 select * into b from bookings where razorpay_order_id=oid for update; if found and b.status in ('pending','creating') then
 update bookings set status='cancelled' where id=b.id; update pass_types set reserved=greatest(0,reserved-b.quantity) where id=b.pass_type_id; end if; end $$;
create or replace function public.release_booking(bid uuid) returns void language plpgsql security definer set search_path=public as $$ declare b bookings%rowtype; pid text;
begin select pass_type_id into pid from bookings where id=bid; if not found then return; end if;
 perform 1 from pass_types where id=pid for update;
 select * into b from bookings where id=bid for update;
 if found and b.status in ('creating','pending') then update bookings set status='cancelled' where id=b.id; update pass_types set reserved=greatest(0,reserved-b.quantity) where id=b.pass_type_id; end if;
end $$;
drop function if exists public.get_ticket(uuid);
create function public.get_ticket(token uuid) returns table(booking_id uuid,event_title text,starts_at timestamptz,venue text,map_url text,pass_name text,quantity integer,guest_count integer,guest_name text,checked_in boolean)
language sql security definer set search_path=public as $$ select b.id,e.title,e.starts_at,e.venue,e.map_url,p.name,b.quantity,b.guest_count,b.name,b.checked_in_at is not null
from bookings b join events e on e.id=b.event_id join pass_types p on p.id=b.pass_type_id where b.ticket_token=token and b.status='paid' $$;
create or replace function public.check_in_ticket(token uuid) returns table(result text,guest_name text,guest_count integer,pass_name text,event_title text)
language plpgsql security definer set search_path=public as $$ declare b bookings%rowtype;
begin select * into b from bookings where ticket_token=token for update;
 if not found then return query select 'invalid',null::text,null::integer,null::text,null::text; return; end if;
 if b.status<>'paid' then return query select 'unpaid',b.name,b.guest_count,null::text,null::text; return; end if;
 if b.checked_in_at is not null then return query select 'already_used',b.name,b.guest_count,null::text,null::text; return; end if;
 update bookings set checked_in_at=now() where id=b.id;
 return query select 'checked_in',b.name,b.guest_count,p.name,e.title from pass_types p join events e on e.id=b.event_id where p.id=b.pass_type_id;
end $$;
revoke all on function public.reserve_pass(text,text,integer,integer,text,text,text) from public,anon,authenticated;
revoke all on function public.set_booking_order(uuid,text) from public,anon,authenticated;
revoke all on function public.confirm_booking(text,text) from public,anon,authenticated;
revoke all on function public.cancel_reservation(text) from public,anon,authenticated;
revoke all on function public.release_booking(uuid) from public,anon,authenticated;
revoke all on function public.get_ticket(uuid) from public,anon,authenticated;
revoke all on function public.check_in_ticket(uuid) from public,anon,authenticated;
grant execute on function public.reserve_pass(text,text,integer,integer,text,text,text),public.set_booking_order(uuid,text),public.confirm_booking(text,text),public.cancel_reservation(text),public.release_booking(uuid),public.get_ticket(uuid),public.check_in_ticket(uuid) to service_role;
