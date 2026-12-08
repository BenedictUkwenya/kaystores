-- Fixed-window rate limits shared by every server instance.
-- Only the service role touches this (from API routes); no RLS policies on purpose.

create table if not exists public.rate_limits (
  key text primary key,
  count integer not null default 0,
  reset_at timestamptz not null
);

alter table public.rate_limits enable row level security;

create or replace function public.hit_rate_limit(
  p_key text,
  p_limit integer,
  p_window_seconds integer
)
returns table (allowed boolean, remaining integer, reset_at timestamptz)
language plpgsql
security definer
set search_path = public
as $$
declare
  r public.rate_limits;
begin
  insert into public.rate_limits as rl (key, count, reset_at)
  values (p_key, 1, now() + make_interval(secs => p_window_seconds))
  on conflict (key) do update
    set count = case when rl.reset_at <= now() then 1 else rl.count + 1 end,
        reset_at = case
          when rl.reset_at <= now() then now() + make_interval(secs => p_window_seconds)
          else rl.reset_at
        end
  returning * into r;

  if random() < 0.02 then
    delete from public.rate_limits where rate_limits.reset_at < now() - interval '1 day';
  end if;

  return query select r.count <= p_limit, greatest(p_limit - r.count, 0), r.reset_at;
end;
$$;

revoke all on function public.hit_rate_limit(text, integer, integer) from public, anon, authenticated;
grant execute on function public.hit_rate_limit(text, integer, integer) to service_role;

comment on table public.rate_limits is
  'Counters for API rate limiting (login, verification codes, contact forms, AI).';
