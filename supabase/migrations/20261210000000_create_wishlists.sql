-- One row per member wishlist on the Ants Corner board.
-- There are no accounts: whoever holds the edit key may change a row. Only a SHA-256 hash
-- of that key is stored. All access goes through the app's server, which uses the
-- service-role (secret) key; the public API roles get no access at all.

create table public.wishlists (
  id text primary key check (id ~ '^[A-Za-z0-9_-]{8,32}$'),
  name text not null check (char_length(name) between 1 and 60),
  items jsonb not null default '[]'::jsonb check (jsonb_typeof(items) = 'array'),
  edit_key_hash text not null check (edit_key_hash ~ '^[a-f0-9]{64}$'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on table public.wishlists is 'Ants Corner Secret Santa wishlists. Accessed only by the app server.';

-- Deny-by-default: RLS on with no policies blocks anon/authenticated even if grants change.
alter table public.wishlists enable row level security;
revoke all on table public.wishlists from anon, authenticated;
