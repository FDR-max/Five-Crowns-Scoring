# Five Crowns Scoreboard

A small static scoreboard for Five Crowns. It supports 2–7 players, all 11 rounds, automatic totals, a dealer rotation in roster order, and a public list of the 100 most recently saved games.

## Enable shared saved games

1. Create a Supabase project.
2. In the Supabase SQL Editor, run [`supabase/schema.sql`](supabase/schema.sql).
3. Copy the project URL and **Publishable key** (starts with `sb_publishable_`) from the project's API settings into `supabase-config.js`:

   ```js
   window.FIVE_CROWNS_SUPABASE = {
     url: "https://YOUR-PROJECT.supabase.co",
     publishableKey: "YOUR-PUBLISHABLE-KEY",
   };
   ```

   Publishable keys are intended for browser apps. The legacy anon key is also supported during the transition, but do not put a secret or service-role key here. Row-level security allows anyone to read and add game boards, but not edit or delete saved boards.

4. Publish the repository with GitHub Pages (Settings → Pages → deploy from the `main` branch). The `Saved games` link works on any device and can be shared with anyone.

Without Supabase credentials, the scorecard remains usable, but saving and loading shared games are unavailable.
