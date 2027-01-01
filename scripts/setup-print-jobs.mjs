import pg from 'pg';

const { Client } = pg;

const SETUP_SQL = `
create table if not exists public.print_jobs (
  id            uuid        primary key default gen_random_uuid(),
  session_id    text        not null,
  event_id      text        not null,
  strip_url     text        not null,
  paper_format  text        not null default '4R',
  copies        int         not null default 1,
  status        text        not null default 'pending',
  error_message text,
  source        text        not null default 'android',
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

create index if not exists print_jobs_status_idx
  on public.print_jobs (status, created_at);

create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists print_jobs_updated_at on public.print_jobs;
create trigger print_jobs_updated_at
  before update on public.print_jobs
  for each row execute procedure public.set_updated_at();

alter table public.print_jobs enable row level security;

do $$ begin
  create policy "public_all" on public.print_jobs
    for all using (true) with check (true);
exception when duplicate_object then null; end $$;

alter table public.events add column if not exists print_limit integer;
alter table public.events add column if not exists print_enabled boolean not null default true;
`;

async function main() {
  process.loadEnvFile?.();
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error('DATABASE_URL not set in .env');
  }

  const client = new Client({ connectionString });
  await client.connect();
  try {
    console.log('Connected to Supabase Postgres via DATABASE_URL.');
    await client.query(SETUP_SQL);
    console.log('✓ public.print_jobs table, index, trigger, and RLS policy are ready.');
  } finally {
    await client.end();
  }
}

main().catch((err) => {
  console.error('Setup failed:', err.message);
  process.exit(1);
});
