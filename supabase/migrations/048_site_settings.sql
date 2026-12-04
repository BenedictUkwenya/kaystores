-- Storefront settings admins edit without a deploy.
--   home_picks: the "Picked for you" carousel on the home page.
--   season:     the seasonal (Christmas) theme switch.
-- Read and written on the server with the service role; admins can also use it directly.

create table if not exists public.site_settings (
  key text primary key,
  value jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  updated_by uuid references auth.users (id) on delete set null
);

alter table public.site_settings enable row level security;

drop policy if exists "Admins manage site settings" on public.site_settings;

create policy "Admins manage site settings"
  on public.site_settings for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

comment on table public.site_settings is
  'Key/value storefront settings (home_picks carousel, season theme) edited from /admin/storefront.';
