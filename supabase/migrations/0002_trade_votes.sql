-- Trade Watch votes. One row per device per question. Safe to run more than once.
create table if not exists public.trade_votes (
  poll text not null check (poll ~ '^(solution|trade)-[a-z0-9-]{3,60}$'),
  voter uuid not null,
  choice text not null check (choice ~ '^[A-Za-z0-9-]{2,40}$'),
  voted_at timestamptz not null default now(),
  primary key (poll, voter)
);
alter table public.trade_votes enable row level security;
revoke all on public.trade_votes from anon, authenticated;

create or replace function public.trade_vote_cast(p_poll text, p_voter uuid, p_choice text)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if p_choice is null then
    delete from public.trade_votes where poll = p_poll and voter = p_voter;
  else
    insert into public.trade_votes (poll, voter, choice) values (p_poll, p_voter, p_choice)
    on conflict (poll, voter) do update set choice = excluded.choice, voted_at = now();
  end if;
end $$;

create or replace function public.trade_vote_totals(p_poll text)
returns table (choice text, votes bigint) language sql stable security definer set search_path = '' as $$
  select t.choice, count(*) from public.trade_votes t where t.poll = p_poll group by t.choice
$$;

revoke all on function public.trade_vote_cast(text, uuid, text) from public, anon, authenticated;
revoke all on function public.trade_vote_totals(text) from public, anon, authenticated;
grant execute on function public.trade_vote_cast(text, uuid, text) to anon;
grant execute on function public.trade_vote_totals(text) to anon;
