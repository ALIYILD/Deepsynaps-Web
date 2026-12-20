begin;
create table public.hub_keys (
 id uuid primary key default gen_random_uuid(),
 owner uuid not null references auth.users(id) on delete cascade,
 digest text unique not null check(length(digest)=64),
 suffix text not null, created timestamptz default now() not null,
 expires timestamptz not null default now()+interval '90 days',
 revoked timestamptz
);
create index on public.hub_keys(owner);
create table public.hub_entries (
 reference text primary key,
 owner uuid not null references auth.users(id) on delete restrict,
 amount integer not null check(amount<>0),
 kind text not null check(kind in ('checkout','reserve','refund')),
 created timestamptz not null default now()
);
create index on public.hub_entries(owner);
alter table public.hub_keys enable row level security;
alter table public.hub_entries enable row level security;
revoke all on public.hub_keys,public.hub_entries from public,anon,authenticated;
grant select,insert,update on public.hub_keys to service_role;
grant select on public.hub_entries to service_role;
create function public.hub_balance(who uuid) returns bigint
 language sql stable security definer set search_path='' as $$
 select coalesce(sum(amount),0) from public.hub_entries where owner=who;
$$;
create function public.hub_post(who uuid,operation text,ref text,units integer)
returns text language plpgsql security definer set search_path='' as $$
begin
 if units is null or units<1 or units>1000000 or ref is null or length(ref)>200
 or operation is null or operation not in ('checkout','reserve','refund') then raise exception 'invalid entry'; end if;
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(who::text,0));
 if exists(select 1 from public.hub_entries where reference=operation||':'||ref) then return 'duplicate'; end if;
 if operation='reserve' and public.hub_balance(who)<units then return 'insufficient'; end if;
 if operation='refund' and not exists(select 1 from public.hub_entries where owner=who
 and reference='reserve:'||ref and amount=-units) then raise exception 'missing debit'; end if;
 insert into public.hub_entries(reference,owner,amount,kind) values
 (operation||':'||ref,who,case when operation='reserve' then -units else units end,operation);
 return 'posted';
end $$;
revoke execute on function public.hub_balance(uuid),public.hub_post(uuid,text,text,integer) from public,anon,authenticated;
grant execute on function public.hub_balance(uuid),public.hub_post(uuid,text,text,integer) to service_role;
commit;
