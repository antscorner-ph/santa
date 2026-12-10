# Ants Corner

A shared Secret Santa wishlist board. Anyone with the link can see every member's wishlist and add their own. There are no accounts: the browser that creates a list keeps a secret edit key, and only that key can change or delete it. Owners can copy a private edit link to edit from another device.

Built with TanStack Start, deployed on Vercel, data in Supabase.

## Run locally

```sh
npm install
npm run dev            # http://localhost:3000
```

With no Supabase variables set, lists are saved as JSON files in `data/wishlists/`.

To use a local Supabase instead (needs Docker):

```sh
supabase start         # applies supabase/migrations and prints the keys
SUPABASE_URL=http://127.0.0.1:54321 SUPABASE_SECRET_KEY=sb_secret_... npm run dev
```

## Deploy

1. Create a Supabase project and apply the migration:
   `supabase link --project-ref <ref> && supabase db push`
   (or paste `supabase/migrations/*.sql` into the SQL editor).
2. In Vercel, import this repo and set `SUPABASE_URL` and `SUPABASE_SECRET_KEY`
   (the legacy `SUPABASE_SERVICE_ROLE_KEY` also works). The Supabase Vercel integration sets these for you.
3. Share the site URL with your group.

The key must stay server-side. The `wishlists` table has row-level security on with no policies and no grants for `anon`/`authenticated`, so the public Supabase API can't read or write it; all access goes through the app's server functions, which check edit keys.

## Tests

```sh
npm test
npm run typecheck
```

The Supabase integration tests run when these are set (otherwise skipped):

```sh
SUPABASE_TEST_URL=http://127.0.0.1:54321 \
SUPABASE_TEST_SECRET_KEY=sb_secret_... \
SUPABASE_TEST_PUBLISHABLE_KEY=sb_publishable_... npm test
```

## Limits

Up to 300 wishlists on the board and 50 ideas per list. Because the board is open, anyone with the link can add a list; delete unwanted rows from the Supabase dashboard.
# santa
