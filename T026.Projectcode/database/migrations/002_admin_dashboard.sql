-- =============================================================================
-- Migration 002: Admin Dashboard, Audit Logs, User Blocking & Item Moderation
-- Preserves all existing data. Run in Supabase SQL Editor.
-- =============================================================================

-- 1. ADMINS TABLE
create table if not exists public.admins (
    user_id    uuid primary key references auth.users (id) on delete cascade,
    created_at timestamptz not null default now()
);

alter table public.admins enable row level security;

drop policy if exists "Users can view their own admin row" on public.admins;
create policy "Users can view their own admin row"
    on public.admins for select
    using (auth.uid() = user_id);
-- Intentionally no insert, update, or delete policies for regular users.


-- 2. ADMIN AUDIT LOGS TABLE (backend service_role only)
create table if not exists public.admin_logs (
    id          uuid primary key default gen_random_uuid(),
    admin_id    uuid not null references auth.users (id) on delete cascade,
    action      text not null,
    target_type text not null,
    target_id   uuid not null,
    reason      text,
    created_at  timestamptz not null default now()
);

create index if not exists admin_logs_created_at_idx on public.admin_logs (created_at desc);
create index if not exists admin_logs_admin_id_idx on public.admin_logs (admin_id);

alter table public.admin_logs enable row level security;
-- Intentionally zero RLS policies: only backend service_role can read/write.


-- 3. ADD USER BLOCKING & ACTIVITY FIELDS TO public.profiles
alter table public.profiles
    add column if not exists is_blocked     boolean not null default false,
    add column if not exists blocked_reason text,
    add column if not exists blocked_at     timestamptz,
    add column if not exists last_active_at timestamptz;

create index if not exists profiles_is_blocked_idx on public.profiles (is_blocked);

create or replace function public.protect_profile_moderation_fields()
returns trigger
language plpgsql
as $$
begin
    if auth.role() = 'authenticated' then
        if new.is_blocked is distinct from old.is_blocked
           or new.blocked_reason is distinct from old.blocked_reason
           or new.blocked_at is distinct from old.blocked_at then
            raise exception 'Not permitted to modify user block fields';
        end if;
    end if;
    return new;
end;
$$;

drop trigger if exists profiles_protect_moderation on public.profiles;
create trigger profiles_protect_moderation
    before update on public.profiles
    for each row execute procedure public.protect_profile_moderation_fields();

drop policy if exists "Users can insert their own profile" on public.profiles;
create policy "Users can insert their own profile"
    on public.profiles for insert
    with check (auth.uid() = id and is_blocked = false);


-- 4. ADD ITEM HIDING FIELDS TO public.items
alter table public.items
    add column if not exists is_hidden     boolean not null default false,
    add column if not exists hidden_reason text,
    add column if not exists hidden_at     timestamptz,
    add column if not exists hidden_by     uuid references auth.users (id) on delete set null;

create index if not exists items_is_hidden_idx on public.items (is_hidden);

create or replace function public.protect_item_moderation_fields()
returns trigger
language plpgsql
as $$
begin
    if auth.role() = 'authenticated' then
        if new.is_hidden is distinct from old.is_hidden
           or new.hidden_reason is distinct from old.hidden_reason
           or new.hidden_at is distinct from old.hidden_at
           or new.hidden_by is distinct from old.hidden_by then
            raise exception 'Not permitted to modify item visibility fields';
        end if;
    end if;
    return new;
end;
$$;

drop trigger if exists items_protect_moderation on public.items;
create trigger items_protect_moderation
    before update on public.items
    for each row execute procedure public.protect_item_moderation_fields();


-- 5. ENFORCE BLOCKED USERS & HIDDEN ITEMS IN RLS
drop policy if exists "Anyone authenticated can view active items" on public.items;
create policy "Anyone authenticated can view active non-hidden items"
    on public.items for select
    using (
        auth.role() = 'authenticated'
        and (is_hidden = false or auth.uid() = user_id)
    );

drop policy if exists "Users can insert their own items" on public.items;
create policy "Users can insert their own items"
    on public.items for insert
    with check (
        auth.uid() = user_id
        and is_hidden = false
        and not exists (
            select 1 from public.profiles p
            where p.id = auth.uid() and p.is_blocked = true
        )
    );

drop policy if exists "Authenticated users can submit a claim" on public.claims;
create policy "Authenticated users can submit a claim"
    on public.claims for insert
    with check (
        auth.uid() = claimant_id
        and not exists (
            select 1 from public.profiles p
            where p.id = auth.uid() and p.is_blocked = true
        )
        and exists (
            select 1 from public.items i
            where i.id = item_id and i.is_hidden = false
        )
    );

drop policy if exists "Authenticated users can upload item images" on storage.objects;
create policy "Authenticated users can upload item images"
    on storage.objects for insert
    with check (
        bucket_id = 'item-images'
        and auth.role() = 'authenticated'
        and not exists (
            select 1 from public.profiles p
            where p.id = auth.uid() and p.is_blocked = true
        )
    );
